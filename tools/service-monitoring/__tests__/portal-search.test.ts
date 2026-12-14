import { expect, it, vi } from 'vitest'
import { checkPortalSearch } from '../src/check-portal-search.ts'

const origin = 'https://pr-1.eufemia-e25.pages.dev'
const hit = {
  url: '/web/components/search/#keyboard-shortcut',
  title: 'Keyboard shortcut',
}
function response(hits: unknown = [hit], allowedOrigin = origin) {
  return Response.json(
    { index: 'a'.repeat(64), hits },
    { headers: { 'access-control-allow-origin': allowedOrigin } }
  )
}

it('checks that latest returns a known result with preview CORS', async () => {
  const request = vi.fn<typeof fetch>().mockResolvedValueOnce(response())
  const report = await checkPortalSearch({ fetch: request })
  expect(report.status).toBe('healthy')
  const [url, options] = request.mock.calls[0]!
  expect(new URL(String(url)).pathname).toBe('/portal-search/v1')
  expect(Object.fromEntries(new URL(String(url)).searchParams)).toEqual({
    q: 'keyboard shortcut',
    platform: 'web',
    index: 'latest',
  })
  expect(new Headers(options?.headers).get('origin')).toBe(origin)
})

it.each([
  ['HTTP 503', () => new Response(null, { status: 503 })],
  [
    'Expected preview CORS',
    () => response([hit], 'https://eufemia.dnb.no'),
  ],
  ['Expected a Portal search result', () => response([])],
  ['Expected a Portal search result', () => response([null])],
  [
    'Invalid search response JSON',
    () =>
      new Response('{"private-data":', {
        headers: {
          'content-type': 'application/json',
          'access-control-allow-origin': origin,
        },
      }),
  ],
  [
    'Response exceeds 256 KiB',
    () => response([{ ...hit, snippet: 'a'.repeat(256 * 1024) }]),
  ],
])('reports %s after retries', async (detail, makeResponse) => {
  const request = vi
    .fn<typeof fetch>()
    .mockImplementation(async () => makeResponse())
  const report = await checkPortalSearch({
    fetch: request,
    sleep: vi.fn(),
  })
  expect(report.status).toBe('unhealthy')
  expect(report.checks).toEqual([
    expect.objectContaining({
      ok: false,
      detail: expect.stringContaining(detail),
    }),
  ])
  expect(request).toHaveBeenCalledTimes(3)
  expect(JSON.stringify(report)).not.toContain('private-data')
})
