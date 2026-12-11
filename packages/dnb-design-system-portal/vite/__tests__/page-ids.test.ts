import { describe, it, expect } from 'vitest'
import { scanPageFiles } from '../client/plugins/portal-pages'
import { isFirstTabPage } from '../client/plugins/portal-pages.shared'
import { getSlugFromText } from '../../src/uilib/utils/slug.mjs'

import { themeNames } from '@dnb/eufemia/src/style/themes/capabilities'
import type { ThemeName } from '@dnb/eufemia/src/style/themes/capabilities'
import { docsDir } from './shared/helpers'
import {
  collectRenderedIds,
  createPageTitleResolver,
} from './shared/rendered-ids'

/**
 * Guards against duplicate `id` attributes in portal documentation pages.
 *
 * A document may only contain one element per `id`. Duplicates break anchor
 * links (`#some-heading` always jumps to the first match), the table of
 * contents, and assistive technology relying on `aria-*` references.
 *
 * How ids are produced (see shared/tags/AutoLinkHeader.tsx + tags/index.tsx):
 * - Every markdown heading is rendered as an `AutoLinkHeader`, which adds an
 *   anchor with `id={getSlugFromReactHeading(children)}`. Two headings with
 *   the same text therefore produce the same id, since the slugger is reset
 *   per call and does not add a uniqueness counter.
 * - `PortalLayout` renders an extra H1 from the page title. A page without a
 *   title of its own inherits it from its nearest ancestor page, so
 *   `components/table/properties` renders "Table".
 * - MDX may also set `id="..."` explicitly on any element.
 *
 * A page is analyzed together with the MDX partials it renders, because those
 * become part of the same document. Partials are counted per render, since an
 * import may go unused, or the same partial may be rendered more than once.
 * A partial that is also a route of its own is analyzed both ways.
 *
 * Each theme is analyzed on its own, because `VisibilityByTheme` lets two
 * branches of a page carry the same heading as long as no theme renders both.
 *
 * Use a custom heading id to resolve a collision:
 * `## Relevant links \{#flex-item-relevant-links\}`
 */

describe('portal page ids', () => {
  const mdxPages = scanPageFiles(docsDir).filter(
    (page) => page.type === 'mdx'
  )
  const pagesBySlug = new Map(mdxPages.map((page) => [page.slug, page]))

  const resolvePageTitle = createPageTitleResolver(pagesBySlug)

  it('scans a meaningful number of MDX pages', () => {
    // Sanity check so the assertion below can never pass vacuously.
    expect(mdxPages.length).toBeGreaterThan(50)
  })

  it('resolves the H1 a page inherits from its parent', () => {
    // Most tab pages carry no title of their own. Reading only their own
    // frontmatter silently skips the H1 for hundreds of pages, so assert the
    // inherited title is found rather than trusting it is.
    expect(
      resolvePageTitle(pagesBySlug.get('web/components/table/properties'))
    ).toBe('Table')

    // `contentTitle` replaces the title for the heading only.
    expect(resolvePageTitle(pagesBySlug.get('about/eufemia'))).toBe(
      String(pagesBySlug.get('about/eufemia').frontmatter.contentTitle)
    )

    const inherited = mdxPages.filter(
      (page) => !page.frontmatter.title && resolvePageTitle(page)
    )
    expect(inherited.length).toBeGreaterThan(100)
  })

  // Rendering every served page takes well over the default 5 s timeout.
  it('every served page renders unique ids', () => {
    const collisions: string[] = []

    for (const page of mdxPages) {
      // A first tab has no route of its own, so it is only checked as part of
      // the parent page that imports it. Every other page is checked, even
      // when a parent also renders it, because it has to hold up on its own
      // route too. `draft` and `hideInMenu` only hide a page from the menu
      // and lists, so those pages are served like any other and are checked.
      if (isFirstTabPage(page)) {
        continue
      }

      const collidingThemes = new Map<string, ThemeName[]>()
      const collisionReports = new Map<string, string>()

      for (const theme of themeNames) {
        const renderedIds = collectRenderedIds(page.filePath, theme)

        // PortalLayout renders an H1 with an anchor made from the title.
        const pageTitle = resolvePageTitle(page)
        if (pageTitle) {
          const id = getSlugFromText(pageTitle)
          if (id) {
            renderedIds.unshift({ id, sourceFile: 'page title' })
          }
        }

        const sourceFilesById = new Map<string, string[]>()
        for (const { id, sourceFile } of renderedIds) {
          sourceFilesById.set(id, [
            ...(sourceFilesById.get(id) ?? []),
            sourceFile,
          ])
        }

        for (const [id, sourceFiles] of Array.from(sourceFilesById)) {
          if (sourceFiles.length > 1) {
            const where = Array.from(new Set(sourceFiles)).join(', ')
            collidingThemes.set(id, [
              ...(collidingThemes.get(id) ?? []),
              theme,
            ])
            collisionReports.set(
              id,
              `/${page.slug} → "${id}" (${sourceFiles.length}× in ${where})`
            )
          }
        }
      }

      for (const [id, report] of Array.from(collisionReports)) {
        const themes = collidingThemes.get(id)
        collisions.push(
          themes.length === themeNames.length
            ? report
            : `${report} in the ${themes.join('/')} theme`
        )
      }
    }

    expect(
      collisions,
      `Some pages render the same id more than once. ` +
        `Each entry below names the page, the duplicated id, and the ` +
        `files it is rendered from.`
    ).toEqual([])
  }, 60_000)
})
