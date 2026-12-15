type PageNode = {
  fields: { slug: string }
  frontmatter?: {
    title?: unknown
    menuTitle?: unknown
    draft?: boolean
    route?: boolean
  }
}

export type NotFoundSuggestion = {
  path: string
  title: string
}

const IGNORED_SEGMENTS = ['visual-tests', 'screenshot-test']

function normalize(pathname: string) {
  let decoded = pathname
  try {
    decoded = decodeURI(pathname)
  } catch {
    // Keep the raw path when it contains malformed escape sequences.
  }
  return decoded.replace(/^\/+|\/+$/g, '').toLowerCase()
}

function isPublicPage({ fields, frontmatter }: PageNode) {
  return (
    Boolean(fields.slug) &&
    frontmatter?.draft !== true &&
    frontmatter?.route !== false &&
    !fields.slug
      .split('/')
      .some((segment) => IGNORED_SEGMENTS.includes(segment))
  )
}

function getDistance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)

  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const current = row[j]
      row[j] =
        a[i - 1] === b[j - 1]
          ? previous
          : Math.min(previous, row[j - 1], row[j]) + 1
      previous = current
    }
  }

  return row[b.length]
}

/**
 * Returns the route path, such as a page or a legacy redirect, that only
 * differs from the requested path by letter case.
 */
export function findCaseInsensitiveMatch(
  pathname: string,
  routePaths: string[]
): string | undefined {
  const requested = normalize(pathname)
  const match = routePaths.find(
    (path) => path !== '*' && normalize(path) === requested
  )

  return match ? `${match.replace(/\/+$/, '')}/` : undefined
}

/**
 * Returns the pages that most likely were meant by a mistyped or moved path.
 */
export function findNotFoundSuggestions(
  pathname: string,
  pages: PageNode[],
  limit = 3
): NotFoundSuggestion[] {
  const requested = normalize(pathname)
  if (!requested) {
    return []
  }

  const requestedLeaf = requested.split('/').pop()
  const maxDistance = Math.max(1, Math.floor(requestedLeaf.length * 0.4))

  return pages
    .filter((page) => isPublicPage(page) && page.frontmatter?.title)
    .map((page) => {
      const slug = page.fields.slug.toLowerCase()
      const sameLeaf = slug.split('/').pop() === requestedLeaf

      return {
        page,
        sameLeaf,
        distance: getDistance(requested, slug),
      }
    })
    .filter(
      ({ sameLeaf, distance }) => sameLeaf || distance <= maxDistance
    )
    .sort(
      (a, b) =>
        Number(b.sameLeaf) - Number(a.sameLeaf) || a.distance - b.distance
    )
    .slice(0, limit)
    .map(({ page }) => ({
      path: `/${page.fields.slug}/`,
      title: String(page.frontmatter.title),
    }))
}
