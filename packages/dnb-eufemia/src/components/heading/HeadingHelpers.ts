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
import type {
  ContextCounter,
  HeadingCounter,
  HeadingRegistration,
} from './HeadingCounter'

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
  id?: string
  level: InternalHeadingLevel
  ref?: HeadingAllProps
  reset?: HeadingAllProps['reset']
  inherit?: boolean
  increase?: boolean
  decrease?: boolean
  source?: HeadingAllProps['children']
  bypassChecks?: boolean
  isRerender?: boolean
  deferReport?: boolean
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
  deferReport = false,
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
    if (deferReport) {
      counter.pendingReport = () => report(debug, source, ...hasReport)
    } else {
      report(debug, source, ...hasReport)
    }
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

const committedCounters = new WeakSet<HeadingCounter>()

// Heading.Level counters are no headings, and do not commit
const isCommitted = (counter: HeadingCounter) =>
  !counter.isHeading || committedCounters.has(counter)

/**
 * Remembers what a heading registers against during render,
 * so the registration can be checked when the heading commits.
 */
export function startHeadingRegistration(
  contextCounter: ContextCounter,
  props: HeadingAllProps
): HeadingRegistration {
  // After a commit, the sync counter is empty, but the context remembers
  const sync = globalSyncCounter.current
  const basedOn = sync || contextCounter.lastRegistration || null

  return {
    basedOn,
    basedOnLevel: basedOn?.lastHeadingLevel,
    isInRenderOrder: Boolean(sync),
    hasDirective: Boolean(
      globalResetNextTime.current || globalNextLevel.current
    ),
    hasMountedHeadings: countHeadings > 0,
    props,
    context: {
      level: contextCounter.level,
      lastHeadingLevel: contextCounter.lastHeadingLevel,
      _isReady: contextCounter._isReady,
    },
  }
}

/**
 * Whether resetLevels or setNextLevel was used by this registration.
 * Such a level does not depend on the headings before it.
 */
export function finishHeadingRegistration(
  registration: HeadingRegistration
) {
  registration.hasDirective &&=
    !globalResetNextTime.current && !globalNextLevel.current
}

export function isPendingRegistration(registration: HeadingRegistration) {
  return Boolean(
    registration.basedOn && !isCommitted(registration.basedOn)
  )
}

function isSameHeading(a: HeadingAllProps, b: HeadingAllProps) {
  if (a === b) {
    return true
  }

  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.is(a[key], b[key]))
  )
}

/**
 * React can discard a render, for example when a sibling suspends or an
 * error boundary retries. A heading from such a render never commits, but
 * it did register a level, so the same heading counted itself when React
 * rendered it again. Returns true when the heading has to recalculate its
 * level, after the counters are restored to what it saw the first time.
 */
export function commitHeadingRegistration(counter: HeadingCounter) {
  committedCounters.add(counter)

  const { registration, pendingReport } = counter
  counter.registration = null
  counter.pendingReport = null

  if (!registration) {
    return false // stop here
  }

  // Headings from discarded renders, nearest first
  const discarded: HeadingCounter[] = []
  for (
    let previous = registration.basedOn;
    previous && !isCommitted(previous);
    previous = previous.registration?.basedOn
  ) {
    discarded.push(previous)
  }

  let attemptIndex = -1
  discarded.forEach((previous, index) => {
    if (
      previous.registration &&
      previous.contextCounter === counter.contextCounter &&
      isSameHeading(previous.registration.props, registration.props)
    ) {
      attemptIndex = index
    }
  })
  let attempt = discarded[attemptIndex] ?? null

  // Strict Mode can drop the global counter while headings are mounted, and
  // a snapshot from the new, empty counter does not know about them
  const snapshot = attempt?.registration.context
  if (
    snapshot &&
    attempt.registration.hasMountedHeadings &&
    !snapshot._isReady &&
    !snapshot.lastHeadingLevel
  ) {
    attempt = null
  }

  if (
    discarded
      .slice(0, attemptIndex + 1)
      .some((previous) => previous.registration?.hasDirective)
  ) {
    return false // resetLevels or setNextLevel cannot be used again
  }

  const { basedOn } = registration
  const hasChanged =
    !attempt &&
    registration.isInRenderOrder &&
    basedOn.lastHeadingLevel !== registration.basedOnLevel

  const context = counter.contextCounter

  // Heading.Level recalculates its headings in document order
  if (
    (!attempt && !hasChanged) ||
    registration.hasDirective ||
    !context?.isGlobal
  ) {
    if (!attempt) {
      pendingReport?.()
    }
    return false
  }

  if (attempt) {
    Object.assign(context, attempt.registration.context)
    globalSyncCounter.current = attempt.registration.basedOn
  } else {
    context.level = basedOn.level
    context.lastHeadingLevel = basedOn.lastHeadingLevel
    globalSyncCounter.current = basedOn
  }

  return true
}

/**
 * After a heading recalculated its level, the context continues from the
 * last heading that registered, as when the headings rendered.
 */
export function continueFromLastRegistration(counter: HeadingCounter) {
  const context = counter.contextCounter
  const last = context.lastRegistration

  if (last && last !== counter) {
    context.level = last.level
    context.lastHeadingLevel = last.lastHeadingLevel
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
