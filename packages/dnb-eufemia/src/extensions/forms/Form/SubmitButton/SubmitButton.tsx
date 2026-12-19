import BorderGlow from '../../../../shared/internal/BorderGlow'
import { useCallback, useContext } from 'react'
import type { HTMLAttributes } from 'react'
import { clsx } from 'clsx'
import type { ComponentProps } from '../../types'
import DataContext from '../../DataContext/Context'
import type { ButtonProps } from '../../../../components/button/Button'
import Button from '../../../../components/button/Button'
import SubmitIndicatorGlow from '../SubmitIndicator/SubmitIndicatorGlow'
import useTranslation from '../../hooks/useTranslation'
import send from '../../../../icons/send'
import useId from '../../../../shared/helpers/useId'
import mergeProps from '../../../../shared/helpers/mergeProps'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'

export type FormSubmitButtonProps = {
  /**
   * Show the submit indicator.
   */
  showIndicator?: boolean
} & ComponentProps &
  Omit<ButtonProps, 'variant'> &
  Partial<
    Omit<HTMLAttributes<HTMLButtonElement | HTMLAnchorElement>, 'title'>
  > & {
    /**
     * Use `send` to show the send icon, or `secondary` for secondary button styling.
     */
    variant?: 'send' | 'secondary'
  }

function SubmitButton(props: FormSubmitButtonProps) {
  const translations = useTranslation().SubmitButton

  const {
    variant,
    className,
    showIndicator,
    children,
    text,
    customContent,
    ...rest
  } = props

  const content =
    text ||
    children ||
    (variant === 'send' ? translations.sendText : translations.text)

  const submitButtonId = useId()
  const {
    formState,
    handleSubmit,
    hasElementRef,
    props: dataContextProps,
    activeSubmitButtonId,
    setActiveSubmitButtonId,
  } = useContext(DataContext) || {}
  const { isolate } = dataContextProps || {}

  const onClickHandler = useCallback(() => {
    setActiveSubmitButtonId?.(submitButtonId)
    if (!hasElementRef?.current) {
      handleSubmit?.()
    }
  }, [
    hasElementRef,
    handleSubmit,
    setActiveSubmitButtonId,
    submitButtonId,
  ])

  const isActiveSubmitButton =
    !activeSubmitButtonId || activeSubmitButtonId === submitButtonId
  const indicatorState = showIndicator
    ? 'pending'
    : isActiveSubmitButton
      ? formState
      : undefined

  return (
    <Button
      className={clsx(
        'dnb-forms-submit-button',
        'dnb-indicator-border-glow',
        'dnb-indicator-border-glow--button',
        indicatorState === 'pending' &&
          'dnb-indicator-border-glow--active',
        className
      )}
      type={isolate ? 'button' : 'submit'}
      variant={variant === 'secondary' ? 'secondary' : undefined}
      icon={variant === 'send' ? send : null}
      customContent={
        <>
          <BorderGlow />
          {customContent}
        </>
      }
      data-form-submit-button-id={submitButtonId}
      {...mergeProps({ onClick: onClickHandler }, rest)}
    >
      {content}

      <SubmitIndicatorGlow state={indicatorState} />
    </Button>
  )
}

withComponentMarkers(SubmitButton, {
  _supportsSpacingProps: true,
})

export default SubmitButton
