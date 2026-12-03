import {
  createElement,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { ReactNode, RefObject } from 'react'
import useLayoutEffect from '@dnb/eufemia/src/shared/helpers/useIsomorphicLayoutEffect'
import { TableOfContent } from '@dnb/eufemia/src/extensions'
import type { TableOfContentSection } from '@dnb/eufemia/src/extensions/table-of-content'
import '@dnb/eufemia/src/extensions/table-of-content/style'
import { PortalTocData, readInitialToc } from './PortalTocData'
import type { PortalTocSnapshot } from './PortalTocData'

const HEADING_SELECTOR = 'h1, h2, h3, h4, h5, h6'

type PageHeading = {
  element?: HTMLElement
  id: string
  text: ReactNode
  signature: string
  level: number
}

export default function PortalToc({
  maxDepth,
  pathname = '',
}: {
  maxDepth?: number
  pathname?: string
}) {
  const serverData = useContext(PortalTocData)
  const [initialData] = useState(
    () => serverData ?? readInitialToc(pathname)
  )
  const { headings, currentSectionOffset, resolvedPath } = usePageHeadings(
    initialData,
    pathname
  )

  const sections = useMemo<TableOfContentSection[]>(
    () =>
      headings.map(({ text, id, level }) => ({
        text,
        id,
        level,
      })),
    [headings]
  )
  const navRef = useRef<HTMLElement>(null)
  const hasToc = headings.some(({ level }) => level > 1)
  useSidebarEdge(navRef, resolvedPath, hasToc)

  if (!initialData && !headings.length) {
    return <template data-portal-toc-depth={maxDepth ?? 2} />
  }

  return (
    <>
      {initialData && (
        <script
          id="portal-toc-data"
          type="application/json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(initialData).replace(/</g, '\\u003c'),
          }}
        />
      )}
      {hasToc && (
        <TableOfContent.Data
          key={resolvedPath}
          ref={navRef}
          id="portal-page-toc"
          locale="en-GB"
          includeH1
          expandedStorageKey="portal-toc-expanded"
          data={sections}
          currentSectionOffset={currentSectionOffset}
          maxDepth={maxDepth}
          sticky={false}
          animateChanges={false}
        />
      )}
    </>
  )
}

function useSidebarEdge(
  navRef: RefObject<HTMLElement>,
  key: string,
  hasToc: boolean
) {
  useLayoutEffect(() => {
    const nav = navRef.current
    const grid = nav?.parentElement?.parentElement
    const scroll = nav?.querySelector<HTMLElement>(
      '.dnb-table-of-content__scroll'
    )
    if (!grid || !scroll) {
      return
    }

    const remainingScroll = () =>
      scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop

    let footerOffset = -1
    const fit = () => {
      if (!nav.classList.contains('dnb-table-of-content--sidebar')) {
        return
      }
      const offset = Math.max(
        0,
        Math.ceil(window.innerHeight - grid.getBoundingClientRect().bottom)
      )
      if (offset === footerOffset) {
        return
      }

      footerOffset = offset
      nav.style.setProperty('--portal-toc-footer-offset', offset + 'px')
    }

    let previousHeight = scroll.clientHeight
    const observer = new ResizeObserver(() => {
      fit()
      const height = scroll.clientHeight
      if (
        height < previousHeight &&
        nav.classList.contains('dnb-table-of-content--sidebar')
      ) {
        keepLinkVisible(previousHeight - height)
      }
      previousHeight = height
    })

    // Keep the end of the list or a visible active link in view as it shrinks.
    const keepLinkVisible = (heightLost: number) => {
      const focused = document.activeElement
      const focusInList = scroll.contains(focused)
      if (
        !focusInList &&
        scroll.scrollTop > 0 &&
        remainingScroll() <= heightLost + 1
      ) {
        scroll.scrollTop = scroll.scrollHeight
        return
      }

      const activeLink = focusInList
        ? focused
        : scroll.querySelector('[aria-current="location"]')
      if (activeLink) {
        const link = activeLink.getBoundingClientRect()
        const bottom = scroll.getBoundingClientRect().bottom
        const padding = parseFloat(getComputedStyle(scroll).paddingBottom)
        const clipped = link.bottom + padding - bottom
        if (clipped > 0 && link.top < bottom + heightLost) {
          scroll.scrollTop += Math.ceil(clipped)
        }
      }
    }

    const showLastLink = (event: FocusEvent) => {
      if (!nav.classList.contains('dnb-table-of-content--sidebar')) {
        return
      }

      const links = scroll.querySelectorAll('a[href]')
      if (event.target === links[links.length - 1]) {
        scroll.scrollTop = scroll.scrollHeight
      }
    }

    observer.observe(grid)
    observer.observe(scroll)
    window.addEventListener('scroll', fit, { passive: true })
    scroll.addEventListener('focusin', showLastLink)
    fit()

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', fit)
      scroll.removeEventListener('focusin', showLastLink)
    }
  }, [navRef, key, hasToc])
}

