import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import matter from '@11ty/gray-matter'
import remarkGfm from 'remark-gfm'
import remarkMdx from 'remark-mdx'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { docsDir, walk, resolveImportCandidates } from './shared/helpers'
import { defaultTabsValue } from '../../src/shared/tags/defaultValues'

/**
 * Guards the section structure of portal documentation pages.
 *
 * - A tab page for Overview, Properties or Accessibility starts with a
 *   heading named after its tab, such as `## Overview`. Overview ends with
 *   an optional `## Demos` section and has no other `##` sections, except
 *   for the `## Components` list of a landing page, which comes before the
 *   demos. There is no Demos tab of its own. In Overview, an optional
 *   `### Preview` comes before `### Import` and
 *   `### Relevant links`. Only a short introduction precedes the preview.
 *   Headings of the MDX partials a tab renders count as part of the tab.
 * - The Properties tab documents events in an `## Events` section, before
 *   `## Translations`. There is no Events tab of its own. The Translations
 *   section holds only the translations table.
 * - Accessibility text is in an Accessibility tab (`accessibility.mdx`),
 *   listed after Properties, not in Overview. A one-sentence introduction
 *   is followed by `### Do and don't`, its first subsection, with a
 *   `**Do**` and a `**Don't**` list. Other text goes in sections after it.
 * - The table of contents lists two levels by default, so a page whose
 *   Overview, before its Demos section, Properties or Accessibility tab has
 *   `####` headings sets `tocDepth: 3` to list them as well.
 * - "Relevant links" only lists links. Other content placed after the list
 *   would be announced as part of the links section, so it belongs in the
 *   description or in a section of its own. `<RelatedComponents />` and MDX
 *   partials, which render their own headings, are allowed.
 */

type Line = { text: string; heading: string | null }

/**
 * Split an MDX body into lines and mark markdown headings.
 * Fenced code blocks are skipped, so a `#` comment is not a heading.
 */
