/**
 * The portal's MDX page data: its shape, and the helpers that go with it.
 *
 * One definition for the whole portal — the plugin that generates the data,
 * the `virtual:portal-pages` declaration, and every consumer all refer back
 * to this file.
 *
 * It is kept apart from the plugin because the plugin reads the file system.
 * Nothing here may depend on `node:*`, or importing it from the app would
 * pull build-time code into the browser bundle.
 */

import picomatch from 'picomatch'
import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router'

export type PortalRoute = RouteObject & {
  lazy?: () => Promise<{ Component: ComponentType }>
}

/**
 * The documented frontmatter fields, for autocompletion and type safety.
 *
 * Use this when narrowing with `Pick`, because `MdxFrontmatter` carries an
 * index signature that would turn picked fields into required ones.
 */
export type KnownFrontmatter = {
  /** Explicit canonical URL. Allows a named home.mdx instead of index.mdx. */
  slug?: string
  /** False for contentless navigation definitions that do not have a page. */
  route?: boolean
  navigation?: {
    parent?: string
    title?: string
    pageTitle?: string
    /** Override the child page link's badge; null hides it. */
    pageStatus?: string | null
    /** External navigation destination, without a local content page. */
    href?: string
    dividerBefore?: boolean
    order?: number
    kind?: 'group' | 'heading' | 'platform' | 'placeholder'
    platform?: 'web' | 'ios' | 'android'
    hidden?: boolean
  }
  /** Old URL fragments that now belong to other pages. */
  legacyFragments?: Record<string, string>
  /** Old fragments of the removed Events tab, used by its redirects only. */
  legacyEventsFragments?: Record<string, string>
  /** Old fragments of the removed Demos tab, used by its redirects only. */
  legacyDemosFragments?: Record<string, string>
  /** Former URL prefixes for all descendant pages, including TSX routes. */
  legacyPrefixes?: string[]
  /**
   * If set:
   * - labels the side menu entry when `navigation` is defined
   * - adds page to generated lists (unless `draft` is set)
   * - sets page's H1 text (unless `contentTitle` is set)
   * - sets browser tab title
   * - sets side menu link text (unless `menuTitle` is set)
   * - used in alphabetical ordering of generated lists (unless `order` is set)
   *
   *
   * If not set:
   * - uses the browser tab title of its nearest parent
   * - is not shown in side menu or generated lists
   * - If `showTabs` is `true`, the page inherits the H1 heading of its parent.
   *
   * The side menu uses `navigation.parent` and `navigation.order`,
   * independently of the file path.
   */
  title?: string

  /**
   * Text used in the page's H1 heading.
   *
   * Default: the `title` value is used.
   *
   * Use it to give a page a H1 heading without adding it to the menu. Or to
   * use a different H1 text than `title`.
   */
  contentTitle?: string
  description?: string
  /**
   * A number from -999 to 999, decimals are allowed.
   *
   * Custom ordering of pages.
   *
   * Positive numbers appear before non-ordered pages. Lowest first.
   * Negative numbers appear after non-ordered pages. Lowest first.
   *
   * Non-ordered pages or pages with the same order are sorted alphabetically.
   *
   * Default: `undefined`, which means the page is non-ordered.
   */
  order?: number

  /**
   * Hide the page from the menu and from generated list, such as
   * `<RelatedComponents>` and the `<List*>` components.
   */
  draft?: boolean

  /**
   * Hide the page from the menu, even if it has a `title` set.
   *
   * Also hides it in `<RelatedComponents>` and some `<List*>` components.
   */
  hideInMenu?: boolean

  /**
   * Text used in the side menu link.
   *
   * Default: the `title` value is used.
   *
   * Use it to give the side menu a different text than `title`.
   */
  menuTitle?: string

  /**
   * Render the page heading inside a tab bar.
   *
   * Special case: If the page is named `overview.mdx`, has no `title`, and is
   * the first tab, it redirects to its parent.
   */
  showTabs?: boolean
  hideTabs?: Array<{ title: string }>
  tabs?: Array<{ title: string; key: string }>
  defaultTabs?: Array<{ title: string; key: string }>
  breadcrumb?: Array<{ text: string; href: string }>
  fullscreen?: boolean
  /** Use a page's own print layout, such as a document style preview. */
  printLayout?: 'default' | 'custom'
  hideEditLink?: boolean
  /** Omit component customization guidance on API or translation reference pages. */
  hidePropertiesUsage?: boolean
  componentType?: string
  /** A category id, or `false` to exclude the page from category listings. */
  category?: string | false
  status?: string
  icon?: string
  accordion?: boolean
  search?: string | false
  redirect_from?: string[]
  /** Hides the table of contents for the page. */
  hideToc?: boolean
  /** How many heading levels the table of contents should include, counting from the highest level on the page (excluding h1). Default is `2`. */
  tocDepth?: number
}

/**
 * Frontmatter of an MDX page: the documented fields above, plus anything else
 * the file happens to define, which reads as `unknown`. Frontmatter is
 * free-form, so adding a new field to an MDX file requires no change here.
 */
export type MdxFrontmatter = KnownFrontmatter & Record<string, unknown>

