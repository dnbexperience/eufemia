import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
  vi,
} from 'vitest'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { captureUsage } from '../usage-capture.js'

vi.mock('../usage-capture.js', () => ({ captureUsage: vi.fn() }))

async function createTempDocs(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'mcp-handler-test-'))
  await fs.writeFile(
    path.join(dir, 'llm.md'),
    '# Eufemia LLM Guide\nUse these tools to explore docs.'
  )
  return dir
}

const toolsListRequest = {
  jsonrpc: '2.0',
  id: 1,
  method: 'tools/list',
  params: {},
}

describe('lambda-handler health check', () => {
  let docsRoot: string

  beforeAll(async () => {
    docsRoot = await createTempDocs()
    // server.js (imported transitively by the handler) resolves the docs root
    // at module load; point it at the temp docs so the import succeeds.
    process.env.EUFEMIA_DOCS_ROOT = docsRoot
    process.env.EDGE_AUTH_SECRET = 'test-health-secret'
  })

  afterAll(async () => {
    delete process.env.EUFEMIA_DOCS_ROOT
    delete process.env.EDGE_AUTH_SECRET
    await fs.rm(docsRoot, { recursive: true, force: true })
  })

  it('answers GET /healthz with 200 without using the MCP transport', async () => {
    const { handler } = await import('../transports/lambda-handler.js')

    const event = {
      rawPath: '/healthz',
      requestContext: { http: { method: 'GET' } },
      headers: { 'x-edge-auth': 'test-health-secret' },
    } as unknown as Parameters<typeof handler>[0]

    const result = await handler(event)

    expect(typeof result).toBe('object')
    const response = result as {
      statusCode: number
      body: string
    }
    expect(response.statusCode).toBe(200)
    expect(JSON.parse(response.body)).toEqual({ status: 'ok' })
  })
})

