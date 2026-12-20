import {
  Children,
  createElement,
  isValidElement,
  memo,
  useContext,
  useMemo,
  useReducer,
  useRef,
} from 'react'
import type {
  Attributes,
  ComponentType,
  ReactElement,
  ReactNode,
  RefObject,
} from 'react'
import { useIsomorphicLayoutEffect as useLayoutEffect } from '../../../../shared/helpers/useIsomorphicLayoutEffect'
import WizardContext from '../Context/WizardContext'
import type { WizardContextState } from '../Context/WizardContext'
import WizardStepContext from '../Step/StepContext'
import type { WizardStepProps as StepProps } from '../Step/Step'
import Step from '../Step/Step'
import { useCollectStepsData } from './useCollectStepsData'

const componentIds = new WeakMap<object, number>()
let componentCount = 0

/**
 * Gives each child component that is not a Step a key from its type and its
 * position key from React, so CallChild keeps the hooks of the same child
 * when other children are shown or hidden.
 */
function getCalledChildKeys(children: ReactNode) {
  const keys: Array<string | undefined> = []

  // Children.toArray gives the keys React uses, but leaves out empty children
  const keyedChildren = Children.toArray(children)
  let keyedIndex = 0

  Children.forEach(children, (child) => {
    const keyedChild =
      child === null || child === undefined
        ? undefined
        : keyedChildren[keyedIndex++]

    if (
      isValidElement(child) &&
      isValidElement(keyedChild) &&
      child.type !== Step &&
      typeof child.type === 'function'
    ) {
      if (!componentIds.has(child.type)) {
        componentIds.set(child.type, componentCount++)
      }
      keys.push(`${componentIds.get(child.type)}${keyedChild.key}`)
    } else {
      keys.push(undefined)
    }
  })

  return keys
}

export function IterateOverSteps({
  children,
}: {
  children: ReactNode
}): ReactNode {
  const stepsDataRef = useRef<StepsData>({
    called: {},
    consumed: {},
    positions: [],
  })
  const calledChildKeys = getCalledChildKeys(children)

  return (
    <>
      <CollectSteps
        stepsDataRef={stepsDataRef}
        calledChildKeys={calledChildKeys}
      >
        {children}
      </CollectSteps>

      <RenderSteps
        stepsDataRef={stepsDataRef}
        calledChildKeys={calledChildKeys}
      >
        {children}
      </RenderSteps>
    </>
  )
}

type StepsData = {
  /** What each called child returned, by its key */
  called: Record<string, ReactNode>

  /** What the last collect used of each called child, by its key */
  consumed: Record<string, ReactNode>

  /** The index each child gets when the steps are mapped, by its child index */
  positions: Array<number | undefined>

  /** The children collected by CollectSteps */
  collected?: ReactNode[]

  /** The children RenderSteps rendered last */
  rendered?: ReactNode[]

  /** The steps data that RenderSteps rendered with last */
  renderedSignature?: string

  /** True when a called child collected the steps while it rendered */
  hasCollectedInChild?: boolean

  /** Collects the steps with the children CollectSteps got last */
  collect?: (options?: { keepStepIndex?: boolean }) => void

  forceCollect?: () => void
  forceUpdate?: () => void
  updateSteps?: () => void
}

/**
 * The step count and step titles, which the steps and their children read while they render
 */
function getStepsSignature({
  stepsRef,
  totalStepsRef,
}: Pick<WizardContextState, 'stepsRef' | 'totalStepsRef'>) {
  return JSON.stringify([
    totalStepsRef.current,
    Array.from(stepsRef.current.values(), ({ id, stringifiedTitle }) => [
      id,
      stringifiedTitle,
    ]),
  ])
}

/**
 * Calls a child component to find out if it returns a Step, and renders what it returned.
 * The hooks of the child run here, in the component that also renders its result,
 * so its effects run after its new content is shown.
 */