/** A single MDX page, as exposed by the `virtual:portal-pages` module. */
export type MdxNode = {
  fields: {
    slug: string
    sourcePath: string
  }
  frontmatter: MdxFrontmatter
  /** Parent pages, nearest first. Only present when a consumer asks for them. */
  siblings?: MdxNode[]
}

/** A page file found on disk, before it becomes an `MdxNode`. */
export type PageFileInfo = {
  filePath: string
  sourcePath: string
  slug: string
  frontmatter: MdxFrontmatter
  type: 'mdx' | 'tsx'
}

/**
 * Is this the first tab of a tabbed page?
 *
 * Such a page (e.g. `components/table/overview.mdx`) has no route of its
 * own. The parent page already imports and renders it, so the router
 * redirects there instead. Every other tab (`properties`, ...) is a real
 * route.
 */
export function isFirstTabPage(file: PageFileInfo): boolean {
  return Boolean(
    file.type === 'mdx' &&
    file.frontmatter.showTabs &&
    !file.frontmatter.title &&
    file.slug.endsWith('/overview')
  )
}

const orderGroup = (order?: number) => (!order ? 2 : order > 0 ? 1 : 3)

export function resolvePageRedirect(target: string, source: string) {
  const previous = new URL(source, 'https://eufemia.dnb.no')
  const next = new URL(target, previous)
  return (
    next.pathname +
    (next.search || previous.search) +
    (next.hash || previous.hash)
  )
}

export function getPageRedirects(files: PageFileInfo[]) {
  const prefixes = files.flatMap(({ slug, frontmatter }) =>
    (frontmatter.legacyPrefixes ?? []).map((prefix) => ({
      from: prefix.replace(/^\/+|\/+$/g, ''),
      to: slug,
    }))
  )
  const redirects = new Map<
    string,
    { from: string; to: string; fragments: Record<string, string> }
  >()
  for (const file of files) {
    if (file.frontmatter.route === false) {
      continue
    }
    const aliases = [...(file.frontmatter.redirect_from ?? [])]
    for (const prefix of prefixes) {
      if (file.slug.startsWith(prefix.to + '/')) {
        aliases.push('/' + prefix.from + file.slug.slice(prefix.to.length))
      }
    }
    const targetSlug = isFirstTabPage(file)
      ? file.slug.replace(/\/overview$/, '')
      : file.slug
    if (isFirstTabPage(file)) {
      aliases.push('/' + file.slug)

      // The first tab used to be written in info.mdx, so its old /info
      // URLs keep redirecting to the parent page.
      for (const alias of [...aliases]) {
        if (/\/overview\/?$/.test(alias)) {
          aliases.push(alias.replace(/\/overview(\/?)$/, '/info$1'))
        }
      }
    }
    for (const alias of aliases) {
      const from = '/' + alias.replace(/^\/+|\/+$/g, '')
      const to = targetSlug ? '/' + targetSlug + '/' : '/'
      if (from === to.replace(/\/$/, '')) {
        continue
      }
      const previous = redirects.get(from)
      if (previous && previous.to !== to) {
        throw new Error('Conflicting MDX redirect: ' + from)
      }
      redirects.set(from, {
        from,
        to,
        fragments: getRedirectFragments(file, from, to),
      })
    }
  }
  return Array.from(redirects.values())
}

function getRedirectFragments(
  file: PageFileInfo,
  from: string,
  to: string
) {
  const fragments = file.frontmatter.legacyFragments ?? {}

  // Events used to be a tab of their own. A link to the old tab
  // without a fragment opens the Events section of the Properties tab.
  if (file.slug.endsWith('/properties') && from.endsWith('/events')) {
    return {
      '': to + '#events',
      ...fragments,
      ...file.frontmatter.legacyEventsFragments,
    }
  }

  // Demos used to be a tab of their own. They are now the Demos section
  // of the first tab, which the parent page renders.
  if (isFirstTabPage(file) && from.endsWith('/demos')) {
    return {
      '': to + '#demos',
      ...fragments,
      ...file.frontmatter.legacyDemosFragments,
    }
  }

  return fragments
}

/**
 * Orders pages by their frontmatter `order`, the same way the sidebar menu
 * does: a positive order first, unordered pages and 0 in the middle, and a
 * negative order last. Within a group, a lower number comes first.
 */
export function compareByOrder(a?: number, b?: number) {
  const groupA = orderGroup(a)
  const groupB = orderGroup(b)

  if (groupA !== groupB) {
    return groupA - groupB
  }

  return (a ?? 0) - (b ?? 0)
}

const matchers = new Map<string, (slug: string) => boolean>()

/**
 * Does a page's slug match the glob pattern?
 *
 * `*` stays within one path segment and `**` spans any number of them, so
 * `web/elements/*` selects direct children while `web/elements/**\/*`
 * selects pages at any depth below.
 */
export function globPath(node: MdxNode, pattern: string) {
  let isMatch = matchers.get(pattern)

  if (!isMatch) {
    isMatch = picomatch(pattern)
    matchers.set(pattern, isMatch)
  }

  return isMatch(node.fields.slug)
}
