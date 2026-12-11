import { afterEach, expect, it, vi } from 'vitest'
import { searchIndexMetaName } from 'eufemia-portal-search/config'
import { searchDocs } from '../client/search-docs'

afterEach(() => {
  document.head
    .querySelector('meta[name="' + searchIndexMetaName + '"]')
    ?.remove()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it.each([
  {
    behavior: 'waits for the local index',
    index: undefined,
    duration: 35_000,
  },
  {
    behavior: 'aborts a stalled hosted request',
    index: 'latest',
    duration: 8000,
  },
])('$behavior', async ({ index, duration }) => {
  if (index) {
    const meta = document.createElement('meta')
    meta.name = searchIndexMetaName
    meta.content = index
    document.head.append(meta)
  }
  vi.useFakeTimers()
  vi.stubGlobal(
    'fetch',
    (_url: string, { signal }: RequestInit) =>
      new Promise<Response>((resolve, reject) => {
        const timer = setTimeout(
          () => resolve(new Response(JSON.stringify({ hits: [] }))),
          35_000
        )
        signal?.addEventListener('abort', () => {
          clearTimeout(timer)
          reject(new Error('Search aborted'))
        })
      })
  )

  const search = searchDocs('keyboard shortcut', 'web')
  const result = index
    ? expect(search).rejects.toThrow('Search aborted')
    : expect(search).resolves.toEqual([])
  await Promise.all([result, vi.advanceTimersByTimeAsync(duration)])
  expect(vi.getTimerCount()).toBe(0)
})
