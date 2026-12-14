/**
 * In-process bus for how long each phase of a screenshot takes. The
 * engine records the phases and the reporter prints a summary at the
 * end of the run, so slow phases can be found and optimized.
 */

export type ScreenshotPhase =
  | 'session'
  | 'ready'
  | 'prepare'
  | 'simulate'
  | 'settle'
  | 'capture'
  | 'after'
  | 'cleanup'
  | 'compare'

type PhaseTotal = { totalMs: number; count: number }

const totals = new Map<ScreenshotPhase, PhaseTotal>()

export const recordPhase = (phase: ScreenshotPhase, ms: number) => {
  const total = totals.get(phase) ?? { totalMs: 0, count: 0 }
  total.totalMs += ms
  total.count += 1
  totals.set(phase, total)
}

/**
 * Returns a function that records the time since the previous call
 * (or since creation) for the given phase.
 */
export const createPhaseTimer = () => {
  let last = performance.now()

  return (phase: ScreenshotPhase) => {
    const now = performance.now()
    recordPhase(phase, now - last)
    last = now
  }
}

export const drainPhaseTimings = () => {
  const out = new Map(totals)
  totals.clear()
  return out
}

export const formatPhaseTimings = (
  timings: Map<ScreenshotPhase, PhaseTotal>
) => {
  if (timings.size === 0) {
    return null
  }

  const rows = Array.from(timings)
    .sort(([, a], [, b]) => b.totalMs - a.totalMs)
    .map(
      ([phase, { totalMs, count }]) =>
        `  ${phase.padEnd(9)}${(totalMs / 1000).toFixed(1).padStart(9)}s  avg ${Math.round(totalMs / count)} ms`
    )

  return `Screenshot time per phase:\n${rows.join('\n')}`
}
