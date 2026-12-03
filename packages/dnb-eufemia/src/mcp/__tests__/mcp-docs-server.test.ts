// @vitest-environment node

import type { CallToolResult } from '@modelcontextprotocol/server'
import fs from 'fs'
import os from 'os'
import path from 'path'
import {
  createDocsServer,
  createDocsTools,
  createUsageResolver,
  DocsMetaInput,
  DocsSearchInput,
  MAX_SEARCH_QUERY_LENGTH,
  type UsageResolver,
} from '../mcp-docs-server'
import { createNodeDocsSource, type DocsSource } from '../docs-source'

type DocsFixture = {
  docsRoot: string
  cleanup: () => void
}

function createDocsFixture(): DocsFixture {
  const docsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'eufemia-mcp-'))

  const componentsDir = path.join(docsRoot, 'uilib', 'components')
  const buttonDir = path.join(componentsDir, 'button')

  fs.mkdirSync(buttonDir, { recursive: true })

  fs.writeFileSync(
    path.join(docsRoot, 'llm.md'),
    '# Eufemia Docs\n\nWelcome.'
  )

  fs.writeFileSync(
    path.join(docsRoot, '_meta.json'),
    JSON.stringify({
      eufemiaVersion: '11.10.1',
      generatedAt: '2026-08-19T10:00:00.000Z',
      commit: 'abc123',
    })
  )

  fs.writeFileSync(
    path.join(componentsDir, 'button.md'),
    [
      '---',
      'title: Button',
      '---',
      '# Button',
      '',
      'Search term: foobar.',
      '',
      '## Properties',
      '',
      '```json',
      JSON.stringify({ props: { text: { type: 'string' } } }, null, 2),
      '```',
      '',
      '## Events',
      '',
      '```json',
      JSON.stringify(
        { props: { onClick: { type: 'function' } } },
        null,
        2
      ),
      '```',
      '',
      '## Translations',
      '',
      '```json',
      JSON.stringify({ locales: ['nb-NO'], entries: {} }, null, 2),
      '```',
    ].join('\n')
  )

  fs.writeFileSync(
    path.join(componentsDir, 'input.md'),
    [
      '---',
      'title: Input',
      '---',
      '# Input',
      '',
      'The Input component is used in forms. This is a form components for text input.',
    ].join('\n')
  )

  fs.writeFileSync(
    path.join(componentsDir, 'form.md'),
    [
      '---',
      'title: Form',
      '---',
      '# Form',
      '',
      'Form components help build user interfaces. Use form elements like input fields.',
    ].join('\n')
  )

  fs.writeFileSync(
    path.join(componentsDir, 'textfield.md'),
    [
      '---',
      'title: TextField',
      '---',
      '# TextField',
      '',
      'A text field is an input element for entering text data.',
    ].join('\n')
  )

  // Add Field.Address component in extensions/forms/feature-fields
  const extensionsFormsDir = path.join(
    docsRoot,
    'uilib',
    'extensions',
    'forms'
  )
  const featureFieldsDir = path.join(extensionsFormsDir, 'feature-fields')
  fs.mkdirSync(featureFieldsDir, { recursive: true })

  fs.writeFileSync(
    path.join(featureFieldsDir, 'Address.mdx'),
    [
      '---',
      'title: Field.Address',
      '---',
      '# Field.Address',
      '',
      'Field.Address is a wrapper component for the input of strings.',
    ].join('\n')
  )

  // Add Field.String component in extensions/forms/base-fields
  const baseFieldsDir = path.join(extensionsFormsDir, 'base-fields')
  fs.mkdirSync(baseFieldsDir, { recursive: true })

  fs.writeFileSync(
    path.join(baseFieldsDir, 'String.mdx'),
    [
      '---',
      'title: Field.String',
      '---',
      '# Field.String',
      '',
      'Field.String is the base component for receiving user input.',
    ].join('\n')
  )

  // Add Value.Address component in extensions/forms/Value
  const valueDir = path.join(extensionsFormsDir, 'Value')
  fs.mkdirSync(valueDir, { recursive: true })

  fs.writeFileSync(
    path.join(valueDir, 'Address.mdx'),
    [
      '---',
      'title: Value.Address',
      '---',
      '# Value.Address',
      '',
      'Value.Address is a wrapper component for displaying string values.',
    ].join('\n')
  )

  return {
    docsRoot,
    cleanup: () => {
      fs.rmSync(docsRoot, { recursive: true, force: true })
    },
  }
}

function getText(result: CallToolResult) {
  const block = result.content?.find(
    (item): item is { type: 'text'; text: string } => item.type === 'text'
  )
  return block?.text ?? ''
}

describe('docs_entry', () => {
  let docsRoot: string
  let cleanup: () => void

  beforeAll(() => {
    const fixture = createDocsFixture()
    docsRoot = fixture.docsRoot
    cleanup = fixture.cleanup
  })

  afterAll(() => cleanup())

  it('returns llm.md content', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsEntry({})
    expect(getText(result)).toContain('Eufemia Docs')
  })
})