const CallChild = memo(function CallChild({
  calledKey,
  element,
  stepsDataRef,
}: {
  calledKey: string
  element: ReactElement
  stepsDataRef: RefObject<StepsData>
}): ReactNode {
  const result = (element.type as (props: unknown) => ReactNode)(
    element.props
  )
  const stepsData = stepsDataRef.current
  stepsData.called[calledKey] = result

  // Collect the steps with what the child returned now,
  // so the steps that render after this get the new step data
  if (stepsData.consumed[calledKey] !== result) {
    stepsData.collect?.({ keepStepIndex: true })
    stepsData.hasCollectedInChild = true
  }

  useLayoutEffect(() => {
    const stepsData = stepsDataRef.current
    stepsData.called[calledKey] = result

    // Let CollectSteps render, so its effects run with the new step data
    if (
      stepsData.hasCollectedInChild ||
      stepsData.consumed[calledKey] !== result
    ) {
      stepsData.hasCollectedInChild = false
      stepsData.forceCollect?.()
    }
  })

  useLayoutEffect(() => {
    const stepsData = stepsDataRef.current
    return () => {
      delete stepsData.called[calledKey]
      delete stepsData.consumed[calledKey]
    }
  }, [calledKey, stepsDataRef])

  return result
})

/**
 * Gives a step its index when the steps are mapped.
 * A called child always renders in it, so its hooks stay when the steps get mapped.
 */
function MappedStep({
  index,
  isMapped,
  children,
}: {
  index: number | undefined
  isMapped: boolean
  children: ReactNode
}) {
  const parentValue = useContext(WizardStepContext)
  const value = useMemo(() => ({ index }), [index])
  return (
    <WizardStepContext value={isMapped ? value : parentValue}>
      {children}
    </WizardStepContext>
  )
}

