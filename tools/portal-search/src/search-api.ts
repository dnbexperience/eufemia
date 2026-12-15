import { searchIndex, type loadSearchIndex } from './search-index.ts'
import {
  searchIndexDigest,
  searchPreviewIndex,
  type SearchResponse,
} from './search-config.ts'

type Index = ReturnType<typeof loadSearchIndex>

export class SearchRequestError extends Error {}

export async function querySearch(
  rawQuery: string,
  getIndex: (id: string) => Promise<{ id: string; index: Index }>,
  defaultIndex: 'latest' | 'local'
): Promise<SearchResponse> {
  if (rawQuery.length > 2000) {
    throw new SearchRequestError()
  }
  const params = new URLSearchParams(rawQuery)
  const id = params.get('index') ?? defaultIndex
  const query = params.get('q')?.trim() || ''
  const platform = params.get('platform')
  if (
    (id !== defaultIndex &&
      !searchIndexDigest.test(id) &&
      !searchPreviewIndex.test(id)) ||
    !query ||
    query.length > 120 ||
    (platform !== 'web' && platform !== 'ios' && platform !== 'android')
  ) {
    throw new SearchRequestError()
  }
  const loaded = await getIndex(id)
  return {
    index: loaded.id,
    hits: searchIndex(loaded.index, query, platform),
  }
}