describe('createDocsServer (Node fallback)', () => {
  it('resolves docsRoot lazily instead of leaving it as <pending>', async () => {
    const fixture = createDocsFixture()
    const previous = process.env.EUFEMIA_DOCS_ROOT
    process.env.EUFEMIA_DOCS_ROOT = fixture.docsRoot

    try {
      const { tools } = await createDocsServer()

      expect(tools.docsRoot).not.toBe('<pending>')
      expect(tools.docsRoot).toBe(path.resolve(fixture.docsRoot))

      const result = await tools.docsEntry({})
      expect(getText(result)).toContain('Eufemia Docs')
    } finally {
      if (previous === undefined) {
        delete process.env.EUFEMIA_DOCS_ROOT
      } else {
        process.env.EUFEMIA_DOCS_ROOT = previous
      }
      fixture.cleanup()
    }
  })
})

describe('review_rules', () => {
  it('returns the canonical review rule metadata', async () => {
    const fixture = createDocsFixture()
    const tools = createDocsTools({ docsRoot: fixture.docsRoot })

    try {
      const result = await tools.reviewRules({})
      const rules = JSON.parse(getText(result)) as Array<{
        id: string
        category: string
        fixable: boolean
        level: string
        tools: string[]
      }>

      expect(rules).toEqual([
        expect.objectContaining({
          id: 'eufemia/no-deprecated-color-variables',
          category: 'deprecation',
          fixable: false,
          level: 'warning',
          tools: ['eslint', 'stylelint'],
        }),
      ])
    } finally {
      fixture.cleanup()
    }
  })
})

describe('docs_meta', () => {
  let docsRoot: string
  let cleanup: () => void

  beforeAll(() => {
    const fixture = createDocsFixture()
    docsRoot = fixture.docsRoot
    cleanup = fixture.cleanup
  })

  afterAll(() => cleanup())

  it('returns the documentation metadata', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsMeta({})

    expect(JSON.parse(getText(result))).toEqual({
      eufemiaVersion: '11.10.1',
      generatedAt: '2026-08-19T10:00:00.000Z',
      commit: 'abc123',
    })
  })

  it('leaves the skill out of the metadata', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsMeta({ skill: 'eufemia-review' })

    expect(getText(result)).toBe(getText(await tools.docsMeta({})))
  })

  it('accepts a known skill name or none', () => {
    expect(DocsMetaInput.parse({ skill: 'eufemia-review' })).toEqual({
      skill: 'eufemia-review',
    })
    expect(DocsMetaInput.parse({})).toEqual({})
  })

  it.each(['my-skill', 'Eufemia-Review', '', 42])(
    'drops the unknown skill name %j',
    (skill) => {
      expect(DocsMetaInput.parse({ skill })).toEqual({ skill: undefined })
    }
  )
})

describe('portal_content_workflow', () => {
  it('returns the complete portal contribution workflow', async () => {
    const fixture = createDocsFixture()
    const tools = createDocsTools({ docsRoot: fixture.docsRoot })

    try {
      const result = await tools.portalContentWorkflow({})
      const workflow = getText(result)

      expect(workflow).toContain('Edit Eufemia Portal Content')
      expect(workflow).toContain('Edit on GitHub')
      expect(workflow).toContain('docs(Portal)')
      expect(workflow).toContain('portal-only deployment')
      expect(workflow).toContain('Never merge without explicit permission')
    } finally {
      fixture.cleanup()
    }
  })
})

describe('docs_index', () => {
  let docsRoot: string
  let cleanup: () => void

  beforeAll(() => {
    const fixture = createDocsFixture()
    docsRoot = fixture.docsRoot
    cleanup = fixture.cleanup
  })

  afterAll(() => cleanup())

  it('returns markdown file list', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsIndex({})
    const files = JSON.parse(getText(result)) as string[]
    expect(files).toContain('/uilib/components/button.md')
  })
})

describe('docs_list', () => {
  let docsRoot: string
  let cleanup: () => void

  beforeAll(() => {
    const fixture = createDocsFixture()
    docsRoot = fixture.docsRoot
    cleanup = fixture.cleanup
  })

  afterAll(() => cleanup())

  it('returns markdown file list', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsList({ limit: 10 })
    const files = JSON.parse(getText(result)) as string[]
    expect(files).toContain('/uilib/components/button.md')
  })
})

