import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { scanPageFiles } from '../client/plugins/portal-pages'
import {
  getPageRedirects,
  isFirstTabPage,
} from '../client/plugins/portal-pages.shared'
import { getSlugFromText } from '../../src/uilib/utils/slug.mjs'
import { themeNames } from '@dnb/eufemia/src/style/themes/capabilities'
import { docsDir, resolveImportCandidates, walk } from './shared/helpers'
import {
  collectRenderedIds,
  createPageTitleResolver,
} from './shared/rendered-ids'

/**
 * Guards links to sections of portal documentation pages, such as
 * `/web/components/table/#sticky-header-demo`, against anchors that no
 * longer exist, e.g. after a heading was renamed.
 *
 * An anchor is valid when the target page renders an element with that id
 * (headings, also from MDX partials, the page title or a literal `id`), or
 * when the page maps it to a new anchor in its `legacyFragments`. Links to
 * an old route are followed through its redirect.
 *
 * React components that a page imports may render ids too, such as the motion
 * studies on the Motion page. Their literal `id` attributes count as well.
 *
 * Links are collected from the documentation pages and from the component
 * sources, whose property descriptions are shown in the portal. Frontmatter
 * is skipped, because `legacyFragments` values may point to ids rendered by
 * React components, which can't be read from the markdown.
 */

const eufemiaSrcDir = path.resolve(docsDir, '../../../dnb-eufemia/src')

const PORTAL_LINK =
  /(?:https:\/\/eufemia\.dnb\.no)?(\/(?:web|uilib)\/[A-Za-z0-9_./-]*?)\/?#([^\s)'"`\]>}*,${]+)(?![^\s)'"`\]>}*,]*\$\{)/g
const SAME_PAGE_LINK = /\]\(#([^\s)]+)\)/g
const FRONTMATTER = /^---\n[\s\S]*?\n---\n/
const IMPORT_SPECIFIER = /import\s+[\s\S]*?\s+from\s+['"]([^'"]+)['"]/g
const LITERAL_ID = /\bid=["']([^"'{}\s]+)["']/g

/** Literal ids rendered by the React components a file imports. */
function collectImportedComponentIds(file: string) {
  const ids: string[] = []
  const source = fs.readFileSync(file, 'utf-8')
  for (const [, specifier] of source.matchAll(IMPORT_SPECIFIER)) {
    const component = resolveImportCandidates(file, specifier).find(
      (candidate) =>
        /\.(tsx|ts)$/.test(candidate) && fs.existsSync(candidate)
    )
    if (component) {
      for (const [, id] of fs
        .readFileSync(component, 'utf-8')
        .matchAll(LITERAL_ID)) {
        ids.push(id)
      }
    }
  }
  return ids
}

const normalizeRoute = (route: string) =>
  '/' + route.replace(/^\/+|\/+$/g, '')

function decodeFragment(fragment: string) {
  try {
    return decodeURIComponent(fragment)
  } catch {
    return fragment
  }
}

function isTestFile(file: string) {
  return /__tests__|\.test\.|\.spec\.|\.stories\./.test(file)
}

describe('portal page anchors', () => {
  const files = scanPageFiles(docsDir)
  const mdxPages = files.filter((page) => page.type === 'mdx')
  const pagesBySlug = new Map(mdxPages.map((page) => [page.slug, page]))
  const resolvePageTitle = createPageTitleResolver(pagesBySlug)

  const idsByRoute = new Map<string, Set<string>>()
  for (const page of mdxPages) {
    if (isFirstTabPage(page)) {
      continue
    }

    const ids = new Set<string>()
    for (const theme of themeNames) {
      for (const { id } of collectRenderedIds(page.filePath, theme)) {
        ids.add(id)
      }
    }

    for (const id of collectImportedComponentIds(page.filePath)) {
      ids.add(id)
    }

    const title = resolvePageTitle(page)
    if (title) {
      ids.add(getSlugFromText(title))
    }

    for (const key of Object.keys(
      page.frontmatter.legacyFragments ?? {}
    )) {
      ids.add(key)
    }

    idsByRoute.set(normalizeRoute(page.slug), ids)
  }

  const redirects = new Map(
    getPageRedirects(files).map((redirect) => [
      normalizeRoute(redirect.from),
      redirect,
    ])
  )

  function findBrokenAnchor(route: string, fragment: string) {
    const redirect = redirects.get(route)
    if (redirect) {
      if (Object.hasOwn(redirect.fragments, fragment)) {
        return false
      }
      route = normalizeRoute(redirect.to)
    }

    const ids = idsByRoute.get(route)
    return Boolean(ids && !ids.has(fragment))
  }

  function routeOfPageFile(file: string) {
    const page = mdxPages.find(({ filePath }) => filePath === file)
    if (!page) {
      return null
    }
    return normalizeRoute(
      isFirstTabPage(page)
        ? page.slug.replace(/\/overview$/, '')
        : page.slug
    )
  }

  const sourceFiles = [
    ...walk(docsDir),
    ...walk(eufemiaSrcDir).filter((file) => /\.tsx?$/.test(file)),
  ].filter((file) => !isTestFile(file))

  it('collects the ids of the served pages', () => {
    // Sanity check so the assertion below can never pass vacuously.
    expect(idsByRoute.size).toBeGreaterThan(300)
    expect(idsByRoute.get('/web/components/button')).toContain('demos')
  })

  // Rendering every served page takes well over the default 5 s timeout.
  it('links only to anchors that exist', () => {
    const broken: string[] = []

    for (const file of sourceFiles) {
      const source = fs
        .readFileSync(file, 'utf-8')
        .replace(FRONTMATTER, (frontmatter) =>
          frontmatter.replace(/[^\n]/g, '')
        )
      const lines = source.split('\n')
      const ownRoute = file.endsWith('.mdx') ? routeOfPageFile(file) : null
      const where = (index: number) =>
        `${path.relative(path.resolve(docsDir, '../../..'), file)}:${index + 1}`

      lines.forEach((line, index) => {
        for (const [, route, fragment] of line.matchAll(PORTAL_LINK)) {
          const anchor = decodeFragment(fragment)
          const target = normalizeRoute(route)
          if (findBrokenAnchor(target, anchor)) {
            broken.push(`${where(index)} → ${target}/#${anchor}`)
          }
        }

        if (ownRoute) {
          for (const [, fragment] of line.matchAll(SAME_PAGE_LINK)) {
            const anchor = decodeFragment(fragment)
            if (findBrokenAnchor(ownRoute, anchor)) {
              broken.push(`${where(index)} → #${anchor}`)
            }
          }
        }
      })
    }

    expect(
      broken,
      'Some links point to an anchor the page does not render. Update the ' +
        'link, or map the old anchor to the new one in the legacyFragments ' +
        'of the page.'
    ).toEqual([])
  }, 120_000)
})
