import { expect, it } from 'vitest'
import illustrations from '../illustrations.mdx?raw'

it('keeps Sbanken SVG previews off the public illustrations page', () => {
  expect(illustrations).not.toMatch(
    /https?:\/\/[^"\s]+\/assets\/sbanken\/[^"\s]+\.svg/i
  )
})