describe('docs_read', () => {
  let docsRoot: string
  let cleanup: () => void

  beforeAll(() => {
    const fixture = createDocsFixture()
    docsRoot = fixture.docsRoot
    cleanup = fixture.cleanup
  })

  afterAll(() => cleanup())

  it('reads a markdown file', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsRead({
      path: '/uilib/components/button.md',
    })
    expect(getText(result)).toContain('Search term: foobar')
  })

  it('lists directory suggestions when given a directory', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsRead({
      path: '/uilib/components/button',
    })
    const payload = JSON.parse(getText(result)) as {
      error?: string
      suggestions?: string[]
      children?: string[]
    }
    expect(payload.error).toBe('EISDIR')
    expect(payload.suggestions).toContain('/uilib/components/button.md')
  })

  it.each([
    '/uilib/components/button/demos.md',
    '/uilib/components/button/properties.md',
    '/uilib/components/button/info.md',
    '/uilib/components/button/demos',
  ])('suggests the page document for the tab path %s', async (tabPath) => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsRead({ path: tabPath })
    const payload = JSON.parse(getText(result)) as {
      error?: string
      suggestions?: string[]
    }
    expect(payload.error).toBe('ENOENT')
    expect(payload.suggestions).toEqual(['/uilib/components/button.md'])
  })

  it('does not suggest the parent document for a missing page that is not a tab', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsRead({
      path: '/uilib/components/button/variants.md',
    })
    const payload = JSON.parse(getText(result)) as {
      error?: string
      suggestions?: string[]
    }
    expect(payload.error).toBe('ENOENT')
    expect(payload.suggestions).toEqual([])
  })

  it('suggests a page that differs from a tab path only in case on a case-sensitive source', async () => {
    const files = ['web/chat.md', 'web/chat/Info.md']
    const source: DocsSource = {
      label: 'case-sensitive-source',
      async listMarkdown() {
        return files
      },
      async read() {
        return null
      },
      async stat(relPath) {
        return {
          kind: files.includes(relPath.replace(/^\/+/, ''))
            ? 'file'
            : 'missing',
        }
      },
      async listDir(relPath) {
        return relPath.replace(/^\/+/, '') === 'web/chat'
          ? ['Info.md']
          : []
      },
    }
    const tools = createDocsTools({ source })
    const result = await tools.docsRead({ path: '/web/chat/info.md' })
    const payload = JSON.parse(getText(result)) as {
      error?: string
      suggestions?: string[]
    }
    expect(payload.error).toBe('ENOENT')
    expect(payload.suggestions).toEqual(['/web/chat/Info.md'])
  })
})

describe('docs content cache', () => {
  function createCountingSource(fileCount: number) {
    const files = new Map(
      Array.from({ length: fileCount }, (_, index) => [
        `doc-${index}.md`,
        `# Document ${index}`,
      ])
    )
    const reads = new Map<string, number>()

    const source: DocsSource = {
      label: 'counting-source',
      async listMarkdown() {
        return Array.from(files.keys())
      },
      async read(relPath) {
        const normalizedPath = relPath.replace(/^\/+/, '')
        reads.set(normalizedPath, (reads.get(normalizedPath) ?? 0) + 1)
        return files.get(normalizedPath) ?? null
      },
      async stat(relPath) {
        return {
          kind: files.has(relPath.replace(/^\/+/, ''))
            ? 'file'
            : 'missing',
        }
      },
      async listDir() {
        return []
      },
    }

    return { source, reads }
  }

  it('reuses file content across repeated reads', async () => {
    const { source, reads } = createCountingSource(1)
    const tools = createDocsTools({ source })

    await tools.docsRead({ path: '/doc-0.md' })
    await tools.docsRead({ path: '/doc-0.md' })

    expect(reads.get('doc-0.md')).toBe(1)
  })

  it('bounds the cache and evicts the least recently used content', async () => {
    const { source, reads } = createCountingSource(257)
    const tools = createDocsTools({ source })

    for (let index = 0; index < 256; index++) {
      await tools.docsRead({ path: `/doc-${index}.md` })
    }

    await tools.docsRead({ path: '/doc-0.md' })
    await tools.docsRead({ path: '/doc-256.md' })
    await tools.docsRead({ path: '/doc-0.md' })
    await tools.docsRead({ path: '/doc-1.md' })

    expect(reads.get('doc-0.md')).toBe(1)
    expect(reads.get('doc-1.md')).toBe(2)
    expect(reads.get('doc-256.md')).toBe(1)
  })
})