describe('lambda-handler protocol versions', () => {
  const secret = 'test-protocol-secret'
  let docsRoot: string

  beforeAll(async () => {
    docsRoot = await createTempDocs()
    process.env.EUFEMIA_DOCS_ROOT = docsRoot
    process.env.EDGE_AUTH_SECRET = secret
  })

  beforeEach(() => {
    vi.mocked(captureUsage).mockClear()
  })

  afterAll(async () => {
    delete process.env.EUFEMIA_DOCS_ROOT
    delete process.env.EDGE_AUTH_SECRET
    await fs.rm(docsRoot, { recursive: true, force: true })
  })

  async function postMcp(
    body: unknown,
    headers: Record<string, string> = {}
  ) {
    const { handler } = await import('../transports/lambda-handler.js')

    return (await handler({
      rawPath: '/mcp',
      requestContext: {
        domainName: 'example.test',
        http: { method: 'POST' },
      },
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'x-edge-auth': secret,
        ...headers,
      },
      body: JSON.stringify(body),
    } as unknown as Parameters<typeof handler>[0])) as {
      statusCode: number
      body: string
    }
  }

  function postModern(
    id: number,
    method: string,
    params = {},
    headers: Record<string, string> = {}
  ) {
    return postMcp(
      {
        jsonrpc: '2.0',
        id,
        method,
        params: {
          ...params,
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
        'mcp-method': method,
        ...headers,
      }
    )
  }

  it('serves MCP 2025 and 2026 from /mcp', async () => {
    const legacy = await postMcp({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-11-25',
        capabilities: {},
        clientInfo: { name: 'legacy-test', version: '1.0.0' },
      },
    })

    expect(legacy.statusCode).toBe(200)
    expect(JSON.parse(legacy.body).result.protocolVersion).toBe(
      '2025-11-25'
    )

    const modern = await postModern(2, 'server/discover')

    expect(modern.statusCode).toBe(200)
    expect(JSON.parse(modern.body).result.supportedVersions).toContain(
      '2026-07-28'
    )

    const tools = await postModern(3, 'tools/list')

    expect(tools.statusCode).toBe(200)
    expect(
      JSON.parse(tools.body).result.tools.map(
        (tool: { name: string }) => tool.name
      )
    ).toContain('docs_entry')
  })

  it('serves repeated 2025 requests statelessly, echoing each request id', async () => {
    const first = await postMcp({ ...toolsListRequest, id: 41 })
    const second = await postMcp({ ...toolsListRequest, id: 42 })
    const toolNames = (response: { body: string }) =>
      JSON.parse(response.body).result.tools.map(
        (tool: { name: string }) => tool.name
      )

    expect(first.statusCode).toBe(200)
    expect(second.statusCode).toBe(200)
    expect(JSON.parse(first.body).id).toBe(41)
    expect(JSON.parse(second.body).id).toBe(42)
    expect(toolNames(first)).toEqual(
      expect.arrayContaining([
        'docs_entry',
        'review_rules',
        'component_props',
      ])
    )
    expect(toolNames(second)).toEqual(toolNames(first))
  })

  it('ends a subscriptions/listen stream at once', async () => {
    const listen = await postModern(4, 'subscriptions/listen', {
      notifications: {
        toolsListChanged: true,
        promptsListChanged: true,
        resourcesListChanged: true,
      },
    })

    expect(listen.statusCode).toBe(200)
    expect(listen.body).toContain(
      'notifications/subscriptions/acknowledged'
    )
    expect(listen.body).toContain('"resultType":"complete"')
  }, 2000)

  const docsEntryCall = {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name: 'docs_entry', arguments: {} },
  }

  const capturedTools = () =>
    vi
      .mocked(captureUsage)
      .mock.calls.flatMap(([toolCalls]) =>
        toolCalls.map(({ name }) => name)
      )

  it('captures usage for a tool that ran', async () => {
    const result = await postMcp(docsEntryCall)

    expect(result.statusCode).toBe(200)
    expect(capturedTools()).toEqual(['docs_entry'])
  })

  it('captures usage for every tool that ran in a batch', async () => {
    const result = await postMcp([
      docsEntryCall,
      { ...docsEntryCall, id: 2 },
    ])

    expect(result.statusCode).toBe(200)
    expect(capturedTools()).toEqual(['docs_entry', 'docs_entry'])
  })

  it('captures usage for a tool that ran on MCP 2026', async () => {
    const result = await postModern(
      5,
      'tools/call',
      { name: 'docs_entry', arguments: {} },
      { 'mcp-name': 'docs_entry' }
    )

    expect(result.statusCode).toBe(200)
    expect(capturedTools()).toEqual(['docs_entry'])
  })

  it('captures no usage when the MCP transport rejects the request', async () => {
    const result = await postMcp(docsEntryCall, { accept: 'text/plain' })

    expect(result.statusCode).toBeGreaterThanOrEqual(400)
    expect(capturedTools()).toEqual([])
  })

  it('captures no usage for a tool call without an id', async () => {
    const { id: _id, ...notification } = docsEntryCall
    const result = await postMcp(notification)

    expect(result.statusCode).toBe(202)
    expect(capturedTools()).toEqual([])
  })

  it('captures no usage when the tool arguments fail validation', async () => {
    const result = await postMcp({
      ...docsEntryCall,
      params: { name: 'component_doc', arguments: { name: 123 } },
    })

    expect(result.statusCode).toBe(200)
    expect(result.body).toContain('Input validation error')
    expect(capturedTools()).toEqual([])
  })
})

