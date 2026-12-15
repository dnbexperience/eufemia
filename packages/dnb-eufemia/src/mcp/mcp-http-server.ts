#!/usr/bin/env node

/**
 * Eufemia Docs MCP HTTP Server
 *
 * Exposes the Eufemia documentation MCP tools over HTTP with two transports:
 *
 * - Streamable HTTP (modern, default at `/mcp`) — recommended.
 * - Legacy SSE (`GET /sse` for the stream and `POST /messages` for client → server)
 *   for compatibility with clients like Claude Desktop's "SSE" server type.
 *   Optional: it needs `@modelcontextprotocol/server-legacy`, which is
 *   deprecated upstream. Without that package, `/sse` and `/messages`
 *   answer 501 and only Streamable HTTP is served.
 *
 * Designed to be deployable behind any Node.js host (Fly.io, Render, Railway,
 * a Claude flair / proxy server, etc.) by listening on `process.env.PORT`.
 *
 * Environment variables:
 * - `PORT`               HTTP port (default: 8787)
 * - `HOST`               Bind host (default: 127.0.0.1)
 * - `EUFEMIA_DOCS_ROOT`  Path to the Eufemia docs root (default: ./docs).
 * - `MCP_ALLOWED_HOSTS`  Comma-separated allowlist for the `Host` header
 *                        (DNS-rebinding protection). Defaults to off.
 *                        An entry with a port only matches that port.
 * - `MCP_ALLOWED_ORIGINS` Comma-separated allowlist for the `Origin` header.
 *                        Defaults to loopback origins only.
 * - `MCP_AUTH_TOKEN`     If set, requests to /mcp, /sse and /messages must
 *                        send `Authorization: Bearer <token>`.
 */

import type http from 'node:http'
import { STATUS_CODES } from 'node:http'
import { randomUUID, timingSafeEqual } from 'node:crypto'
import path from 'node:path'
import process from 'node:process'

import express from 'express'

import {
  createMcpHandler,
  isInitializeRequest,
  isLegacyRequest,
  McpServer,
} from '@modelcontextprotocol/server'
import {
  NodeStreamableHTTPServerTransport,
  toNodeHandler,
  toWebRequest,
} from '@modelcontextprotocol/node'
import type { SSEServerTransport } from '@modelcontextprotocol/server-legacy'

import {
  createServerInfo,
  DOCS_SERVER_INSTRUCTIONS,
  createDocsTools,
  readDocsMeta,
  registerDocsTools,
  validateDocsRoot,
} from './mcp-docs-server'
import { LEGACY_SSE_PACKAGE, loadLegacySse } from './legacy-sse'

// Light local typings so this file compiles without @types/express.
// Express runtime objects are compatible with these shapes.
type ExpressRequest = http.IncomingMessage & {
  query?: Record<string, unknown>
  body?: unknown
  header?: (name: string) => string | undefined
}

type ExpressResponse = http.ServerResponse & {
  status(code: number): ExpressResponse
  json(body: unknown): ExpressResponse
  set(name: string, value: string): ExpressResponse
}

type NextFn = (err?: unknown) => void
type Middleware = (
  req: ExpressRequest,
  res: ExpressResponse,
  next: NextFn
) => void
type ErrorMiddleware = (
  err: unknown,
  req: ExpressRequest,
  res: ExpressResponse,
  next: NextFn
) => void

type DocsToolsOptions = { docsRoot?: string }

function createLogger(silent: boolean) {
  return (...args: unknown[]) => {
    if (!silent) {
      // Collapse to one CR/LF-free line so a user-provided value cannot forge log lines.
      const line = args
        .map((arg) => (typeof arg === 'string' ? arg : String(arg)))
        .join(' ')
        .replace(/\n/g, '')
        .replace(/\r/g, '')
      // eslint-disable-next-line no-console -- server-side diagnostics
      console.error(line)
    }
  }
}