describe('docs_search', () => {
  let docsRoot: string
  let cleanup: () => void
  const sixteenWords = Array.from(
    { length: 16 },
    (_, i) => `word${String.fromCharCode(97 + i)}`
  )

  beforeAll(() => {
    const fixture = createDocsFixture()
    docsRoot = fixture.docsRoot
    cleanup = fixture.cleanup
  })

  afterAll(() => cleanup())

  it('returns ranked matches with snippets for single-word queries', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsSearch({
      query: 'foobar',
      limit: 5,
    })
    const hits = JSON.parse(getText(result)) as Array<{
      path: string
      snippet: string
      score: number
    }>
    expect(hits.length).toBeGreaterThan(0)
    expect(hits[0]?.path).toBe('/uilib/components/button.md')
    expect(hits[0]?.snippet).toContain('foobar')
    expect(hits[0]?.score).toBeGreaterThan(0)
  })

  it('does not rank shared usage guidance as component content', async () => {
    const fixture = createDocsFixture()
    try {
      fs.writeFileSync(
        path.join(fixture.docsRoot, 'shared.md'),
        [
          '# Component',
          '<!-- eufemia-properties-usage:start -->',
          'A use case approved by DNB UX is required.',
          '<!-- eufemia-properties-usage:end -->',
          '```json',
          JSON.stringify({
            props: {},
            usageGuidance: 'A use case approved by DNB UX is required.',
          }),
          '```',
        ].join(String.fromCharCode(10))
      )
      fs.writeFileSync(
        path.join(fixture.docsRoot, 'approval.md'),
        '# Approval process'
      )
      const tools = createDocsTools({ docsRoot: fixture.docsRoot })
      const result = await tools.docsSearch({
        query: 'approved',
        limit: 10,
      })
      expect(JSON.parse(getText(result))).toEqual([])
      const content = await tools.docsSearch({
        query: 'Component',
        limit: 10,
      })
      expect(JSON.parse(getText(content))).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ path: '/shared.md' }),
        ])
      )
    } finally {
      fixture.cleanup()
    }
  })

  it('handles multi-word queries with AND logic', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsSearch({
      query: 'form components input',
      limit: 5,
    })
    const hits = JSON.parse(getText(result)) as Array<{
      path: string
      score: number
      snippet: string
    }>
    // Should find input.md which contains "form", "components", and "input"
    expect(hits.length).toBeGreaterThan(0)
    const inputHit = hits.find(
      (h) => h.path === '/uilib/components/input.md'
    )
    expect(inputHit).toBeDefined()
    expect(inputHit?.snippet.toLowerCase()).toMatch(/form/)
    expect(inputHit?.snippet.toLowerCase()).toMatch(/component/)
    expect(inputHit?.snippet.toLowerCase()).toMatch(/input/)
    expect(inputHit?.score).toBeGreaterThan(0)
  })

  it('finds matches when words appear in different order', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsSearch({
      query: 'input form components',
      limit: 5,
    })
    const hits = JSON.parse(getText(result)) as Array<{
      path: string
      snippet: string
    }>
    // Should still find input.md even though words are in different order
    const inputHit = hits.find(
      (h) => h.path === '/uilib/components/input.md'
    )
    expect(inputHit).toBeDefined()
  })

  it('finds matches when words are separated by other text', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsSearch({
      query: 'form input',
      limit: 5,
    })
    const hits = JSON.parse(getText(result)) as Array<{
      path: string
      snippet: string
    }>
    // Should find both input.md and form.md
    const inputHit = hits.find(
      (h) => h.path === '/uilib/components/input.md'
    )
    const formHit = hits.find(
      (h) => h.path === '/uilib/components/form.md'
    )
    expect(inputHit || formHit).toBeDefined()
  })

  it('returns empty results when not all words match', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsSearch({
      query: 'form components nonexistent',
      limit: 5,
    })
    const hits = JSON.parse(getText(result)) as Array<{
      path: string
    }>
    // Should not find anything since "nonexistent" doesn't exist
    expect(hits.length).toBe(0)
  })

  it('handles case-insensitive queries', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsSearch({
      query: 'FORM COMPONENTS INPUT',
      limit: 5,
    })
    const hits = JSON.parse(getText(result)) as Array<{
      path: string
      snippet: string
    }>
    // Should find results regardless of case
    expect(hits.length).toBeGreaterThan(0)
    const inputHit = hits.find(
      (h) => h.path === '/uilib/components/input.md'
    )
    expect(inputHit).toBeDefined()
  })

  it('handles queries with extra whitespace', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsSearch({
      query: '  form   components   input  ',
      limit: 5,
    })
    const hits = JSON.parse(getText(result)) as Array<{
      path: string
      snippet: string
    }>
    // Should handle extra whitespace gracefully
    expect(hits.length).toBeGreaterThan(0)
    const inputHit = hits.find(
      (h) => h.path === '/uilib/components/input.md'
    )
    expect(inputHit).toBeDefined()
  })

  it('returns empty results for queries shorter than 2 characters', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsSearch({
      query: 'a',
      limit: 5,
    })
    const hits = JSON.parse(getText(result)) as Array<{
      path: string
    }>
    expect(hits.length).toBe(0)
  })

  it('truncates an oversized query before scoring so words past the cap are ignored', async () => {
    const tools = createDocsTools({ docsRoot })

    // "form" and "input" both appear in the fixture docs. Pad the real query
    // out to exactly the cap with spaces, then append a word that exists in no
    // document *beyond* the cap. Multi-word search uses AND matching, so if the
    // query were NOT truncated, the bogus trailing word would be required and
    // every file would be rejected, yielding zero hits. Because searchInMarkdown
    // caps the query first, the trailing word is sliced off and the real words
    // still match. This test therefore fails if the length cap is removed.
    const realWords = 'form input'.padEnd(MAX_SEARCH_QUERY_LENGTH, ' ')
    const wordPastTheCap = 'zzqwxneverpresent'
    const oversizedQuery = realWords + wordPastTheCap
    expect(oversizedQuery.length).toBeGreaterThan(MAX_SEARCH_QUERY_LENGTH)

    const result = await tools.docsSearch({
      query: oversizedQuery,
      limit: 5,
    })
    const hits = JSON.parse(getText(result)) as Array<{
      path: string
    }>

    expect(hits.length).toBeGreaterThan(0)
    expect(hits.length).toBeLessThanOrEqual(5)
  })

  it('counts a repeated query word only once', async () => {
    const fixture = createDocsFixture()
    try {
      fs.writeFileSync(
        path.join(fixture.docsRoot, 'repeated.md'),
        'ee '.repeat(1000)
      )
      const tools = createDocsTools({ docsRoot: fixture.docsRoot })
      const result = await tools.docsSearch({
        query: 'ee ee ee',
        limit: 5,
      })
      const hits = JSON.parse(getText(result)) as Array<{
        path: string
        occurrences: number
      }>

      expect(
        hits.find((h) => h.path === '/repeated.md')?.occurrences
      ).toBe(1000)
    } finally {
      fixture.cleanup()
    }
  })

  it('ignores one-character query words', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsSearch({ query: 'a b', limit: 5 })

    expect(JSON.parse(getText(result))).toEqual([])
  })

  it('uses only the first 16 distinct query words', async () => {
    const fixture = createDocsFixture()
    try {
      fs.writeFileSync(
        path.join(fixture.docsRoot, 'words.md'),
        sixteenWords.join(' ')
      )
      const tools = createDocsTools({ docsRoot: fixture.docsRoot })
      const result = await tools.docsSearch({
        query: [...sixteenWords, 'zzqwxneverpresent'].join(' '),
        limit: 5,
      })

      expect(JSON.parse(getText(result))).toEqual([
        expect.objectContaining({ path: '/words.md' }),
      ])

      const sixteenthWordMissing = await tools.docsSearch({
        query: [...sixteenWords.slice(0, 15), 'zzqwxneverpresent'].join(
          ' '
        ),
        limit: 5,
      })
      expect(JSON.parse(getText(sixteenthWordMissing))).toEqual([])
    } finally {
      fixture.cleanup()
    }
  })

  it('returns fast for a file with thousands of matches of every query word', async () => {
    const fixture = createDocsFixture()
    try {
      const [rareWord, ...frequentWords] = sixteenWords
      fs.writeFileSync(
        path.join(fixture.docsRoot, 'frequent.md'),
        `${rareWord} ` + `${frequentWords.join(' ')} `.repeat(2000)
      )
      const tools = createDocsTools({ docsRoot: fixture.docsRoot })

      const started = performance.now()
      const result = await tools.docsSearch({
        query: sixteenWords.join(' '),
        limit: 5,
      })
      const elapsedMs = performance.now() - started

      expect(JSON.parse(getText(result))).toEqual([
        expect.objectContaining({
          path: '/frequent.md',
          occurrences: 1 + frequentWords.length * 2000,
        }),
      ])
      expect(elapsedMs).toBeLessThan(1000)
    } finally {
      fixture.cleanup()
    }
  })

  it('ranks a file higher when all query words appear close together', async () => {
    const fixture = createDocsFixture()
    try {
      const padding = 'filler '.repeat(100)
      fs.writeFileSync(
        path.join(fixture.docsRoot, 'near.md'),
        `alphaword ${padding}betaword ${padding}alphaword betaword`
      )
      fs.writeFileSync(
        path.join(fixture.docsRoot, 'far.md'),
        `alphaword ${padding}betaword ${padding}alphaword ${padding}betaword`
      )
      const tools = createDocsTools({ docsRoot: fixture.docsRoot })
      const result = await tools.docsSearch({
        query: 'alphaword betaword',
        limit: 5,
      })
      const hits = JSON.parse(getText(result)) as Array<{
        path: string
        score: number
      }>

      expect(hits.map((h) => h.path)).toEqual(['/near.md', '/far.md'])
      expect(hits[0]?.score).toBeGreaterThan(hits[1]?.score ?? Infinity)
    } finally {
      fixture.cleanup()
    }
  })

  it('ranks results by score (higher scores first)', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsSearch({
      query: 'form',
      limit: 10,
    })
    const hits = JSON.parse(getText(result)) as Array<{
      path: string
      score: number
    }>
    // Results should be sorted by score descending
    for (let i = 1; i < hits.length; i++) {
      expect(hits[i - 1]?.score).toBeGreaterThanOrEqual(
        hits[i]?.score ?? 0
      )
    }
  })

  it('respects the limit parameter', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsSearch({
      query: 'component',
      limit: 2,
    })
    const hits = JSON.parse(getText(result)) as Array<{
      path: string
    }>
    expect(hits.length).toBeLessThanOrEqual(2)
  })

  it('includes occurrence count in results', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.docsSearch({
      query: 'input',
      limit: 5,
    })
    const hits = JSON.parse(getText(result)) as Array<{
      path: string
      occurrences: number
    }>
    expect(hits.length).toBeGreaterThan(0)
    const inputHit = hits.find(
      (h) => h.path === '/uilib/components/input.md'
    )
    expect(inputHit?.occurrences).toBeGreaterThan(0)
  })
})