/**
 * Every heading the page offers an anchor link to, in document order,
 * kept in step with content that mounts after the first render.
 */
function usePageHeadings(
  initialData: PortalTocSnapshot | null,
  pathname: string
) {
  const [resolvedPath, setResolvedPath] = useState(pathname)
  const [headings, setHeadings] = useState<PageHeading[]>(
    () =>
      initialData?.headings.map(({ text, ...heading }) => ({
        ...heading,
        signature: JSON.stringify(text),
        text: text.map((part, index) =>
          typeof part === 'string'
            ? wrapLabel(part)
            : createElement('code', { key: index }, wrapLabel(part.code))
        ),
      })) ?? []
  )
  const [currentSectionOffset, setCurrentSectionOffset] = useState(0)

  useLayoutEffect(() => {
    const content = document.querySelector('main')
    if (!content) {
      return
    }

    let animationFrameId = 0

    const rescan = () => {
      animationFrameId = 0
      const style = getComputedStyle(document.documentElement)
      // Allow for browser rounding when an anchor settles below the sticky header.
      setCurrentSectionOffset(
        (parseFloat(style.scrollPaddingTop) || 0) +
          (parseFloat(style.fontSize) || 16) / 2
      )
      setHeadings((current) => {
        const found = readHeadings(content)
        return isSameHeadings(current, found) ? current : found
      })
      setResolvedPath(pathname)
    }

    const scheduleRescan = () => {
      if (!animationFrameId) {
        animationFrameId = requestAnimationFrame(rescan)
      }
    }

    rescan()

    const observer = new MutationObserver((mutations) => {
      if (
        mutations.some(
          ({ target }) =>
            !(
              target instanceof Element ? target : target.parentElement
            )?.closest('.dnb-table-of-content')
        )
      ) {
        scheduleRescan()
      }
    })
    observer.observe(content, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['id', 'hidden', 'class', 'style'],
    })
    window.addEventListener('resize', scheduleRescan)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', scheduleRescan)
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId)
      }
    }
  }, [pathname])

  return { headings, currentSectionOffset, resolvedPath }
}

function readHeadings(content: HTMLElement) {
  const headings: PageHeading[] = []

  const elements = Array.from(
    content.querySelectorAll<HTMLElement>(HEADING_SELECTOR)
  )

  for (const element of elements) {
    // Modals mark background content aria-hidden without visually hiding it.
    if (
      !element.getClientRects().length ||
      element.closest(
        '[hidden], .dnb-live-code-editor, .dnb-table-of-content'
      ) ||
      getComputedStyle(element).visibility === 'hidden'
    ) {
      continue
    }
    const anchor = element.querySelector<HTMLAnchorElement>(
      'a.anchor-hash[id]'
    )

    if (anchor) {
      headings.push({
        element,
        id: anchor.id,
        ...titleOf(element),
        level: Number(element.tagName[1]),
      })
    }
  }

  return headings
}

/** The heading as it reads, without the anchor link and its live region. */
function titleOf(heading: HTMLElement) {
  const title = heading.cloneNode(true) as HTMLElement

  title
    .querySelectorAll('.anchor-hash, .dnb-aria-live')
    .forEach((element) => element.remove())

  const readText = (node: Node): ReactNode => {
    if (node.nodeType === Node.TEXT_NODE) {
      return wrapLabel(node.textContent)
    }
    if (node instanceof HTMLElement && node.tagName === 'CODE') {
      return createElement(
        'code',
        { key: Array.from(node.parentNode.childNodes).indexOf(node) },
        wrapLabel(node.textContent)
      )
    }
    return Array.from(node.childNodes).map(readText)
  }

  return { text: readText(title), signature: title.innerHTML }
}

function isSameHeadings(current: PageHeading[], found: PageHeading[]) {
  return (
    current.length === found.length &&
    current.every(
      (heading, index) =>
        heading.element === found[index].element &&
        heading.signature === found[index].signature &&
        heading.id === found[index].id &&
        heading.level === found[index].level
    )
  )
}

function wrapLabel(text: string): ReactNode {
  return text
    .split(/(?<=\.)/)
    .map((part, index) => [
      index > 0 && createElement('wbr', { key: index }),
      part,
    ])
}
