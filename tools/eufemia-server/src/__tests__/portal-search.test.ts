import { createHash } from 'node:crypto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { GetObjectCommand } from '@aws-sdk/client-s3'
import { serializeSearchIndex } from 'eufemia-portal-search/index'

const { send } = vi.hoisted(() => ({ send: vi.fn() }))
vi.mock('@aws-sdk/client-s3', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@aws-sdk/client-s3')>()),
  S3Client: class {
    send = send
  },
}))

const json = serializeSearchIndex(
  (['web', 'ios'] as const).flatMap((platform) => {
    const url = '/' + platform + '/components/button/'
    const page = {
      pageTitle: 'Button',
      keywords: '',
      headings: [],
      platform: [platform],
    }
    return [
      {
        ...page,
        id: url,
        url,
        title: 'Button',
        content: 'Use Button to confirm an action.',
      },
      {
        ...page,
        id: url + '#primary-action',
        url: url + '#primary-action',
        title: 'Primary action',
        content: 'Use the primary button for the next step.',
      },
    ]
  })
)
const digest = createHash('sha256').update(json).digest('hex')
const indexKey = 'v1/indexes/' + digest + '.json'
const previewIndex = 'preview-123-1-' + digest
const previewKey = 'v1/previews/' + previewIndex + '.json'
const portal = 'https://eufemia.dnb.no'
const preview = 'https://pr-1.eufemia-e25.pages.dev'
let handler: typeof import('../portal-search.js').handler

function event(
  rawQueryString: string,
  origin = portal,
  edgeAuth = 'test-secret'
) {
  return {
    rawQueryString,
    headers: { origin, 'x-edge-auth': edgeAuth },
  }
}

function object(body: string) {
  return {
    ContentLength: Buffer.byteLength(body),
    Body: { transformToString: async () => body },
  }
}

