import {
  searchIndexMetaName,
  searchOrigin,
  searchPath,
} from 'eufemia-portal-search/config'
import type {
  SearchPlatform,
  SearchResponse,
} from 'eufemia-portal-search/config'

export async function searchDocs(query: string, platform: SearchPlatform) {
  const index = document.querySelector<HTMLMetaElement>(
    'meta[name="' + searchIndexMetaName + '"]'
  )?.content
  const params = new URLSearchParams({
    q: query.trim().slice(0, 120),
    platform,
  })
  if (index) {
    params.set('index', index)
  }
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(
      (index ? searchOrigin : '') + searchPath + '?' + params,
      { credentials: 'omit', signal: controller.signal }
    )
    if (!response.ok) {
      throw new Error('Search is unavailable')
    }
    const result: SearchResponse = await response.json()
    return result.hits
  } finally {
    clearTimeout(timeout)
  }
}