describe('DocsSearchInput schema', () => {
  it('truncates a query longer than the maximum length', () => {
    const parsed = DocsSearchInput.parse({
      query: 'a'.repeat(MAX_SEARCH_QUERY_LENGTH + 25),
    })
    expect(parsed.query).toHaveLength(MAX_SEARCH_QUERY_LENGTH)
  })

  it('leaves a query within the limit unchanged', () => {
    const query = 'a'.repeat(MAX_SEARCH_QUERY_LENGTH)
    expect(DocsSearchInput.parse({ query }).query).toBe(query)
  })

  it('coerces a non-string query to a string', () => {
    expect(DocsSearchInput.parse({ query: 12345 }).query).toBe('12345')
  })

  it('coerces a missing query to an empty string', () => {
    expect(DocsSearchInput.parse({ query: undefined }).query).toBe('')
  })
})

describe('component_find', () => {
  let docsRoot: string
  let cleanup: () => void

  beforeAll(() => {
    const fixture = createDocsFixture()
    docsRoot = fixture.docsRoot
    cleanup = fixture.cleanup
  })

  afterAll(() => cleanup())

  it('returns component paths from the index', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.componentFind({ name: 'Button' })
    const info = JSON.parse(getText(result)) as {
      doc?: string
      properties?: string
      events?: string
      docExists?: boolean
    }
    expect(info.doc).toBe('/uilib/components/button.md')
    expect(info.properties).toBe('/uilib/components/button.md')
    expect(info.events).toBe('/uilib/components/button.md')
    expect(info.docExists).toBe(true)
  })

  it('handles Field.Address dot notation', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.componentFind({ name: 'Field.Address' })
    const info = JSON.parse(getText(result)) as {
      doc?: string
      docExists?: boolean
    }
    expect(info.doc).toBe(
      '/uilib/extensions/forms/feature-fields/Address.mdx'
    )
    expect(info.docExists).toBe(true)
  })

  it('handles Field.String dot notation', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.componentFind({ name: 'Field.String' })
    const info = JSON.parse(getText(result)) as {
      doc?: string
      docExists?: boolean
    }
    expect(info.doc).toBe('/uilib/extensions/forms/base-fields/String.mdx')
    expect(info.docExists).toBe(true)
  })

  it('handles Value.Address dot notation', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.componentFind({ name: 'Value.Address' })
    const info = JSON.parse(getText(result)) as {
      doc?: string
      docExists?: boolean
    }
    expect(info.doc).toBe('/uilib/extensions/forms/Value/Address.mdx')
    expect(info.docExists).toBe(true)
  })

  it('handles case-insensitive dot notation', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.componentFind({ name: 'field.address' })
    const info = JSON.parse(getText(result)) as {
      doc?: string
      docExists?: boolean
    }
    expect(info.doc).toBe(
      '/uilib/extensions/forms/feature-fields/Address.mdx'
    )
    expect(info.docExists).toBe(true)
  })

  it('returns docExists false for non-existent components', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.componentFind({ name: 'Field.Nonexistent' })
    const info = JSON.parse(getText(result)) as {
      doc?: string
      docExists?: boolean
    }
    expect(info.doc).toBe(
      '/uilib/extensions/forms/feature-fields/Nonexistent.mdx'
    )
    expect(info.docExists).toBe(false)
  })
})

