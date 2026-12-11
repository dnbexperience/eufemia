import fs from 'node:fs'
import path from 'node:path'
import matter from '@11ty/gray-matter'
import type { PageFileInfo } from '../../client/plugins/portal-pages.shared'
import { getSlugFromMdxHeading } from '../../../src/uilib/utils/slug.mjs'
import type { ThemeName } from '@dnb/eufemia/src/style/themes/capabilities'
import { docsDir, resolveImportCandidates } from './helpers'

/**
 * The ids a portal documentation page renders, shared by the tests that
 * guard them, such as `page-ids.test.ts` and `page-anchors.test.ts`.
 */

const MARKDOWN_HEADING_LINE = /^(#{1,6})\s+(\S.*?)\s*$/
const CODE_FENCE_LINE = /^\s*(```+|~~~+)/
const INLINE_CODE_SPAN = /`[^`]*`/g
const LITERAL_ID_ATTRIBUTE = /\bid=["']([^"'{}\s]+)["']/g
const IMPORT_STATEMENT = /import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g
const DEFAULT_IMPORT_NAME = /^([A-Za-z_$][\w$]*)/
const VISIBILITY_BY_THEME_TAG =
  /<(\/?)VisibilityByTheme(?!\.)([^>]*?)(\/?)>/
const VISIBLE_FOR_THEMES = /\bvisible=("[^"]*"|\{[\s\S]*\})/
const HIDDEN_FOR_THEMES = /\bhidden=("[^"]*"|\{[\s\S]*\})/

export type RenderedId = {
  id: string

  /** Docs-relative path of the file that renders it, for the failure report. */
  sourceFile: string
}

/**
 * Remove fenced code blocks, so documented markup does not count as rendered
 * output. Inline code is kept, because it is part of a heading's text and
 * therefore part of its slug.
 */
export function stripCodeFences(markdown: string): string {
  const keptLines: string[] = []
  let insideFence = false
  let openingMarker = ''

  for (const line of markdown.split('\n')) {
    const fence = CODE_FENCE_LINE.exec(line)
    if (fence) {
      const marker = fence[1][0]
      if (!insideFence) {
        insideFence = true
        openingMarker = marker
      } else if (marker === openingMarker) {
        insideFence = false
      }
      continue
    }
    if (!insideFence) {
      keptLines.push(line)
    }
  }

  return keptLines.join('\n')
}

/**
 * Whether a `VisibilityByTheme` prop value names the given theme. The value
 * may be a string, an array of strings, or an array of theme objects, so it
 * is enough that the theme name appears somewhere inside it.
 */
function namesTheme(propValue: string, theme: ThemeName): boolean {
  return new RegExp(`\\b${theme}\\b`).test(propValue)
}

/** Whether a `VisibilityByTheme` renders its children for the given theme. */
function isVisibleForTheme(attributes: string, theme: ThemeName): boolean {
  // "visible" takes precedence over "hidden", as it does in the component.
  const visible = VISIBLE_FOR_THEMES.exec(attributes)
  if (visible) {
    return namesTheme(visible[1], theme)
  }

  const hidden = HIDDEN_FOR_THEMES.exec(attributes)
  if (hidden) {
    return !namesTheme(hidden[1], theme)
  }

  return true
}

/**
 * Remove the `VisibilityByTheme` branches that the given theme does not
 * render. Two branches that no theme renders together are free to repeat the
 * same heading, so they must never be compared against each other.
 */
export function stripBranchesHiddenFromTheme(
  markdown: string,
  theme: ThemeName
): string {
  const keptLines: string[] = []
  const openBranches: boolean[] = []

  for (const line of markdown.split('\n')) {
    const tag = VISIBILITY_BY_THEME_TAG.exec(line)
    if (tag) {
      const [, isClosingTag, attributes, isSelfClosing] = tag
      if (isClosingTag) {
        openBranches.pop()
      } else if (!isSelfClosing) {
        openBranches.push(isVisibleForTheme(attributes, theme))
      }
      continue
    }

    if (openBranches.every(Boolean)) {
      keptLines.push(line)
    }
  }

  return keptLines.join('\n')
}

/**
 * The ids one markdown body renders on its own: heading anchors and literal
 * `id` attributes. Partials it renders are not included.
 */
export function collectIdsInMarkdown(
  markdown: string,
  sourceFile: string
): RenderedId[] {
  const renderedIds: RenderedId[] = []

  for (const line of markdown.split('\n')) {
    const heading = MARKDOWN_HEADING_LINE.exec(line)
    if (heading) {
      const id = getSlugFromMdxHeading(line)
      if (id) {
        renderedIds.push({ id, sourceFile })
      }
      continue
    }

    const lineWithoutInlineCode = line.replace(INLINE_CODE_SPAN, '')

    LITERAL_ID_ATTRIBUTE.lastIndex = 0
    let attribute: RegExpExecArray | null
    while (
      (attribute = LITERAL_ID_ATTRIBUTE.exec(lineWithoutInlineCode)) !==
      null
    ) {
      renderedIds.push({ id: attribute[1], sourceFile })
    }
  }

  return renderedIds
}

/**
 * The MDX file an import specifier points to, or null when it resolves to
 * something else (a React component, a package, a missing path).
 */
function resolveImportedMdxFile(
  importingFile: string,
  specifier: string
): string | null {
  for (const candidate of resolveImportCandidates(
    importingFile,
    specifier
  )) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate.endsWith('.mdx') ? candidate : null
    }
  }
  return null
}

/**
 * The MDX partials a markdown body renders, listed once per render. An import
 * is not a render: it may go unused, be handed to a component as a prop, or be
 * placed several times. Only default imports can name a partial, so named
 * imports are ignored.
 */
function listRenderedPartials(
  importingFile: string,
  markdown: string
): string[] {
  const renderedPartials: string[] = []
  const markup = markdown.replace(IMPORT_STATEMENT, '')

  IMPORT_STATEMENT.lastIndex = 0
  let statement: RegExpExecArray | null
  while ((statement = IMPORT_STATEMENT.exec(markdown)) !== null) {
    const componentName = DEFAULT_IMPORT_NAME.exec(
      statement[1].trim()
    )?.[1]
    if (!componentName) {
      continue
    }

    const partialFile = resolveImportedMdxFile(importingFile, statement[2])
    if (!partialFile) {
      continue
    }

    const elementCount =
      markup.match(new RegExp(`<${componentName}[\\s/>]`, 'g'))?.length ??
      0

    // Handed to a component instead of placed directly, so it renders once.
    const isPassedAsValue = new RegExp(
      `\\{\\s*${componentName}\\s*[}.]|=\\{\\s*${componentName}\\b`
    ).test(markup)
    const renderCount = elementCount || (isPassedAsValue ? 1 : 0)

    for (let i = 0; i < renderCount; i++) {
      renderedPartials.push(partialFile)
    }
  }

  return renderedPartials
}

/**
 * Every id a page renders, including the ids of the MDX partials it renders,
 * since those become part of the same document. A partial rendered twice
 * contributes its ids twice, as it does in the browser. Circular imports are
 * cut off by the chain of files already being rendered.
 */
export function collectRenderedIds(
  pageFile: string,
  theme: ThemeName,
  enclosingFiles: ReadonlySet<string> = new Set()
): RenderedId[] {
  const normalizedFile = path.normalize(pageFile)
  if (enclosingFiles.has(normalizedFile)) {
    return []
  }

  const sourceFile = path
    .relative(docsDir, normalizedFile)
    .replace(/\\/g, '/')
  const markdown = stripBranchesHiddenFromTheme(
    stripCodeFences(
      matter(fs.readFileSync(normalizedFile, 'utf-8')).content
    ),
    theme
  )

  const renderedIds = collectIdsInMarkdown(markdown, sourceFile)
  const nestedEnclosingFiles = new Set(enclosingFiles).add(normalizedFile)

  for (const partialFile of listRenderedPartials(
    normalizedFile,
    markdown
  )) {
    renderedIds.push(
      ...collectRenderedIds(partialFile, theme, nestedEnclosingFiles)
    )
  }

  return renderedIds
}

/**
 * Returns a function that gives the title `PortalLayout` renders as the page
 * H1, or undefined when the page renders none.
 *
 * `contentTitle` overrides the title for the heading only. A tab page
 * without a title of its own inherits it from its nearest ancestor page,
 * the way `PortalLayout` merges the parent frontmatter over the current
 * one. So `components/table/properties` renders "Table", and a `## Table`
 * heading in it is a collision.
 */
export function createPageTitleResolver(
  pagesBySlug: ReadonlyMap<string, PageFileInfo>
) {
  return function resolvePageTitle(
    page: PageFileInfo
  ): string | undefined {
    const { contentTitle, title } = page.frontmatter
    if (contentTitle !== undefined) {
      return contentTitle ? String(contentTitle) : undefined
    }
    if (title !== undefined) {
      return title ? String(title) : undefined
    }
    if (!page.frontmatter.showTabs) {
      return undefined
    }

    const parts = page.slug.split('/')
    for (let i = parts.length - 1; i > 0; i--) {
      const ancestor = pagesBySlug.get(parts.slice(0, i).join('/'))
      if (ancestor) {
        return ancestor.frontmatter.title
          ? String(ancestor.frontmatter.title)
          : undefined
      }
    }

    return undefined
  }
}
