// @vitest-environment node

/**
 * Tests for the Eufemia MCP HTTP server (SSE + Streamable HTTP transports).
 *
 * The server is started on an ephemeral port so it does not interfere with
 * any locally-running MCP server.
 */

import fs from 'fs'
import http from 'http'
import os from 'os'
import path from 'path'

import { McpServer } from '@modelcontextprotocol/server'

import {
  startHttpServer,
  type RunningHttpServer,
} from '../mcp-http-server'

type DocsFixture = {
  docsRoot: string
  cleanup: () => void
}

function createDocsFixture(): DocsFixture {
  const docsRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'eufemia-mcp-http-')
  )

  fs.writeFileSync(
    path.join(docsRoot, 'llm.md'),
    '# Eufemia Docs\n\nWelcome.\n'
  )

  return {
    docsRoot,
    cleanup: () => {
      fs.rmSync(docsRoot, { recursive: true, force: true })
    },
  }
}

async function postJson(
  url: string,
  body: unknown,
  extraHeaders: Record<string, string> = {}
) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  })
  return res
}

async function readSseEvent(res: Response): Promise<{
  event?: string
  data?: string
}> {
  if (!res.body) {
    return {}
  }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) {
      break
    }
    buffer += decoder.decode(value, { stream: true })

    const idx = buffer.indexOf('\n\n')
    if (idx >= 0) {
      const block = buffer.slice(0, idx)
      reader.releaseLock()
      try {
        await res.body.cancel()
      } catch {
        // ignore
      }

      const out: { event?: string; data?: string } = {}
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) {
          out.event = line.slice('event:'.length).trim()
        } else if (line.startsWith('data:')) {
          out.data = (out.data ?? '') + line.slice('data:'.length).trim()
        }
      }
      return out
    }
  }
  return {}
}

