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
