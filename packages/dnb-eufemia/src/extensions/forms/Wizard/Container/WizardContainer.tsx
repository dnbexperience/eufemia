import {
  Children,
  useCallback,
  useContext,
  useEffect,
  isValidElement,
  useMemo,
  useReducer,
  useRef,
  useSyncExternalStore,
} from 'react'
import type { ReactNode } from 'react'
import { clsx } from 'clsx'
import { Space } from '../../../../components'
import { warn } from '../../../../shared/component-helper'
import { isAsync } from '../../../../shared/helpers/isAsync'
import useId from '../../../../shared/helpers/useId'
import type { WizardContextState } from '../Context/WizardContext'
import WizardContext from '../Context/WizardContext'
import type {
  OnStepChange,
  OnStepEnter,
  OnStepEnterOptions,
  OnStepChangeOptions,
  OnStepsChangeMode,
  SetActiveIndexOptions,
  StepIndex,
  Steps,
  InternalFieldError,
  InternalVisitedSteps,
  InternalStepStatus,
  InternalStepStatuses,
} from '../Context/types'
import DataContext from '../../DataContext/Context'
import type { EventListenerCall } from '../../DataContext/Context'
import useEventListener from '../../DataContext/Provider/useEventListener'
import Handler from '../../Form/Handler/Handler'
import type { SharedStateReturn } from '../../../../shared/helpers/useSharedState'
import {
  createReferenceKey,
  useSharedState,
  useSharedStateStore,
} from '../../../../shared/helpers/useSharedState'
import useHandleLayoutEffect from './useHandleLayoutEffect'
import useStepAnimation from './useStepAnimation'
import type { ComponentProps, Path } from '../../types'
import useVisibility from '../../Form/Visibility/useVisibility'
import type { VisibleWhen } from '../../Form/Visibility/Visibility'
import useDataValue from '../../hooks/useDataValue'
import usePath from '../../hooks/usePath'
import { DisplaySteps } from './DisplaySteps'
import { IterateOverSteps } from './IterateOverSteps'
import { PrerenderFieldPropsOfOtherSteps } from './PrerenderFieldPropsOfOtherSteps'
import Step from '../Step/Step'

import { useIsomorphicLayoutEffect as useLayoutEffect } from '../../../../shared/helpers/useIsomorphicLayoutEffect'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'

export type WizardContainerProps = ComponentProps & {
  /**
   * A unique id to connect [Wizard.useStep](/web/forms/Wizard/useStep/) or the [location hooks](/web/forms/Wizard/location-hooks/) when used outside of the `Wizard.Container`.
   */
  id?: string

  /**
   * How to show the wizard. Inherited from StepIndicator. Defaults to `strict`.
   */
  mode?: 'static' | 'strict' | 'loose'

  /**
   * If set to `true`, the wizard will not scroll to its top when the user navigates to a different step.
   */
  omitScrollManagement?: boolean

  /**
   * If set to `true`, the wizard will not set focus on the new step when the user navigates to a different step.
   */
  omitFocusManagement?: boolean

  /**
   * What step should show initially (defaults to `0` for the first one).
   */
  initialActiveIndex?: StepIndex

  /**
   * Will be called when the user navigates to a different step, with step `index` as the first argument and `previous` or `next` (or `stepListModified` when a step gets replaced) as the second argument, and as the third parameter an options object containing `totalSteps`, a `preventNavigation` function, an `id` if given on the `Wizard.Step` and a `previousStep` object containing the previous `index` (and `id` if given on the `Wizard.Step`). When an async function is provided, it will show an indicator during the step change, on the Previous button when going back, on the Next button when going forward, and on the submit buttons when a submit moves to the next step. All form elements will be disabled during the submit. The indicator will be shown for a minimum of 1 second. Related Form.Handler properties: `minimumAsyncBehaviorTime` and `asyncSubmitTimeout`.
   */
  onStepChange?: OnStepChange

  /**
   * Will be called when a step becomes active: once for the initial step, and each time a different step is shown. It gets the step `index` as the first argument, and as the second parameter an options object containing `totalSteps` and an `id` if given on the `Wizard.Step`. It is not called when the navigation is prevented, or when the step does not change. Useful for analytics.
   */
  onStepEnter?: OnStepEnter

  /**
   * If set to `true`, the height animation on step change and list expansion will be omitted. Inherited from StepIndicator. Defaults to `false`.
   */
  noAnimation?: boolean
  /**
   * Set to `true` to have the list be expanded initially. Defaults to `false`.
   */
  expandedInitially?: boolean
  /**
   * Determines if all steps should be kept in the DOM. Defaults to `false`.
   */
  keepInDOM?: boolean
  /**
   * Whether or not to break out (using negative margins) on larger screens. Same as `outset` in [Card](/web/components/card/properties). Defaults to `false`.
   */
  outset?: boolean
  /**
   * If set to `true`, the wizard pre-renders all steps so the props of each field are available in the data context. Defaults to `true`.
   */
  prerenderFieldProps?: boolean

  /**
   * Determines if and how the validation will be bypassed.
   */
  validationMode?: 'bypassOnNavigation'

  /**
   * Contents (Step components).
   */
  children: ReactNode
}

