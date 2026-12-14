import { describe, expect, it } from 'vitest'
import {
  createCanonicalUrls,
  createPortalSitemap,
  isVisualTestPage,
} from '../../prod/portal-sitemap.mts'

describe('Portal sitemap', () => {
  it('recognizes visual and screenshot test fixture pages', () => {
    expect(isVisualTestPage('/web/components/button/visual-tests/')).toBe(
      true
    )
    expect(
      isVisualTestPage('/web/components/list/visual-tests/text-layout/')
    ).toBe(true)
    expect(
      isVisualTestPage('/web/components/copy-on-click/screenshot-test/')
    ).toBe(true)
    expect(isVisualTestPage('/web/components/button/')).toBe(false)
    expect(
      isVisualTestPage(
        '/web/contribute/getting-started/visual-tests-guide/'
      )
    ).toBe(false)
  })

  it('lists successfully rendered documentation pages in stable order', () => {
    expect(
      createPortalSitemap(
        ['/new/', '/helper/', '/404/', '/', '/new/'],
        new Set(['/', '/new/', '/old/', '/failed/'])
      )
    ).toEqual({
      schemaVersion: 1,
      pages: ['/', '/new/'],
    })
  })

  it('creates canonical URLs from published documentation pages', () => {
    expect(
      createCanonicalUrls([
        { fields: { slug: '' }, frontmatter: {} },
        { fields: { slug: 'uilib/button' }, frontmatter: {} },
        { fields: { slug: 'uilib/anchor' } },
        {
          fields: { slug: 'web/contribute/draft' },
          frontmatter: { draft: true },
        },
        {
          fields: { slug: 'web/contribute/draft/properties' },
          frontmatter: {},
        },
      ])
    ).toEqual(new Set(['/', '/500/', '/uilib/button/', '/uilib/anchor/']))
  })
})
