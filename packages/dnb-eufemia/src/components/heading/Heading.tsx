/**
 * Web Heading Component
 *
 */

import { useContext, useEffect, useId, useState } from 'react'
import type { HTMLProps, JSX } from 'react'
import { clsx } from 'clsx'
import { validateDOMAttributes } from '../../shared/component-helper'
import { useSpacing } from '../space/SpacingUtils'
import type { HeadingContextValue } from './HeadingContext'
import HeadingContext from './HeadingContext'
import HeadingProvider from './HeadingProvider'
import { createSkeletonClass } from '../skeleton/SkeletonHelper'
import {
  correctInternalHeadingLevel,
  hasHeadingLevelChanged,
  resetLevels,
  resetAllLevels,
  setNextLevel,
  globalSyncCounter,
  globalHeadingCounter,
  windupHeadings,
  teardownHeadings,
  debugCounter as debugCounterFn,
  getHeadingSize,
  getHeadingElement,
  releaseHeadingLevel,
  startHeadingRegistration,
  finishHeadingRegistration,
  isPendingRegistration,
  commitHeadingRegistration,
  continueFromLastRegistration,
} from './HeadingHelpers'
import useIsomorphicLayoutEffect from '../../shared/helpers/useIsomorphicLayoutEffect'
import type { HeadingCounter } from './HeadingCounter'
import { initCounter } from './HeadingCounter'
import { useTheme, Context } from '../../shared'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import { useTypography } from '../../elements/typography/Typography'
import HeadingContentContext from '../../elements/typography/HeadingContentContext'
import useHeadingOrder from './useHeadingOrder'
import type {
  HeadingAllProps,
  HeadingProps,
  InternalHeadingLevel,
} from './types'

export type * from './types'

