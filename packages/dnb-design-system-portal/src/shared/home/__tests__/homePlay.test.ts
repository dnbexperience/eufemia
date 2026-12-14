import { afterEach, expect, it, vi } from 'vitest'
import { loadHomePlay } from '../play/homePlay'

afterEach(() => {
  vi.useRealTimers()
})

it.each([
  ['2026-11-30', false],
  ['2026-12-01', true],
  ['2027-01-06', true],
  ['2027-01-07', false],
])('checks automatic Christmas loading on %s', async (date, inSeason) => {
  vi.setSystemTime(new Date(date + 'T00:00:00'))

  const effect = loadHomePlay('')
  if (inSeason) {
    await expect(effect).resolves.toBe(await import('../play/christmas'))
  } else {
    expect(effect).toBeUndefined()
  }
})