type IncludeWhenDependencies = {
  dataPaths: Array<Path>
  dataItemPaths: Array<Path>
  fieldStatePaths: Array<Path>
  fieldStateItemPaths: Array<Path>
  hasWrappedStepChildren: boolean
}

function collectIncludeWhenDependencies(
  children: ReactNode
): IncludeWhenDependencies {
  const dataPaths = new Set<Path>()
  const dataItemPaths = new Set<Path>()
  const fieldStatePaths = new Set<Path>()
  const fieldStateItemPaths = new Set<Path>()
  let hasWrappedStepChildren = false

  const addIncludeWhen = (includeWhen?: VisibleWhen) => {
    if (!includeWhen) {
      return
    }

    const usesItemPath = 'itemPath' in includeWhen
    const path = usesItemPath ? includeWhen.itemPath : includeWhen.path

    if ('hasValue' in includeWhen) {
      if (usesItemPath) {
        dataItemPaths.add(path)
      } else {
        dataPaths.add(path)
      }
    }

    if ('isValid' in includeWhen) {
      if (usesItemPath) {
        fieldStateItemPaths.add(path)
      } else {
        fieldStatePaths.add(path)
      }
    }
  }

  Children.forEach(children, (child) => {
    if (isValidElement<{ includeWhen?: VisibleWhen }>(child)) {
      if (child.type === Step) {
        addIncludeWhen(child.props.includeWhen)
      } else if (typeof child.type === 'function') {
        hasWrappedStepChildren = true
      }
    }
  })

  return {
    dataPaths: Array.from(dataPaths),
    dataItemPaths: Array.from(dataItemPaths),
    fieldStatePaths: Array.from(fieldStatePaths),
    fieldStateItemPaths: Array.from(fieldStateItemPaths),
    hasWrappedStepChildren,
  }
}