export default function Heading(props: HeadingAllProps) {
  const context = useContext(Context)
  const headingContext = useContext(HeadingContext)
  const id = useId()
  const elementRef = useHeadingOrder(props.ref)

  const {
    text,
    group: _group,
    debug: _debug,
    debugCounter: _debugCounter,
    reset: _reset,
    skipCorrection: _skipCorrection,
    increase: _increase,
    decrease: _decrease,
    up: _up,
    down: _down,
    inherit: _inherit,
    level: _level,
    size: _size,
    skeleton: _skeleton,
    element: _element,
    className,
    family,
    children,
    ...rest
  } = useTypography(props)

  type State = {
    level: InternalHeadingLevel
    counter: HeadingCounter
    context: HeadingContextValue
    contextRevision?: number
    headingContext?: HeadingContextValue
    id: string
    notifyScopeRevision?: number
    prevProps: HeadingAllProps
    recalculate?: () => void
    ref: HeadingAllProps
  }

  const [currentState, setState] = useState(() => {
    const state: State = {
      level: null,
      counter: null,
      context,
      contextRevision: headingContext.heading?.revision,
      headingContext,
      id,
      recalculate: headingContext.heading?.recalculate,
      ref: props,
      prevProps: props,
    }

    state.counter = initCounter(props)

    // If a heading runs inside a context, use that counter
    // else we use the global counter, or create a new one
    const counter = headingContext.heading?.counter
      ? headingContext.heading.counter
      : globalHeadingCounter.current

    state.counter.setContextCounter(counter)
    state.counter.isHeading = true

    // Effects do not run on the server, so nothing could check it there
    const registration =
      typeof window === 'undefined'
        ? null
        : startHeadingRegistration(counter, props)

    state.counter = correctInternalHeadingLevel({
      counter: state.counter,
      id,
      ref: props,
      level: parseFloat(String(props.level)),
      inherit: props.inherit,
      reset: props.reset,
      increase: props.increase || props.up,
      decrease: props.decrease || props.down,
      bypassChecks:
        props.skipCorrection ||
        state.headingContext?.heading?.skipCorrection,
      source: props.text || props.children, // only for debugging
      debug: props.debug || state.headingContext?.heading?.debug,
      deferReport: Boolean(
        registration && isPendingRegistration(registration)
      ),
    })

    if (registration) {
      finishHeadingRegistration(registration)

      // Strict Mode reuses the counter from the first call
      state.counter.registration ??= registration
      counter.lastRegistration = state.counter
    }

    globalSyncCounter.current = state.counter

    state.level = state.counter.level

    return state
  })

  let state = currentState

  const level = parseFloat(String(props.level))
  const contextRevision = headingContext.heading?.revision

  const recalculateLevel = (level: InternalHeadingLevel) => {
    state.counter.restart()
    const { level: newLevel } = correctInternalHeadingLevel({
      counter: state.counter,
      level,
      inherit: props.inherit,
      reset: props.reset,
      increase: props.increase || props.up,
      decrease: props.decrease || props.down,
      bypassChecks:
        props.skipCorrection || headingContext.heading?.skipCorrection,
      source: props.text || props.children,
      debug: props.debug || headingContext.heading?.debug,
    })
    globalSyncCounter.current = state.counter
    return newLevel
  }

  if (state.contextRevision !== contextRevision) {
    state = {
      ...state,
      level: recalculateLevel(level),
      contextRevision,
      headingContext,
      prevProps: props,
      recalculate: headingContext.heading?.recalculate,
    }
    setState(state)
  } else if (hasHeadingLevelChanged(state.prevProps, props)) {
    if (!(level > 0)) {
      state.counter.level = state.counter.entry
    }
    const { level: newLevel } = correctInternalHeadingLevel({
      counter: state.counter,
      isRerender: true,
      level,
      inherit: props.inherit,
      reset: props.reset,
      increase: props.increase || props.up,
      decrease: props.decrease || props.down,
      bypassChecks:
        props.skipCorrection || headingContext.heading?.skipCorrection,
      source: props.text || props.children,
      debug: props.debug || headingContext.heading?.debug,
    })
    globalSyncCounter.current = state.counter
    state = {
      ...state,
      level: newLevel,
      notifyScopeRevision: (state.notifyScopeRevision || 0) + 1,
      prevProps: props,
    }
    setState(state)
  }

  const {
    counter,
    id: counterId,
    notifyScopeRevision,
    recalculate,
    ref: counterRef,
  } = currentState

  useEffect(() => {
    if (notifyScopeRevision) {
      recalculate?.()
    }
  }, [notifyScopeRevision, recalculate])

  useIsomorphicLayoutEffect(() => {
    if (commitHeadingRegistration(counter)) {
      const newLevel = recalculateLevel(level)
      continueFromLastRegistration(counter)
      setState((state) => ({ ...state, level: newLevel }))
    }
  }, [counter])

  useEffect(() => {
    windupHeadings()
    counter.windup()
    recalculate?.()

    return () => {
      releaseHeadingLevel(counterRef, counterId, counter)
      teardownHeadings()
      counter.teardown()
      recalculate?.()
    }
  }, [counter, counterId, counterRef, recalculate])

  const theme = useTheme()

  let { size, element, skeleton } = props as HeadingProps
  const { level: headingLevel } = state

  const debug = _debug || headingContext?.heading?.debug
  const debugCounter =
    _debugCounter || headingContext?.heading?.debugCounter

  const attributes: Record<string, unknown> = {
    'data-flex-item-type': 'heading',
    ...rest,
  }

  if (size == null) {
    size = getHeadingSize(theme?.name)[headingLevel]
  }

  if (element == null) {
    element = getHeadingElement(headingLevel)
  } else {
    if (!attributes.role) {
      attributes.role = 'heading'
    }
    if (!attributes['aria-level']) {
      attributes['aria-level'] = String(headingLevel)
    }
  }

  validateDOMAttributes(props, attributes)

  if (skeleton == null) {
    skeleton = context?.skeleton
  }

  const Element = element as
    | string
    | ((props: HTMLProps<HTMLElement>) => JSX.Element) // typecasting to avoid typescript parser error ts(2590)

  const elementProps = useSpacing(props, {
    ...attributes,
    className: clsx(
      'dnb-heading',
      family && `dnb-t__family--${family}`,
      context?.theme?.surface === 'dark' && 'dnb-t--surface-dark',
      `dnb-h--${size}`,
      createSkeletonClass('font', skeleton, headingContext),
      className
    ),
  })
  const renderHeading = useContext(HeadingContentContext)
  const content = text || text === 0 ? text : children

  return (
    <Element {...elementProps} ref={elementRef}>
      {debug && (
        <span className="dnb-heading__debug">
          {`[h${headingLevel || '6'}] `}
          {debugCounter && (
            <>
              {' '}
              <span className="dnb-code">
                {debugCounterFn(state.counter)}
              </span>
            </>
          )}
        </span>
      )}
      {renderHeading
        ? renderHeading(content, { family, size, brand: theme?.brand })
        : content}
    </Element>
  )
}

type HeadingStaticProps = Omit<HeadingAllProps, 'ref' | 'size'>

Heading.Level = HeadingProvider
Heading.Increase = (props: HeadingStaticProps) => (
  <HeadingProvider increase {...props} />
)
Heading.Decrease = (props: HeadingStaticProps) => (
  <HeadingProvider decrease {...props} />
)
Heading.Up = (props: HeadingStaticProps) => (
  <HeadingProvider increase {...props} />
)
Heading.Down = (props: HeadingStaticProps) => (
  <HeadingProvider decrease {...props} />
)
Heading.Reset = (props: HeadingStaticProps) => (
  <HeadingProvider reset {...props} />
)
Heading.resetLevels = resetLevels
Heading.setNextLevel = setNextLevel

withComponentMarkers(Heading, {
  _isHeadingElement: true,
  _supportsSpacingProps: true,
})

// Interceptor to reset leveling
export { resetAllLevels, resetLevels, setNextLevel }
