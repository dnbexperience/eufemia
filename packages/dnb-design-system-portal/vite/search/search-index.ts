import MiniSearch from 'minisearch'
import type { SearchRecord } from './search-records.ts'
import type { PortalPlatform } from '../../src/shared/menu/MdxSidebarNavigation'

export type SearchHit = Pick<
  SearchRecord,
  'url' | 'title' | 'pageTitle' | 'headings'
> & { snippet: string }

const options = {
  fields: ['title', 'pageTitle', 'keywords', 'headings', 'content'],
  storeFields: [
    'url',
    'title',
    'pageTitle',
    'headings',
    'content',
    'platform',
  ],
  stringifyField: (value: string | string[]) =>
    Array.isArray(value) ? value.join(' ') : value,
  processTerm: normalize,
}

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
}

export function serializeSearchIndex(records: SearchRecord[]) {
  const index = new MiniSearch<SearchRecord>(options)
  index.addAll(records)
  return JSON.stringify(index)
}

export function loadSearchIndex(json: string) {
  return MiniSearch.loadJSON<SearchRecord>(json, options)
}

export function searchIndex(
  index: MiniSearch<SearchRecord>,
  query: string,
  platform: PortalPlatform
): SearchHit[] {
  const normalizedQuery = normalize(query.trim())
  const matches = index.search(normalizedQuery, {
    filter: (result) => result.platform.includes(platform),
    boost: { title: 8, pageTitle: 2, keywords: 3, headings: 2 },
    boostDocument: (_id, _term, record) => {
      if (
        typeof record.title !== 'string' ||
        typeof record.url !== 'string'
      ) {
        return 1
      }
      const title = normalize(record.title)
      const pageBoost = record.url.includes('#') ? 1 : 1.25
      if (title === normalizedQuery) {
        return 3 * pageBoost
      }
      if (
        normalizedQuery.length >= 2 &&
        title.startsWith(normalizedQuery)
      ) {
        return 1.75 * pageBoost
      }
      return pageBoost
    },
    combineWith: 'AND',
    prefix: (term, position, terms) =>
      term.length >= 2 && position === terms.length - 1,
    fuzzy: (term) => (term.length >= 4 ? 0.2 : false),
    maxFuzzy: 2,
  })
  const hits: SearchHit[] = []
  const destinations = new Set<string>()
  for (const {
    url,
    title,
    pageTitle,
    headings,
    content,
    terms,
  } of matches) {
    if (!destinations.has(url)) {
      destinations.add(url)
      hits.push({
        url,
        title,
        pageTitle,
        headings,
        snippet: excerpt(content, terms),
      })
      if (hits.length === 20) {
        break
      }
    }
  }
  return hits
}

function excerpt(content: string, terms: string[]) {
  const words = content.split(' ')
  if (words.length <= 24) {
    return content
  }
  const matched = new Set(terms)
  const tokenize = MiniSearch.getDefault('tokenize') as (
    text: string
  ) => string[]
  const firstMatch = words.findIndex((word) =>
    tokenize(word).some((term) => matched.has(normalize(term)))
  )
  const start = Math.min(Math.max(0, firstMatch - 6), words.length - 24)
  const end = start + 24
  return (
    (start ? '… ' : '') +
    words.slice(start, end).join(' ') +
    (end < words.length ? ' …' : '')
  )
}