function WizardContainer(props: WizardContainerProps) {
  const {
    className,
    id: idProp,
    mode = 'strict',
    initialActiveIndex = 0,
    omitScrollManagement,
    omitFocusManagement,
    onStepChange,
    onStepEnter,
    children,
    noAnimation = false,
    expandedInitially = false,
    prerenderFieldProps = true,
    keepInDOM,
    validationMode,
    outset = false,
    ...rest
  } = props

  const dataContext = useContext(DataContext)
  const {
    hasContext,
    setFormState,
    handleSubmitCall,
    setShowAllErrors,
    setSubmitState,
    hasFieldState,
    hasErrors,
    setFieldEventListener,
    setActiveSubmitButtonId,
  } = dataContext

  const id = useId(idProp)
  const [, forceUpdate] = useReducer(() => ({}), {})
  const activeIndexRef = useRef<StepIndex>(initialActiveIndex)
  const totalStepsRef = useRef<number>(NaN)
  const visitedStepsRef = useRef<InternalVisitedSteps>(new Map())
  const fieldErrorRef = useRef<InternalFieldError>(new Map())
  const storeStepStateRef = useRef<InternalStepStatuses>(new Map())
  const onStepChangeEventsRef = useRef<Set<OnStepChange>>(new Set())
  const hasErrorInOtherStepRef = useRef<boolean>(false)
  const elementRef = useRef<HTMLElement>(undefined)
  const stepElementRef = useRef<HTMLElement>(undefined)
  const preventNextStepRef = useRef(false)
  const stepsRef = useRef<Steps>(new Map())
  const previousTotalStepsRef = useRef<number>(undefined)
  const previousActiveStepRef = useRef<ReturnType<Steps['get']>>(undefined)
  const stepIndexRef = useRef<number>(-1)
  const updateTitlesRef = useRef<() => void>(undefined)
  const prerenderFieldPropsRef = useRef<
    Pick<WizardContextState, 'prerenderFieldPropsRef'>
  >({})

  const bypassOnNavigation = validationMode === 'bypassOnNavigation'

  // - Handle shared state
  const sharedStateRef =
    useRef<SharedStateReturn<WizardContextState>>(undefined)
  const store = useSharedStateStore()
  sharedStateRef.current = useSharedState<WizardContextState>(
    hasContext && id ? createReferenceKey(id, 'wizard', store) : undefined,
    undefined,
    undefined,
    { store }
  )

  const hasFieldErrorInStep = useCallback((index: StepIndex) => {
    return Array.from(fieldErrorRef.current.values()).some(
      ({ index: i, hasError }) => {
        return i === index && hasError
      }
    )
  }, [])

  const setStepAsVisited = useCallback((index: StepIndex) => {
    visitedStepsRef.current.set(index, true)
  }, [])

  useEffect(() => {
    if (!initialActiveIndex) {
      setStepAsVisited(activeIndexRef.current)
    }
  }, [initialActiveIndex, setStepAsVisited])

  /**
   * - This method is used to check if a step (or any step) has an invalid state.
   *
   * If a step was not visited before, it will be set to "unknown".
   * If a step was visited before, but has an invalid state, it will be set to "error".
   * If an index is given, it will check if the step, with the given index, has an invalid state.
   */
  const syncStepsState = useCallback(
    (
      index: StepIndex | undefined = undefined,
      forStates: Array<InternalStepStatus> = ['unknown', 'error']
    ) => {
      const checkUnknown = forStates.includes('unknown')
      const checkError = forStates.includes('error')

      for (let i = 0; i < totalStepsRef.current; i++) {
        if (index !== undefined && index !== i) {
          continue
        }

        let result: InternalStepStatus = undefined

        if (checkUnknown) {
          const state =
            i < activeIndexRef.current &&
            visitedStepsRef.current.get(i) === undefined
          if (state) {
            result = 'unknown'
          }
        }

        if (checkError) {
          const state = hasFieldErrorInStep(i)
          const existingState = storeStepStateRef.current.get(i)
          if (state) {
            result = 'error'
          } else if (existingState === 'error') {
            if (i === activeIndexRef.current) {
              result = undefined
            } else {
              result = existingState
            }
          }
        }

        storeStepStateRef.current.set(i, result)
      }
    },
    [hasFieldErrorInStep]
  )

  const hasInvalidStepsState: WizardContextState['hasInvalidStepsState'] =
    useCallback(
      (index = undefined, forStates = ['unknown', 'error']) => {
        // Update all steps state before checking
        syncStepsState()

        const checkUnknown = forStates.includes('unknown')
        const checkError = forStates.includes('error')

        // Check if there are any errors in other steps
        for (let i = 0; i < totalStepsRef.current; i++) {
          if (index !== undefined && index !== i) {
            continue
          }

          const state = storeStepStateRef.current.get(i)

          if (checkUnknown) {
            if (state === 'unknown') {
              return true
            }
          }

          if (checkError) {
            if (state === 'error') {
              return true
            }
          }
        }

        return false
      },
      [syncStepsState]
    )

  const setFieldError: WizardContextState['setFieldError'] = useCallback(
    (index, path, hasError) => {
      fieldErrorRef.current.set(path, { index, hasError })
    },
    []
  )

  const preventNavigation = useCallback((shouldPrevent = true) => {
    preventNextStepRef.current = shouldPrevent
  }, [])

  const getStepChangeOptions: (index: StepIndex) => OnStepChangeOptions =
    useCallback(
      (index) => {
        const previousIndex = activeIndexRef.current
        const totalSteps = Number.isNaN(totalStepsRef.current)
          ? stepsRef.current.size
          : totalStepsRef.current
        const options: OnStepChangeOptions = {
          preventNavigation,
          totalSteps,
          previousStep: { index: previousIndex },
        }

        const id = stepsRef.current.get(index)?.id
        if (id) {
          Object.assign(options, { id })
        }

        const previousId = stepsRef.current.get(previousIndex)?.id
        if (previousId) {
          Object.assign(options.previousStep, { id: previousId })
        }

        return options
      },
      [preventNavigation]
    )

  const callOnStepChange = useCallback(
    async (index: StepIndex, mode: OnStepsChangeMode) => {
      if (isAsync(onStepChange)) {
        return await onStepChange(index, mode, getStepChangeOptions(index))
      }

      return onStepChange?.(index, mode, getStepChangeOptions(index))
    },
    [getStepChangeOptions, onStepChange]
  )

  const { setFocus, scrollToTop, isInteractionRef } =
    useHandleLayoutEffect({ elementRef, stepElementRef })

  const stepsLengthDidChange = useCallback(() => {
    const previousCount = previousTotalStepsRef.current
    if (previousCount === undefined) {
      return false
    }
    const count = totalStepsRef.current
    return count !== 0 && previousCount !== 0 && count !== previousCount
  }, [])

  const executeLayoutAnimationRef = useRef<() => void>(undefined)
  useStepAnimation({
    activeIndexRef,
    stepElementRef,
    executeLayoutAnimationRef,
    stepsLengthDidChange,
  })

  const handleLayoutEffect = useCallback(() => {
    if (!omitFocusManagement) {
      setFocus()
    }
    if (!omitScrollManagement) {
      scrollToTop()
    }
  }, [omitScrollManagement, omitFocusManagement, setFocus, scrollToTop])

  const handleStepChange = useCallback(
    async ({
      index,
      skipErrorCheck,
      skipStepChangeCall,
      skipStepChangeCallBeforeMounted,
      skipStepChangeCallFromHook,
      mode,
    }: {
      index: StepIndex
      mode: OnStepsChangeMode
    } & SetActiveIndexOptions) => {
      let didSubmit = false
      const onSubmit = async () => {
        // Set first, so the fallback below does not call a throwing onStepChange again
        didSubmit = true

        if (!skipStepChangeCallFromHook) {
          onStepChangeEventsRef?.current?.forEach((onStepChange) => {
            if (typeof onStepChange === 'function') {
              onStepChange(index, mode, getStepChangeOptions(index))
            }
          })
        }

        let result = undefined

        if (
          !skipStepChangeCall &&
          !(skipStepChangeCallBeforeMounted && !isInteractionRef.current)
        ) {
          result = await callOnStepChange(index, mode).catch((error) => {
            // Keep a preventNavigation call from blocking the next step change
            preventNextStepRef.current = false
            throw error
          })
        }

        // Hide async indicator
        setFormState('abort')

        // Set the "showAllErrors" to the step we got to
        setShowAllErrors(
          bypassOnNavigation
            ? false
            : hasInvalidStepsState(index, ['error'])
        )

        if (!preventNextStepRef.current && !(result instanceof Error)) {
          handleLayoutEffect()

          // A step left without validation has to be checked again on submit
          if (skipErrorCheck) {
            visitedStepsRef.current.delete(activeIndexRef.current)
          }

          activeIndexRef.current = index
          setStepAsVisited(activeIndexRef.current)
          forceUpdate()
        }

        preventNextStepRef.current = false

        return result
      }

      await handleSubmitCall({
        skipErrorCheck,
        skipFieldValidation: skipErrorCheck,
        enableAsyncBehavior: isAsync(onStepChange),
        onSubmit: bypassOnNavigation ? () => null : onSubmit,
      })

      if (!didSubmit) {
        if (bypassOnNavigation) {
          await onSubmit()
        } else {
          if (mode === 'next') {
            // In case steps were visited before, or they use the "keepInDOM" prop,
            // we need to check the step status, because other steps may report an error,
            // so the user will not be able to navigate to the next step,
            // because the form contains errors. That's why onSubmit will not be called via handleSubmitCall.
            if (
              !hasInvalidStepsState(activeIndexRef.current) &&
              !hasErrors?.() &&
              !hasFieldState?.('pending')
            ) {
              await onSubmit()
            }
          }
        }
      }
    },
    [
      bypassOnNavigation,
      callOnStepChange,
      getStepChangeOptions,
      handleLayoutEffect,
      handleSubmitCall,
      hasErrors,
      hasFieldState,
      hasInvalidStepsState,
      isInteractionRef,
      onStepChange,
      setFormState,
      setShowAllErrors,
      setStepAsVisited,
    ]
  )

  const setActiveIndex = useCallback(
    (
      index: StepIndex,
      options?: SetActiveIndexOptions,
      submitButtonId?: unknown
    ) => {
      if (index === activeIndexRef.current) {
        return
      }

      const mode = index > activeIndexRef.current ? 'next' : 'previous'

      // Claim first, so errors that stop the step change release it; router syncs don't claim
      if (isAsync(onStepChange) && !options?.skipStepChangeCallFromHook) {
        const buttonsId = mode === 'previous' ? id : `${id}-next`
        setActiveSubmitButtonId?.(
          typeof submitButtonId === 'string' ? submitButtonId : buttonsId
        )
      }

      handleStepChange({
        index,
        skipErrorCheck: mode === 'previous',
        mode,
        ...options,
      })
    },
    [handleStepChange, id, onStepChange, setActiveSubmitButtonId]
  )

  const handlePrevious = useCallback(
    (submitButtonId?: unknown) => {
      setActiveIndex(activeIndexRef.current - 1, undefined, submitButtonId)
    },
    [setActiveIndex]
  )

  const handleNext = useCallback(
    (submitButtonId?: unknown) => {
      setActiveIndex(activeIndexRef.current + 1, undefined, submitButtonId)
    },
    [setActiveIndex]
  )

  const handleChange = useCallback(
    ({ currentStep }) => {
      setActiveIndex(
        currentStep,
        mode === 'loose' ? { skipErrorCheck: true } : undefined
      )
    },
    [mode, setActiveIndex]
  )

  const setFormError = useCallback(
    (error: Error) => {
      setSubmitState?.({ error })
    },
    [setSubmitState]
  )

  const handleSubmit = useCallback(
    ({ preventSubmit }) => {
      // - If there is a step with an error state, we need to prevent the submit
      if (hasInvalidStepsState(undefined, ['error'])) {
        return preventSubmit()
      }

      if (activeIndexRef.current + 1 < totalStepsRef.current) {
        // The submit keeps its own indicator, so skip the claim in setActiveIndex
        handleStepChange({
          index: activeIndexRef.current + 1,
          mode: 'next',
        })
        preventSubmit()
      }
    },
    [hasInvalidStepsState, handleStepChange]
  )
  useEventListener('onSubmit', handleSubmit)

  // NB: useVisibility needs to be imported here,
  // because it need the outer context to be available.
  const { check } = useVisibility({})
  const includeWhenDependencies = useMemo(
    () => collectIncludeWhenDependencies(children),
    [children]
  )
  const includeWhenDataPaths = useMemo(() => {
    if (includeWhenDependencies.hasWrappedStepChildren) {
      return [...includeWhenDependencies.dataPaths, '//'] as Array<Path>
    }

    return includeWhenDependencies.dataPaths
  }, [includeWhenDependencies])

  useDataValue(includeWhenDataPaths, undefined, {
    pathType: 'absolute',
  })
  useDataValue(includeWhenDependencies.dataItemPaths, undefined, {
    pathType: 'iterate',
  })

  const { makePath, makeIteratePath } = usePath()
  const includeWhenFieldStateDependencyPaths = useMemo(() => {
    const paths = new Set<EventListenerCall['path']>()

    includeWhenDependencies.fieldStatePaths.forEach((path) => {
      paths.add(makePath(path))
    })
    includeWhenDependencies.fieldStateItemPaths.forEach((path) => {
      paths.add(makeIteratePath(path))
    })

    if (includeWhenDependencies.hasWrappedStepChildren) {
      paths.add(undefined)
    }

    return Array.from(paths)
  }, [includeWhenDependencies, makeIteratePath, makePath])
  const includeWhenSnapshotVersionRef = useRef(0)
  const subscribeIncludeWhenFieldState = useCallback(
    (callback: () => void) => {
      if (
        includeWhenFieldStateDependencyPaths.length === 0 ||
        !setFieldEventListener
      ) {
        return () => undefined
      }

      let isSubscribed = true
      const handleFieldStateUpdate: EventListenerCall['callback'] = (
        params
      ) => {
        if (
          params &&
          'state' in params &&
          params.state.isFocused === true
        ) {
          return undefined // stop here
        }

        includeWhenSnapshotVersionRef.current += 1
        queueMicrotask(() => {
          if (isSubscribed) {
            callback()
          }
        })
      }

      includeWhenFieldStateDependencyPaths.forEach((path) => {
        setFieldEventListener(
          path,
          'onSetMountedFieldState',
          handleFieldStateUpdate
        )
        setFieldEventListener(
          path,
          'onSetFieldError',
          handleFieldStateUpdate
        )
      })

      return () => {
        isSubscribed = false

        includeWhenFieldStateDependencyPaths.forEach((path) => {
          setFieldEventListener(
            path,
            'onSetMountedFieldState',
            handleFieldStateUpdate,
            { remove: true }
          )
          setFieldEventListener(
            path,
            'onSetFieldError',
            handleFieldStateUpdate,
            { remove: true }
          )
        })
      }
    },
    [includeWhenFieldStateDependencyPaths, setFieldEventListener]
  )
  const getIncludeWhenSnapshot = useCallback(
    () => includeWhenSnapshotVersionRef.current,
    []
  )
  useSyncExternalStore(
    subscribeIncludeWhenFieldState,
    getIncludeWhenSnapshot,
    getIncludeWhenSnapshot
  )

  // This is used to map over the children and to give them the correct index,
  // in case it could NOT be given properly, like if no id or title was given in React.StrictMode.
  const mapOverChildrenRef = useRef(false)
  const enableMapOverChildren = useCallback(() => {
    mapOverChildrenRef.current = true
  }, [])

  const activeIndex = activeIndexRef.current
  const providerValue = useMemo<WizardContextState>(() => {
    return {
      id,
      activeIndex,
      initialActiveIndex,
      stepElementRef,
      stepsRef,
      updateTitlesRef,
      activeIndexRef,
      stepIndexRef,
      totalStepsRef,
      prerenderFieldProps,
      prerenderFieldPropsRef,
      hasErrorInOtherStepRef,
      onStepChangeEventsRef,
      keepInDOM,
      enableMapOverChildren,
      mapOverChildrenRef,
      check,
      setActiveIndex,
      handlePrevious,
      hasInvalidStepsState,
      setFieldError,
      handleNext,
      setFormError,
    } satisfies WizardContextState
  }, [
    id,
    activeIndex,
    initialActiveIndex,
    prerenderFieldProps,
    keepInDOM,
    enableMapOverChildren,
    check,
    setActiveIndex,
    handlePrevious,
    hasInvalidStepsState,
    setFieldError,
    handleNext,
    setFormError,
  ])

  // - Call onStepEnter when a different step got active, also when a step got replaced
  const onStepEnterRef = useRef(onStepEnter)
  onStepEnterRef.current = onStepEnter
  const enteredStepRef = useRef<unknown>(undefined)
  useEffect(() => {
    // Wait for the render that shows the active step, e.g. after the last step got removed
    if (activeIndex !== activeIndexRef.current) {
      return // stop here
    }

    const step = stepsRef.current.get(activeIndexRef.current)
    if (!step) {
      return // stop here
    }

    const stepKey = step.id ?? step.stepKey
    if (enteredStepRef.current === stepKey) {
      return // stop here
    }
    enteredStepRef.current = stepKey

    const options: OnStepEnterOptions = {
      totalSteps: totalStepsRef.current,
    }
    if (step.id) {
      options.id = step.id
    }
    onStepEnterRef.current?.(activeIndexRef.current, options)
  })

  // - Handle shared state
  useLayoutEffect(() => {
    if (id && hasContext) {
      sharedStateRef.current.extend(providerValue)
    }
  }, [hasContext, id, providerValue])

  useLayoutEffect(() => {
    updateTitlesRef.current?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepsRef.current])

  // - Step list changed (e.g. via includeWhen): animate only when another step became active
  useLayoutEffect(() => {
    if (stepsLengthDidChange()) {
      callOnStepChange(activeIndexRef.current, 'stepListModified')

      const activeStep = stepsRef.current.get(activeIndexRef.current)
      const previousActiveStep = previousActiveStepRef.current
      if (
        activeStep?.stepKey !== previousActiveStep?.stepKey ||
        activeStep?.id !== previousActiveStep?.id ||
        activeStep?.title?.['props']?.id !==
          previousActiveStep?.title?.['props']?.id ||
        activeStep?.stringifiedTitle !==
          previousActiveStep?.stringifiedTitle
      ) {
        executeLayoutAnimationRef.current?.()
      }
    }

    previousTotalStepsRef.current = totalStepsRef.current

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    totalStepsRef.current, // Include the totalStepsRef.current to trigger the useEffect on change
    callOnStepChange,
    stepsLengthDidChange,
  ])

  // Skip while the step count is changing, so the effect above compares against the old step
  useLayoutEffect(() => {
    if (!stepsLengthDidChange()) {
      previousActiveStepRef.current = stepsRef.current.get(
        activeIndexRef.current
      )
    }
  })

  if (!hasContext) {
    warn('You may wrap Wizard.Container in Form.Handler')
    return (
      <Handler>
        <WizardContainer {...props} id={id} />
      </Handler>
    )
  }

  return (
    <WizardContext value={providerValue}>
      <Space
        className={clsx('dnb-forms-wizard-layout', className)}
        {...rest}
        ref={elementRef}
      >
        <DisplaySteps
          mode={mode}
          noAnimation={noAnimation}
          expandedInitially={expandedInitially}
          handleChange={handleChange}
          outset={outset}
        />

        <div className="dnb-forms-wizard-layout__contents">
          <IterateOverSteps>{children}</IterateOverSteps>
        </div>
      </Space>

      {prerenderFieldProps && !keepInDOM && (
        <PrerenderFieldPropsOfOtherSteps
          prerenderFieldPropsRef={prerenderFieldPropsRef}
          stepsRef={stepsRef}
        />
      )}
    </WizardContext>
  )
}

withComponentMarkers(WizardContainer, {
  _supportsSpacingProps: true,
})

export default WizardContainer