function parseAllowedHosts(): string[] | undefined {
  const raw = process.env.MCP_ALLOWED_HOSTS
  if (!raw || raw.trim() === '' || raw.trim() === '*') {
    return undefined
  }
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function isLoopbackHost(host: string): boolean {
  return ['127.0.0.1', 'localhost', '::1', '[::1]'].includes(host)
}

/**
 * Splits a Host header or allowlist entry into a host name and an optional
 * port. Accepts `host`, `host:port`, `[ipv6]`, `[ipv6]:port` and a bare IPv6
 * address without port. Returns null for anything else.
 */
function parseHost(value: string): { name: string; port?: string } | null {
  const host = value.trim().toLowerCase()
  const match =
    /^\[([^[\]]+)\](|:\d{1,5})$/.exec(host) ??
    /^([^\s:[\]]+)(|:\d{1,5})$/.exec(host)
  if (match) {
    return { name: match[1], port: match[2].slice(1) || undefined }
  }
  if (!/[\s[\]]/.test(host) && host.split(':').length > 2) {
    return { name: host }
  }
  return null
}

function isLoopbackOrigin(origin: string): boolean {
  try {
    const { protocol, hostname } = new URL(origin)
    return (
      (protocol === 'http:' || protocol === 'https:') &&
      isLoopbackHost(hostname)
    )
  } catch {
    return false
  }
}

/**
 * Canonical `scheme://host[:port]` form, so a configured origin carrying a
 * trailing slash or a default port still matches what a browser sends.
 */
function toOrigin(value: string): string | null {
  try {
    return new URL(value).origin.toLowerCase()
  } catch {
    return null
  }
}

function parseAllowedOrigins(): string[] | undefined {
  const raw = process.env.MCP_ALLOWED_ORIGINS
  if (!raw || raw.trim() === '') {
    return undefined
  }
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function buildMcpServer(
  options: DocsToolsOptions & {
    serverInfo: { name: string; version: string }
  }
): {
  server: McpServer
  docsRoot: string
} {
  const tools = createDocsTools(options)
  const server = new McpServer(options.serverInfo, {
    instructions: DOCS_SERVER_INSTRUCTIONS,
  })
  registerDocsTools(server, tools)
  return { server, docsRoot: tools.docsRoot }
}

function safeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder()
  const bufA = encoder.encode(a)
  const bufB = encoder.encode(b)
  if (bufA.length !== bufB.length) {
    return false
  }
  return timingSafeEqual(bufA, bufB)
}

function authMiddleware(token: string | undefined): Middleware {
  if (!token) {
    return (_req, _res, next) => next()
  }
  const expected = `Bearer ${token}`
  return (req, res, next) => {
    const header = String(req.headers['authorization'] ?? '')
    if (safeEqual(header, expected)) {
      next()
      return
    }
    res
      .status(401)
      .set('WWW-Authenticate', 'Bearer realm="eufemia-mcp"')
      .json({
        jsonrpc: '2.0',
        error: { code: -32001, message: 'Unauthorized' },
        id: null,
      })
  }
}

// Express's default error handler answers with an HTML page that includes the
// stack trace unless NODE_ENV is production, so errors are sent as JSON-RPC.
function jsonRpcErrorHandler(
  logErr: (...args: unknown[]) => void
): ErrorMiddleware {
  return (err, _req, res, next) => {
    if (res.headersSent) {
      next(err)
      return // stop here
    }

    const { status, expose, type, message } = (err ?? {}) as {
      status?: number
      expose?: boolean
      type?: string
      message?: string
    }

    if (type === 'entity.parse.failed') {
      res.status(400).json({
        jsonrpc: '2.0',
        error: { code: -32700, message: 'Parse error' },
        id: null,
      })
      return
    }

    if (typeof status === 'number' && status >= 400 && status < 500) {
      res.status(status).json({
        jsonrpc: '2.0',
        error: {
          code: -32000,
          message:
            (expose && message) || STATUS_CODES[status] || 'Bad Request',
        },
        id: null,
      })
      return
    }

    logErr(
      '[eufemia] request error:',
      err instanceof Error ? err.stack : err
    )
    res.status(500).json({
      jsonrpc: '2.0',
      error: { code: -32603, message: 'Internal server error' },
      id: null,
    })
  }
}

function hostAllowlistMiddleware(
  allowed: string[] | undefined,
  logErr: (...args: unknown[]) => void
): Middleware {
  if (!allowed || allowed.length === 0) {
    return (_req, _res, next) => next()
  }
  // Entries with a port only match that port, entries without match any port.
  const names = new Set<string>()
  const namesWithPort = new Set<string>()
  for (const entry of allowed) {
    const parsed = parseHost(entry)
    if (parsed?.port) {
      namesWithPort.add(`${parsed.name}:${parsed.port}`)
    } else if (parsed) {
      names.add(parsed.name)
    }
  }
  return (req, res, next) => {
    // Strip CR/LF so a crafted Host header cannot forge log lines.
    const host = String(req.headers['host'] ?? '').replace(/[\r\n]+/g, '')
    const parsed = parseHost(host)
    if (
      parsed &&
      (names.has(parsed.name) ||
        (parsed.port &&
          namesWithPort.has(`${parsed.name}:${parsed.port}`)))
    ) {
      next()
      return
    }
    logErr(`[eufemia] rejected Host header: ${host}`)
    res.status(403).json({
      jsonrpc: '2.0',
      error: { code: -32002, message: 'Host not allowed' },
      id: null,
    })
  }
}

// Guards against DNS rebinding: a browser page on another site cannot reach
// this server unless its origin is allowlisted. Defaults to loopback origins.
function originAllowlistMiddleware(
  allowed: string[] | undefined,
  logErr: (...args: unknown[]) => void
): Middleware {
  if (allowed?.includes('*')) {
    return (_req, _res, next) => next()
  }

  let set: Set<string> | undefined
  if (allowed) {
    set = new Set<string>()
    const invalid: string[] = []

    for (const entry of allowed) {
      const normalized = toOrigin(entry)
      if (normalized) {
        set.add(normalized)
      } else {
        invalid.push(entry)
      }
    }

    if (invalid.length > 0) {
      logErr(
        `[eufemia] skipping MCP_ALLOWED_ORIGINS entries that are not an origin: ${invalid.join(', ')}`
      )
    }
  }

  return (req, res, next) => {
    const origin = String(req.headers['origin'] ?? '')
    // The `Origin` header is set by browsers, and is validated whenever present.
    if (origin === '') {
      next()
      return
    }

    if (set ? set.has(toOrigin(origin) ?? '') : isLoopbackOrigin(origin)) {
      next()
      return
    }

    // Strip CR/LF so a crafted Origin header cannot forge log lines.
    logErr(
      `[eufemia] rejected Origin header: ${origin.replace(/[\r\n]+/g, '')}`
    )
    res.status(403).json({
      jsonrpc: '2.0',
      error: { code: -32003, message: 'Origin not allowed' },
      id: null,
    })
  }
}

export type HttpServerOptions = DocsToolsOptions & {
  port?: number
  host?: string
  allowedHosts?: string[]
  allowedOrigins?: string[]
  authToken?: string
  /** Close a stateful session after this many milliseconds without requests. Defaults to 30 minutes. */
  sessionIdleTimeout?: number
  /** The most stateful sessions open at once. Defaults to 1000. */
  maxSessions?: number
  /** Suppress console output (useful for tests). */
  silent?: boolean
}

export type RunningHttpServer = {
  url: string
  port: number
  host: string
  docsRoot: string
  close: () => Promise<void>
}

export async function startHttpServer(
  options: HttpServerOptions = {}
): Promise<RunningHttpServer> {
  const port = options.port ?? Number(process.env.PORT ?? 8787)
  const host = options.host ?? process.env.HOST ?? '127.0.0.1'
  const allowedHosts = options.allowedHosts ?? parseAllowedHosts()
  const allowedOrigins = options.allowedOrigins ?? parseAllowedOrigins()
  const authToken = options.authToken ?? process.env.MCP_AUTH_TOKEN
  const sessionIdleTimeout = options.sessionIdleTimeout ?? 30 * 60_000
  const maxSessions = options.maxSessions ?? 1000
  const logErr = createLogger(options.silent ?? false)

  // Read version metadata once at startup so the healthz endpoint can
  // report the Eufemia version without an extra async call per request.
  const startupTools = createDocsTools({ docsRoot: options.docsRoot })
  const meta = await readDocsMeta(startupTools.source)
  const serverInfo = createServerInfo(meta.eufemiaVersion)

  const legacySse = await loadLegacySse()

  const app = express()
  app.disable('x-powered-by')
  // Header-only guards run before the body parser, so a rejected request
  // never costs a 4mb parse.
  app.use(hostAllowlistMiddleware(allowedHosts, logErr))
  app.use(originAllowlistMiddleware(allowedOrigins, logErr))
  app.use(['/mcp', '/sse', '/messages'], authMiddleware(authToken))
  app.use(['/mcp', '/messages'], express.json({ limit: '4mb' }))

  app.get('/healthz', (_req: ExpressRequest, res: ExpressResponse) => {
    res.json({
      ok: true,
      name: serverInfo.name,
      version: serverInfo.version,
      transports: legacySse
        ? ['streamable-http', 'sse']
        : ['streamable-http'],
    })
  })

  const modernMcpHandler = createMcpHandler(
    () =>
      buildMcpServer({
        docsRoot: options.docsRoot,
        serverInfo,
      }).server,
    { legacy: 'reject' }
  )
  const handleModern = toNodeHandler(modernMcpHandler)

  // ---------- Streamable HTTP ----------
  // Preserve stateful 2025 sessions while serving stateless 2026 requests
  // through the modern handler on the same URL.
  const streamableTransports = new Map<
    string,
    NodeStreamableHTTPServerTransport
  >()
  const sessionLastSeen = new Map<string, number>()
  // Sessions that passed the limit check but have not been registered yet
  let pendingSessions = 0

  const handleStreamable = async (
    req: ExpressRequest,
    res: ExpressResponse
  ) => {
    let isPending = false
    const releasePending = () => {
      if (isPending) {
        isPending = false
        pendingSessions--
      }
    }

    try {
      const sessionId =
        (typeof req.header === 'function'
          ? req.header('mcp-session-id')
          : (req.headers['mcp-session-id'] as string | undefined)) ??
        undefined
      const body = req.body

      let transport = sessionId
        ? streamableTransports.get(sessionId)
        : undefined

      if (sessionId && !transport) {
        // 404 tells the client to start a new session, such as after an idle timeout
        res.status(404).json({
          jsonrpc: '2.0',
          error: { code: -32001, message: 'Session not found' },
          id: null,
        })
        return
      }

      if (!transport) {
        const isInit =
          req.method === 'POST' && body && isInitializeRequest(body)

        if (req.method !== 'POST' || !isInit) {
          res.status(400).json({
            jsonrpc: '2.0',
            error: {
              code: -32000,
              message:
                'Bad Request: no valid session id and not an initialize request.',
            },
            id: null,
          })
          return
        }

        if (streamableTransports.size + pendingSessions >= maxSessions) {
          res.status(503).json({
            jsonrpc: '2.0',
            error: {
              code: -32000,
              message: 'Too many open sessions. Try again later.',
            },
            id: null,
          })
          return
        }

        pendingSessions++
        isPending = true

        const newTransport = new NodeStreamableHTTPServerTransport({
          sessionIdGenerator: () => randomUUID(),
          onsessioninitialized: (sid) => {
            releasePending()
            streamableTransports.set(sid, newTransport)
            sessionLastSeen.set(sid, Date.now())
          },
        })
        newTransport.onclose = () => {
          const sid = newTransport.sessionId
          if (sid) {
            streamableTransports.delete(sid)
            sessionLastSeen.delete(sid)
          }
        }
        transport = newTransport

        const { server } = buildMcpServer({
          docsRoot: options.docsRoot,
          serverInfo,
        })
        await server.connect(transport)
      }

      if (sessionId) {
        sessionLastSeen.set(sessionId, Date.now())
      }

      await transport.handleRequest(req, res, body)

      // A closed session is no longer in the map, so it is not refreshed
      const sid = transport.sessionId
      if (sid && streamableTransports.get(sid) === transport) {
        sessionLastSeen.set(sid, Date.now())
      }
    } catch (e) {
      logErr('[eufemia] streamable error:', e)
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: { code: -32603, message: 'Internal server error' },
          id: null,
        })
      }
    } finally {
      releasePending()
    }
  }

  const handleMcp = async (req: ExpressRequest, res: ExpressResponse) => {
    const request = await toWebRequest(req, req.body)

    if (await isLegacyRequest(request, req.body)) {
      await handleStreamable(req, res)
      return
    }

    await handleModern(req, res, req.body)
  }

  app.post('/mcp', handleMcp)
  app.get('/mcp', handleMcp)
  app.delete('/mcp', handleMcp)

  // ---------- Legacy SSE transport ----------
  // GET /sse opens an SSE stream that delivers an `endpoint` event with the
  // POST URL, including the session id. The client then POSTs JSON-RPC
  // messages to /messages?sessionId=<id>.
  //
  // Both routes need the optional `@modelcontextprotocol/server-legacy`
  // package. Without it they answer 501 and point to Streamable HTTP.
  const sseTransports = new Map<string, SSEServerTransport>()

  const sendLegacySseUnavailable = (res: ExpressResponse) => {
    res.status(501).json({
      jsonrpc: '2.0',
      error: {
        code: -32000,
        message: `Legacy SSE transport is not available: install ${LEGACY_SSE_PACKAGE}, or use Streamable HTTP at /mcp`,
      },
      id: null,
    })
  }

  app.get('/sse', async (req: ExpressRequest, res: ExpressResponse) => {
    if (!legacySse) {
      sendLegacySseUnavailable(res)
      return
    }

    try {
      const transport = new legacySse.SSEServerTransport('/messages', res)
      sseTransports.set(transport.sessionId, transport)

      transport.onclose = () => {
        sseTransports.delete(transport.sessionId)
      }

      const { server } = buildMcpServer({
        docsRoot: options.docsRoot,
        serverInfo,
      })
      await server.connect(transport)

      logErr(`[eufemia] sse connected: ${transport.sessionId}`)

      req.on('close', () => {
        sseTransports.delete(transport.sessionId)
      })
    } catch (e) {
      logErr('[eufemia] sse start error:', e)
      if (!res.headersSent) {
        res.status(500).end('Failed to start SSE')
      }
    }
  })

  app.post(
    '/messages',
    async (req: ExpressRequest, res: ExpressResponse) => {
      if (!legacySse) {
        sendLegacySseUnavailable(res)
        return
      }

      const sessionId = String(
        (req.query as { sessionId?: string } | undefined)?.sessionId ?? ''
      )
      const transport = sessionId
        ? sseTransports.get(sessionId)
        : undefined

      if (!transport) {
        res.status(404).json({
          jsonrpc: '2.0',
          error: { code: -32004, message: 'Unknown sessionId' },
          id: null,
        })
        return
      }

      await transport.handlePostMessage(req, res, req.body)
    }
  )

  app.use(jsonRpcErrorHandler(logErr))

  // ---------- Boot ----------
  const docsRootAbs = path.resolve(
    options.docsRoot ?? process.env.EUFEMIA_DOCS_ROOT ?? './docs'
  )

  // Validate the docs root before we ever bind the HTTP port. A misconfigured
  // docs root (relative path resolved from the wrong cwd, missing build, etc.)
  // used to silently return empty results for every tool call. Failing fast
  // here makes the misconfiguration impossible to miss.
  await validateDocsRoot(docsRootAbs)

  const httpServer: http.Server = await new Promise((resolve, reject) => {
    const s = app.listen(port, host, () => resolve(s))
    s.on('error', reject)
  })

  const closeIdleSessions = setInterval(
    () => {
      const idleSince = Date.now() - sessionIdleTimeout
      streamableTransports.forEach((transport, sid) => {
        if ((sessionLastSeen.get(sid) ?? 0) <= idleSince) {
          streamableTransports.delete(sid)
          sessionLastSeen.delete(sid)
          void transport.close().catch(() => undefined)
        }
      })
    },
    Math.min(sessionIdleTimeout, 60_000)
  )
  closeIdleSessions.unref()

  const addr = httpServer.address()
  const boundPort =
    typeof addr === 'object' && addr ? addr.port : Number(port)
  const url = `http://${host}:${boundPort}`

  logErr(
    legacySse
      ? `[eufemia] http listening on ${url} (streamable: /mcp, sse: /sse, post: /messages)`
      : `[eufemia] http listening on ${url} (streamable: /mcp; legacy SSE is off, install ${LEGACY_SSE_PACKAGE} to serve /sse)`
  )
  logErr(`[eufemia] docsRoot: ${docsRootAbs}`)

  if (!isLoopbackHost(host) && !authToken) {
    logErr(
      `[eufemia] bound to ${host} without MCP_AUTH_TOKEN — set a token, or bind HOST to 127.0.0.1`
    )
  }

  return {
    url,
    port: boundPort,
    host,
    docsRoot: docsRootAbs,
    close: () =>
      new Promise<void>((resolve, reject) => {
        clearInterval(closeIdleSessions)
        streamableTransports.forEach((t) => {
          void t.close().catch(() => undefined)
        })
        sseTransports.forEach((t) => {
          void t.close().catch(() => undefined)
        })
        streamableTransports.clear()
        sessionLastSeen.clear()
        sseTransports.clear()
        void modernMcpHandler.close().finally(() => {
          httpServer.close((err) => (err ? reject(err) : resolve()))
        })
      }),
  }
}

const shouldRun = (() => {
  const entryPath = process.argv[1] ? path.resolve(process.argv[1]) : ''
  const entryName = entryPath ? path.basename(entryPath) : ''
  const allowed = new Set([
    'mcp-http-server.js',
    'mcp-http-server.mjs',
    'mcp-http-server.cjs',
    'mcp-http-server.ts',
    'mcp-http-server.mts',
  ])
  return entryName ? allowed.has(entryName) : false
})()

if (shouldRun) {
  startHttpServer().catch((e) => {
    // eslint-disable-next-line no-console -- fatal CLI diagnostics
    console.error('[eufemia] fatal:', e)
    process.exit(1)
  })
}
