import { expect, it } from 'vitest'
import { buildSearchRecords } from '../../search/search-records'
import {
  loadSearchIndex,
  searchIndex,
  serializeSearchIndex,
} from 'eufemia-portal-search/index'

const records = [
  ...buildSearchRecords({
    slug: 'web/components/button',
    title: 'Button',
    description: 'Use Button to confirm an action.',
    markdown:
      '## Variants\n### Primary action\n' +
      'Additional background. '.repeat(60) +
      'Set the `aria-label` attribute for an accessible name.',
  }),
  ...buildSearchRecords({
    slug: 'ios/components/button',
    title: 'Button',
    markdown: 'An iOS button.',
  }),
  ...buildSearchRecords({
    slug: 'collections/icons',
    title: 'Icons',
    markdown: 'Reusable café icon.',
  }),
]
const index = loadSearchIndex(serializeSearchIndex(records))

it('prioritizes exact page titles and supports prefixes and typos', () => {
  for (const query of ['button', 'butt', 'buton']) {
    expect(searchIndex(index, query, 'web')[0].url).toBe(
      '/web/components/button/'
    )
  }
})

it('filters to the selected platform and includes shared routes', () => {
  expect(
    searchIndex(index, 'button', 'ios').map(({ url }) => url)
  ).toEqual(['/ios/components/button/'])
  expect(searchIndex(index, 'button', 'android')).toEqual([])
  for (const platform of ['web', 'ios', 'android'] as const) {
    expect(searchIndex(index, 'cafe', platform)[0].url).toBe(
      '/collections/icons/'
    )
  }
})

it('prefers general Web docs when contribution results are close matches', () => {
  const guidance = 'web/styling-and-themes/color-guidance'
  const publishing = 'web/contribute/deploy/tokens'
  const docsIndex = loadSearchIndex(
    serializeSearchIndex([
      ...buildSearchRecords({
        slug: publishing,
        title: 'Publish design tokens',
        markdown:
          '## Expressive colors\nPublish the Expressive colors collection.\n' +
          '## Contrast checks\nCheck contrast in each supported theme.',
      }),
      ...buildSearchRecords({
        slug: guidance,
        title: 'Color guidance',
        markdown:
          '## Expressive colors\nUse Expressive colors for brand illustrations.\n' +
          '## Contrast checks\nCheck contrast in each supported mode.',
      }),
    ])
  )
  const guidanceUrl = `/${guidance}/#expressive-colors`
  const publishingUrl = `/${publishing}/#expressive-colors`

  for (const query of ['expr', 'express', 'Expressive', 'expresive']) {
    expect(
      searchIndex(docsIndex, query, 'web').map(({ url }) => url)
    ).toEqual([guidanceUrl, publishingUrl])
  }
  expect(
    searchIndex(docsIndex, 'contrast checks', 'web').map(({ url }) => url)
  ).toEqual([
    `/${guidance}/#contrast-checks`,
    `/${publishing}/#contrast-checks`,
  ])
  expect(searchIndex(docsIndex, 'expressive', 'ios')).toEqual([])
  expect(
    searchIndex(docsIndex, 'expressive colors collection', 'web')[0]?.url
  ).toBe(publishingUrl)
  expect(
    searchIndex(docsIndex, 'publish design tokens', 'web')[0]?.url
  ).toBe(`/${publishing}/`)
})

it('deduplicates passages by URL and shows the matching excerpt with its heading context', () => {
  const url = '/web/components/button/#primary-action'
  expect(
    searchIndex(index, 'background', 'web').map((hit) => hit.url)
  ).toEqual([url])
  expect(searchIndex(index, 'aria-label', 'web')).toEqual([
    expect.objectContaining({
      url,
      headings: ['Variants'],
      snippet: expect.stringContaining('aria-label attribute'),
    }),
  ])
})
