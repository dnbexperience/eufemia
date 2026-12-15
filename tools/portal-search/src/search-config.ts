export const searchPath = '/portal-search/v1'
export const searchOrigin = 'https://server.eufemia.dnb.no'
export const searchIndexMetaName = 'portal-search-index'
export const searchIndexFile = '.search-index/search-index.json'
export const searchIndexDigest = /^[a-f0-9]{64}$/
export const searchPreviewIndex =
  /^preview-[0-9]{1,20}-[0-9]{1,6}-([a-f0-9]{64})$/
export const maxSearchIndexBytes = 16 * 1024 * 1024

export type SearchPlatform = 'web' | 'ios' | 'android'

export type SearchHit = {
  url: string
  title: string
  pageTitle: string
  headings: string[]
  snippet: string
}

export type SearchResponse = {
  index: string
  hits: SearchHit[]
}
