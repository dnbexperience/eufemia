import { expect, it } from 'vitest'
import { isChristmasSeason } from '../play/homePlay'

it.each([
  [new Date(2026, 10, 30), false],
  [new Date(2026, 11, 1), true],
  [new Date(2027, 0, 6), true],
  [new Date(2027, 0, 7), false],
])('uses the local date %s for the Christmas season', (date, inSeason) => {
  expect(isChristmasSeason(date)).toBe(inSeason)
})
