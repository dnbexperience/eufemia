import { expect, it } from 'vitest'
import illustrations from '../illustrations.mdx?raw'
import assetCdn from '../../web/ai-tools-and-resources/asset-cdn.mdx?raw'

it.each([
  ['Illustrations', illustrations],
  ['Asset CDN', assetCdn],
])('keeps %s free of Sbanken references', (_, page) => {
  expect(page.match(/sbanken/gi)).toBeNull()
})