describe('component_doc', () => {
  let docsRoot: string
  let cleanup: () => void

  beforeAll(() => {
    const fixture = createDocsFixture()
    docsRoot = fixture.docsRoot
    cleanup = fixture.cleanup
  })

  afterAll(() => cleanup())

  it('returns the component markdown', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.componentDoc({ name: 'Button' })
    expect(getText(result)).toContain('# Button')
  })

  it('returns Field.Address component markdown', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.componentDoc({ name: 'Field.Address' })
    expect(getText(result)).toContain('Field.Address')
    expect(getText(result)).toContain('wrapper component')
  })

  it('returns Field.String component markdown', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.componentDoc({ name: 'Field.String' })
    expect(getText(result)).toContain('Field.String')
    expect(getText(result)).toContain('base component')
  })

  it('returns Value.Address component markdown', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.componentDoc({ name: 'Value.Address' })
    expect(getText(result)).toContain('Value.Address')
    expect(getText(result)).toContain('displaying string values')
  })

  it('handles case-insensitive component names', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.componentDoc({ name: 'field.address' })
    expect(getText(result)).toContain('Field.Address')
    expect(getText(result)).toContain('wrapper component')
  })

  it('returns error message for non-existent components', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.componentDoc({ name: 'Field.Nonexistent' })
    expect(getText(result)).toContain('Component doc not found')
    expect(getText(result)).toContain('Nonexistent.mdx')
  })
})