describe('mcp-http-server', () => {
  let docsRoot: string
  let cleanup: () => void
  let server: RunningHttpServer

  beforeAll(async () => {
    const fixture = createDocsFixture()
    docsRoot = fixture.docsRoot
    cleanup = fixture.cleanup

    server = await startHttpServer({
      docsRoot,
      port: 0,
      host: '127.0.0.1',
      silent: true,
    })
  }, 15000)

  afterAll(async () => {
    await server.close()
    cleanup()
  })

  it('serves /healthz', async () => {
    const res = await fetch(`${server.url}/healthz`)
    expect(res.status).toBe(200)
    const json = (await res.json()) as Record<string, unknown>
    expect(json.ok).toBe(true)
    expect(json.name).toBe('eufemia')
    expect(json.transports).toEqual(['streamable-http', 'sse'])
  })

  it('serves the 2026 protocol from the same /mcp URL', async () => {
    const response = await postJson(
      `${server.url}/mcp`,
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'server/discover',
        params: {
          _meta: {
            'io.modelcontextprotocol/protocolVersion': '2026-07-28',
            'io.modelcontextprotocol/clientInfo': {
              name: 'modern-test',
              version: '1.0.0',
            },
            'io.modelcontextprotocol/clientCapabilities': {},
          },
        },
      },
      {
        'mcp-protocol-version': '2026-07-28',
        'mcp-method': 'server/discover',
      }
    )

    expect(response.status).toBe(200)
    const discovery = (await response.json()).result
    expect(discovery.instructions).toContain('DNB UX')
    expect(discovery.instructions).toContain('usageGuidance')
    expect(discovery.supportedVersions).toContain('2026-07-28')

    const toolsResponse = await postJson(
      `${server.url}/mcp`,
      {
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/list',
        params: {
          _meta: {
            'io.modelcontextprotocol/protocolVersion': '2026-07-28',
            'io.modelcontextprotocol/clientInfo': {
              name: 'modern-test',
              version: '1.0.0',
            },
            'io.modelcontextprotocol/clientCapabilities': {},
          },
        },
      },
      {
        'mcp-protocol-version': '2026-07-28',
        'mcp-method': 'tools/list',
      }
    )

    expect(toolsResponse.status).toBe(200)
    expect(
      (await toolsResponse.json()).result.tools.map(
        (tool: { name: string }) => tool.name
      )
    ).toContain('docs_entry')
  })

  it.each(['/mcp', '/messages?sessionId=unknown'])(
    'answers invalid JSON sent to %s with a JSON-RPC parse error',
    async (route) => {
      const res = await fetch(`${server.url}${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{not json',
      })
      const text = await res.text()

      expect(res.status).toBe(400)
      expect(res.headers.get('content-type')).toContain('application/json')
      expect(JSON.parse(text)).toEqual({
        jsonrpc: '2.0',
        error: { code: -32700, message: 'Parse error' },
        id: null,
      })
    }
  )

  it('answers a body over the size limit with a JSON-RPC error', async () => {
    const res = await fetch(`${server.url}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: 'x'.repeat(4 * 1024 * 1024) }),
    })
    const text = await res.text()

    expect(res.status).toBe(413)
    expect(res.headers.get('content-type')).toContain('application/json')
    expect(JSON.parse(text)).toEqual({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'request entity too large' },
      id: null,
    })
  })

  it('keeps the status of a client error that is not exposed', async () => {
    const res = await fetch(`${server.url}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'x'.repeat(4 * 1024 * 1024 + 1),
    })

    expect(res.status).toBe(413)
    expect(await res.json()).toEqual({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Payload Too Large' },
      id: null,
    })
  })

  it('answers an unexpected error with a JSON-RPC error without details', async () => {
    const { status, contentType, text } = await new Promise<{
      status?: number
      contentType?: string
      text: string
    }>((resolve, reject) => {
      const { port } = new URL(server.url)
      const req = http.request(
        {
          host: '127.0.0.1',
          port,
          path: '/mcp',
          method: 'POST',
          headers: { Host: 'a b', 'Content-Type': 'application/json' },
        },
        (res) => {
          let data = ''
          res.on('data', (chunk) => (data += chunk))
          res.on('end', () =>
            resolve({
              status: res.statusCode,
              contentType: res.headers['content-type'],
              text: data,
            })
          )
        }
      )
      req.on('error', reject)
      req.end('{}')
    })

    expect(status).toBe(500)
    expect(contentType).toContain('application/json')
    expect(JSON.parse(text)).toEqual({
      jsonrpc: '2.0',
      error: { code: -32603, message: 'Internal server error' },
      id: null,
    })
  })

  describe('streamable HTTP transport', () => {
    it('rejects non-initialize requests without a session id', async () => {
      const res = await postJson(`${server.url}/mcp`, {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/list',
      })
      expect(res.status).toBe(400)
      const json = (await res.json()) as { error?: { code?: number } }
      expect(json.error?.code).toBe(-32000)
    })

    it('returns serverInfo on initialize and exposes tools', async () => {
      const initRes = await postJson(`${server.url}/mcp`, {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-11-25',
          capabilities: {},
          clientInfo: { name: 'eufemia-test', version: '0.0.0' },
        },
      })
      expect(initRes.status).toBe(200)
      const sessionId = initRes.headers.get('mcp-session-id')
      expect(sessionId).toBeTruthy()

      const initEvent = await readSseEvent(initRes)
      expect(initEvent.event).toBe('message')
      const initJson = JSON.parse(initEvent.data ?? '{}') as {
        result?: { serverInfo?: { name?: string }; instructions?: string }
      }
      expect(initJson.result?.serverInfo?.name).toBe('eufemia')
      expect(initJson.result?.instructions).toContain('DNB UX')
      expect(initJson.result?.instructions).toContain('usageGuidance')

      const listRes = await postJson(
        `${server.url}/mcp`,
        {
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/list',
        },
        { 'mcp-session-id': sessionId as string }
      )
      expect(listRes.status).toBe(200)

      const listEvent = await readSseEvent(listRes)
      const listJson = JSON.parse(listEvent.data ?? '{}') as {
        result?: {
          tools?: Array<{
            name: string
            title?: string
            description?: string
          }>
        }
      }
      const tools = listJson.result?.tools ?? []
      const toolNames = tools.map((tool) => tool.name)
      for (const name of ['component_props', 'component_api']) {
        expect(
          tools.find((tool) => tool.name === name)?.description
        ).toContain('usageGuidance')
      }
      expect(toolNames).toEqual(
        expect.arrayContaining([
          'docs_entry',
          'docs_meta',
          'review_rules',
          'docs_index',
          'docs_list',
          'docs_read',
          'docs_search',
          'component_find',
          'component_doc',
          'component_api',
          'component_props',
        ])
      )

      expect(
        tools.find(({ name }) => name === 'docs_entry')
      ).toMatchObject({
        title: 'Full docs entry index',
        description: expect.stringContaining('large exhaustive payload'),
      })
      expect(
        tools.find(({ name }) => name === 'docs_search')?.description
      ).not.toContain('docs entry')
    })
  })

  describe('legacy SSE transport', () => {
    it('emits an endpoint event with the POST URL', async () => {
      const res = await fetch(`${server.url}/sse`, {
        headers: { Accept: 'text/event-stream' },
      })
      expect(res.status).toBe(200)
      expect(res.headers.get('content-type')).toContain(
        'text/event-stream'
      )

      const event = await readSseEvent(res)
      expect(event.event).toBe('endpoint')
      expect(event.data).toMatch(/^\/messages\?sessionId=/)
    })

    it('returns 404 when posting to /messages with an unknown sessionId', async () => {
      const res = await postJson(
        `${server.url}/messages?sessionId=does-not-exist`,
        {
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/list',
        }
      )
      expect(res.status).toBe(404)
      const json = (await res.json()) as { error?: { code?: number } }
      expect(json.error?.code).toBe(-32004)
    })
  })
})

describe('mcp-http-server docs root validation', () => {
  it('refuses to start when the docs root does not exist', async () => {
    const missing = path.join(
      os.tmpdir(),
      `eufemia-mcp-missing-${Date.now()}-${Math.random().toString(36).slice(2)}`
    )

    await expect(
      startHttpServer({
        docsRoot: missing,
        port: 0,
        host: '127.0.0.1',
        silent: true,
      })
    ).rejects.toThrow(/does not exist/)
  })

  it('refuses to start when the docs root is empty (no llm.md, no markdown)', async () => {
    const emptyDir = fs.mkdtempSync(
      path.join(os.tmpdir(), 'eufemia-mcp-empty-')
    )

    try {
      await expect(
        startHttpServer({
          docsRoot: emptyDir,
          port: 0,
          host: '127.0.0.1',
          silent: true,
        })
      ).rejects.toThrow(/empty or unbuilt/)
    } finally {
      fs.rmSync(emptyDir, { recursive: true, force: true })
    }
  })
})

describe('mcp-http-server with auth token', () => {
  let docsRoot: string
  let cleanup: () => void
  let server: RunningHttpServer

  beforeAll(async () => {
    const fixture = createDocsFixture()
    docsRoot = fixture.docsRoot
    cleanup = fixture.cleanup

    server = await startHttpServer({
      docsRoot,
      port: 0,
      host: '127.0.0.1',
      authToken: 'secret-token',
      silent: true,
    })
  }, 15000)

  afterAll(async () => {
    await server.close()
    cleanup()
  })

  it('rejects unauthenticated requests to /mcp', async () => {
    const res = await postJson(`${server.url}/mcp`, {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'test', version: '0.0.0' },
      },
    })
    expect(res.status).toBe(401)
  })

  it.each(['/mcp', '/messages'])(
    'rejects an unauthenticated %s request before reading its body',
    async (route) => {
      const res = await fetch(`${server.url}${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{not json',
      })
      expect(res.status).toBe(401)
    }
  )

  it('rejects an unauthenticated /sse request', async () => {
    const res = await fetch(`${server.url}/sse`)
    expect(res.status).toBe(401)
  })

  it('keeps /healthz open without a token', async () => {
    const res = await fetch(`${server.url}/healthz`)
    expect(res.status).toBe(200)
  })

  it('does not parse request bodies outside the protected routes', async () => {
    const res = await fetch(`${server.url}/unknown`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not json',
    })
    expect(res.status).toBe(404)
  })

  it('accepts requests with the correct bearer token', async () => {
    const res = await postJson(
      `${server.url}/mcp`,
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2024-11-05',
          capabilities: {},
          clientInfo: { name: 'test', version: '0.0.0' },
        },
      },
      { Authorization: 'Bearer secret-token' }
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('mcp-session-id')).toBeTruthy()
  })
})

