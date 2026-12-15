/**
 * Portal data query layer.
 *
 * Provides useStaticQuery and graphql for querying MDX page data,
 * plus navigate for imperative routing outside React components.
 */

import { useNavigate, type To } from 'react-router'
import { allMdxNodes } from 'virtual:portal-data'
import type { MdxNode } from '../plugins/portal-pages.shared'
import { compareByOrder } from '../plugins/portal-pages.shared'
import { withTrailingSlash } from '../with-trailing-slash'

export type StaticQueryConnection = {
  edges: Array<{
    node: MdxNode
  }>
}

type StaticQueryConnections = Record<string, StaticQueryConnection>

type SiteData = {
  pathPrefix: string
  siteMetadata: {
    title: string
    name: string
    description: string
    repoUrl: string
  }
}

type StaticQueryResultFull<
  T extends StaticQueryConnections = Record<never, never>,
> = {
  site: SiteData
  allMdx?: StaticQueryConnection
} & T

// graphql tag — preserves the query string so useStaticQuery can
// extract content path filters from it.
export function graphql(strings: TemplateStringsArray) {
  return strings.join('')
}

// Cache for useStaticQuery results. Since allMdxNodes is static, consumers
// should treat the returned result for a given query string as read-only.
const staticQueryCache = new Map<string, unknown>()
let cachedNodes = allMdxNodes

// useStaticQuery returns the pre-computed allMdx data.
// Gatsby's GraphQL layer filters (e.g. title != null, draft != true) –
// replicate the most common filters here so portal code that relies on
// them (SidebarMenu, ListComponentsOverview) doesn't crash on missing titles.
export function useStaticQuery<
  T extends StaticQueryConnections = { allMdx: StaticQueryConnection },
>(query: unknown): StaticQueryResultFull<T> {
  if (cachedNodes !== allMdxNodes) {
    cachedNodes = allMdxNodes
    staticQueryCache.clear()
  }

  const queryStr = typeof query === 'string' ? query : ''

  const cached = staticQueryCache.get(queryStr)
  if (cached) {
    return cached as StaticQueryResultFull<T>
  }

  const siteData: StaticQueryResultFull['site'] = {
    pathPrefix: '/',
    siteMetadata: {
      title: 'DNB Design System',
      name: 'Eufemia',
      description:
        'Eufemia Design System is the go-to place for all who has to design, develop and make digital WEB applications for DNB.',
      repoUrl: 'https://github.com/dnbexperience/eufemia/',
    },
  }

  // Detect all allMdx queries in the GraphQL string, including aliases
  // e.g. "categories: allMdx(filter: {...})" or plain "allMdx { edges ... }"
  const allMdxPattern =
    // eslint-disable-next-line security/detect-unsafe-regex -- Only matches the portal's own static query strings
    /(?:(\w+)\s*:\s*)?allMdx\s*(?:\(([^)]*(?:\([^)]*\))*[^)]*)\))?\s*\{/g
  const allMdxQueries: Array<{ alias: string; filterStr: string }> = []
  let match: RegExpExecArray | null

  while ((match = allMdxPattern.exec(queryStr)) !== null) {
    allMdxQueries.push({
      alias: match[1] || 'allMdx',
      filterStr: match[2] || '',
    })
  }

  const result: StaticQueryResultFull = {
    site: siteData,
  }
  // If no allMdx queries found, still return allMdx for backwards compat
  if (allMdxQueries.length === 0) {
    result.allMdx = { edges: buildFilteredEdges(queryStr) }
  }

  for (const { alias, filterStr } of allMdxQueries) {
    result[alias] = { edges: buildFilteredEdges(queryStr, filterStr) }
  }

  staticQueryCache.set(queryStr, result)
  return result as StaticQueryResultFull<T>
}

