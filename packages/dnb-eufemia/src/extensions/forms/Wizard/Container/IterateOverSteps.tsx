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

export function getWizardStepElement(
  child: unknown
): ReactElement<StepProps> | undefined {
  if (isValidElement<StepProps>(child)) {
    if (child.type === Step) {
      return child
    }

    if (typeof child.type === 'function') {
      const result = (child.type as (props: unknown) => ReactElement)(
        child.props
      )

      if (result?.type === Step) {
        return result as ReactElement<StepProps>
      }
    }
  }

  return undefined
}

const calledComponentIds = new WeakMap<object, number>()
let calledComponentCount = 0

/**
 * Child components are called during the step collection to find wrapped steps,
 * so their hooks run in the collector. A new key when they change gives the
 * collector a fresh hook list, without mounting the steps again.
 */
function getCalledComponentsKey(children: ReactNode) {
  const ids: Array<number> = []

  Children.forEach(children, (child) => {
    if (
      isValidElement(child) &&
      child.type !== Step &&
      typeof child.type === 'function'
    ) {
      if (!calledComponentIds.has(child.type)) {
        calledComponentIds.set(child.type, calledComponentCount++)
      }
      ids.push(calledComponentIds.get(child.type))
    }
  })

  return ids.join('-')
}

export function IterateOverSteps({
  children,
}: {
  children: ReactNode
}): ReactNode {
  const stepsDataRef = useRef<StepsData>({})

  return (
    <>
      <CollectSteps
        key={getCalledComponentsKey(children)}
        stepsDataRef={stepsDataRef}
      >
        {children}
      </CollectSteps>

      <RenderSteps stepsDataRef={stepsDataRef}>{children}</RenderSteps>
    </>
  )
}

type StepsData = {
  /** The children collected by CollectSteps */
  collected?: ReactNode[]

  /** The children RenderSteps rendered last */
  rendered?: ReactNode[]

  forceUpdate?: () => void
}

// Renders after CollectSteps, so it gets the children it collected in the same render
function RenderSteps({
  children,
  stepsDataRef,
}: {
  children: ReactNode
  stepsDataRef: RefObject<StepsData>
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

  return children
}

function CollectSteps({
  children,
  stepsDataRef,
}: {
  children: ReactNode
  stepsDataRef: RefObject<StepsData>
}): ReactNode {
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

  // Reset before iterating and calling "collectStepsData" and other variables are collected.
  stepsRef.current = new Map()
  hasErrorInOtherStepRef.current = false
  stepIndexRef.current = -1
  totalStepsRef.current = 0

  const childrenArray = Children.map(children, (child, childIndex) => {
    if (isValidElement<StepProps>(child)) {
      const stepElement = getWizardStepElement(child)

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

  const totalSteps = totalStepsRef.current
  useLayoutEffect(() => {
    updateTitlesRef.current?.()
  }, [totalSteps, updateTitlesRef])

  stepsDataRef.current.collected = childrenArray

  // A hook in a called child can render only this collector,
  // then the mapped steps have to render the new children too
  useLayoutEffect(() => {
    const stepsData = stepsDataRef.current
    if (
      mapOverChildrenRef.current &&
      stepsData.rendered !== stepsData.collected
    ) {
      stepsData.forceUpdate?.()
    }
  })

  return null
}