describe('mcp-http-server origin validation', () => {
  let cleanup: () => void
  let server: RunningHttpServer

  beforeAll(async () => {
    const fixture = createDocsFixture()
    cleanup = fixture.cleanup

    server = await startHttpServer({
      docsRoot: fixture.docsRoot,
      port: 0,
      host: '127.0.0.1',
      silent: true,
    })
  }, 15000)

  afterAll(async () => {
    await server.close()
    cleanup()
  })

  it('allows requests without an Origin header', async () => {
    const res = await fetch(`${server.url}/healthz`)
    expect(res.status).toBe(200)
  })

  it('allows a loopback Origin', async () => {
    const res = await fetch(`${server.url}/healthz`, {
      headers: { Origin: 'http://localhost:3000' },
    })
    expect(res.status).toBe(200)
  })

  it('rejects a cross-site Origin', async () => {
    const res = await fetch(`${server.url}/healthz`, {
      headers: { Origin: 'https://attacker.example' },
    })
    expect(res.status).toBe(403)

    const json = (await res.json()) as {
      error?: { code?: number; message?: string }
    }
    expect(json.error?.message).toBe('Origin not allowed')
  })

  it('rejects a cross-site Origin on /mcp', async () => {
    const res = await postJson(
      `${server.url}/mcp`,
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2024-11-05',
          capabilities: {},
          clientInfo: { name: 'test', version: '0.0.0' },
        },
      },
      { Origin: 'https://attacker.example' }
    )
    expect(res.status).toBe(403)
  })

  it('rejects a cross-site Origin before parsing the body', async () => {
    const res = await fetch(`${server.url}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://attacker.example',
      },
      body: '{ not json',
    })

    // A 400 would mean the body parser ran first.
    expect(res.status).toBe(403)
  })
})

describe('mcp-http-server with an explicit origin allowlist', () => {
  let cleanup: () => void
  let server: RunningHttpServer

  beforeAll(async () => {
    const fixture = createDocsFixture()
    cleanup = fixture.cleanup

    server = await startHttpServer({
      docsRoot: fixture.docsRoot,
      port: 0,
      host: '127.0.0.1',
      allowedOrigins: ['https://eufemia.dnb.no'],
      silent: true,
    })
  }, 15000)

  afterAll(async () => {
    await server.close()
    cleanup()
  })

  it('allows an allowlisted Origin', async () => {
    const res = await fetch(`${server.url}/healthz`, {
      headers: { Origin: 'https://eufemia.dnb.no' },
    })
    expect(res.status).toBe(200)
  })

  it('rejects an Origin outside the allowlist', async () => {
    const res = await fetch(`${server.url}/healthz`, {
      headers: { Origin: 'http://localhost:3000' },
    })
    expect(res.status).toBe(403)
  })
})

describe('mcp-http-server origin allowlist normalization', () => {
  let cleanup: () => void
  let server: RunningHttpServer

  beforeAll(async () => {
    const fixture = createDocsFixture()
    cleanup = fixture.cleanup

    server = await startHttpServer({
      docsRoot: fixture.docsRoot,
      port: 0,
      host: '127.0.0.1',
      // A trailing slash, a default port and mixed case all describe the
      // same origin a browser sends.
      allowedOrigins: [
        'https://eufemia.dnb.no/',
        'HTTPS://Docs.DNB.no:443',
        'not-an-origin',
      ],
      silent: true,
    })
  }, 15000)

  afterAll(async () => {
    await server.close()
    cleanup()
  })

  it('matches an entry written with a trailing slash', async () => {
    const res = await fetch(`${server.url}/healthz`, {
      headers: { Origin: 'https://eufemia.dnb.no' },
    })
    expect(res.status).toBe(200)
  })

  it('matches an entry written with a default port and mixed case', async () => {
    const res = await fetch(`${server.url}/healthz`, {
      headers: { Origin: 'https://docs.dnb.no' },
    })
    expect(res.status).toBe(200)
  })

  it('still rejects an origin that is not allowlisted', async () => {
    const res = await fetch(`${server.url}/healthz`, {
      headers: { Origin: 'https://attacker.example' },
    })
    expect(res.status).toBe(403)
  })

  it('reports an allowlist entry that is not an origin', async () => {
    const log = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)
    const fixture = createDocsFixture()

    const running = await startHttpServer({
      docsRoot: fixture.docsRoot,
      port: 0,
      host: '127.0.0.1',
      allowedOrigins: ['https://eufemia.dnb.no', 'not-an-origin'],
    })

    try {
      expect(log).toHaveBeenCalledWith(
        expect.stringContaining(
          'skipping MCP_ALLOWED_ORIGINS entries that are not an origin: not-an-origin'
        )
      )
    } finally {
      await running.close()
      fixture.cleanup()
      log.mockRestore()
    }
  }, 15000)
})

describe('mcp-http-server with a Host allowlist', () => {
  let fixture: DocsFixture
  let server: RunningHttpServer

  // fetch() does not let a request set its own Host header
  const statusForHost = (hostHeader: string) =>
    new Promise<number>((resolve, reject) => {
      http
        .get(
          {
            host: '127.0.0.1',
            port: server.port,
            path: '/healthz',
            headers: { Host: hostHeader },
          },
          (res) => {
            res.resume()
            resolve(res.statusCode)
          }
        )
        .on('error', reject)
    })

  beforeAll(async () => {
    fixture = createDocsFixture()
    server = await startHttpServer({
      docsRoot: fixture.docsRoot,
      port: 0,
      host: '127.0.0.1',
      silent: true,
      allowedHosts: [
        'eufemia-mcp.dnb.no',
        'localhost',
        '::1',
        '[fe80::1]',
        '[::2',
        'portal.dnb.no:8000',
        '[::3]:8787',
      ],
    })
  })

  afterAll(async () => {
    await server.close()
    fixture.cleanup()
  })

  it.each([
    'eufemia-mcp.dnb.no',
    'eufemia-mcp.dnb.no:443',
    'EUFEMIA-MCP.DNB.NO',
    'localhost:8787',
    '[::1]:8787',
    '[::1]',
    '[FE80::1]:8787',
    'portal.dnb.no:8000',
    '[::3]:8787',
  ])('allows the Host %s', async (hostHeader) => {
    expect(await statusForHost(hostHeader)).toBe(200)
  })

  it.each([
    'example.org',
    'eufemia-mcp.dnb.no.example.org',
    'example.org@eufemia-mcp.dnb.no',
    '[::2]:8787',
    '[::1',
    '[',
    '[::1]x',
    '[::1]:',
    '[::1]:123456',
    '[::1]:8787x',
    '[::1][::2]',
    'portal.dnb.no',
    'portal.dnb.no:8001',
    '[::3]',
    '[::3]:8788',
  ])('rejects the Host %s', async (hostHeader) => {
    expect(await statusForHost(hostHeader)).toBe(403)
  })
})

describe('mcp-http-server default bind host', () => {
  it('binds to loopback by default', async () => {
    const fixture = createDocsFixture()
    const server = await startHttpServer({
      docsRoot: fixture.docsRoot,
      port: 0,
      silent: true,
    })

    try {
      expect(server.host).toBe('127.0.0.1')
    } finally {
      await server.close()
      fixture.cleanup()
    }
  }, 15000)
})

describe('mcp-http-server session limits', () => {
  let fixture: DocsFixture
  let server: RunningHttpServer

  const initialize = (url: string) =>
    postJson(`${url}/mcp`, {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-11-25',
        capabilities: {},
        clientInfo: { name: 'eufemia-test', version: '0.0.0' },
      },
    })

  const listTools = (url: string, sessionId: string) =>
    postJson(
      `${url}/mcp`,
      { jsonrpc: '2.0', id: 2, method: 'tools/list' },
      { 'mcp-session-id': sessionId }
    )

  beforeEach(async () => {
    fixture = createDocsFixture()
    server = await startHttpServer({
      docsRoot: fixture.docsRoot,
      port: 0,
      host: '127.0.0.1',
      silent: true,
      sessionIdleTimeout: 200,
      maxSessions: 2,
    })
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await server.close()
    fixture.cleanup()
  })

  it('answers 404 for an unknown session id, so the client starts a new session', async () => {
    const res = await listTools(server.url, 'unknown-session')

    expect(res.status).toBe(404)
  })

  it('closes a session after it has been idle', async () => {
    const initRes = await initialize(server.url)
    const sessionId = initRes.headers.get('mcp-session-id')
    await readSseEvent(initRes)

    const activeRes = await listTools(server.url, sessionId)
    expect(activeRes.status).toBe(200)
    await readSseEvent(activeRes)

    await new Promise((resolve) => setTimeout(resolve, 600))

    expect((await listTools(server.url, sessionId)).status).toBe(404)
  })

  it('refuses a new session when the maximum is open', async () => {
    for (let i = 0; i < 2; i++) {
      const res = await initialize(server.url)
      expect(res.status).toBe(200)
      await readSseEvent(res)
    }

    const res = await initialize(server.url)

    expect(res.status).toBe(503)
  })

  it('frees the slot when the client deletes its session', async () => {
    const sessionIds: string[] = []
    for (let i = 0; i < 2; i++) {
      const res = await initialize(server.url)
      sessionIds.push(res.headers.get('mcp-session-id'))
      await readSseEvent(res)
    }

    const deleteRes = await fetch(`${server.url}/mcp`, {
      method: 'DELETE',
      headers: { 'mcp-session-id': sessionIds[0] },
    })
    expect(deleteRes.status).toBe(200)

    const res = await initialize(server.url)

    expect(res.status).toBe(200)
  })

  it('frees the slot when an idle session with an open stream is closed', async () => {
    const initRes = await initialize(server.url)
    const sessionId = initRes.headers.get('mcp-session-id')
    await readSseEvent(initRes)

    const streamRes = await fetch(`${server.url}/mcp`, {
      headers: {
        Accept: 'text/event-stream',
        'mcp-session-id': sessionId,
      },
    })
    expect(streamRes.status).toBe(200)

    // The stream ends when the idle sweep closes the session
    await streamRes.text()
    await new Promise((resolve) => setTimeout(resolve, 20))

    for (let i = 0; i < 2; i++) {
      const res = await initialize(server.url)
      expect(res.status).toBe(200)
      await readSseEvent(res)
    }
  })

  it('refuses new sessions beyond the maximum when they initialize at once', async () => {
    // Slow down the session setup so the requests overlap
    const connect = McpServer.prototype.connect
    vi.spyOn(McpServer.prototype, 'connect').mockImplementation(
      async function (this: McpServer, transport) {
        await new Promise((resolve) => setTimeout(resolve, 50))
        return connect.call(this, transport)
      }
    )

    const responses = await Promise.all(
      Array.from({ length: 4 }, () => initialize(server.url))
    )
    await Promise.all(
      responses.map((res) => res.body?.cancel().catch(() => undefined))
    )

    const statuses = responses.map((res) => res.status)
    expect(statuses.filter((status) => status === 200)).toHaveLength(2)
    expect(statuses.filter((status) => status === 503)).toHaveLength(2)
  })
})
