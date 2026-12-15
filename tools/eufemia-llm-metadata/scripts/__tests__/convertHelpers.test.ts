import fs from 'fs'
import os from 'os'
import path from 'path'
import { vi } from 'vitest'
import matter from '@11ty/gray-matter'

vi.mock('prettier', () => ({
  format: async (code: string) => code,
  default: { format: async (code: string) => code },
}))

import {
  buildLlmsText,
  convertMdxToMd,
  extractDescriptionFromMdx,
  extractTitleFromMdx,
  formatUnhandledStandaloneMdxWarnings,
  findUnhandledStandaloneMdxComponents,
  findEntryMdxFiles,
  findSourceInfo,
  loadTsDocsForDocPath,
  recordUnhandledStandaloneMdxWarning,
  resetUnhandledStandaloneMdxWarnings,
  toPublicUrl,
  toSlugAndDir,
} from '../../src/convertHelpers.ts'

describe('convertMdxToMd', () => {
  it('can omit separately indexed MDX imports while keeping the default full conversion', async () => {
    const root = fs.mkdtempSync(
      path.join(os.tmpdir(), 'mdx-search-source-')
    )
    try {
      const inputPath = path.join(root, 'button.mdx')
      const demosPath = path.join(root, 'demos.mdx')
      fs.writeFileSync(
        inputPath,
        "import Info from './_info.mdx'\n\n<Info />"
      )
      fs.writeFileSync(
        path.join(root, '_info.mdx'),
        "import Demos from './demos.mdx'\n\n## Overview\nOverview prose.\n<Demos />"
      )
      fs.writeFileSync(demosPath, '## Primary button\nDemo prose.')
      const convert = (excludeMdxPaths?: ReadonlySet<string>) =>
        convertMdxToMd({
          inputPath,
          docsRoot: root,
          docsBaseRoot: root,
          prettierConfig: {},
          includeFrontmatter: false,
          state: { mdxCache: new Map(), inProgress: new Set() },
          excludeMdxPaths,
        })
      expect(await convert()).toContain('Demo prose.')
      const search = await convert(new Set([demosPath]))
      expect(search).toContain('Overview prose.')
      expect(search).not.toContain('Demo prose.')
      expect(search).not.toContain('<Demos')
    } finally {
      fs.rmSync(root, { recursive: true, force: true })
    }
  })
  it('keeps only top-level title and description in generated YAML', async () => {
    const root = fs.mkdtempSync(
      path.join(os.tmpdir(), 'mdx-navigation-yaml-')
    )
    try {
      const inputPath = path.join(root, 'button.mdx')
      fs.writeFileSync(
        inputPath,
        [
          '---',
          'title: Button',
          'description: Use Button for actions.',
          'navigation:',
          '  title: Actions',
          '  description: Menu description',
          'tabs:',
          '  - title: Overview',
          '    key: /overview',
          '---',
          '',
          'Button documentation.',
        ].join('\n')
      )
      const output = await convertMdxToMd({
        inputPath,
        docsRoot: root,
        docsBaseRoot: root,
        prettierConfig: {},
        includeFrontmatter: true,
        state: { mdxCache: new Map(), inProgress: new Set() },
      })
      expect(matter(output).data).toEqual({
        title: 'Button',
        description: 'Use Button for actions.',
      })
    } finally {
      fs.rmSync(root, { recursive: true, force: true })
    }
  })
  beforeEach(() => {
    resetUnhandledStandaloneMdxWarnings()
  })

  it('includes the experimental notice once when composing Chat documentation', async () => {
    const root = fs.mkdtempSync(
      path.join(os.tmpdir(), 'ai-experimental-md-')
    )
    const docsRoot = path.join(root, 'docs')
    const directory = path.join(
      docsRoot,
      'web/patterns-and-extensions/chat/Message'
    )
    fs.mkdirSync(directory, { recursive: true })
    const inputPath = path.join(directory, '../Message.mdx')
    fs.writeFileSync(
      inputPath,
      "---\ntitle: Chat.Message\n---\n\nimport Info from './Message/overview'\n\n<Info />"
    )
    fs.writeFileSync(
      path.join(directory, 'overview.mdx'),
      '## Overview\n\nMessage details.'
    )
    try {
      const output = await convertMdxToMd({
        inputPath,
        docsRoot,
        docsBaseRoot: docsRoot,
        prettierConfig: {},
        includeFrontmatter: true,
        state: { mdxCache: new Map(), inProgress: new Set() },
      })
      expect(output.match(/\*\*Experimental:\*\*/g)).toHaveLength(1)
      expect(output).toContain(
        'The Chat extension and its component APIs may change in the future.'
      )
      expect(output.indexOf('**Experimental:**')).toBeLessThan(
        output.indexOf('## Overview')
      )
      expect(output).toContain('Message details.')
    } finally {
      fs.rmSync(root, { recursive: true, force: true })
    }
  })

  it('finds unhandled standalone MDX components outside code fences', () => {
    const content = [
      '<UnhandledWidget />',
      '<InlineImg />',
      '<Anchor />',
      '<Button />',
      '',
      '- inline <InlineThing />',
      '',
      '```tsx',
      '<CodeOnlyWidget />',
      '```',
      '',
      '<Another.Widget />',
    ].join('\n')

    expect(
      findUnhandledStandaloneMdxComponents(content, {
        importsByFile: new Map([['@dnb/eufemia/src', ['Button']]]),
      })
    ).toEqual(['Another.Widget', 'UnhandledWidget'])
  })

  it('groups repeated unhandled standalone MDX warnings into one summary', () => {
    recordUnhandledStandaloneMdxWarning({
      inputPath: '/repo/docs/web/layout/flex/item.mdx',
      docsRoot: '/repo/docs',
      components: [
        'Examples.UnsupportedAdvanced',
        'Examples.UnsupportedBasic',
      ],
    })
    recordUnhandledStandaloneMdxWarning({
      inputPath: '/repo/docs/web/layout/flex/item/demos.mdx',
      docsRoot: '/repo/docs',
      components: [
        'Examples.UnsupportedBasic',
        'Examples.UnsupportedAdvanced',
      ],
    })

    expect(formatUnhandledStandaloneMdxWarnings()).toBe(
      [
        '[llm-metadata] warnings: unhandled standalone MDX components in 2 files',
        '- Examples.UnsupportedAdvanced, Examples.UnsupportedBasic',
        '  web/layout/flex/item.mdx',
        '  web/layout/flex/item/demos.mdx',
      ].join('\n')
    )
  })

  it('summarizes a component that is unhandled in many files on one line', () => {
    for (const slug of ['accordion', 'anchor', 'avatar', 'badge']) {
      recordUnhandledStandaloneMdxWarning({
        inputPath: `/repo/docs/web/components/${slug}.mdx`,
        docsRoot: '/repo/docs',
        components: ['Preview'],
      })
    }

    expect(formatUnhandledStandaloneMdxWarnings()).toBe(
      [
        '[llm-metadata] warnings: unhandled standalone MDX components in 4 files',
        '- Preview (4 files, such as web/components/accordion.mdx)',
      ].join('\n')
    )
  })

  it('loads TypeScript docs for canonical and legacy web paths only', async () => {
    const nonUilibTsDocs = await loadTsDocsForDocPath(
      'web/get-started/design-for-web/tools.mdx'
    )

    expect(nonUilibTsDocs).toEqual({
      tsDocsDir: null,
      props: {},
      events: {},
      related: [],
    })

    const uilibTsDocs = await loadTsDocsForDocPath(
      path.join('web', 'components', 'breadcrumb.mdx')
    )

    expect(uilibTsDocs.tsDocsDir).not.toBeNull()
    expect(Object.keys(uilibTsDocs.props)).toContain('data')
    expect(
      (
        await loadTsDocsForDocPath(
          path.join('uilib', 'components', 'breadcrumb.mdx')
        )
      ).props
    ).toEqual(uilibTsDocs.props)
  })

  it.each([
    ['forms/Form/Handler.mdx', 'extensions/forms/Form/Handler.mdx'],
    [
      'patterns-and-extensions/sidebar-menu.mdx',
      'extensions/sidebar-menu.mdx',
    ],
    [
      'layout-and-typography/elements/paragraph.mdx',
      'elements/paragraph.mdx',
    ],
  ])('keeps API metadata after moving %s', async (moved, original) => {
    const expected = await loadTsDocsForDocPath(path.join('web', original))
    const actual = await loadTsDocsForDocPath(path.join('web', moved))
    expect(expected.tsDocsDir).not.toBeNull()
    expect(actual).toEqual(expected)
  })

  it('normalizes repeated slashes in slug bases and public url bases', () => {
    expect(
      toSlugAndDir('guides/getting-started.mdx', '////web////')
    ).toEqual({
      slug: '/web/guides/getting-started/',
      dirForExtras: 'web/guides/getting-started/',
    })

    expect(toSlugAndDir('icons.mdx', '////')).toEqual({
      slug: '/icons/',
      dirForExtras: 'icons/',
    })

    expect(
      toPublicUrl('/collections/icons/', 'https://eufemia.dnb.no////')
    ).toBe('https://eufemia.dnb.no/collections/icons/')
  })

  it('replaces PropertiesTable with JSON block', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-json-'))
    const docsRoot = path.join(tmpRoot, 'docs')
    fs.mkdirSync(docsRoot, { recursive: true })

    const docsFile = path.join(docsRoot, 'ButtonDocs.ts')
    fs.writeFileSync(
      docsFile,
      [
        'export const ButtonProperties = {',
        "  size: { doc: 'Size of button', type: 'string' },",
        '};',
      ].join('\n')
    )

    const mdxPath = path.join(docsRoot, 'button.mdx')
    fs.writeFileSync(
      mdxPath,
      [
        "import { ButtonProperties } from './ButtonDocs'",
        '',
        '## Properties',
        '',
        '<PropertiesTable props={ButtonProperties} />',
      ].join('\n')
    )

    const output = await convertMdxToMd({
      inputPath: mdxPath,
      docsRoot,
      docsBaseRoot: docsRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).toContain('```json')
    expect(output).toContain('"size"')
    expect(output).toContain('"Size of button"')
    expect(output).not.toContain('PropertiesTable')
  })

  it.each([
    'forms/Wizard',
    'forms/Form/useSubmit',
    'forms/Form/useTranslation',
    'forms/create-component/useFieldProps',
    'forms/create-component/useValueProps',
  ])('omits component customization guidance from %s', async (page) => {
    const docsRoot = path.resolve(
      '../../packages/dnb-design-system-portal/src/docs'
    )
    const output = await convertMdxToMd({
      inputPath: path.join(docsRoot, 'web', page, 'properties.mdx'),
      docsRoot,
      docsBaseRoot: path.dirname(docsRoot),
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('usageGuidance')
    expect(output).not.toContain(
      'Some properties provide flexibility for specific integrations.'
    )
  })

  it('includes extra attributes when converting PropertiesTable', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-attrs-'))
    const docsRoot = path.join(tmpRoot, 'docs')
    fs.mkdirSync(docsRoot, { recursive: true })

    const docsFile = path.join(docsRoot, 'SliderDocs.ts')
    fs.writeFileSync(
      docsFile,
      [
        'export const SliderFieldProperties = {',
        "  min: { doc: 'Minimum value', type: 'number' },",
        '};',
      ].join('\n')
    )

    const mdxPath = path.join(docsRoot, 'slider.mdx')
    fs.writeFileSync(
      mdxPath,
      [
        "import { SliderFieldProperties } from './SliderDocs'",
        '',
        '## General props',
        '',
        '<PropertiesTable',
        '  props={SliderFieldProperties}',
        '  valueType={["number","Array<number>"]}',
        '  omit={["min"]}',
        '  showDefaultValue',
        '/>',
      ].join('\n')
    )

    const output = await convertMdxToMd({
      inputPath: mdxPath,
      docsRoot,
      docsBaseRoot: docsRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).toContain('"valueType"')
    expect(output).toContain('Array<number>')
    expect(output).toContain('"omit"')
    expect(output).toContain('min')
    expect(output).toContain('"showDefaultValue"')
    expect(output).toContain('"min":')
    expect(output).not.toContain('{valueType}')
  })

  it('replaces TranslationsTable with JSON block using source', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-i18n-'))
    const docsRoot = path.join(tmpRoot, 'docs')
    fs.mkdirSync(docsRoot, { recursive: true })

    const translationsFile = path.join(docsRoot, 'translations.ts')
    fs.writeFileSync(
      translationsFile,
      [
        'export const translations = {',
        "  'en-GB': { Breadcrumb: { label: 'Home' } },",
        "  'nb-NO': { Breadcrumb: { label: 'Hjem' } },",
        '};',
      ].join('\n')
    )

    const mdxPath = path.join(docsRoot, 'breadcrumb.mdx')
    fs.writeFileSync(
      mdxPath,
      [
        "import { translations } from './translations'",
        '',
        '## Translations',
        '',
        '<TranslationsTable source={translations} localeKey="Breadcrumb" />',
      ].join('\n')
    )

    const output = await convertMdxToMd({
      inputPath: mdxPath,
      docsRoot,
      docsBaseRoot: docsRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).toContain('```json')
    expect(output).toContain('"locales"')
    expect(output).toContain('"en-GB"')
    expect(output).toContain('"nb-NO"')
    expect(output).toContain('"Breadcrumb.label"')
    expect(output).toContain('"Home"')
    expect(output).toContain('"Hjem"')
    expect(output).not.toContain('TranslationsTable')
  })

  it('adds title heading from frontmatter when missing', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-title-'))
    const docsRoot = path.join(tmpRoot, 'docs')
    fs.mkdirSync(docsRoot, { recursive: true })

    const mdxPath = path.join(docsRoot, 'title.mdx')
    fs.writeFileSync(
      mdxPath,
      ['---', 'title: Button', '---', '', 'Some intro text.'].join('\n')
    )

    const output = await convertMdxToMd({
      inputPath: mdxPath,
      docsRoot,
      docsBaseRoot: docsRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output.startsWith('# Button')).toBe(true)
    expect(output).toContain('Some intro text.')
  })

  it('prefers contentTitle over title for the heading', async () => {
    const tmpRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), 'mdx-content-title-')
    )
    const docsRoot = path.join(tmpRoot, 'docs')
    fs.mkdirSync(docsRoot, { recursive: true })

    const mdxPath = path.join(docsRoot, 'title.mdx')
    fs.writeFileSync(
      mdxPath,
      [
        '---',
        'title: Button',
        'contentTitle: Button component',
        '---',
        '',
        'Some intro text.',
      ].join('\n')
    )

    const output = await convertMdxToMd({
      inputPath: mdxPath,
      docsRoot,
      docsBaseRoot: docsRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output.startsWith('# Button component')).toBe(true)
  })

  it('inlines imported mdx fragments from Docs aliases', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-imports-'))
    const docsBaseRoot = path.join(tmpRoot, 'src')
    const docsRoot = path.join(docsBaseRoot, 'docs')
    const sectionDir = path.join(docsRoot, 'components', 'breadcrumb')
    fs.mkdirSync(sectionDir, { recursive: true })

    const overviewPath = path.join(sectionDir, 'overview.mdx')
    fs.writeFileSync(
      overviewPath,
      ['## Overview', '', 'Breadcrumb description.'].join('\n')
    )

    const demosPath = path.join(sectionDir, 'demos.mdx')
    fs.writeFileSync(
      demosPath,
      ['## Demos', '', '```tsx', 'render(<div />)', '```'].join('\n')
    )

    const mdxPath = path.join(sectionDir, 'breadcrumb.mdx')
    fs.writeFileSync(
      mdxPath,
      [
        "import BreadcrumbInfo from 'Docs/components/breadcrumb/overview'",
        "import BreadcrumbDemos from 'Docs/components/breadcrumb/demos'",
        '',
        '# Breadcrumb',
        '',
        '<BreadcrumbInfo />',
        '<BreadcrumbDemos />',
      ].join('\n')
    )

    const output = await convertMdxToMd({
      inputPath: mdxPath,
      docsRoot,
      docsBaseRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).toContain('## Overview')
    expect(output).toContain('Breadcrumb description.')
    expect(output).toContain('## Demos')
    expect(output).toContain('render(<div />)')
    expect(output).not.toContain('<BreadcrumbInfo />')
    expect(output).not.toContain('<BreadcrumbDemos />')
  })

  it('replaces ListAllIcons with a markdown icon list', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-icons-'))
    const docsRoot = path.join(tmpRoot, 'docs')
    fs.mkdirSync(docsRoot, { recursive: true })

    const mdxPath = path.join(docsRoot, 'icons.mdx')
    fs.writeFileSync(
      mdxPath,
      [
        "import ListAllIcons from 'dnb-design-system-portal/src/shared/parts/icons/ListAllIcons'",
        '',
        '# Icons',
        '',
        '<ListAllIcons variant="primary" />',
      ].join('\n')
    )

    const output = await convertMdxToMd({
      inputPath: mdxPath,
      docsRoot,
      docsBaseRoot: docsRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('ListAllIcons')
    expect(output).toContain('`bell`')
    expect(output).toContain('Category:')
  })

  it('replaces ListAllBlocks with markdown sections from matching docs', async () => {
    const repoRoot = path.resolve(process.cwd(), '..', '..')
    const docsRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src',
      'docs'
    )
    const docsBaseRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src'
    )
    const inputPath = path.join(
      docsRoot,
      'web',
      'forms',
      'blocks',
      'collection.mdx'
    )

    const output = await convertMdxToMd({
      inputPath,
      docsRoot,
      docsBaseRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('ListAllBlocks')
    expect(output).toContain(
      '## [Block.ChildrenWithAge](/web/forms/blocks/ChildrenWithAge/)'
    )
    expect(output).toContain(
      '`ChildrenWithAge` is a block for entering or displaying children with age.'
    )
  })

  it('replaces ListElements with markdown list items', async () => {
    const repoRoot = path.resolve(process.cwd(), '..', '..')
    const docsRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src',
      'docs'
    )
    const docsBaseRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src'
    )
    const inputPath = path.join(
      docsRoot,
      'web',
      'layout-and-typography',
      'elements.mdx'
    )

    const output = await convertMdxToMd({
      inputPath,
      docsRoot,
      docsBaseRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('ListElements')
    expect(output).toContain(
      '- [Paragraph](/web/layout-and-typography/elements/paragraph/):'
    )
    expect(output).toContain(
      '- [Inline text (span)](/web/layout-and-typography/elements/span/):'
    )
  })

  it('replaces re-exported examples referenced through a namespace import', async () => {
    const repoRoot = path.resolve(process.cwd(), '..', '..')
    const docsRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src',
      'docs'
    )
    const docsBaseRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src'
    )
    const inputPath = path.join(
      docsRoot,
      'web',
      'forms',
      'Iterate',
      'Array',
      'overview.mdx'
    )

    const output = await convertMdxToMd({
      inputPath,
      docsRoot,
      docsBaseRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('<Examples.AnimatedContainer />')
    expect(output).toContain(
      '<Iterate.AnimatedContainer title="Title {itemNo}">'
    )
    expect(output).toContain('text="Add new item"')
  })

  it('replaces imported example aliases referenced through a namespace import', async () => {
    const repoRoot = path.resolve(process.cwd(), '..', '..')
    const docsRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src',
      'docs'
    )
    const docsBaseRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src'
    )
    const inputPath = path.join(
      docsRoot,
      'web',
      'layout-and-typography',
      'layout',
      'flex',
      'item',
      'overview.mdx'
    )

    const output = await convertMdxToMd({
      inputPath,
      docsRoot,
      docsBaseRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('<Examples.BasicSizeExample />')
    expect(output).not.toContain('<Examples.AdvancedSizeExample />')
    expect(output).toContain('FlexItem (8)')
    expect(output).toContain('sizeCount={4}')
  })

  it('replaces namespace-imported example usages that include JSX attributes', async () => {
    const repoRoot = path.resolve(process.cwd(), '..', '..')
    const docsRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src',
      'docs'
    )
    const docsBaseRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src'
    )
    const inputPath = path.join(
      docsRoot,
      'web',
      'forms',
      'Value',
      'Name',
      'overview.mdx'
    )

    const output = await convertMdxToMd({
      inputPath,
      docsRoot,
      docsBaseRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('<Examples.FirstName value="Nora" />')
    expect(output).not.toContain('<Examples.LastName value="Mørk" />')
    expect(output).not.toContain('<Examples.CompanyName value="DNB" />')
    expect(output).toContain('render(<Value.Name.First value="Nora" />)')
    expect(output).toContain('render(<Value.Name.Last value="Mørk" />)')
    expect(output).toContain('render(<Value.Name.Company value="DNB" />)')
  })

  it('injects MDX call-site props into extracted examples that depend on a props object', async () => {
    const repoRoot = path.resolve(process.cwd(), '..', '..')
    const docsRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src',
      'docs'
    )
    const docsBaseRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src'
    )
    const inputPath = path.join(
      docsRoot,
      'web',
      'forms',
      'blocks',
      'ChildrenWithAge',
      'overview.mdx'
    )

    const output = await convertMdxToMd({
      inputPath,
      docsRoot,
      docsBaseRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('<Examples.ChildrenWithAge')
    expect(output).toContain('const props = {}')
    expect(output).toContain(
      "const props = { enableAdditionalQuestions: ['joint-responsibility'] }"
    )
    expect(output).toContain(
      "const props = { enableAdditionalQuestions: ['daycare', 'joint-responsibility'] }"
    )
    expect(output).toContain('<ChildrenWithAgeBlock {...props} />')
  })

  it('replaces nested ColorsTable content with rendered markdown tables', async () => {
    const repoRoot = path.resolve(process.cwd(), '..', '..')
    const docsRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src',
      'docs'
    )
    const docsBaseRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src'
    )
    const inputPath = path.join(
      docsRoot,
      'web',
      'styling-and-themes',
      'legacy-colors.mdx'
    )

    const output = await convertMdxToMd({
      inputPath,
      docsRoot,
      docsBaseRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('ColorTable')
    expect(output).not.toContain('ChangeStyleTheme')
    expect(output).not.toContain('data-visual-test="color-table"')
    expect(output).toContain(
      '| Sample | Type | Brand name | Hex | RGB | Figma Library name | CSS Custom Properties name |'
    )
    expect(output).toContain('`--color-black`')
    expect(output).toContain('## DNB colors')
  })

  it('replaces TokenExample with inline markdown code', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-token-'))
    const docsRoot = path.join(tmpRoot, 'docs')
    fs.mkdirSync(docsRoot, { recursive: true })

    const mdxPath = path.join(docsRoot, 'tokens.mdx')
    fs.writeFileSync(
      mdxPath,
      [
        "import { TokenExample } from './Examples'",
        '',
        '- semantic token: <TokenExample name="--token-color-text-neutral" />',
      ].join('\n')
    )

    const output = await convertMdxToMd({
      inputPath: mdxPath,
      docsRoot,
      docsBaseRoot: docsRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('TokenExample')
    expect(output).toContain(
      '- semantic token: `--token-color-text-neutral`'
    )
  })

  it('removes standalone br tags from markdown output', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-br-'))
    const docsRoot = path.join(tmpRoot, 'docs')
    fs.mkdirSync(docsRoot, { recursive: true })

    const mdxPath = path.join(docsRoot, 'breaks.mdx')
    fs.writeFileSync(
      mdxPath,
      ['## Naming contract', '', '<br />', '', 'Typical examples:'].join(
        '\n'
      )
    )

    const output = await convertMdxToMd({
      inputPath: mdxPath,
      docsRoot,
      docsBaseRoot: docsRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('<br />')
    expect(output).toContain('## Naming contract')
    expect(output).toContain('Typical examples:')
  })

  it('replaces TokenSectionTable with markdown token tables', async () => {
    const repoRoot = path.resolve(process.cwd(), '..', '..')
    const docsRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src',
      'docs'
    )
    const docsBaseRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src'
    )
    const inputPath = path.join(
      docsRoot,
      'web',
      'styling-and-themes',
      'design-tokens',
      'colors.mdx'
    )

    const output = await convertMdxToMd({
      inputPath,
      docsRoot,
      docsBaseRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('TokenSectionTable')
    expect(output).toContain(
      '| Group | Token | DNB Light | DNB Dark | Sbanken Light | Sbanken Dark | Carnegie |'
    )
    expect(output).toContain(
      '| Group | Name | Token | DNB Light | DNB Dark | Sbanken Light | Sbanken Dark | Carnegie |'
    )
    expect(output.indexOf('| First |')).toBeLessThan(
      output.indexOf('| Second |')
    )
    expect(output).toContain('`--token-color-text-neutral`')
    expect(output).toContain('## Text')
  })

  it('replaces RadiusTokenTable with a markdown radius table', async () => {
    const repoRoot = path.resolve(process.cwd(), '..', '..')
    const docsRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src',
      'docs'
    )
    const docsBaseRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src'
    )
    const inputPath = path.join(
      docsRoot,
      'web',
      'styling-and-themes',
      'design-tokens',
      'radius.mdx'
    )

    const output = await convertMdxToMd({
      inputPath,
      docsRoot,
      docsBaseRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('RadiusTokenTable')
    expect(output).not.toContain('```tsx')
    expect(output).toContain(
      '| Token | DNB Light | DNB Dark | Sbanken Light | Sbanken Dark | Carnegie |'
    )
    expect(output.indexOf('`--token-radius-0`')).toBeLessThan(
      output.indexOf('`--token-radius-xs`')
    )
    expect(output.indexOf('`--token-radius-xs`')).toBeLessThan(
      output.indexOf('`--token-radius-sm`')
    )
    expect(output.indexOf('`--token-radius-sm`')).toBeLessThan(
      output.indexOf('`--token-radius-md`')
    )
    expect(output).toContain('`--token-radius-sm`')
    expect(output).toContain('`0.25rem`')
  })

  it('replaces real feature-field PropertiesTable content in docs that import helper exports', async () => {
    const repoRoot = path.resolve(process.cwd(), '..', '..')
    const docsRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src',
      'docs'
    )
    const docsBaseRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src'
    )

    const dateOfBirthPropertiesPath = path.join(
      docsRoot,
      'web',
      'forms',
      'feature-fields',
      'DateOfBirth',
      'properties.mdx'
    )
    const selectCurrencyPropertiesPath = path.join(
      docsRoot,
      'web',
      'forms',
      'feature-fields',
      'SelectCurrency',
      'properties.mdx'
    )

    const [dateOfBirthProperties, selectCurrencyProperties] =
      await Promise.all([
        convertMdxToMd({
          inputPath: dateOfBirthPropertiesPath,
          docsRoot,
          docsBaseRoot,
          prettierConfig: {},
          includeFrontmatter: false,
          state: { mdxCache: new Map(), inProgress: new Set() },
        }),
        convertMdxToMd({
          inputPath: selectCurrencyPropertiesPath,
          docsRoot,
          docsBaseRoot,
          prettierConfig: {},
          includeFrontmatter: false,
          state: { mdxCache: new Map(), inProgress: new Set() },
        }),
      ])

    // The events are part of the properties copy, and the usage guidance
    // is not repeated for their tables.
    expect(dateOfBirthProperties).not.toContain('PropertiesTable')
    expect(dateOfBirthProperties).toContain('```json')
    expect(dateOfBirthProperties).toContain('"onChange"')
    expect(dateOfBirthProperties).toContain('"onBlur"')
    expect(dateOfBirthProperties.match(/"usageGuidance"/g)).toHaveLength(1)

    expect(selectCurrencyProperties).not.toContain('PropertiesTable')
    expect(selectCurrencyProperties).toContain('```json')
    expect(selectCurrencyProperties).toContain('"currencies"')
    expect(selectCurrencyProperties).toContain('"size"')
    expect(selectCurrencyProperties).toContain('"usageGuidance"')
    expect(selectCurrencyProperties).toContain(
      'need a use case approved by DNB UX'
    )
  })

  it('replaces AvailableCountriesTable with a markdown country table', async () => {
    const repoRoot = path.resolve(process.cwd(), '..', '..')
    const docsRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src',
      'docs'
    )
    const docsBaseRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src'
    )
    const inputPath = path.join(
      docsRoot,
      'web',
      'forms',
      'feature-fields',
      'SelectCountry',
      'properties.mdx'
    )

    const output = await convertMdxToMd({
      inputPath,
      docsRoot,
      docsBaseRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('AvailableCountriesTable')
    expect(output).toContain('| ISO 3166-1 alpha-2 code | en | nb |')
    expect(output).toContain('| `AF` | Afghanistan | Afghanistan |')
  })

  it('replaces CardProductsTable with a markdown card-product table', async () => {
    const repoRoot = path.resolve(process.cwd(), '..', '..')
    const docsRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src',
      'docs'
    )
    const docsBaseRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src'
    )
    const inputPath = path.join(
      docsRoot,
      'web',
      'patterns-and-extensions',
      'payment-card',
      'products.mdx'
    )

    const output = await convertMdxToMd({
      inputPath,
      docsRoot,
      docsBaseRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('CardProductsTable')
    expect(output).toContain(
      '| Product Id | Product name cards | Card name to show in app | Design | Bank Logo | Product Logo | Product Logo Variant | Type of Card | Type of Card Variant |'
    )
    expect(output).toContain(
      '| 043 | Sølv MasterCard | Pluss Mastercard | Pluss |'
    )
  })

  it('renders MenuCard cards and strips the Card.List wrapper', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-menucard-'))
    const docsRoot = path.join(tmpRoot, 'docs')
    fs.mkdirSync(docsRoot, { recursive: true })

    const mdxPath = path.join(docsRoot, 'contribute.mdx')
    fs.writeFileSync(
      mdxPath,
      [
        '## Dive in',
        '',
        '<Card.List bottom="small">',
        '  <MenuCard',
        '    url="/contribute/rules"',
        '    about="Code of conduct and Development principles"',
        '    title="Ground rules"',
        '    icon={Principles}',
        '  />',
        '  <MenuCard',
        '    url="/contribute/getting-started"',
        '    about="Set up environment"',
        '    title="Getting started"',
        '    icon={GettingStarted}',
        '  />',
        '</Card.List>',
      ].join('\n')
    )

    const output = await convertMdxToMd({
      inputPath: mdxPath,
      docsRoot,
      docsBaseRoot: docsRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).toContain(
      '- [Ground rules](/contribute/rules) – Code of conduct and Development principles'
    )
    expect(output).toContain(
      '- [Getting started](/contribute/getting-started) – Set up environment'
    )
    expect(output).not.toContain('<MenuCard')
    expect(output).not.toContain('Card.List')
  })

  it('renders the portal Home as navigation links', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-home-'))
    const docsRoot = path.join(tmpRoot, 'docs')
    fs.mkdirSync(docsRoot, { recursive: true })

    fs.writeFileSync(
      path.join(docsRoot, 'index.mdx'),
      [
        "import Home from 'dnb-design-system-portal/src/shared/home/Home'",
        '',
        '<Home />',
      ].join('\n')
    )
    const output = await convertMdxToMd({
      inputPath: path.join(docsRoot, 'index.mdx'),
      docsRoot,
      docsBaseRoot: docsRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).toContain(
      '- [Develop](/web/get-started/quick-start/) – Get started with installation guides'
    )
    expect(output).toContain('## Resources')
    expect(output).toContain('- [Components](/web/components/overview/)')
    expect(output).toContain(
      '- [AI](/web/ai-tools-and-resources/ai/mcp-universe/)'
    )
    expect(output).toContain('- [Forms](/web/forms/)')
    expect(output).toContain(
      '- [Motion](/web/development-guidelines/motion/)'
    )
    expect(output).not.toContain('<Home')
  })

  it('renders RelatedComponents into a related markdown list', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-related-'))
    const docsRoot = path.join(tmpRoot, 'docs')
    const componentsDir = path.join(docsRoot, 'web', 'components')
    fs.mkdirSync(path.join(componentsDir, 'button'), { recursive: true })

    fs.writeFileSync(
      path.join(componentsDir, 'button.mdx'),
      [
        '---',
        'title: Button',
        "category: 'actions'",
        "description: 'Use Button when people need to confirm an action.'",
        '---',
        '',
        '# Button',
      ].join('\n')
    )

    fs.writeFileSync(
      path.join(componentsDir, 'anchor.mdx'),
      [
        '---',
        'title: Anchor',
        "category: 'actions'",
        "description: 'Use Anchor to take people to another page.'",
        '---',
        '',
        '# Anchor',
      ].join('\n')
    )

    fs.writeFileSync(
      path.join(componentsDir, 'button', 'overview.mdx'),
      [
        '---',
        'showTabs: true',
        '---',
        '',
        '## Overview',
        '',
        'Button description.',
        '',
        '<RelatedComponents />',
      ].join('\n')
    )

    const output = await convertMdxToMd({
      inputPath: path.join(componentsDir, 'button', 'overview.mdx'),
      docsRoot,
      docsBaseRoot: docsRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).toMatch(/^### Related components$/m)
    expect(output).toContain(
      'Button is part of the [Actions](/web/components/overview/#actions) category.'
    )
    expect(output).toContain(
      '- [Anchor](/web/components/anchor/) – to take people to another page.'
    )
    expect(output).not.toContain('<RelatedComponents')
  })

  it('caps RelatedComponents and adds a "See all" link', async () => {
    const tmpRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), 'mdx-related-cap-')
    )
    const docsRoot = path.join(tmpRoot, 'docs')
    const componentsDir = path.join(docsRoot, 'web', 'components')
    fs.mkdirSync(path.join(componentsDir, 'current'), { recursive: true })

    // The current page plus 8 siblings in the same category (9 total).
    const names = [
      'Current',
      'Alpha',
      'Bravo',
      'Charlie',
      'Delta',
      'Echo',
      'Foxtrot',
      'Golf',
      'Hotel',
    ]

    for (const name of names) {
      fs.writeFileSync(
        path.join(componentsDir, `${name.toLowerCase()}.mdx`),
        [
          '---',
          `title: ${name}`,
          "category: 'content'",
          `description: '${name} description.'`,
          '---',
          '',
          `# ${name}`,
        ].join('\n')
      )
    }

    fs.writeFileSync(
      path.join(componentsDir, 'current', 'overview.mdx'),
      ['---', 'showTabs: true', '---', '', '<RelatedComponents />'].join(
        '\n'
      )
    )

    const output = await convertMdxToMd({
      inputPath: path.join(componentsDir, 'current', 'overview.mdx'),
      docsRoot,
      docsBaseRoot: docsRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    // 8 siblings exist, but only the first 6 (alphabetical) are listed.
    const listedCount = (output.match(/^- \[/gm) || []).length
    expect(listedCount).toBe(6)
    expect(output).toContain(
      '[See all in Content and layout](/web/components/overview/#content)'
    )
    // Alpha–Foxtrot are shown; Golf and Hotel are beyond the cap.
    expect(output).toContain('- [Alpha](/web/components/alpha/)')
    expect(output).not.toContain('- [Golf](/web/components/golf/)')
    expect(output).not.toContain('- [Hotel](/web/components/hotel/)')
  })

  it('renders ListComponentsOverview grouped by category', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-overview-'))
    const docsRoot = path.join(tmpRoot, 'docs')
    const componentsDir = path.join(docsRoot, 'web', 'components')
    const extensionsDir = path.join(docsRoot, 'web', 'extensions')
    fs.mkdirSync(componentsDir, { recursive: true })
    fs.mkdirSync(extensionsDir, { recursive: true })

    fs.writeFileSync(
      path.join(componentsDir, 'button.mdx'),
      [
        '---',
        'title: Button',
        "category: 'actions'",
        "description: 'Use Button to confirm an action.'",
        '---',
        '',
        '# Button',
      ].join('\n')
    )

    fs.writeFileSync(
      path.join(componentsDir, 'checkbox.mdx'),
      [
        '---',
        'title: Checkbox',
        "category: 'input'",
        "description: 'Use Checkbox to turn options on or off.'",
        '---',
        '',
        '# Checkbox',
      ].join('\n')
    )

    fs.writeFileSync(
      path.join(componentsDir, 'overview.mdx'),
      [
        '---',
        'title: Overview',
        '---',
        '',
        '# Overview',
        '',
        '<ListComponentsOverview />',
      ].join('\n')
    )

    fs.writeFileSync(
      path.join(extensionsDir, 'action-extension.mdx'),
      [
        '---',
        'title: ActionExtension',
        "category: 'actions'",
        "description: 'Use ActionExtension to complete an action.'",
        '---',
        '',
        '# ActionExtension',
      ].join('\n')
    )

    const output = await convertMdxToMd({
      inputPath: path.join(componentsDir, 'overview.mdx'),
      docsRoot,
      docsBaseRoot: docsRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).toContain('## Actions')
    expect(output).toContain('## Inputs')
    expect(output).toContain(
      '- [Button](/web/components/button/): Use Button to confirm an action.'
    )
    expect(output).toContain(
      '- [Checkbox](/web/components/checkbox/): Use Checkbox to turn options on or off.'
    )
    expect(output).toContain(
      '- [ActionExtension](/web/extensions/action-extension/): Use ActionExtension to complete an action.'
    )
    expect(output).toContain('[Eufemia Forms](/web/forms/)')
    expect(output).not.toContain('<ListComponentsOverview')
  })

  it('resolves Field.Date PropertiesTable from extracted prop keys', async () => {
    const repoRoot = path.resolve(process.cwd(), '..', '..')
    const docsRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src',
      'docs'
    )
    const docsBaseRoot = path.join(
      repoRoot,
      'packages',
      'dnb-design-system-portal',
      'src'
    )
    const inputPath = path.join(
      docsRoot,
      'web',
      'forms',
      'feature-fields',
      'Date',
      'properties.mdx'
    )

    const output = await convertMdxToMd({
      inputPath,
      docsRoot,
      docsBaseRoot,
      prettierConfig: {},
      includeFrontmatter: false,
      state: { mdxCache: new Map(), inProgress: new Set() },
    })

    expect(output).not.toContain('<PropertiesTable')
    // Field.Date specific property
    expect(output).toContain('"range"')
    // Property forwarded from DatePicker via datePickerPropKeys
    expect(output).toContain('"minDate"')
  })
})

describe('frontmatter metadata', () => {
  const writeMdx = (lines: Array<string>) => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-meta-'))
    const mdxPath = path.join(tmpRoot, 'page.mdx')
    fs.writeFileSync(mdxPath, lines.join('\n'))

    return mdxPath
  }

  it('prefers the frontmatter title over the first heading', async () => {
    const mdxPath = writeMdx([
      '---',
      'title: From frontmatter',
      '---',
      '',
      '# From heading',
    ])

    expect(await extractTitleFromMdx(mdxPath)).toBe('From frontmatter')
  })

  it('uses an H1 that directly follows the frontmatter as the title', async () => {
    const mdxPath = writeMdx([
      '---',
      "icon: 'info'",
      '---',
      '',
      '# Privacy',
      '',
      'Text.',
    ])

    expect(await extractTitleFromMdx(mdxPath)).toBe('Privacy')
  })

  it('reads the description from the frontmatter', async () => {
    const mdxPath = writeMdx([
      '---',
      'description: "Use Button to start an action."',
      '---',
    ])

    expect(await extractDescriptionFromMdx(mdxPath)).toBe(
      'Use Button to start an action.'
    )
  })
})