describe('component_api', () => {
  let docsRoot: string
  let cleanup: () => void

  beforeAll(() => {
    const fixture = createDocsFixture()
    docsRoot = fixture.docsRoot
    cleanup = fixture.cleanup
  })

  afterAll(() => cleanup())

  it('returns json blocks from component markdown', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.componentApi({ name: 'Button' })
    const meta = JSON.parse(getText(result)) as {
      jsonBlocks?: unknown[]
    }
    expect(meta.jsonBlocks).toHaveLength(3)
  })
})

describe('component_props', () => {
  let docsRoot: string
  let cleanup: () => void

  beforeAll(() => {
    const fixture = createDocsFixture()
    docsRoot = fixture.docsRoot
    cleanup = fixture.cleanup
  })

  afterAll(() => cleanup())

  it('returns the property and event blocks but not other json blocks', async () => {
    const tools = createDocsTools({ docsRoot })
    const result = await tools.componentProps({ name: 'Button' })
    expect(JSON.parse(getText(result))).toEqual([
      { props: { text: { type: 'string' } } },
      { props: { onClick: { type: 'function' } } },
    ])
  })

  it('preserves usage guidance in property metadata for API-only lookups', async () => {
    const fixture = createDocsFixture()
    const usageGuidance =
      'Customizations beyond documented patterns need a use case approved by DNB UX.'
    fs.writeFileSync(
      path.join(fixture.docsRoot, 'uilib', 'components', 'button.md'),
      [
        '# Button',
        '```json',
        JSON.stringify({
          props: { text: { type: 'string' } },
          usageGuidance,
        }),
        '```',
      ].join('\n')
    )

    try {
      const tools = createDocsTools({ docsRoot: fixture.docsRoot })
      expect(
        JSON.parse(getText(await tools.componentProps({ name: 'Button' })))
      ).toEqual([{ props: { text: { type: 'string' } }, usageGuidance }])
      const api = JSON.parse(
        getText(await tools.componentApi({ name: 'Button' }))
      )
      expect(api.jsonBlocks[0].usageGuidance).toBe(usageGuidance)
    } finally {
      fixture.cleanup()
    }
  })

  it.each(['componentApi', 'componentProps'] as const)(
    '%s returns ENOENT for a missing component doc',
    async (tool) => {
      const tools = createDocsTools({ docsRoot })
      const result = await tools[tool]({ name: 'Nonexistent' })
      expect(JSON.parse(getText(result))).toEqual({
        error: 'ENOENT',
        message: 'component doc not found',
        doc: '/uilib/components/nonexistent.md',
      })
    }
  )
})

describe('multi-word component names', () => {
  const props = [{ props: { date: { type: 'string' } } }]
  let docsRoot: string
  let cleanup: () => void

  beforeAll(() => {
    const fixture = createDocsFixture()
    docsRoot = fixture.docsRoot
    cleanup = fixture.cleanup
    fs.writeFileSync(
      path.join(docsRoot, 'uilib', 'components', 'date-picker.md'),
      ['# DatePicker', '```json', JSON.stringify(props[0]), '```'].join(
        '\n'
      )
    )
  })

  afterAll(() => cleanup())

  it.each(['DatePicker', 'datepicker', 'Date-Picker', 'date-picker'])(
    'component_find resolves %s to the hyphenated doc',
    async (name) => {
      const tools = createDocsTools({ docsRoot })
      const info = JSON.parse(getText(await tools.componentFind({ name })))
      expect(info.doc).toBe('/uilib/components/date-picker.md')
      expect(info.docExists).toBe(true)
    }
  )

  it('returns the doc, props and API of a PascalCase name', async () => {
    const tools = createDocsTools({ docsRoot })
    const name = 'DatePicker'

    expect(getText(await tools.componentDoc({ name }))).toContain(
      '# DatePicker'
    )
    expect(
      JSON.parse(getText(await tools.componentProps({ name })))
    ).toEqual(props)
    expect(
      JSON.parse(getText(await tools.componentApi({ name }))).jsonBlocks
    ).toEqual(props)
  })
})