// Renders after CollectSteps, so it gets the children it collected in the same render
function RenderSteps({
  children,
  stepsDataRef,
  calledChildKeys,
}: {
  children: ReactNode
  stepsDataRef: RefObject<StepsData>
  calledChildKeys: Array<string | undefined>
}): ReactNode {
  const context = useContext(WizardContext)
  const { mapOverChildrenRef } = context
  const [, forceUpdate] = useReducer(() => ({}), {})
  const [stepsVersion, updateSteps] = useReducer((v: number) => v + 1, 0)

  const stepsData = stepsDataRef.current
  stepsData.forceUpdate = forceUpdate
  stepsData.updateSteps = updateSteps
  stepsData.rendered = stepsData.collected
  stepsData.renderedSignature = getStepsSignature(context)

  // A new context value lets the steps and their children render with the new steps data
  const contextValue = useMemo(
    () => ({ ...context }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [context, stepsVersion]
  )

  // Map every time, so the keys do not change when the steps get mapped
  const steps = Children.map(children, (child, childIndex) => {
    const calledKey = calledChildKeys[childIndex]
    const isMapped = mapOverChildrenRef.current
    const index = stepsData.positions[childIndex]

    if (calledKey !== undefined) {
      return (
        <MappedStep key={calledKey} index={index} isMapped={isMapped}>
          <CallChild
            calledKey={calledKey}
            element={child as ReactElement}
            stepsDataRef={stepsDataRef}
          />
        </MappedStep>
      )
    }

    if (isMapped) {
      if (index === undefined) {
        return null
      }

      return (
        <MappedStep index={index} isMapped>
          {child}
        </MappedStep>
      )
    }

    return child
  })

  return <WizardContext value={contextValue}>{steps}</WizardContext>
}

function CollectSteps({
  children,
  stepsDataRef,
  calledChildKeys,
}: {
  children: ReactNode
  stepsDataRef: RefObject<StepsData>
  calledChildKeys: Array<string | undefined>
}): ReactNode {
  const [, forceCollect] = useReducer(() => ({}), {})
  const stepsData = stepsDataRef.current
  stepsData.forceCollect = forceCollect

  const {
    check,
    stepsRef,
    activeIndexRef,
    totalStepsRef,
    stepIndexRef,
    updateTitlesRef,
    prerenderFieldProps,
    prerenderFieldPropsRef,
    hasErrorInOtherStepRef,
    mapOverChildrenRef,
  } = useContext(WizardContext)

  const { collectStepsData } = useCollectStepsData()

  const collect = ({ keepStepIndex = false } = {}) => {
    // A called child collects while the steps before it have counted their index already
    const stepIndex = stepIndexRef.current

    // Reset before iterating and calling "collectStepsData" and other variables are collected.
    stepsRef.current = new Map()
    hasErrorInOtherStepRef.current = false
    stepIndexRef.current = -1
    totalStepsRef.current = 0

    // Before a called child has rendered, it is not known if it returns a step
    let hasUncalledChild = false

    const collectChild = (child: ReactNode, childIndex: number) => {
      if (isValidElement<StepProps>(child)) {
        const calledKey = calledChildKeys[childIndex]
        let stepElement: ReactElement<StepProps> | undefined = undefined
        if (child.type === Step) {
          stepElement = child
        } else if (calledKey !== undefined) {
          if (!(calledKey in stepsData.called)) {
            hasUncalledChild = true
          }
          const result = stepsData.called[calledKey]
          stepsData.consumed[calledKey] = result
          if (isValidElement<StepProps>(result) && result.type === Step) {
            stepElement = result
          }
        }

        if (stepElement) {
          const stepKey = child.key ?? childIndex
          child = stepElement

          const { title, inactive, keepInDOM, include, id, includeWhen } =
            stepElement.props || {}

          if (include === false) {
            return null
          }

          if (
            includeWhen &&
            !check({
              visibleWhen: includeWhen,
            })
          ) {
            return null
          }

          const index = totalStepsRef.current
          totalStepsRef.current = totalStepsRef.current + 1

          collectStepsData({
            id,
            index,
            stepKey,
            title,
            inactive,
            keepInDOM,
          })

          if (
            prerenderFieldProps &&
            typeof document !== 'undefined' &&
            index !== activeIndexRef.current &&
            typeof prerenderFieldPropsRef.current['step-' + index] ===
              'undefined'
          ) {
            const key = `${index}-${activeIndexRef.current}`
            prerenderFieldPropsRef.current['step-' + index] = {
              index,
              fn: () => {
                const step = child as ReactElement<StepProps>
                const props: StepProps & Attributes = {
                  ...step.props,
                  key,
                  index,
                  prerenderFieldProps: true,
                }

                return createElement(
                  step.type as ComponentType<StepProps>,
                  props
                )
              },
            }
          }

          return child
        }
      }

      return child
    }

    let position = 0
    stepsData.positions = []
    stepsData.collected = Children.map(children, (child, childIndex) => {
      const collectedChild = collectChild(child, childIndex)
      if (collectedChild !== null && collectedChild !== undefined) {
        stepsData.positions[childIndex] = position++
      }
      return collectedChild
    })

    if (keepStepIndex) {
      stepIndexRef.current = stepIndex
    }

    // Ensure we never have a higher index than the available children
    // else we get a white screen
    if (hasUncalledChild) {
      return // stop here
    }
    if (totalStepsRef.current === 0) {
      activeIndexRef.current = 0
    } else if (totalStepsRef.current < activeIndexRef.current + 1) {
      activeIndexRef.current = totalStepsRef.current - 1
    }
  }

  stepsData.collect = collect
  collect()

  const totalSteps = totalStepsRef.current
  useLayoutEffect(() => {
    updateTitlesRef.current?.()
  }, [totalSteps, updateTitlesRef])

  // A hook in a called child can make only the steps collect again,
  // then the mapped steps have to render with the new indexes too
  useLayoutEffect(() => {
    if (
      mapOverChildrenRef.current &&
      stepsData.rendered !== stepsData.collected
    ) {
      stepsData.forceUpdate?.()
    }

    // A called child that rendered after some steps can change the steps data they read
    if (
      getStepsSignature({ stepsRef, totalStepsRef }) !==
      stepsData.renderedSignature
    ) {
      stepsData.updateSteps?.()
    }
  })

  return null
}
