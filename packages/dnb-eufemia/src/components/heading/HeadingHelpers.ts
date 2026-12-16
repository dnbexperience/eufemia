/**
 * Web Heading Counter
 *
 */

import type {
  HeadingAllProps,
  InternalHeadingLevel,
  HeadingLevelSizeResolutions,
} from './Heading'
import type { ThemeNames } from '../../shared'
import { warn, convertJsxToString } from '../../shared/component-helper'
import type { DynamicElement } from '../../shared/types'
import type { HeadingCounter } from './HeadingCounter'

type GlobalSyncCounter = { current: HeadingCounter }
type GlobalHeadingCounter = { current: HeadingCounter }
export const globalSyncCounter: GlobalSyncCounter = {
  current: null,
}
export const globalHeadingCounter: GlobalHeadingCounter = {
  current: null,
}

let counterCache = new WeakMap<
  HeadingAllProps,
  Map<string, HeadingCounter>
>()

type CorrectInternalHeadingLevel = {
  counter: HeadingCounter
  /**
   * The `id` of the heading element.
   */
  id?: string
  /**
   * Overwrite the automated level handling to use a specific value to ensure correct level hierarchy. Accepts `1` to `6` as a string or number.
   */
  level: InternalHeadingLevel
  ref?: HeadingAllProps
  /**
   * If set to `true`, the heading level will be reset to 2. You can give it a custom level if you need to, e.g. `reset(1)`.
   */
  reset?: HeadingAllProps['reset']
  /**
   * If set to `true`, the heading last used level will be inherited. Also from inside a level context.
   */
  inherit?: boolean
  /**
   * If set to `true`, the heading level will be incremented by 1.
   */
  increase?: boolean
  /**
   * If set to `true`, the heading level will be decremented by 1.
   */
  decrease?: boolean
  source?: HeadingAllProps['children']
  bypassChecks?: boolean
  isRerender?: boolean
  /**
   * If set to `true`, the content will have a prefix, showing the heading level.
   */
  debug?: HeadingAllProps['debug']
}

export function hasHeadingLevelChanged(
  previous: HeadingAllProps,
  next: HeadingAllProps
) {
  return (
    !Object.is(
      parseFloat(String(previous.level)),
      parseFloat(String(next.level))
    ) ||
    previous.reset !== next.reset ||
    previous.inherit !== next.inherit ||
    Boolean(previous.increase || previous.up) !==
      Boolean(next.increase || next.up) ||
    Boolean(previous.decrease || previous.down) !==
      Boolean(next.decrease || next.down) ||
    previous.skipCorrection !== next.skipCorrection
  )
}

export const correctInternalHeadingLevel = ({
  counter,
  id = null,
  level,
  ref = null,
  reset = null,
  inherit = null,
  increase = false,
  decrease = false,
  source = null,
  bypassChecks = false,
  isRerender = false,
  debug = null,
}: CorrectInternalHeadingLevel) => {
  // Reuse the counter when Strict Mode invokes the initializer twice.
  if (id && ref) {
    const foundRef = counterCache.get(ref)?.get(id)
    if (foundRef) {
      return foundRef
    }
  }

  if (bypassChecks) {
    counter.enableBypassChecks()
  }

  const update = (level: InternalHeadingLevel) => {
    if (!isRerender) {
      counter.makeMeReady()
    }

    if (inherit) {
      if (globalSyncCounter.current) {
        counter.entry = globalSyncCounter.current.contextCounter.entry
        counter.level = globalSyncCounter.current.level
      } else {
        report(
          debug,
          source,
          'Heading got inherit, but there was noting to inherit.'
        )
      }
    }

    if (level >= 1) {
      counter.setLevel(level)
    } else if (decrease) {
      counter.decrement()
    } else if (increase) {
      counter.increment()
    } else if (counter.isHeading || inherit) {
      counter.setLevel(counter.level || 1)
    } else {
      counter.lastHeadingLevel =
        globalSyncCounter.current?.lastHeadingLevel ??
        counter.contextCounter.lastHeadingLevel
      counter.entryHeadingLevel = counter.lastHeadingLevel
    }

    if (
      counter.level > 0 &&
      !globalHeadingCounter.current?.hasEntryLevel()
    ) {
      globalHeadingCounter.current?.setEntryLevel()
    }
  }

  let skipUpdateFromProp = false
  const canBeManipulatedNextTime = (overwriteContext: boolean) => {
    return (
      counter.contextCounter.isGlobal ||
      counter.contextCounter.entry === 1 ||
      overwriteContext
    )
  }

  const hasExplicitReset = reset === true || parseFloat(String(reset)) > -1

  if (globalResetNextTime.current) {
    const { level: resetLevel, overwriteContext } =
      globalResetNextTime.current
    globalResetNextTime.current = null

    if (
      canBeManipulatedNextTime(overwriteContext) ||
      counter.lastResetLevel === resetLevel
    ) {
      counter.makeMeReady()
      counter.reset(resetLevel)
      skipUpdateFromProp = true
    }
  } else if (globalNextLevel.current) {
    const { level: nextLevel, overwriteContext } = globalNextLevel.current
    globalNextLevel.current = null

    // An explicit reset prop takes priority over a stale globalNextLevel
    // set by a previous render (e.g. from H components with level="use").
    if (canBeManipulatedNextTime(overwriteContext) && !hasExplicitReset) {
      counter.enableBypassChecks()
      update(nextLevel)
      counter.disableBypassChecks()
      skipUpdateFromProp = true
    }
  }

  if (!skipUpdateFromProp) {
    if (hasExplicitReset) {
      counter.reset(reset)
    } else {
      update(level)
    }
  }

  const hasReport = counter.useLastReport()
  if (hasReport) {
    report(debug, source, ...hasReport)
  }

  if (bypassChecks) {
    counter.disableBypassChecks()
  }

  if (id && ref) {
    const counters = counterCache.get(ref) || new Map()
    counters.set(id, counter)
    counterCache.set(ref, counters)
  }

  return counter
}

