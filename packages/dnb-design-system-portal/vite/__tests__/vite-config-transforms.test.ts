import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import {
  resolveExamplesPath,
  stripMissingExampleImports,
} from '../client/plugins/strip-missing-example-imports'
import { convertCjsToEsm } from '../client/plugins/load-js-as-jsx'
import portalMdxPlugin from '../client/plugins/portal-mdx'

describe('vite.config transform plugins', () => {
  describe('strip-missing-example-imports', () => {
    let tmpDir: string

    beforeEach(() => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'strip-imports-'))
    })

    afterEach(() => {
      fs.rmSync(tmpDir, { recursive: true, force: true })
    })

    it('strips imports for nonexistent exports', () => {
      const examplesFile = path.join(tmpDir, 'Examples.tsx')
      fs.writeFileSync(
        examplesFile,
        'export const ExistingExample = () => null'
      )

      const code = `import { ExistingExample, NonExistent } from './Examples'`

      const result = stripMissingExampleImports(
        code,
        path.join(tmpDir, 'page.mdx'),
        { portalRoot: tmpDir }
      )
      expect(result).toBe(`import { ExistingExample } from './Examples'`)
    })

    it('removes entire import when all specifiers are missing', () => {
      const examplesFile = path.join(tmpDir, 'Examples.tsx')
      fs.writeFileSync(examplesFile, 'export const Other = () => null')

      const code = `import { Missing1, Missing2 } from './Examples'`

      const result = stripMissingExampleImports(
        code,
        path.join(tmpDir, 'page.mdx'),
        { portalRoot: tmpDir }
      )
      expect(result).toBe('// [vite] removed stale import')
    })

    it('returns null when all specifiers exist', () => {
      const examplesFile = path.join(tmpDir, 'Examples.tsx')
      fs.writeFileSync(
        examplesFile,
        'export const Foo = () => null\nexport const Bar = () => null'
      )

      const code = `import { Foo, Bar } from './Examples'`

      const result = stripMissingExampleImports(
        code,
        path.join(tmpDir, 'page.mdx'),
        { portalRoot: tmpDir }
      )
      expect(result).toBeNull()
    })

    it('returns null for non-MDX/TSX files', () => {
      const result = stripMissingExampleImports(
        `import { Foo } from './Examples'`,
        'file.js',
        { portalRoot: tmpDir }
      )
      expect(result).toBeNull()
    })

    it('returns null when no Examples import exists', () => {
      const result = stripMissingExampleImports(
        `import { Foo } from './utils'`,
        'page.mdx',
        { portalRoot: tmpDir }
      )
      expect(result).toBeNull()
    })

    it('prefers the first matching Examples extension', () => {
      const examplesTsxFile = path.join(tmpDir, 'Examples.tsx')
      const examplesJsFile = path.join(tmpDir, 'Examples.js')

      fs.writeFileSync(examplesTsxFile, 'export const Foo = () => null')
      fs.writeFileSync(examplesJsFile, 'export const Bar = () => null')

      expect(
        resolveExamplesPath('./Examples', path.join(tmpDir, 'page.mdx'), {
          portalRoot: tmpDir,
        })
      ).toBe(examplesTsxFile)

      const result = stripMissingExampleImports(
        `import { Foo, Bar } from './Examples'`,
        path.join(tmpDir, 'page.mdx'),
        { portalRoot: tmpDir }
      )

      expect(result).toBe(`import { Foo } from './Examples'`)
    })
  })

  describe('load-js-as-jsx CJS conversion', () => {
    it('converts require to import', () => {
      const code = `const path = require('path')`
      const result = convertCjsToEsm(code)
      expect(result).toBe(`import path from 'path'`)
    })

    it('converts exports.name = function', () => {
      const code = `exports.makeSlug = function makeSlug(str) { return str }`
      const result = convertCjsToEsm(code)
      expect(result).toBe(`export function makeSlug(str) { return str }`)
    })

    it('converts exports.name = expression', () => {
      const code = `exports.VALUE = 42`
      const result = convertCjsToEsm(code)
      expect(result).toBe(`export const VALUE = 42`)
    })

    it('handles mixed require and exports', () => {
      const code = `const fs = require('fs')\nexports.read = fs.readFileSync`
      const result = convertCjsToEsm(code)
      expect(result).toContain(`import fs from 'fs'`)
      expect(result).toContain(`export const read = fs.readFileSync`)
    })

    it('returns null for pure ESM code', () => {
      const code = `import foo from 'bar'\nexport const x = 1`
      const result = convertCjsToEsm(code)
      expect(result).toBeNull()
    })
  })

  describe('portal-mdx', () => {
    it('imports the code renderer only for pages with Markdown code blocks', async () => {
      const { transform } = portalMdxPlugin()
      if (typeof transform !== 'function') {
        throw new Error('Expected portal-mdx plugin to expose transform')
      }

      const plain = await transform(
        '# Home\n\nSome `inline code`.\n',
        '/virtual/home.mdx'
      )
      const fenced = await transform(
        '~~~jsx\n<Button text="Hello" />\n~~~',
        '/virtual/fenced.mdx'
      )
      const nested = await transform(
        '> ~~~\n> const value = 42\n> ~~~',
        '/virtual/nested.mdx'
      )
      const code = (result: typeof plain) =>
        typeof result === 'string' ? result : result?.code

      expect(code(plain)).not.toContain('MarkdownCodeBlock')
      for (const result of [fenced, nested]) {
        expect(code(result)).toMatch(
          /import .* from ["'].*MarkdownCodeBlock/
        )
        expect(code(result)).toContain('PortalMarkdownCodeBlock')
      }
      expect(code(fenced)).toContain('language-jsx')
      expect(code(fenced)).toContain('Hello')
      expect(code(nested)).toContain('const value = 42')
    })

    it('lays out the lists of a "Do and don\'t" section side by side', async () => {
      const { transform } = portalMdxPlugin()
      if (typeof transform !== 'function') {
        throw new Error('Expected portal-mdx plugin to expose transform')
      }
      const code = (result: Awaited<ReturnType<typeof transform>>) =>
        typeof result === 'string' ? result : result?.code

      const section = await transform(
        [
          '## Accessibility',
          '',
          'Text.',
          '',
          "### Do and don't",
          '',
          '**Do**',
          '',
          '- Use a label.',
          '',
          "**Don't**",
          '',
          '- Rely on color alone.',
          '',
          '### Details',
          '',
          'More text.',
        ].join('\n'),
        '/virtual/accessibility.mdx'
      )
      const other = await transform(
        "### Do and don't\n\n**Notes**\n\n- Text.\n",
        '/virtual/other.mdx'
      )

      expect(code(section)).toMatch(
        /DoAndDont,[\s\S]*DoAndDontItem,[\s\S]*variant: "do"[\s\S]*"Do"[\s\S]*Use a label[\s\S]*variant: "dont"[\s\S]*Rely on color alone/
      )
      expect(code(section)).toMatch(/Rely on color alone[\s\S]*"Details"/)
      expect(code(other)).not.toContain('DoAndDont')
    })

    it('does not export frontmatter from runtime MDX modules', async () => {
      const plugin = portalMdxPlugin()
      const transform = plugin.transform

      expect(transform).toBeTypeOf('function')

      if (typeof transform !== 'function') {
        throw new Error('Expected portal-mdx plugin to expose transform')
      }

      const result = await transform(
        `---\ntitle: Test\nshowTabs: true\n---\n\n# Hello\n`,
        '/virtual/page.mdx'
      )

      const code = typeof result === 'string' ? result : result?.code

      expect(code).toContain('export default function MDXContent')
      expect(code).not.toContain('frontmatter')
      expect(code).not.toContain('showTabs')
    })
  })
})
