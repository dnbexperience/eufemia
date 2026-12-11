import { loadSearchIndex, searchIndex } from '../search/search-index.ts'
import type { SearchHit } from '../search/search-index.ts'
import type { PortalPlatform } from '../../src/shared/menu/MdxSidebarNavigation'

export type SearchRequest = {
  id: number
  url: string
  query: string
  platform: PortalPlatform
}
export type SearchReply = { id: number } & (
  | { hits: SearchHit[] }
  | { error: true }
)

let index: ReturnType<typeof fetchSearchIndex> | undefined

async function fetchSearchIndex(url: string) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) {
    throw new Error('Search index is unavailable')
  }
  return loadSearchIndex(await response.text())
}

globalThis.addEventListener(
  'message',
  async ({ data }: MessageEvent<SearchRequest>) => {
    const { id, url, query, platform } = data
    index ??= fetchSearchIndex(url).catch((error) => {
      index = undefined
      throw error
    })
    let reply: SearchReply
    try {
      reply = { id, hits: searchIndex(await index, query, platform) }
    } catch {
      reply = { id, error: true }
    }
    globalThis.postMessage(reply)
  }
)
