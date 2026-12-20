import {
  Children,
  createElement,
  isValidElement,
  useContext,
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
  const elements: Array<ReactElement> = []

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
      elements.push(child)
    } else {
      keys.push(undefined)
      elements.push(undefined)
    }
  })

  return { keys, elements }
}

export function IterateOverSteps({
  children,
}: {
  children: ReactNode
}): ReactNode {
  const stepsDataRef = useRef<StepsData>({ called: {}, consumed: {} })
  const { keys: calledChildKeys, elements } = getCalledChildKeys(children)

  // CollectSteps collects after all called children in this render
  stepsDataRef.current.isParentRendering = true

  return (
    <>
      {calledChildKeys.map((key, index) => {
        if (key === undefined) {
          return null
        }

        return (
          <CallChild
            key={key}
            calledKey={key}
            element={elements[index]}
            stepsDataRef={stepsDataRef}
          />
        )
      })}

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

  /** What CollectSteps used of each called child, by its key */
  consumed: Record<string, ReactNode>

  /** The children collected by CollectSteps */
  collected?: ReactNode[]

  /** The children RenderSteps rendered last */
  rendered?: ReactNode[]

  /** True from when IterateOverSteps renders until CollectSteps has collected */
  isParentRendering?: boolean

  /** True when a called child collected the steps while rendering alone */
  hasCollectedAlone?: boolean

  /** Collects the steps with the children CollectSteps got last */
  collect?: () => void

  forceCollect?: () => void
  forceUpdate?: () => void
}

/**
 * Calls a child component to find out if it returns a Step.
 * The hooks of the child run here, in a component of their own,
 * so the hooks of the other children are not affected.
 */
function CallChild({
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

  // When a hook in the child renders only this component, collect the steps
  // now, so the steps that render after this get the new step data
  if (
    !stepsData.isParentRendering &&
    stepsData.consumed[calledKey] !== result
  ) {
    stepsData.collect?.()
    stepsData.hasCollectedAlone = true
  }

  useLayoutEffect(() => {
    const stepsData = stepsDataRef.current
    stepsData.called[calledKey] = result

    // Let CollectSteps render, so its effects run with the new step data
    if (
      stepsData.hasCollectedAlone ||
      stepsData.consumed[calledKey] !== result
    ) {
      stepsData.hasCollectedAlone = false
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

  return null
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
  const { mapOverChildrenRef } = useContext(WizardContext)
  const [, forceUpdate] = useReducer(() => ({}), {})

  const stepsData = stepsDataRef.current
  stepsData.forceUpdate = forceUpdate
  stepsData.rendered = stepsData.collected

  if (mapOverChildrenRef.current) {
    return stepsData.collected.map((child, index) => {
      return (
        <WizardStepContext key={index} value={{ index }}>
          {child}
        </WizardStepContext>
      )
    })
  }

  // Render the Step that a called child returned, and not the child itself,
  // so the hooks of the child do not run twice.
  // Map every time, so the keys do not change when a child is shown or hidden.
  return Children.map(children, (child, index) => {
    const calledKey = calledChildKeys[index]
    if (calledKey !== undefined) {
      const result = stepsData.called[calledKey]
      if (isValidElement(result) && result.type === Step) {
        return result
      }
    }

    return child
  })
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
  } = useContext(WizardContext)

  const { collectStepsData } = useCollectStepsData()

  const collect = () => {
    // Reset before iterating and calling "collectStepsData" and other variables are collected.
    stepsRef.current = new Map()
    hasErrorInOtherStepRef.current = false
    stepIndexRef.current = -1
    totalStepsRef.current = 0

    stepsData.collected = Children.map(children, (child, childIndex) => {
      if (isValidElement<StepProps>(child)) {
        const calledKey = calledChildKeys[childIndex]
        let stepElement: ReactElement<StepProps> | undefined = undefined
        if (child.type === Step) {
          stepElement = child
        } else if (calledKey !== undefined) {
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
    })

    // Ensure we never have a higher index than the available children
    // else we get a white screen
    if (totalStepsRef.current === 0) {
      activeIndexRef.current = 0
    } else if (totalStepsRef.current < activeIndexRef.current + 1) {
      activeIndexRef.current = totalStepsRef.current - 1
    }
  }

  stepsData.collect = collect
  collect()
  stepsData.isParentRendering = false

  const totalSteps = totalStepsRef.current
  useLayoutEffect(() => {
    updateTitlesRef.current?.()
  }, [totalSteps, updateTitlesRef])

  // A hook in a called child can make only the steps collect again,
  // then the steps have to render the new children too
  useLayoutEffect(() => {
    if (stepsData.rendered !== stepsData.collected) {
      stepsData.forceUpdate?.()
    }
  })

  return null
}