export function releaseHeadingLevel(
  ref: HeadingAllProps,
  id: string,
  counter: HeadingCounter
) {
  const counters = counterCache.get(ref)
  if (counters?.get(id) === counter) {
    counters.delete(id)
    if (counters.size === 0) {
      counterCache.delete(ref)
    }
  }
}

function report(debug, source, ...reports) {
  if (source) {
    const props = source.props || {}
    const identifiers = [props.id, props['class'], props.className].filter(
      Boolean
    )

    reports.push(
      '\nNB: This warning was triggered by:',
      identifiers.length > 0 ? identifiers.join(', ') : '',
      convertJsxToString(source)
    )
  }

  if (typeof debug === 'function') {
    debug(...reports)
  } else {
    warn(...reports)
  }
}

// Interceptor to reset leveling -
export function resetAllLevels() {
  globalHeadingCounter.current = null
  globalSyncCounter.current = null
  globalNextLevel.current = null
  counterCache = new WeakMap()
  resetLevels(1, { overwriteContext: false })
}
export const globalResetNextTime: { current: GlobalNextLevel } = {
  current: null,
}
export function resetLevels(
  level: InternalHeadingLevel,
  { overwriteContext = false } = {}
) {
  globalResetNextTime.current = { level, overwriteContext }
}
type GlobalNextLevel = {
  /**
   * Overwrite the automated level handling to use a specific value to ensure correct level hierarchy. Accepts `1` to `6` as a string or number.
   */
  level: InternalHeadingLevel
  overwriteContext: boolean
}
export const globalNextLevel: { current: GlobalNextLevel } = {
  current: null,
}
export function setNextLevel(
  level: InternalHeadingLevel,
  { overwriteContext = false } = {}
) {
  globalNextLevel.current = {
    level,
    overwriteContext,
  }
}

let countHeadings = 0
export function windupHeadings() {
  countHeadings++
  // reset the sync counter, as this will distract correct assembling
  globalSyncCounter.current = null
}
export function teardownHeadings() {
  countHeadings = Math.max(0, countHeadings - 1)
  if (countHeadings === 0) {
    globalHeadingCounter.current = null
    globalSyncCounter.current = null
    globalResetNextTime.current = null
    globalNextLevel.current = null
    counterCache = new WeakMap()
  }
}

export function debugCounter(counter) {
  return JSON.stringify(
    {
      group: counter.group || counter.contextCounter.group,
      level: counter.level,
      entry: counter.entry,
      contextLevel: counter.contextCounter.level,
      contextLEntry: counter.contextCounter.entry,
    },
    null,
    2
  )
}

export const getHeadingSize = (
  theme: ThemeNames
): HeadingLevelSizeResolutions => {
  switch (theme) {
    case 'sbanken':
    case 'coconut':
      return {
        1: 'xx-large',
        2: 'x-large',
        3: 'large',
        4: 'medium',
        5: 'basis',
        6: 'small',
      }
    case 'ui':
    default:
      return {
        1: 'xx-large',
        2: 'large',
        3: 'medium',
        4: 'basis',
        5: 'small',
        6: 'x-small',
      }
  }
}

export const getHeadingElement = (
  level: InternalHeadingLevel
): DynamicElement => {
  switch (level) {
    case 1:
      return 'h1'
    case 2:
      return 'h2'
    case 3:
      return 'h3'
    case 4:
      return 'h4'
    case 5:
      return 'h5'
    case 6:
      return 'h6'
  }
  return undefined
}
