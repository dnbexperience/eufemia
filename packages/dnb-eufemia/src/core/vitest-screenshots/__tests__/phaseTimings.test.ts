// @vitest-environment node

import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  createPhaseTimer,
  drainPhaseTimings,
  formatPhaseTimings,
  recordPhase,
} from '../phaseTimings'

describe('phaseTimings', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    drainPhaseTimings()
  })

  it('records the time since the previous mark for each phase', () => {
    vi.spyOn(performance, 'now')
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(120)
      .mockReturnValueOnce(150)

    const mark = createPhaseTimer()
    mark('ready')
    mark('capture')

    expect(drainPhaseTimings()).toEqual(
      new Map([
        ['ready', { totalMs: 120, count: 1 }],
        ['capture', { totalMs: 30, count: 1 }],
      ])
    )
    expect(drainPhaseTimings().size).toBe(0)
  })

  it('lists the phases by total time, with the average per screenshot', () => {
    recordPhase('capture', 100)
    recordPhase('ready', 3000)
    recordPhase('ready', 1000)

    expect(formatPhaseTimings(drainPhaseTimings())).toBe(
      [
        'Screenshot time per phase:',
        '  ready          4.0s  avg 2000 ms',
        '  capture        0.1s  avg 100 ms',
      ].join('\n')
    )
    expect(formatPhaseTimings(drainPhaseTimings())).toBeNull()
  })
})
