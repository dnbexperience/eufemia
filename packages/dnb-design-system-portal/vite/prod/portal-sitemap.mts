type MdxNode = {
  fields: { slug: string }
  frontmatter?: { draft?: boolean; route?: boolean }
}

/** Visual test fixtures are rendered for screenshots, not for readers. */
export function isVisualTestPage(url: string): boolean {
  return url
    .split('/')
    .some((part) => part === 'visual-tests' || part === 'screenshot-test')
}

export function createCanonicalUrls(allMdxNodes: MdxNode[]): Set<string> {
  const draftSlugs = allMdxNodes
    .filter(({ frontmatter }) => frontmatter?.draft === true)
    .map(({ fields }) => fields.slug)

  return new Set([
    '/',
    '/500/',
    ...allMdxNodes
      .filter(
        ({ fields, frontmatter }) =>
          fields.slug &&
          frontmatter?.route !== false &&
          !draftSlugs.some(
            (slug) =>
              fields.slug === slug || fields.slug.startsWith(`${slug}/`)
          )
      )
      .map(({ fields }) => `/${fields.slug}/`),
  ])
}

export function createPortalSitemap(
  renderedUrls: string[],
  canonicalUrls: Set<string>
) {
  return {
    schemaVersion: 1,
    pages: Array.from(new Set(renderedUrls))
      .filter((url) => canonicalUrls.has(url))
      .sort(),
  }
}
