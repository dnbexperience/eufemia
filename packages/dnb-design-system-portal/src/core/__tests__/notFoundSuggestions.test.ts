import { describe, expect, it } from 'vitest'
import {
  findCaseInsensitiveMatch,
  findNotFoundSuggestions,
} from '../notFoundSuggestions'

const pages = [
  {
    fields: { slug: 'web/components/button' },
    frontmatter: { title: 'Button' },
  },
  {
    fields: { slug: 'web/components/button/properties' },
    frontmatter: {},
  },
  {
    fields: { slug: 'web/components/button/visual-tests' },
    frontmatter: { title: 'Button' },
  },
  {
    fields: { slug: 'web/forms/Form/Section' },
    frontmatter: { title: 'Form.Section' },
  },
  {
    fields: { slug: 'web/components/badge' },
    frontmatter: { title: 'Badge' },
  },
  {
    fields: { slug: 'web/components/hidden' },
    frontmatter: { title: 'Hidden', draft: true },
  },
]

describe('findCaseInsensitiveMatch', () => {
  const routePaths = [
    '/web/components/button',
    '/web/components/button/properties',
    '/web/forms/Form/Section',
    '/uilib/extensions/forms/Form/Handler',
    '/uilib/extensions/forms/Form/Handler/',
    '*',
  ]

  it('finds the page that only differs by letter case', () => {
    expect(
      findCaseInsensitiveMatch('/web/forms/form/section/', routePaths)
    ).toBe('/web/forms/Form/Section/')
    expect(
      findCaseInsensitiveMatch(
        '/web/components/Button/Properties',
        routePaths
      )
    ).toBe('/web/components/button/properties/')
  })

  it('finds legacy redirects that only differ by letter case', () => {
    expect(
      findCaseInsensitiveMatch(
        '/uilib/extensions/forms/form/handler/',
        routePaths
      )
    ).toBe('/uilib/extensions/forms/Form/Handler/')
  })

  it('ignores the not-found route and unknown paths', () => {
    expect(
      findCaseInsensitiveMatch('/web/components/buton/', routePaths)
    ).toBeUndefined()
  })
})

describe('findNotFoundSuggestions', () => {
  it('suggests pages for a mistyped path', () => {
    expect(
      findNotFoundSuggestions('/web/components/buton/', pages)
    ).toEqual([{ path: '/web/components/button/', title: 'Button' }])
  })

  it('suggests a moved page by its last segment first', () => {
    expect(
      findNotFoundSuggestions('/components/badge/', pages)[0]
    ).toEqual({
      path: '/web/components/badge/',
      title: 'Badge',
    })
  })

  it('returns nothing for unrelated paths', () => {
    expect(findNotFoundSuggestions('/something/else/', pages)).toEqual([])
  })
})
