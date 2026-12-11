import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, vi } from 'vitest'
import {
  shouldIncludeInAlgolia,
  excludedSlugPartials,
  replaceAlgoliaRecords,
} from '../../prod/algolia-helpers.mjs'
import { getSlugFromMdastHeading } from '../../../src/uilib/utils/slug.mjs'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkMdx from 'remark-mdx'
import { visit } from 'unist-util-visit'
import { headingIdCases } from '../../../src/uilib/utils/__tests__/headingIdCases'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const portalRoot = path.resolve(__dirname, '../..')

describe('algolia-helpers', () => {
  it('updates the live index in place without duplicating records', async () => {
    const content = 'Use `<button>` & `<Td>` and keep &lt;literal&gt;.'
    const records = [{ objectID: '/button:0', content }]
    const settings = { attributeForDistinct: 'url', distinct: true }
    const operations: string[] = []
    const operation = (name: string, result = {}) =>
      vi.fn(() => ({
        wait: vi.fn(async () => {
          operations.push(name)
          return result
        }),
      }))
    const index = {
      browseObjects: vi.fn(async ({ batch }) => {
        operations.push('browse')
        batch([{ objectID: '/button:0' }, { objectID: '/removed:0' }])
      }),
      deleteObjects: operation('delete'),
      setSettings: operation('settings'),
      saveObjects: operation('records', { objectIDs: ['/button:0'] }),
    }
    const client = {
      initIndex: vi.fn(() => index),
      copyIndex: vi.fn(),
    }

    await expect(
      replaceAlgoliaRecords(client, 'docs', records, settings)
    ).resolves.toEqual({ objectIDs: ['/button:0'] })

    expect(client.initIndex).toHaveBeenCalledWith('docs')
    expect(client.copyIndex).not.toHaveBeenCalled()
    expect(index.deleteObjects).toHaveBeenCalledWith(['/removed:0'])
    expect(index.setSettings).toHaveBeenCalledWith(settings)
    expect(index.saveObjects).toHaveBeenCalledWith([
      {
        ...records[0],
        content:
          'Use `&lt;button&gt;` &amp; `&lt;Td&gt;` and keep &amp;lt;literal&amp;gt;.',
      },
    ])
    expect(records[0].content).toBe(content)
    expect(operations).toEqual(['browse', 'delete', 'settings', 'records'])
  })

  it('creates a missing index without deleting records', async () => {
    const wait = vi.fn().mockResolvedValue({ objectIDs: [] })
    const index = {
      browseObjects: vi.fn().mockRejectedValue({ status: 404 }),
      deleteObjects: vi.fn(() => ({ wait })),
      setSettings: vi.fn(() => ({ wait })),
      saveObjects: vi.fn(() => ({ wait })),
    }
    const client = { initIndex: vi.fn(() => index) }

    await replaceAlgoliaRecords(client, 'docs', [], {})

    expect(index.deleteObjects).not.toHaveBeenCalled()
    expect(index.saveObjects).toHaveBeenCalledWith([])
  })

  describe('heading slugs', () => {
    // Mirrors how push-algolia walks a document: it holds an mdast node.
    function firstHeading(markdown: string) {
      let node = null
      visit(
        unified().use(remarkParse).use(remarkMdx).parse(markdown),
        'heading',
        (found) => {
          node = node || found
        }
      )
      return node
    }

    it.each(headingIdCases)(
      'indexes $name under the id the page renders',
      ({ markdown, id }) => {
        expect(
          getSlugFromMdastHeading(firstHeading(`## ${markdown}`))
        ).toBe(id)
      }
    )
  })

  describe('shouldIncludeInAlgolia', () => {
    it('excludes internal visual-test fixtures', () => {
      expect(
        shouldIncludeInAlgolia({
          slug: 'web/components/button/visual-tests',
        })
      ).toBe(false)
    })

    it('excludes contentless navigation entries', () => {
      expect(
        shouldIncludeInAlgolia({ slug: 'web/get-started', route: false })
      ).toBe(false)
      expect(
        shouldIncludeInAlgolia({
          slug: 'web/get-started/how-eufemia-works',
          route: true,
        })
      ).toBe(true)
    })
    it('should include a regular page', () => {
      expect(
        shouldIncludeInAlgolia({ slug: '/uilib/components/button' })
      ).toBe(true)
    })

    it('should exclude not_in_use pages', () => {
      expect(
        shouldIncludeInAlgolia({ slug: '/uilib/not_in_use/old-page' })
      ).toBe(false)
    })

    it('should exclude drafts', () => {
      expect(
        shouldIncludeInAlgolia({
          slug: '/uilib/components/button',
          draft: true,
        })
      ).toBe(false)
    })

    it.each(excludedSlugPartials)(
      'should exclude pages matching "%s"',
      (partial) => {
        expect(
          shouldIncludeInAlgolia({ slug: `${partial}some-page` })
        ).toBe(false)
      }
    )
  })

  describe('push-algolia.mjs', () => {
    // The child process boots the whole page graph. The test budget has to
    // outlast the execFileSync timeout below, so a hung script is reported
    // as a script failure rather than as a test timeout.
    it('should run under plain Node without module resolution errors', () => {
      const script = path.resolve(portalRoot, 'prod/push-algolia.mjs')

      expect(() => {
        execFileSync(process.execPath, [script, '--dry-run'], {
          cwd: portalRoot,
          stdio: 'pipe',
          timeout: 30_000,
        })
      }).not.toThrow()
    }, 60_000)
  })
})
