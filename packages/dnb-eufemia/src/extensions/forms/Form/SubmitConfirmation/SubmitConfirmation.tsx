import {
  useCallback,
  useContext,
  useMemo,
  useReducer,
  useRef,
} from 'react'
import type { ReactNode } from 'react'
import DataContext from '../../DataContext/Context'
import useEventListener from '../../DataContext/Provider/useEventListener'
import FieldPropsProvider from '../../Field/Provider'
import { HeightAnimation } from '../../../../components'
import type {
  DialogContentProps,
  DialogProps,
} from '../../../../components/dialog/types'
import type { EventStateObject } from '../../types'
import { removeUndefinedProps } from '../../../../shared/component-helper'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'

export type ConfirmationState =
  | 'idle'
  | 'readyToBeSubmitted'
  | 'submitInProgress'
  | 'submissionComplete'

export type ConfirmParams = {
  data: unknown
  confirmationState: ConfirmationState
  submitState: EventStateObject | undefined
  connectWithDialog: Pick<
    DialogProps & DialogContentProps,
    'open' | 'onConfirm' | 'onDecline' | 'onClose'
  >
  setConfirmationState(state: ConfirmationState): void
  submitHandler(): void | Promise<void>
  cancelHandler(): void | Promise<void>
}

export type ConfirmProps = {
  /**
   * Use this function to prevent the original `onSubmit` from being called. It receives an object as the first parameter. Read more about the parameters in the info section. Return `true` to activate the confirmation routine (submit prevention). When it returns `false`, or is not given, the form submits as usual and the confirmation state does not change.
   */
  preventSubmitWhen?(params: ConfirmParams): boolean
  /**
   * This function is called whenever the submit confirmation state changes. It takes an object as the first parameter. Read more about the parameters in the info section.
   */
  onStateChange?(params: ConfirmParams): void | Promise<void>
  /**
   * This function is called whenever the `onSubmit` event returns a result. It receives an object as the first parameter, including the `submitState`. Read more about the parameters in the info section.
   */
  onSubmitResult?(params: ConfirmParams): void
  /**
   * This function is called whenever the submit confirmation state changes. It receives an object as the first parameter. Read more about the parameters in the info section. The function is expected to return a React Element to render.
   */
  renderWithState?(params: ConfirmParams): ReactNode
  /**
   * Content rendered before the content returned by `renderWithState`.
   */
  children?: ReactNode
}

function SubmitConfirmation(props: ConfirmProps) {
  const [, forceUpdate] = useReducer(() => ({}), {})

  const {
    preventSubmitWhen,
    onStateChange,
    onSubmitResult,
    renderWithState,
    children,
  } = props

  const {
    setFormState,
    handleSubmit: handleFinalSubmit,
    submitState,
    formElementRef,
    internalDataRef,
  } = useContext(DataContext)

  const confirmationStateRef = useRef<ConfirmationState>('idle')
  const submitStateRef = useRef<EventStateObject>(undefined)
  const preventSubmitRef = useRef<boolean>(undefined)
  const isFinalSubmitRef = useRef(false)

  const validatePreventSubmit = useCallback(() => {
    return (preventSubmitRef.current = preventSubmitWhen?.(
      getParamsRef.current()
    ))
  }, [preventSubmitWhen])

  const setConfirmationState = useCallback(
    async (state: ConfirmationState) => {
      confirmationStateRef.current = state
      await onStateChange?.(getParamsRef.current())

      const setBuffered = (
        target: 'pending' | 'complete',
        keepPending: boolean
      ) => {
        // Defer non-pending transitions by one frame so UI can reflect intermediate content
        if (target === 'complete') {
          if (typeof window !== 'undefined') {
            window.requestAnimationFrame(() =>
              setFormState(target, { keepPending })
            )
            return
          }
        }
        setFormState(target, { keepPending })
      }

      switch (state) {
        case 'idle':
          setBuffered('complete', false)
          break
        case 'readyToBeSubmitted':
          setBuffered('pending', true)
          break
        case 'submitInProgress':
          setBuffered('pending', true)
          break
        case 'submissionComplete':
          setBuffered('complete', false)
          break
        default:
          forceUpdate()
      }
    },
    [onStateChange, setFormState]
  )

  const getParamsRef = useRef(() => {
    const confirmationState = confirmationStateRef.current

    const connectWithDialog = {
      open: confirmationState === 'readyToBeSubmitted',
      onConfirm: submitHandler,
      onDecline: cancelHandler,
      onClose: ({ triggeredBy }: { triggeredBy?: string }) => {
        if (triggeredBy === 'keyboard') {
          cancelHandler()
        }
      },
    }

    return {
      data: internalDataRef?.current,
      confirmationState,
      setConfirmationState,
      submitHandler,
      cancelHandler,
      connectWithDialog,
      submitState: submitStateRef.current,
    } satisfies ConfirmParams
  })

  useMemo(() => {
    if (Object.keys(removeUndefinedProps(submitState) || {}).length > 0) {
      submitStateRef.current = {
        ...submitState,
      } as EventStateObject
      onSubmitResult?.(getParamsRef.current())
    }
  }, [submitState, onSubmitResult])

  const setFocusOnButton = useCallback(() => {
    try {
      const form = formElementRef.current
      const element = (form.querySelector('.dnb-forms-submit-button') ||
        form) as HTMLElement
      element.focus()
    } catch (e) {
      //
    }
  }, [formElementRef])

  const cancelHandler = useCallback(async () => {
    await setConfirmationState('idle')
    setFocusOnButton()
  }, [setFocusOnButton, setConfirmationState])

  const handleSubmit = useCallback(
    async ({ preventSubmit }) => {
      if (isFinalSubmitRef.current) {
        return // stop here
      }

      // When inactive, leave the submit and the form state to Form.Handler
      if (validatePreventSubmit() !== true) {
        return // stop here
      }

      submitStateRef.current = undefined

      // Prevent the form from being submitted
      preventSubmit()

      await setConfirmationState('readyToBeSubmitted')
    },
    [setConfirmationState, validatePreventSubmit]
  )
  useEventListener('onSubmit', handleSubmit)

  const submitHandler = useCallback(async () => {
    await setConfirmationState('submitInProgress')

    isFinalSubmitRef.current = true
    try {
      await handleFinalSubmit()
    } finally {
      // E.g. a throwing validator must not leave later submits unconfirmed
      isFinalSubmitRef.current = false
    }

    await setConfirmationState('submissionComplete')

    setFocusOnButton()
  }, [setConfirmationState, handleFinalSubmit, setFocusOnButton])

  return (
    <>
      {children}

      <FieldPropsProvider
        forceDisabled={false}
        formElement={{ disabled: false }}
      >
        <HeightAnimation>
          {renderWithState?.(getParamsRef.current())}
        </HeightAnimation>
      </FieldPropsProvider>
    </>
  )
}

withComponentMarkers(SubmitConfirmation, {
  _supportsSpacingProps: 'children',
})

export default SubmitConfirmation