function getLines(body: string): Line[] {
  const lines: Line[] = []
  let fenceMarker = ''

  for (const text of body.split('\n')) {
    const fence = /^\s*(```+|~~~+)/.exec(text)
    if (fence) {
      const marker = fence[1][0]
      if (!fenceMarker) {
        fenceMarker = marker
      } else if (marker === fenceMarker) {
        fenceMarker = ''
      }
      lines.push({ text, heading: null })
      continue
    }

    const isHeading = !fenceMarker && /^#{1,6}\s+\S/.test(text)
    lines.push({ text, heading: isHeading ? text.trim() : null })
  }

  return lines
}

function getMdxPartialNames(body: string): Set<string> {
  const names = new Set<string>()
  const importRegex = /^import\s+(\w+)\s+from\s+['"][^'"]+\.mdx['"]/gm

  for (const match of body.matchAll(importRegex)) {
    names.add(match[1])
  }

  return names
}

/**
 * The headings an MDX file renders, including the headings of the MDX
 * partials it renders, at the place where it renders them.
 */
function getRenderedHeadings(
  file: string,
  body: string,
  seen = new Set([file])
): string[] {
  const partials = new Map<string, string>()

  for (const [, name, spec] of body.matchAll(
    /^import\s+(\w+)\s+from\s+['"]([^'"]+)['"]/gm
  )) {
    const partial = resolveImportCandidates(file, spec).find(
      (candidate) => candidate.endsWith('.mdx') && fs.existsSync(candidate)
    )
    if (partial) {
      partials.set(name, partial)
    }
  }

  return getLines(body).flatMap(({ text, heading }) => {
    if (heading) {
      return [heading]
    }

    const partial = partials.get(/^\s*<(\w+)\s*\/>\s*$/.exec(text)?.[1])
    if (!partial || seen.has(partial)) {
      return []
    }

    return getRenderedHeadings(
      partial,
      matter(fs.readFileSync(partial, 'utf-8')).content,
      new Set([...seen, partial])
    )
  })
}

const LINK_ITEM = /^\s*(?:[-*]|\d+\.)\s+\[/

/**
 * A tab key is either relative to the page, such as "/overview", or a full
 * path, such as "/web/components/number-format/overview".
 */
function getTabFile(file: string, key: string) {
  const tabPath = key.replace(/^\//, '')
  return tabPath.includes('/')
    ? path.normalize(`${tabPath}.mdx`)
    : path.join(file.replace(/\.mdx$/, ''), `${tabPath}.mdx`)
}

describe('portal page sections', () => {
  const pages = walk(docsDir)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => {
      const { data, content } = matter(fs.readFileSync(file, 'utf-8'))
      return { file: path.relative(docsDir, file), data, body: content }
    })
  const pagesByFile = new Map(pages.map((page) => [page.file, page]))
  const tabTitles = ['Overview', 'Properties', 'Accessibility']
  const missingTabFiles: string[] = []

  const tabPages = pages.flatMap(({ file, data }) => {
    if (data.showTabs !== true) {
      return []
    }

    const tabs: Array<{ title: string; key: string }> =
      data.tabs || defaultTabsValue

    return tabs.flatMap(({ title, key }) => {
      const tabFile = getTabFile(file, key)
      const tabPage = pagesByFile.get(tabFile)

      if (title === 'Accessibility' && !tabPage) {
        missingTabFiles.push(`${file}: ${tabFile}`)
      }

      // A tab whose key is the page itself, such as the Overview tab of a
      // guide, has the page title as its heading.
      if (!tabTitles.includes(title) || !tabPage || tabFile === file) {
        return []
      }

      const headings = getRenderedHeadings(
        path.join(docsDir, tabFile),
        tabPage.body
      )

      return [
        {
          file,
          title,
          tabFile,
          headings,
          tocDepth: tabPage.data.tocDepth ?? data.tocDepth,
        },
      ]
    })
  })

  it('scans a meaningful number of MDX files', () => {
    expect(pages.length).toBeGreaterThan(50)
    expect(tabPages.length).toBeGreaterThan(50)
  })

  it('writes the Overview tab in overview.mdx, not info.mdx', () => {
    // An info.mdx is no longer a tab, so it would become a page of its own.
    const offenders = pages
      .map(({ file }) => file)
      .filter((file) => path.basename(file) === 'info.mdx')

    expect(
      offenders,
      `These files use the old name of the Overview tab:\n` +
        offenders.join('\n') +
        `\n\nRename each of them to overview.mdx.`
    ).toEqual([])
  })

  it('documents events in properties.mdx, not events.mdx', () => {
    // Events are part of the Properties tab, so an events.mdx would become
    // a page of its own without a tab.
    const offenders = pages
      .map(({ file }) => file)
      .filter((file) => path.basename(file) === 'events.mdx')

    expect(
      offenders,
      `These files use the removed Events tab:\n` +
        offenders.join('\n') +
        `\n\nMove their content into the "## Events" section of the ` +
        `properties.mdx next to them.`
    ).toEqual([])
  })

  it('writes demos in the Overview tab, not demos.mdx', () => {
    // A landing page can still have an Examples tab written in demos.mdx.
    const examplesTabs = new Set(
      pages.flatMap(({ file, data }) =>
        (data.tabs || [])
          .filter(({ title }) => title === 'Examples')
          .map(({ key }) => getTabFile(file, key))
      )
    )
    const offenders = pages
      .filter(
        ({ file, data }) =>
          (path.basename(file) === 'demos.mdx' &&
            !examplesTabs.has(file)) ||
          data.tabs?.some(({ title }) => title === 'Demos')
      )
      .map(({ file }) => file)

    expect(
      offenders,
      `These files use the removed Demos tab:\n` +
        offenders.join('\n') +
        `\n\nMove their content into a "## Demos" section at the end of the ` +
        `overview.mdx next to them, and remove the Demos tab from the ` +
        `"tabs" of the page.`
    ).toEqual([])
  })

  it('shows the Components list of a landing page before its demos', () => {
    const offenders = pages
      .filter(({ data }) =>
        data.tabs?.some(({ title }) => title === 'Components')
      )
      .filter(({ file, body }) => {
        const headings = getRenderedHeadings(
          path.join(docsDir, file),
          body
        )
        const components = headings.indexOf('## Components')
        const demos = headings.indexOf('## Demos')
        return demos > -1 && components > demos
      })
      .map(({ file }) => file)

    expect(
      offenders,
      `These landing pages show their demos before the Components list:\n` +
        offenders.join('\n') +
        `\n\nRender the Components list in overview.mdx, before "## Demos".`
    ).toEqual([])
  })

  it('puts the Events section before Translations in the Properties tab', () => {
    const offenders = tabPages
      .filter(({ title, headings }) => {
        const events = headings.indexOf('## Events')
        const translations = headings.indexOf('## Translations')
        return (
          title === 'Properties' &&
          events > -1 &&
          translations > -1 &&
          events > translations
        )
      })
      .map(({ tabFile }) => tabFile)

    expect(
      offenders,
      `These Properties tabs list "## Translations" before "## Events":\n` +
        offenders.join('\n')
    ).toEqual([])
  })

  it('keeps the events of the Properties tab inside its Events section', () => {
    const offenders = tabPages
      .filter(({ title }) => title === 'Properties')
      .flatMap(({ tabFile, headings }) => {
        const sections = headings.filter((heading) => /^## /.test(heading))
        const next = sections[sections.indexOf('## Events') + 1]
        return sections.includes('## Events') &&
          next &&
          next !== '## Translations'
          ? [`${tabFile}: ${next}`]
          : []
      })

    expect(
      offenders,
      `These Properties tabs have a "##" section right after "## Events":\n` +
        offenders.join('\n') +
        `\n\nUse "###" for the sections that belong to the events.`
    ).toEqual([])
  })

  it('keeps other sections out of the Translations section of the Properties tab', () => {
    const offenders = tabPages
      .filter(({ title }) => title === 'Properties')
      .flatMap(({ tabFile, headings }) => {
        const start = headings.indexOf('## Translations')
        if (start === -1) {
          return []
        }

        const rest = headings.slice(start + 1)
        const end = rest.findIndex((heading) => /^## /.test(heading))
        return (end === -1 ? rest : rest.slice(0, end)).map(
          (heading) => `${tabFile}: ${heading}`
        )
      })

    expect(
      offenders,
      `These Properties tabs have headings inside "## Translations":\n` +
        offenders.join('\n') +
        `\n\nMove them to the section they document, such as "## Properties".`
    ).toEqual([])
  })

  it('keeps the accessibility text of a page in its Accessibility tab', () => {
    const offenders = tabPages
      .filter(({ title }) => title === 'Overview')
      .flatMap(({ tabFile, headings }) => {
        // Demos may be named after what they show, such as accessible overflow.
        const demos = headings.indexOf('## Demos')
        return (demos > -1 ? headings.slice(0, demos) : headings)
          .filter((heading) => /accessib/i.test(heading))
          .map((heading) => `${tabFile}: ${heading}`)
      })

    expect(
      offenders,
      `These Overview tabs have accessibility sections:\n` +
        offenders.join('\n') +
        `\n\nMove them to the accessibility.mdx next to them, and list the ` +
        `Accessibility tab in the "tabs" of the page.`
    ).toEqual([])
  })

  it('lists an Accessibility tab for each accessibility.mdx', () => {
    const listed = new Set(
      tabPages
        .filter(({ title }) => title === 'Accessibility')
        .map(({ tabFile }) => tabFile)
    )
    const unlisted = pages
      .filter(
        ({ file, data }) =>
          path.basename(file) === 'accessibility.mdx' &&
          data.showTabs === true &&
          !data.title &&
          !listed.has(file)
      )
      .map(({ file }) => file)

    expect(
      [...unlisted, ...missingTabFiles],
      `These Accessibility tabs and accessibility.mdx files don't match:\n` +
        [...unlisted, ...missingTabFiles].join('\n') +
        `\n\nList each accessibility.mdx in the "tabs" of its page, after ` +
        `Properties, and point each Accessibility tab to an existing file.`
    ).toEqual([])
  })

  it('lists the Accessibility tab after Properties', () => {
    const offenders = pages
      .filter(({ data }) => data.showTabs === true && data.tabs)
      .filter(({ data }) => {
        const titles = data.tabs.map(({ title }) => title)
        const properties = titles.indexOf('Properties')
        return (
          properties !== -1 &&
          titles.includes('Accessibility') &&
          titles.indexOf('Accessibility') < properties
        )
      })
      .map(({ file }) => file)

    expect(
      offenders,
      `These pages list the Accessibility tab before Properties:\n` +
        offenders.join('\n')
    ).toEqual([])
  })

  it('starts each Accessibility tab with a "Do and don\'t" section', () => {
    const offenders = tabPages
      .filter(({ title }) => title === 'Accessibility')
      .filter(({ tabFile, headings }) => {
        const subsections = headings.filter((heading) =>
          /^### /.test(heading)
        )
        if (subsections[0] !== "### Do and don't") {
          return true
        }

        const lines = getLines(pagesByFile.get(tabFile).body)
        const start = lines.findIndex(
          ({ heading }) => heading === "### Do and don't"
        )
        const end = lines.findIndex(
          ({ heading }, index) =>
            index > start && heading && /^#{1,3} /.test(heading)
        )
        const section = lines
          .slice(start + 1, end === -1 ? undefined : end)
          .map(({ text }) => text.trim())
          .filter(Boolean)
        const dos = section.indexOf('**Do**')
        const donts = section.indexOf("**Don't**")
        return (
          dos === -1 ||
          donts <= dos + 1 ||
          !section[dos + 1].startsWith('- ') ||
          !section[donts + 1]?.startsWith('- ')
        )
      })
      .map(({ tabFile }) => tabFile)

    expect(
      offenders,
      `These Accessibility tabs don't start with a "### Do and don't" ` +
        `section, with a "**Do**" and a "**Don't**" list:\n` +
        offenders.join('\n')
    ).toEqual([])
  })

  it('introduces each Accessibility tab with one sentence', () => {
    const offenders = tabPages
      .filter(({ title }) => title === 'Accessibility')
      .filter(({ tabFile }) => {
        const lines = getLines(pagesByFile.get(tabFile).body)
        const start = lines.findIndex(
          ({ heading }) => heading === '## Accessibility'
        )
        const end = lines.findIndex(
          ({ heading }) => heading === "### Do and don't"
        )
        const intro = lines
          .slice(start + 1, end)
          .map(({ text }) => text.trim())
          .filter(Boolean)
        const sentences = intro
          .join(' ')
          .replace(/`[^`]*`/g, 'code')
          .replace(/\]\([^)]*\)/g, ']')
          .match(/[.!?](?=\s|$)/g)

        return (
          start === -1 ||
          intro.length !== 1 ||
          /^([-*>|<]|\d+\.)/.test(intro[0]) ||
          sentences?.length !== 1
        )
      })
      .map(({ tabFile }) => tabFile)

    expect(
      offenders,
      `These Accessibility tabs don't start with a one-sentence ` +
        `introduction before "### Do and don't":\n` +
        offenders.join('\n') +
        `\n\nKeep the introduction to one sentence, and move other text ` +
        `to sections after the "Do and don't" section.`
    ).toEqual([])
  })

  it('structures each tab around its tab heading', () => {
    const offenders: string[] = []

    for (const { title, tabFile, headings } of tabPages) {
      const otherSections = headings.filter(
        (heading, index) => index > 0 && /^## /.test(heading)
      )
      // Overview can end with the Components list of a landing page, then
      // the demos.
      let unexpectedSections = otherSections
      for (const section of ['## Demos', '## Components']) {
        if (unexpectedSections.at(-1) === section) {
          unexpectedSections = unexpectedSections.slice(0, -1)
        }
      }

      const allSubsections = headings.filter((heading) =>
        /^### /.test(heading)
      )
      const preview =
        title === 'Overview' ? allSubsections.indexOf('### Preview') : -1
      const subsections =
        preview === 0 ? allSubsections.slice(1) : allSubsections
      const imports = subsections.indexOf('### Import')
      const links = subsections.indexOf('### Relevant links')

      if (headings[0] !== `## ${title}`) {
        offenders.push(`${tabFile}: ${headings[0] ?? 'no heading'}`)
      } else if (title === 'Overview' && unexpectedSections.length) {
        offenders.push(`${tabFile}: ${unexpectedSections[0]}`)
      } else if (preview > 0) {
        offenders.push(
          `${tabFile}: ${allSubsections[0]} before ### Preview`
        )
      } else if (imports > 0) {
        offenders.push(`${tabFile}: ${subsections[0]} before ### Import`)
      } else if (imports === 0 && links !== -1 && links !== 1) {
        offenders.push(
          `${tabFile}: ${subsections[1]} between ### Import and ### Relevant links`
        )
      }
    }

    expect(
      offenders,
      `These tab pages don't start with a heading named after their tab, ` +
        `or have other "##" sections:\n` +
        offenders.join('\n') +
        `\n\nStart the page with "## Overview", "## Properties" or ` +
        `"## Accessibility", matching its tab. In Overview, use "###" for ` +
        `the sections below it, also in the MDX partials it renders, and end ` +
        `with an optional "## Components" list and "## Demos" section. Start ` +
        `with "### Import" and "### Relevant links", preceded by ` +
        `"### Preview" when present.`
    ).toEqual([])
  })

  it('keeps the introduction above Preview brief', () => {
    const parser = unified().use(remarkParse).use(remarkMdx).use(remarkGfm)
    const offenders: string[] = []

    for (const { file, body } of pages) {
      const lines = getLines(body)
      const overview = lines.findIndex(
        ({ heading }) => heading === '## Overview'
      )
      const preview = lines.findIndex(
        ({ heading }) => heading === '### Preview'
      )
      if (overview === -1 || preview <= overview) {
        continue
      }

      const intro = lines
        .slice(overview + 1, preview)
        .map(({ text }) => text)
        .join('\n')
      const blocks = parser
        .parse(intro)
        .children.filter(({ type }) => type !== 'definition')

      if (
        blocks.length > 2 ||
        blocks.some(({ type }) => type !== 'paragraph')
      ) {
        offenders.push(file)
      }
    }

    expect(
      offenders,
      `Move lists, code, examples and detailed guidance below "### Preview". ` +
        `Keep at most two short introductory paragraphs above it:\n` +
        offenders.join('\n')
    ).toEqual([])
  })

  it('lists the "####" headings of the tabs, before the Demos section, in the table of contents', () => {
    const offenders = new Set<string>()

    for (const { file, title, headings, tocDepth } of tabPages) {
      const demos = headings.indexOf('## Demos')
      if (
        !(tocDepth >= 3) &&
        (title === 'Overview' && demos > -1
          ? headings.slice(0, demos)
          : headings
        ).some((heading) => /^#### /.test(heading))
      ) {
        offenders.add(file)
      }
    }

    expect(
      [...offenders],
      `These pages have "####" headings in their Overview, before the ` +
        `Demos section, Properties or Accessibility tab, which the table of ` +
        `contents doesn't list:\n` +
        [...offenders].join('\n') +
        `\n\nAdd "tocDepth: 3" to the frontmatter of the page.`
    ).toEqual([])
  })

  it('names demos after what makes them different', () => {
    const offenders = tabPages.flatMap(
      ({ file, title, tabFile, headings }) => {
        if (title !== 'Overview') {
          return []
        }

        const pageTitle = String(pagesByFile.get(file)?.data.title ?? '')
        const demosStart = headings.indexOf('## Demos')
        if (demosStart === -1) {
          return []
        }

        return headings
          .slice(demosStart + 1)
          .filter((heading) => /^#{3,6}\s/.test(heading))
          .flatMap((heading) => {
            const text = heading
              .replace(/^#+\s+/, '')
              .replace(/\s*\\?\{#[^}]*\\?\}\s*$/, '')
            const plain = text.replace(/`/g, '')
            const problems = [
              /\]\(/.test(text) && 'has a link',
              plain.length > 40 && 'is longer than 40 characters',
              /^(Basic usage|Basic example|Example|Demo|To showcase)\b/i.test(
                plain
              ) && 'starts with a word that only says it is a demo',
              pageTitle &&
                (plain === pageTitle ||
                  plain.startsWith(`${pageTitle} `)) &&
                `starts with the page title "${pageTitle}"`,
            ].filter(Boolean)

            return problems.length
              ? [`${tabFile}: "${text}" ${problems.join(', ')}`]
              : []
          })
      }
    )

    expect(
      offenders,
      `These demo headings don't follow the naming guidelines ` +
        `(/web/contribute/guidelines/documentation/#demo-headings):\n` +
        offenders.join('\n')
    ).toEqual([])
  })

  it('only lists links in "Relevant links"', () => {
    const offenders: string[] = []

    for (const { file, body } of pages) {
      const partials = getMdxPartialNames(body)
      let inLinks = false

      for (const { text, heading } of getLines(body)) {
        if (heading) {
          inLinks = /^#+ Relevant links\b/.test(heading)
          continue
        }

        const line = text.trim()
        const element = /^<(\w+)[^>]*\/>$/.exec(line)?.[1] ?? ''
        const isAllowed =
          !line ||
          LINK_ITEM.test(text) ||
          element === 'RelatedComponents' ||
          partials.has(element)

        if (inLinks && !isAllowed) {
          offenders.push(`${file}: ${line.slice(0, 60)}`)
          break
        }
      }
    }

    expect(
      offenders,
      `These pages have content other than links in "Relevant links":\n` +
        offenders.join('\n') +
        `\n\nMove the content to the description or into a section of its own.`
    ).toEqual([])
  })
})