function buildFilteredEdges(
  queryStr: string,
  filterStr = ''
): StaticQueryConnection['edges'] {
  let filtered = allMdxNodes.slice()

  // Apply title != null and draft != true by default for most queries
  // (unless the query is specifically about slug-based filtering only)
  const slugInMatch = filterStr.match(/slug:\s*\{\s*in:\s*\[([^\]]+)\]/)
  // Only filter by title/draft when the query explicitly asks for it
  // (e.g. SidebarMenu uses "title: { ne: null }" and "draft: { ne: true }").
  // PortalLayout's query has no such filters and needs ALL nodes including
  // tab pages like properties.mdx that lack a title.
  const hasTitleFilter =
    filterStr.includes('title') || queryStr.includes('title: {')
  const hasDraftFilter =
    filterStr.includes('draft') || queryStr.includes('draft: {')

  if (!slugInMatch && (hasTitleFilter || hasDraftFilter)) {
    filtered = filtered.filter((node) => {
      const fm = node.frontmatter
      if (hasTitleFilter && !fm?.title) return false
      if (hasDraftFilter && fm?.draft === true) return false
      return true
    })
  }

  // Handle slug: { in: ["a", "b", ...] } filter
  if (slugInMatch) {
    const slugValues = slugInMatch[1]
      .replace(/"/g, '')
      .split(/\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
    filtered = filtered.filter((node) => {
      const slug = node.fields?.slug
      return slug && slugValues.includes(slug)
    })
  }

  // Extract contentFilePath regex/glob filters from the query string
  // and filter nodes by slug path accordingly.
  const regexMatch = queryStr.match(
    /contentFilePath:\s*\{\s*regex:\s*"([^"]+)"/
  )
  const globMatch = queryStr.match(
    /contentFilePath:\s*\{\s*glob:\s*"([^"]+)"/
  )

  if (regexMatch) {
    try {
      const rawPattern = regexMatch[1].replace(/^\/|\/$/g, '')
      const re = new RegExp(rawPattern)
      filtered = filtered.filter((node) => {
        const slug = node.fields?.slug
        return slug && re.test(slug)
      })
    } catch {
      // ignore invalid regex
    }
  } else if (globMatch) {
    // Convert glob like "**/web/layout-and-typography/elements/*" or
    // "**/web/releases-and-upgrades/versions/eufemia/**/*" to a slug prefix
    const globPattern = globMatch[1]
    const prefix = globPattern
      .replace(/^\*\*\//, '')
      .replace(/\/\*\*\/\*$/, '')
      .replace(/\/\*$/, '')
    filtered = filtered.filter((node) => {
      const slug = node.fields?.slug
      return slug && slug.startsWith(prefix + '/')
    })
  }

  // Apply hideInMenu filter only when the query uses it as a filter
  // criterion (e.g. "hideInMenu: { ne: true }"), not when it just reads the field.
  if (
    filterStr.includes('hideInMenu') ||
    queryStr.includes('hideInMenu: {')
  ) {
    filtered = filtered.filter((node) => {
      const fm = node.frontmatter
      return fm?.hideInMenu !== true
    })
  }

  if (queryStr.includes('order: ASC')) {
    filtered = [...filtered].sort((a, b) => {
      const aFm = a.frontmatter
      const bFm = b.frontmatter
      const byOrder = compareByOrder(
        aFm?.order as number,
        bFm?.order as number
      )
      if (byOrder !== 0) return byOrder
      const aTitle = ((aFm?.title as string) ?? '').toLowerCase()
      const bTitle = ((bFm?.title as string) ?? '').toLowerCase()
      return aTitle.localeCompare(bTitle)
    })
  }

  // Compute siblings (parent pages) for each node, matching the
  // siblings resolver behavior that traverses up the slug path.
  const allNodes = allMdxNodes
  if (queryStr.includes('siblings')) {
    for (const node of filtered) {
      const slug = node.fields?.slug
      if (typeof slug === 'string') {
        const parts = slug.split('/')
        const parents: Array<MdxNode> = []

        for (let i = 0; i < parts.length; i++) {
          const parentSlug = parts.slice(0, -(i + 1)).join('/')
          if (!parentSlug) {
            continue
          }

          const parent = allNodes.find(
            (n) => n.fields?.slug === parentSlug
          )
          if (parent) {
            parents.push(parent)
          }
        }

        node.siblings = parents
      }
    }
  }

  return filtered.map((node) => ({ node }))
}

// navigate shim using react-router
let _navigate: ReturnType<typeof useNavigate> | null = null

function normalizeTo(to: string): To {
  // react-router reads an absolute URL as a relative path
  const isAbsolute = /^[a-z][a-z\d+\-.]*:/i.test(to)

  if (
    typeof window === 'undefined' ||
    to.startsWith('#') ||
    (to.includes('#') && !isAbsolute)
  ) {
    return to
  }

  const url = new URL(to, window.location.origin)

  return {
    pathname: url.pathname,
    search: url.search,
    hash: url.hash,
  }
}

export function navigate(to: string, options?: { replace?: boolean }) {
  const normalizedTo = normalizeTo(withTrailingSlash(to))

  if (_navigate) {
    _navigate(normalizedTo, options)
  } else {
    if (typeof normalizedTo === 'string') {
      window.location.href = normalizedTo
      return
    }

    window.location.href =
      normalizedTo.pathname + normalizedTo.search + normalizedTo.hash
  }
}

/**
 * Hook to capture navigate function from react-router context.
 * Must be called once inside the Router.
 */
export function useNavigateSetup() {
  _navigate = useNavigate()
}
