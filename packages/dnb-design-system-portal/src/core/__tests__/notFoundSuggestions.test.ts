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
  it('finds the page that only differs by letter case', () => {
    expect(
      findCaseInsensitiveMatch('/web/forms/form/section/', pages)
    ).toBe('/web/forms/Form/Section/')
  })

  it('matches untitled tab pages', () => {
    expect(
      findCaseInsensitiveMatch('/web/components/Button/Properties', pages)
    ).toBe('/web/components/button/properties/')
  })

  it('ignores drafts and test fixtures', () => {
    expect(
      findCaseInsensitiveMatch('/web/components/hidden/', pages)
    ).toBeUndefined()
    expect(
      findCaseInsensitiveMatch(
        '/web/components/button/visual-tests/',
        pages
      )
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