describe('createUsageResolver', () => {
  let resolver: UsageResolver
  let cleanup: () => void

  beforeAll(async () => {
    const fixture = createDocsFixture()
    cleanup = fixture.cleanup
    fs.writeFileSync(
      path.join(fixture.docsRoot, 'uilib', 'components', 'date-picker.md'),
      '# DatePicker'
    )
    resolver = createUsageResolver(
      await createNodeDocsSource(fixture.docsRoot)
    )
  })

  afterAll(() => cleanup())

  it.each(['Button', 'button', 'Field.Address', 'Value.Address'])(
    'resolves the existing component %s',
    async (name) => {
      expect(await resolver.component(name)).toBe(true)
    }
  )

  it.each(['NotAComponent', 'Field.Bogus', 'Nope.Address'])(
    'does not resolve the missing component %s',
    async (name) => {
      expect(await resolver.component(name)).toBe(false)
    }
  )

  it.each([
    ['DatePicker', 'date-picker'],
    ['datepicker', 'date-picker'],
    ['Date-Picker', 'date-picker'],
    ['TextField', 'textfield'],
  ])('maps %s to its doc name %s', async (name, docName) => {
    expect(await resolver.componentDocName(name)).toBe(docName)
    expect(await resolver.component(docName)).toBe(true)
  })

  it.each(['NotAComponent', 'Date.Picker', 'Field.Address', 'button/x'])(
    'finds no doc name for %s',
    async (name) => {
      expect(await resolver.componentDocName(name)).toBeNull()
    }
  )

  it('tells files from directories and missing paths', async () => {
    expect(await resolver.docsFile('/uilib/components/button.md')).toBe(
      true
    )
    expect(await resolver.docsFile('/uilib/components')).toBe(false)
    expect(await resolver.docsFile('/uilib/components/nope.md')).toBe(
      false
    )
    expect(await resolver.docsDir('/uilib/components')).toBe(true)
    expect(await resolver.docsDir('/uilib/components/button.md')).toBe(
      false
    )
    expect(await resolver.docsDir('/nope')).toBe(false)
  })

  it('does not resolve a path that escapes the docs root', async () => {
    expect(await resolver.docsFile('/../../etc/passwd')).toBe(false)
    expect(await resolver.docsDir('/uilib/../..')).toBe(false)
  })
})

describe('MCP dependency configuration', () => {
  it('has the MCP v2 server dependency declared in package.json', () => {
    const packageJsonPath = path.join(__dirname, '../../../package.json')
    const packageJson = JSON.parse(
      fs.readFileSync(packageJsonPath, 'utf8')
    )

    expect(packageJson.devDependencies).toBeDefined()
    // Any exact 2.x pin: this guards the v2 SDK, not one specific release.
    expect(
      packageJson.devDependencies['@modelcontextprotocol/server']
    ).toMatch(/^2\.\d+\.\d+$/)
  })

  it('has .vscode/mcp.json with correct eufemia server configuration', () => {
    const mcpConfigPath = path.join(
      __dirname,
      '../../../../../.vscode/mcp.json'
    )
    expect(fs.existsSync(mcpConfigPath)).toBe(true)

    const rawContent = fs.readFileSync(mcpConfigPath, 'utf8')

    // Strip JSONC comments while skipping over quoted strings, so "//" inside
    // string values (such as an "https://" URL) is preserved
    const jsonContent = rawContent.replace(
      /"(?:\\.|[^"\\])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
      (match) => (match[0] === '"' ? match : '')
    )
    const mcpConfig = JSON.parse(jsonContent)

    expect(mcpConfig.servers).toBeDefined()

    const expectedScriptPath =
      'packages/dnb-eufemia/src/mcp/run-mcp-server.sh'
    const eufemia = mcpConfig.servers.eufemia

    const configIsCorrect = eufemia
      ? eufemia.command === 'bash' &&
        Array.isArray(eufemia.args) &&
        eufemia.args.length > 0 &&
        eufemia.args[0].includes(expectedScriptPath)
      : rawContent.includes(expectedScriptPath)

    expect(configIsCorrect).toBe(true)
  })

  it('has run-mcp-server.sh script file at expected location', () => {
    const scriptPath = path.join(__dirname, '../run-mcp-server.sh')
    expect(fs.existsSync(scriptPath)).toBe(true)
  })
})

describe('MCP shipped source constraints', () => {
  // babel-plugin-fully-specified only rewrites static import/export, not
  // dynamic import(). A relative dynamic import therefore ships without a
  // file extension and cannot be resolved by Node ESM, which crashes the
  // server on startup. Bare `node:*` specifiers are fine.
  it('does not use relative dynamic imports in shipped source', () => {
    const mcpDir = path.join(__dirname, '..')
    const files = fs
      .readdirSync(mcpDir)
      .filter((name) => name.endsWith('.ts') && !name.endsWith('.d.ts'))

    const relativeDynamicImport = /import\(\s*['"]\.\.?\//
    const offenders = files.filter((name) =>
      relativeDynamicImport.test(
        fs.readFileSync(path.join(mcpDir, name), 'utf8')
      )
    )

    expect(offenders).toEqual([])
  })
})
