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
  send.mockResolvedValue(object(json))
  const query = 'q=button&index=' + digest
  const web = await handler(event(query + '&platform=web'))
  const ios = await handler(event(query + '&platform=ios', preview))
  expect(web.statusCode).toBe(200)
  expect(web.headers).toMatchObject({
    'access-control-allow-origin': portal,
    'cache-control': 'no-store',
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
})

it('refreshes the latest pointer while keeping the immutable index cached', async () => {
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
  vi.setSystemTime(Date.now() + 60_001)
  expect((await handler(request)).statusCode).toBe(200)
  expect(send.mock.calls.map(([command]) => command.input.Key)).toEqual([
    'v1/latest',
    indexKey,
    'v1/latest',
  ])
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
  ]) {
    expect((await handler(event(query))).statusCode).toBe(400)
  }
  expect(send).not.toHaveBeenCalled()
})

it('returns unavailable for missing or corrupt indexes and retries the next request', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  send
    .mockRejectedValueOnce(
      Object.assign(new Error(), { name: 'NoSuchKey' })
    )
    .mockResolvedValueOnce(object(json + ' '))
    .mockResolvedValueOnce(object(json))
  const request = event('q=button&platform=web&index=' + digest)
  expect((await handler(request)).statusCode).toBe(503)
  expect((await handler(request)).statusCode).toBe(503)
  expect((await handler(request)).statusCode).toBe(200)
  expect(send).toHaveBeenCalledTimes(3)
})