describe('lambda-handler error handling', () => {
  const secret = 'test-error-secret'
  let docsRoot: string

  beforeAll(async () => {
    docsRoot = await createTempDocs()
    process.env.EUFEMIA_DOCS_ROOT = docsRoot
    process.env.EDGE_AUTH_SECRET = secret
  })

  afterAll(async () => {
    delete process.env.EUFEMIA_DOCS_ROOT
    delete process.env.EDGE_AUTH_SECRET
    await fs.rm(docsRoot, { recursive: true, force: true })
  })

  it('returns a 500 JSON-RPC error when request processing throws', async () => {
    const { handler } = await import('../transports/lambda-handler.js')

    // An event with valid auth but a rawPath that makes the URL constructor
    // inside toWebRequest throw, exercising the 500 fallback.
    const event = {
      rawPath: '//[invalid',
      requestContext: {
        domainName: '',
        requestId: 'test-request-id',
        http: { method: 'POST' },
      },
      headers: { 'x-edge-auth': secret },
      body: '{',
    } as unknown as Parameters<typeof handler>[0]

    const errorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {})

    try {
      const result = await handler(event)
      const response = result as {
        statusCode: number
        body: string
      }

      expect(response.statusCode).toBe(500)
      expect(JSON.parse(response.body).error.code).toBe(-32603)
      expect(errorSpy).toHaveBeenCalledExactlyOnceWith(
        'MCP handler error',
        { requestId: 'test-request-id', error: 'TypeError' }
      )
    } finally {
      errorSpy.mockRestore()
    }
  })
})

describe('lambda-handler origin auth (X-Edge-Auth)', () => {
  const secret = 'edge-shared-secret'
  let docsRoot: string

  beforeAll(async () => {
    docsRoot = await createTempDocs()
    process.env.EUFEMIA_DOCS_ROOT = docsRoot
  })

  afterAll(async () => {
    delete process.env.EUFEMIA_DOCS_ROOT
    delete process.env.EDGE_AUTH_SECRET
    await fs.rm(docsRoot, { recursive: true, force: true })
  })

  function mcpEvent(headers: Record<string, string>): unknown {
    return {
      rawPath: '/mcp',
      requestContext: {
        domainName: 'example.test',
        http: { method: 'POST' },
      },
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        ...headers,
      },
      body: JSON.stringify(toolsListRequest),
    }
  }

  it.each([
    ['missing', {}],
    ['wrong', { 'x-edge-auth': 'wrong-secret' }],
  ])(
    'rejects with 403 when the secret is set and the header is %s',
    async (_label, headers: Record<string, string>) => {
      process.env.EDGE_AUTH_SECRET = secret
      const { handler } = await import('../transports/lambda-handler.js')

      const result = (await handler(
        mcpEvent(headers) as Parameters<typeof handler>[0]
      )) as { statusCode: number; body: string }

      expect(result.statusCode).toBe(403)
      expect(JSON.parse(result.body).error.message).toBe('Forbidden')
    }
  )

  it('lets the request through when the header matches', async () => {
    process.env.EDGE_AUTH_SECRET = secret
    const { handler } = await import('../transports/lambda-handler.js')

    const result = (await handler(
      mcpEvent({ 'x-edge-auth': secret }) as Parameters<typeof handler>[0]
    )) as { statusCode: number }

    expect(result.statusCode).toBe(200)
  })

  it('rejects with 403 when the secret is unset (fail-closed)', async () => {
    delete process.env.EDGE_AUTH_SECRET
    const { handler } = await import('../transports/lambda-handler.js')

    // Capture the misconfiguration log, so it is asserted, not printed.
    const errorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {})

    try {
      const result = (await handler(
        mcpEvent({}) as Parameters<typeof handler>[0]
      )) as { statusCode: number }

      expect(result.statusCode).toBe(403)
      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('EDGE_AUTH_SECRET is not set')
      )
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('requires the edge header for /healthz when the secret is set', async () => {
    process.env.EDGE_AUTH_SECRET = secret
    const { handler } = await import('../transports/lambda-handler.js')

    const missing = (await handler({
      rawPath: '/healthz',
      requestContext: { http: { method: 'GET' } },
      headers: {},
    } as unknown as Parameters<typeof handler>[0])) as {
      statusCode: number
    }
    expect(missing.statusCode).toBe(403)

    const withHeader = (await handler({
      rawPath: '/healthz',
      requestContext: { http: { method: 'GET' } },
      headers: { 'x-edge-auth': secret },
    } as unknown as Parameters<typeof handler>[0])) as {
      statusCode: number
    }
    expect(withHeader.statusCode).toBe(200)
  })
})
