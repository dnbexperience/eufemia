import { afterEach, beforeEach, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  check: vi.fn(),
  search: vi.fn(),
  secret: vi.fn(),
  publish: vi.fn(),
}))
vi.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: class {
    send = mocks.save
  },
  GetItemCommand: class {
    constructor(public input: unknown) {}
  },
  PutItemCommand: class {
    constructor(public input: unknown) {}
  },
}))
vi.mock('../src/check-portal-search.ts', () => ({
  checkPortalSearch: mocks.search,
}))
vi.mock('../../assets/check-cdn.ts', () => ({ checkCdn: mocks.check }))
vi.mock('../../eufemia-server/src/check-http.ts', () => ({
  checkHttpMcp: mocks.check,
}))
vi.mock('../../analytics/src/monitor/check-analytics.ts', () => ({
  checkAnalytics: mocks.check,
}))
vi.mock('../src/check-scheduled-workflows.ts', () => ({
  checkScheduledWorkflows: mocks.check,
}))
vi.mock('../src/secrets.ts', () => ({ readSecret: mocks.secret }))
vi.mock('../src/publish-observation.ts', () => ({
  publishObservation: mocks.publish,
}))
import { handler } from '../src/handler.ts'
import type { Report } from '../../monitoring/report.ts'

function healthy(): Report {
  return {
    status: 'healthy',
    checkedAt: '2026-10-23T10:00:00Z',
    checks: [],
  }
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('SERVICE', 'CDN')
  vi.stubEnv('STATE_TABLE', 'test')
  vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', 'test-cdn')
  vi.stubEnv('NOTIFICATIONS_ENABLED', 'true')
  vi.stubEnv('ALERT_TOPIC_ARN', 'test-topic')
  vi.stubEnv('GITHUB_TOKEN_SECRET_ARN', '')
  mocks.check.mockResolvedValue({
    status: 'healthy',
    checkedAt: '2026-10-23T10:00:00Z',
    checks: [],
  })
  mocks.save.mockResolvedValue({})
  mocks.publish.mockResolvedValue(undefined)
  vi.spyOn(process.stdout, 'write').mockReturnValue(true)
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
it('publishes observations and never reads a Slack credential in the check function', async () => {
  expect(await handler()).toEqual({ service: 'CDN', status: 'healthy' })
  expect(mocks.publish).toHaveBeenCalledWith(
    'test-topic',
    expect.objectContaining({ kind: 'service', service: 'CDN' })
  )
  expect(mocks.secret).not.toHaveBeenCalled()
})
it('publishes Portal search incidents with the read-only GitHub credential available for publication checks', async () => {
  vi.stubEnv('SERVICE', 'Search')
  vi.stubEnv('GITHUB_TOKEN_SECRET_ARN', 'test-secret')
  mocks.secret.mockResolvedValue('github-token')
  const checks = [
    { name: 'Portal search (preview)', ok: true, detail: 'OK' },
    { name: 'Portal search (production)', ok: true, detail: 'OK' },
    {
      name: 'Portal search publication',
      ok: false,
      detail: 'Search index publish job failed',
    },
  ]
  mocks.search.mockResolvedValue({
    ...healthy(),
    status: 'unhealthy',
    checks,
  })
  expect(await handler()).toEqual({
    service: 'Search',
    status: 'unhealthy',
    checks,
  })
  expect(mocks.publish).toHaveBeenCalledWith(
    'test-topic',
    expect.objectContaining({
      kind: 'service',
      service: 'Search',
      report: expect.objectContaining({ status: 'unhealthy', checks }),
    })
  )
  expect(mocks.secret).toHaveBeenCalledWith('test-secret')
  expect(mocks.search).toHaveBeenCalledWith(
    expect.objectContaining({ githubToken: 'github-token' })
  )
  expect(mocks.check).not.toHaveBeenCalled()
})
it('does not publish while notifications are disabled', async () => {
  vi.stubEnv('NOTIFICATIONS_ENABLED', 'false')
  await handler()
  expect(mocks.publish).not.toHaveBeenCalled()
})
it('still checks public MCP when its optional GitHub credential is unavailable', async () => {
  vi.stubEnv('SERVICE', 'MCP')
  vi.stubEnv('GITHUB_TOKEN_SECRET_ARN', 'test-secret')
  mocks.secret.mockRejectedValue(new Error('secret value'))
  expect(await handler()).toEqual({ service: 'MCP', status: 'unhealthy' })
  expect(mocks.check).toHaveBeenCalledWith(
    expect.objectContaining({ githubToken: undefined })
  )
})
it('reads the analytics GHE credential by name and passes the deploy repository', async () => {
  vi.stubEnv('SERVICE', 'Analytics')
  vi.stubEnv(
    'GHE_TOKEN_SECRET',
    'eufemia/dev/monitoring/ghe-analytics-token'
  )
  vi.stubEnv('ANALYTICS_DEPLOY_REPOSITORY', 'owner/deploy-repo')
  mocks.secret.mockResolvedValue('ghe-token')
  expect(await handler()).toEqual({
    service: 'Analytics',
    status: 'healthy',
  })
  expect(mocks.secret).toHaveBeenCalledWith(
    'eufemia/dev/monitoring/ghe-analytics-token'
  )
  expect(mocks.check).toHaveBeenCalledWith(
    expect.objectContaining({
      githubToken: undefined,
      gheRepository: 'owner/deploy-repo',
      gheToken: 'ghe-token',
    })
  )
  expect(mocks.save.mock.calls[0]?.[0].input.Key).toEqual({
    service: { S: 'Analytics' },
  })
})
it('reports an unreadable analytics GHE credential without exposing the error', async () => {
  vi.stubEnv('SERVICE', 'Analytics')
  vi.stubEnv(
    'GHE_TOKEN_SECRET',
    'eufemia/dev/monitoring/ghe-analytics-token'
  )
  const output = vi.spyOn(process.stdout, 'write').mockReturnValue(true)
  mocks.secret.mockRejectedValue(
    Object.assign(new Error('secret value'), {
      name: 'AccessDeniedException',
    })
  )
  expect(await handler()).toEqual({
    service: 'Analytics',
    status: 'unhealthy',
  })
  expect(mocks.check).toHaveBeenCalledWith(
    expect.objectContaining({ gheToken: undefined })
  )
  const lines = output.mock.calls.map(([line]) => String(line))
  expect(lines.join('')).not.toContain('secret value')
  expect(
    lines.map((line) => JSON.parse(line)).find((event) => event.report)
      ?.report.checks
  ).toContainEqual(
    expect.objectContaining({ name: 'GHE deploy credential', ok: false })
  )
})
it('passes the optional GitHub credential to scheduled workflow checks without changing the deployed state key', async () => {
  vi.stubEnv('SERVICE', 'Tokens')
  vi.stubEnv('GITHUB_TOKEN_SECRET_ARN', 'test-secret')
  mocks.secret.mockResolvedValue('github-token')
  expect(await handler()).toEqual({ service: 'Tokens', status: 'healthy' })
  expect(mocks.secret).toHaveBeenCalledWith('test-secret')
  expect(mocks.check).toHaveBeenCalledWith(
    expect.objectContaining({ githubToken: 'github-token' })
  )
  expect(mocks.save.mock.calls[0]?.[0].input.Key).toEqual({
    service: { S: 'Tokens' },
  })
})
it('reports SNS failure with a safe stage and no completion metric', async () => {
  mocks.publish.mockRejectedValue(
    Object.assign(new Error('secret token'), {
      name: 'AuthorizationErrorException',
    })
  )
  await expect(handler()).rejects.toThrow(
    'Service monitor could not complete'
  )
  const output = vi
    .mocked(process.stdout.write)
    .mock.calls.map(([line]) => String(line))
    .join('')
  expect(output).toContain('publish observation')
  expect(output).toContain('AuthorizationErrorException')
  expect(output).not.toContain('secret token')
  expect(output).not.toContain('"Completed":1')
})

it.each(['CDN', 'MCP'])(
  'runs %s with its own state and emits complete EMF lines',
  async (service) => {
    vi.stubEnv('SERVICE', service)
    const output = vi.spyOn(process.stdout, 'write').mockReturnValue(true)
    expect(await handler()).toEqual({ service, status: 'healthy' })
    expect(mocks.save.mock.calls[0]?.[0].input).toEqual({
      TableName: 'test',
      Key: { service: { S: service } },
      ConsistentRead: true,
    })
    const lines = output.mock.calls.map(([line]) => String(line))
    expect(lines.every((line) => line.endsWith('\n'))).toBe(true)
    const events = lines.map((line) => JSON.parse(line))
    expect(events.find((event) => event.Completed === 1)).toMatchObject({
      FunctionName: 'test-cdn',
      _aws: { CloudWatchMetrics: [{ Dimensions: [['FunctionName']] }] },
    })
    expect(mocks.secret).not.toHaveBeenCalled()
  }
)

it('bounds outgoing checks and lets their timeout report reach persistence', async () => {
  vi.stubEnv('NOTIFICATIONS_ENABLED', 'false')
  const deadline = new AbortController()
  vi.spyOn(AbortSignal, 'timeout').mockReturnValue(deadline.signal)
  vi.spyOn(process.stdout, 'write').mockReturnValue(true)
  const request = vi.fn(async (_input: unknown, init?: RequestInit) => {
    expect(init?.signal?.aborted).toBe(true)
    throw new Error('Request timed out')
  })
  vi.stubGlobal('fetch', request)
  mocks.check.mockImplementation(async (options) => {
    deadline.abort()
    await expect(
      options.fetch('https://assets.eufemia.dnb.no')
    ).rejects.toThrow('Request timed out')
    await options.sleep(2000)
    return {
      ...healthy(),
      status: 'unhealthy',
      checks: [
        { name: 'CDN asset', ok: false, detail: 'Request timed out' },
      ],
    }
  })
  expect(await handler()).toEqual({
    service: 'CDN',
    status: 'unhealthy',
  })
  expect(request).toHaveBeenCalledOnce()
  expect(AbortSignal.timeout).toHaveBeenCalledWith(330_000)
  expect(mocks.save).toHaveBeenCalledTimes(2)
})

it.each([
  ['the configured', 'test-monitor', 'test-monitor'],
  ['no', '', null],
])(
  'adds %s User-Agent and keeps request headers',
  async (_label, configured, expected) => {
    vi.stubEnv('MONITOR_USER_AGENT', configured)
    const request = vi.fn(
      async (_input: unknown, _init?: RequestInit) => new Response()
    )
    vi.stubGlobal('fetch', request)
    mocks.check.mockImplementation(async (options) => {
      await options.fetch('https://server.eufemia.dnb.no/healthz', {
        headers: { accept: 'application/json' },
      })
      return healthy()
    })
    await handler()
    const headers = new Headers(request.mock.calls[0]?.[1]?.headers)
    expect(headers.get('user-agent')).toBe(expected)
    expect(headers.get('accept')).toBe('application/json')
  }
)

it('keeps the headers of a Request input', async () => {
  vi.stubEnv('MONITOR_USER_AGENT', 'test-monitor')
  const request = vi.fn(
    async (_input: unknown, _init?: RequestInit) => new Response()
  )
  vi.stubGlobal('fetch', request)
  mocks.check.mockImplementation(async (options) => {
    await options.fetch(
      new Request('https://server.eufemia.dnb.no/healthz', {
        headers: { accept: 'application/json' },
      })
    )
    return healthy()
  })
  await handler()
  const headers = new Headers(request.mock.calls[0]?.[1]?.headers)
  expect(headers.get('user-agent')).toBe('test-monitor')
  expect(headers.get('accept')).toBe('application/json')
})

it('emits no completion heartbeat after a storage failure and sanitizes SDK errors', async () => {
  const output = vi.spyOn(process.stdout, 'write').mockReturnValue(true)
  mocks.save.mockRejectedValue(new Error('secret credentials'))
  await expect(handler()).rejects.toThrow(
    /^Service monitor could not complete/
  )
  const events = output.mock.calls.map(([line]) =>
    JSON.parse(String(line))
  )
  expect(events.find((event) => event.Completed)).toBeUndefined()
  expect(events.find((event) => event.MonitorError === 1)).toBeDefined()
  expect(JSON.stringify(events)).not.toContain('secret credentials')
})

it.each([
  ['load', 'AccessDeniedException'],
  ['save', 'ProvisionedThroughputExceededException'],
])(
  'logs the %s failure without exposing the message',
  async (stage, name) => {
    const output = vi.spyOn(process.stdout, 'write').mockReturnValue(true)
    const error = Object.assign(new Error('secret URL and credentials'), {
      name,
    })
    if (stage === 'load') {
      mocks.save.mockRejectedValueOnce(error)
    } else if (stage === 'save') {
      mocks.save.mockResolvedValueOnce({}).mockRejectedValueOnce(error)
    }
    await expect(handler()).rejects.toThrow(
      /^Service monitor could not complete/
    )
    const events = output.mock.calls.map(([line]) =>
      JSON.parse(String(line))
    )
    expect(events).toContainEqual(
      expect.objectContaining({ stage, error: name })
    )
    expect(JSON.stringify(events)).not.toContain(
      'secret URL and credentials'
    )
  }
)