beforeEach(async () => {
  vi.resetModules()
  vi.stubEnv('EDGE_AUTH_SECRET', 'test-secret')
  vi.stubEnv('SEARCH_BUCKET', 'test-search')
  send.mockReset()
  handler = (await import('../portal-search.js')).handler
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('ranks and filters hits on the server and caches a verified index by digest', async () => {
  const log = vi.spyOn(console, 'info').mockImplementation(() => undefined)
  send.mockResolvedValue(object(json))
  const query = 'q=button&index=' + digest
  const web = await handler(event(query + '&platform=web'))
  const ios = await handler(event(query + '&platform=ios', preview))
  expect(web.statusCode).toBe(200)
  expect(web.headers).toMatchObject({
    'access-control-allow-origin': portal,
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    vary: 'Origin',
  })
  expect(JSON.parse(web.body!)).toEqual({
    index: digest,
    hits: [
      expect.objectContaining({
        url: '/web/components/button/',
        snippet: 'Use Button to confirm an action.',
      }),
      expect.objectContaining({
        url: '/web/components/button/#primary-action',
      }),
    ],
  })
  expect(ios.headers).toMatchObject({
    'access-control-allow-origin': preview,
  })
  expect(JSON.parse(ios.body!).hits).toEqual([
    expect.objectContaining({ url: '/ios/components/button/' }),
    expect.objectContaining({
      url: '/ios/components/button/#primary-action',
    }),
  ])
  expect(send).toHaveBeenCalledTimes(1)
  expect(send.mock.calls[0]?.[0].input).toEqual({
    Bucket: 'test-search',
    Key: indexKey,
  })
  expect(log).toHaveBeenCalledExactlyOnceWith(
    '[portal search] Loaded index',
    {
      selector: 'digest',
      s3HeadersMs: expect.any(Number),
      s3BodyMs: expect.any(Number),
      bytes: Buffer.byteLength(json),
      verifyMs: expect.any(Number),
      hydrateMs: expect.any(Number),
    }
  )
})

it('refreshes the latest pointer while keeping the immutable index cached', async () => {
  const log = vi.spyOn(console, 'info').mockImplementation(() => undefined)
  vi.useFakeTimers({ toFake: ['Date'] })
  send.mockImplementation(async ({ input }: GetObjectCommand) =>
    object(input.Key === 'v1/latest' ? digest : json)
  )
  const request = event('q=button&platform=web', preview)
  for (let count = 0; count < 2; count++) {
    expect(JSON.parse((await handler(request)).body!).index).toBe(digest)
  }
  expect(send.mock.calls.map(([command]) => command.input.Key)).toEqual([
    'v1/latest',
    indexKey,
  ])
  expect(log).toHaveBeenCalledTimes(2)

  vi.setSystemTime(Date.now() + 60_001)
  expect((await handler(request)).statusCode).toBe(200)
  expect(send.mock.calls.map(([command]) => command.input.Key)).toEqual([
    'v1/latest',
    indexKey,
    'v1/latest',
  ])
  const pointerTiming = [
    '[portal search] Loaded latest pointer',
    { s3HeadersMs: expect.any(Number), s3BodyMs: expect.any(Number) },
  ]
  expect(log.mock.calls).toEqual([
    pointerTiming,
    [
      '[portal search] Loaded index',
      expect.objectContaining({ selector: 'latest' }),
    ],
    pointerTiming,
  ])
})

it('loads a manual preview from its own key and verifies its digest', async () => {
  const log = vi.spyOn(console, 'info').mockImplementation(() => undefined)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  send
    .mockResolvedValueOnce(object(json + ' '))
    .mockResolvedValueOnce(object(json))

  const request = event(
    'q=button&platform=web&index=' + previewIndex,
    'https://search-preview-123-1.eufemia-e25.pages.dev'
  )
  expect((await handler(request)).statusCode).toBe(503)
  const response = await handler(request)
  expect(response.statusCode).toBe(200)
  expect(JSON.parse(response.body!).index).toBe(previewIndex)
  expect(send.mock.calls.map(([command]) => command.input.Key)).toEqual([
    previewKey,
    previewKey,
  ])
  expect(log).toHaveBeenCalledExactlyOnceWith(
    '[portal search] Loaded index',
    expect.objectContaining({ selector: 'preview' })
  )
})

it('checks edge authorization and validates requests before reading S3', async () => {
  const denied = await handler(
    event('q=button&platform=web', 'https://example.com', 'wrong')
  )
  expect(denied.statusCode).toBe(403)
  expect(denied.headers).not.toHaveProperty('access-control-allow-origin')
  for (const query of [
    'platform=web',
    'q=button&platform=unknown',
    'q=button&platform=web&index=../latest',
    'q=button&platform=web&index=preview-123-../' + digest,
  ]) {
    expect((await handler(event(query))).statusCode).toBe(400)
  }
  expect(send).not.toHaveBeenCalled()
})

it('returns not found for an unpublished digest and retries the next request', async () => {
  send
    .mockRejectedValueOnce(
      Object.assign(new Error(), { name: 'NoSuchKey' })
    )
    .mockResolvedValueOnce(object(json))

  const request = event('q=button&platform=web&index=' + digest)
  const missing = await handler(request)
  expect(missing.statusCode).toBe(404)
  expect(JSON.parse(missing.body!)).toEqual({
    error: 'Search index not found',
  })
  expect((await handler(request)).statusCode).toBe(200)
  expect(send).toHaveBeenCalledTimes(2)
})

it.each([false, true])(
  'returns unavailable when latest is incomplete (pointer present: %s)',
  async (hasPointer) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    if (hasPointer) {
      send.mockResolvedValueOnce(object(digest))
    }
    send.mockRejectedValueOnce(
      Object.assign(new Error(), { name: 'NoSuchKey' })
    )

    const request = event('q=button&platform=web')
    expect((await handler(request)).statusCode).toBe(503)
    send
      .mockResolvedValueOnce(object(digest))
      .mockResolvedValueOnce(object(json))
    expect((await handler(request)).statusCode).toBe(200)
  }
)

it.each([
  [digest, indexKey],
  [previewIndex, previewKey],
])(
  'confirms absence after AccessDenied for pinned index %s',
  async (index, key) => {
    send
      .mockRejectedValueOnce(
        Object.assign(new Error(), { name: 'AccessDenied' })
      )
      .mockResolvedValueOnce({ Contents: [] })
      .mockResolvedValueOnce(object(json))

    const request = event('q=button&platform=web&index=' + index)
    expect((await handler(request)).statusCode).toBe(404)
    expect(send.mock.calls[1]?.[0].input).toEqual({
      Bucket: 'test-search',
      Prefix: key,
      MaxKeys: 1,
    })
    expect((await handler(request)).statusCode).toBe(200)
  }
)

it('returns unavailable for storage errors or corrupt indexes and retries the next request', async () => {
  const log = vi
    .spyOn(console, 'error')
    .mockImplementation(() => undefined)
  send
    .mockRejectedValueOnce(
      Object.assign(new Error('private storage diagnostic'), {
        name: 'AccessDenied',
      })
    )
    .mockResolvedValueOnce({ Contents: [{ Key: indexKey }] })
    .mockResolvedValueOnce(object(json + ' '))
    .mockResolvedValueOnce(object(json))
  const request = event('q=button&platform=web&index=' + digest)
  expect((await handler(request)).statusCode).toBe(503)
  expect((await handler(request)).statusCode).toBe(503)
  expect((await handler(request)).statusCode).toBe(200)
  expect(send).toHaveBeenCalledTimes(4)
  expect(log.mock.calls.map(([, detail]) => detail.error)).toEqual([
    'AccessDenied',
    'InvalidIndexDigest',
  ])
  expect(JSON.stringify(log.mock.calls)).not.toContain(
    'private storage diagnostic'
  )
})

it('does not report absence if confirming it fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  send.mockRejectedValue(
    Object.assign(new Error(), { name: 'AccessDenied' })
  )
  const request = event('q=button&platform=web&index=' + digest)
  expect((await handler(request)).statusCode).toBe(503)
  expect(send).toHaveBeenCalledTimes(2)
})

it.each([
  ['InvalidObjectSize', () => send.mockResolvedValueOnce(object(''))],
  [
    'InvalidIndexPointer',
    () => send.mockResolvedValueOnce(object('invalid')),
  ],
  [
    'SlowDown',
    () =>
      send.mockRejectedValueOnce(
        Object.assign(new Error('private storage diagnostic'), {
          name: 'SlowDown',
        })
      ),
  ],
])('reports %s without logging response data', async (code, mock) => {
  const log = vi
    .spyOn(console, 'error')
    .mockImplementation(() => undefined)
  mock()
  const result = await handler(event('q=button&platform=web'), {
    awsRequestId: 'test-request-id',
  })
  expect(result.statusCode).toBe(503)
  expect(JSON.parse(result.body!)).toEqual({ error: 'Search unavailable' })
  expect(log).toHaveBeenCalledExactlyOnceWith(
    '[portal search] Failed to load or search index',
    { requestId: 'test-request-id', error: code }
  )
})