describe('findSourceInfo', () => {
  it.each([
    ['11.16.0', 'v11.16.0'],
    ['11.16.0+main.4c04cde', 'main'],
    ['0.0.0-development', 'main'],
  ])('links the source of version %s to %s', async (version, ref) => {
    const tsDocsDir = fs.mkdtempSync(
      path.join(os.tmpdir(), 'source-info-')
    )
    fs.writeFileSync(path.join(tsDocsDir, 'index.ts'), '')

    const info = await findSourceInfo({
      tsDocsDir,
      name: 'Button',
      version,
    })

    expect(info?.fileUrl).toContain(`/blob/${ref}/`)
  })
})

describe('findEntryMdxFiles', () => {
  it('leaves out tabs, but keeps pages named like a tab', async () => {
    const docsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-entries-'))
    const write = (file: string, frontmatter: string) => {
      fs.mkdirSync(path.dirname(path.join(docsRoot, file)), {
        recursive: true,
      })
      fs.writeFileSync(
        path.join(docsRoot, file),
        `---\n${frontmatter}\n---\n\nContent.`
      )
    }

    try {
      write('components/button.mdx', 'title: Button\nshowTabs: true')
      write('components/button/overview.mdx', 'showTabs: true')
      write('components/button/demos.mdx', 'showTabs: true')
      write('components/button/accessibility.mdx', 'showTabs: true')
      write('components/overview.mdx', 'title: Components by category')
      write('components/accessibility.mdx', 'title: Accessibility')
      write('chat/Info.mdx', 'title: Chat.Info\nshowTabs: true')

      const entries = (await findEntryMdxFiles(docsRoot))
        .map((file) => path.relative(docsRoot, file))
        .sort()

      expect(entries).toEqual([
        path.join('chat', 'Info.mdx'),
        path.join('components', 'accessibility.mdx'),
        path.join('components', 'button.mdx'),
        path.join('components', 'overview.mdx'),
      ])
    } finally {
      fs.rmSync(docsRoot, { recursive: true, force: true })
    }
  })
})

describe('buildLlmsText', () => {
  it('links the front page to its home.md copy', () => {
    const text = buildLlmsText(
      [
        {
          slug: '/',
          meta: { slug: '/', name: 'DNB Design System' },
        },
        {
          slug: '/web/components/button/',
          meta: {
            slug: '/web/components/button/',
            name: 'Button',
            group: 'components',
          },
        },
      ] as Parameters<typeof buildLlmsText>[0],
      { version: '1.0.0', publicUrlBase: 'https://eufemia.dnb.no' }
    )

    expect(text).toContain(
      '[DNB Design System](https://eufemia.dnb.no/home.md)'
    )
    expect(text).toContain(
      '[Button](https://eufemia.dnb.no/web/components/button.md)'
    )
  })
})
