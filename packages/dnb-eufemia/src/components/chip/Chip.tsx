import { useContext, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import { clsx } from 'clsx'
import Checkbox from '../checkbox/Checkbox'
import Radio from '../radio/Radio'
import RadioGroupContext from '../radio/RadioGroupContext'
import CheckIcon from '../checkbox/CheckIcon'
import Icon from '../icon/Icon'
import Tooltip from '../tooltip/Tooltip'
import Space from '../space/Space'
import Suffix from '../../shared/helpers/Suffix'
import add from '../../icons/dnb/add'
import close from '../../icons/dnb/close'
import Context from '../../shared/Context'
import {
  combineDescribedBy,
  convertJsxToString,
  extendPropsWithContext,
  getStatusState,
} from '../../shared/component-helper'
import useId from '../../shared/helpers/useId'
import useTranslation from '../../shared/useTranslation'
import useCombinedRef from '../../shared/helpers/useCombinedRef'
import useIsomorphicLayoutEffect from '../../shared/helpers/useIsomorphicLayoutEffect'
import { pickFormElementProps } from '../../shared/helpers/filterValidProps'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import type { ChipElement, ChipProps } from './types'
import ChipButton from './ChipButton'
import ChipGroup from './ChipGroup'
import ChipGroupContext from './ChipGroupContext'

export type * from './types'

function Chip(localProps: ChipProps) {
  const context = useContext(Context)
  const radioGroupContext = useContext(RadioGroupContext)
  const groupContext = useContext(ChipGroupContext)
  const {
    variant = groupContext?.variant ?? 'default',
    text,
    children,
    labelSrOnly,
    tooltip,
    suffix,
    icon,
    className,
    style,
    size = groupContext?.size ?? 'default',
    top,
    right,
    bottom,
    left,
    space,
    innerSpace,
    value = '',
    onChange,
    onRemove,
    onKeyDown,
    ...props
  } = extendPropsWithContext(
    localProps,
    {},
    { skeleton: context.skeleton },
    pickFormElementProps(context.formElement),
    context.Chip
  )

  // The group's skeleton, also false, wins over the Provider skeleton
  const skeleton =
    localProps.skeleton ?? groupContext?.skeleton ?? props.skeleton
  const iconSkeleton = skeleton === false ? false : undefined

  const disabled = props.disabled ?? groupContext?.disabled
  const readOnly = props.readOnly ?? groupContext?.readOnly

  const { removeLabel } = useTranslation().Chip
  const isRemovable = variant === 'removable'
  const singleSelection =
    groupContext && groupContext.selectionMode === 'single'
  const isRadio =
    !isRemovable && (groupContext ? singleSelection : variant === 'radio')
  const isButton = (variant === 'addable' && !isRadio) || isRemovable
  const Control = isButton ? ChipButton : isRadio ? Radio : Checkbox
  const id = useId(props.id)
  const controlRef = useRef<ChipElement>(null)
  const combinedRef = useCombinedRef(controlRef, props.ref)
  // A removed chip tells its group, so the group can move focus on
  const chipUnmounted = isRemovable
    ? groupContext?.chipUnmounted
    : undefined
  useIsomorphicLayoutEffect(() => chipUnmounted, [chipUnmounted])

  const checked = groupContext
    ? singleSelection
      ? groupContext.value === value
      : groupContext.values.includes(value)
    : isRadio && radioGroupContext.value !== undefined
      ? radioGroupContext.value === value
      : props.checked
  const spacingProps = {
    top,
    right,
    bottom,
    left,
    space,
    ...(innerSpace !== undefined && { innerSpace }),
  }

  const control = (
    <Control
      {...props}
      {...(!suffix && spacingProps)}
      style={suffix ? undefined : style}
      ref={combinedRef}
      id={id}
      checked={checked}
      name={groupContext?.name ?? props.name}
      disabled={disabled}
      readOnly={readOnly}
      skeleton={skeleton}
      aria-invalid={
        props['aria-invalid'] ??
        (groupContext?.invalid ||
        (props.status && (props.statusState ?? 'error') === 'error')
          ? true
          : undefined)
      }
      aria-describedby={combineDescribedBy(
        props['aria-describedby'],
        groupContext?.describedBy,
        suffix ? `${id}-suffix` : undefined,
        getStatusState(props.status) ? `${id}-status` : undefined
      )}
      className={clsx(
        'dnb-chip',
        `dnb-chip--${variant}`,
        `dnb-chip--size-${size}`,
        groupContext?.invalid &&
          (isButton
            ? 'dnb-chip--status-error'
            : `dnb-${isRadio ? 'radio' : 'checkbox'}__status--error`),
        className
      )}
      value={String(value)}
      removable={isRemovable || undefined}
      labelPosition="right"
      label={
        <>
          {isRemovable && (
            <>
              <span className="dnb-sr-only">{removeLabel}</span>{' '}
            </>
          )}
          {isRadio && variant === 'checkbox' && (
            <span className="dnb-chip__check" aria-hidden>
              <CheckIcon size="default" />
            </span>
          )}
          {icon && (
            <Icon
              className="dnb-chip__icon"
              icon={icon}
              skeleton={iconSkeleton}
              aria-hidden
            />
          )}
          <span
            className={clsx(
              'dnb-chip__text',
              labelSrOnly && 'dnb-sr-only'
            )}
          >
            {text ?? children}
          </span>
          {(variant === 'addable' || isRemovable) && (
            <span className="dnb-chip__action" aria-hidden>
              <Icon
                className="dnb-chip__add"
                icon={add}
                skeleton={iconSkeleton}
              />
              <Icon
                className="dnb-chip__remove"
                icon={close}
                skeleton={iconSkeleton}
              />
            </span>
          )}
        </>
      }
      onChange={({ checked, event }) => {
        if (isRemovable) {
          if (onRemove) {
            groupContext?.prepareRemove(event)
            onRemove({ value, event })
          }
          return // stop here
        }

        const change = {
          checked: singleSelection ? true : checked,
          value,
          event,
        }
        groupContext?.onChange(change)
        onChange?.(change)
      }}
      onKeyDown={(
        keyEvent: KeyboardEvent<ChipElement> & {
          event?: KeyboardEvent<ChipElement>
        }
      ) => {
        const event = keyEvent.event ?? keyEvent
        onKeyDown?.(event)

        if (
          isRemovable &&
          (event.key === 'Delete' || event.key === 'Backspace') &&
          !event.repeat &&
          !event.defaultPrevented &&
          !disabled &&
          !readOnly
        ) {
          event.preventDefault()

          if (onRemove) {
            groupContext?.prepareRemove(event)
            onRemove({ value, event })
          }
        }

        // Focus moves to the next chip after a removal, so a held Enter
        // would otherwise remove that chip too
        if (isRemovable && event.key === 'Enter' && event.repeat) {
          event.preventDefault()
        }

        // After the last chip, focus moves out of the group, so a held Enter
        // would otherwise activate the next target, such as a submit button
        if (
          isRemovable &&
          event.key === 'Enter' &&
          !event.repeat &&
          !event.defaultPrevented &&
          !disabled &&
          !readOnly
        ) {
          blockRepeatedKeysUntilKeyUp()
        }

        if (
          !isButton &&
          event.key === 'Enter' &&
          !event.defaultPrevented
        ) {
          event.preventDefault()

          if (!isRadio) {
            event.currentTarget.click()
          }
        }
      }}
    />
  )

  return (
    <>
      {suffix ? (
        <Space
          element="span"
          {...spacingProps}
          style={style}
          className="dnb-chip__wrapper"
        >
          {control}
          <Suffix
            className="dnb-chip__suffix"
            id={`${id}-suffix`}
            context={props}
            skeleton={skeleton}
          >
            {suffix}
          </Suffix>
        </Space>
      ) : (
        control
      )}
      {tooltip && (
        <Tooltip
          key={isButton ? 'button' : isRadio ? 'radio' : 'checkbox'}
          id={`${id}-tooltip`}
          targetElement={controlRef}
          tooltip={tooltip}
          omitDescribedBy={
            convertJsxToString(tooltip) ===
            convertJsxToString(props['aria-label'] ?? text ?? children)
          }
        />
      )}
    </>
  )
}

// The chip unmounts right after a removal, so the guard lives on the window
// and removes itself on the Enter or Space keyup or on a new key press
function blockRepeatedKeysUntilKeyUp() {
  if (typeof window === 'undefined') {
    return // stop here
  }

  const onKeyDown = (event: globalThis.KeyboardEvent) => {
    if (!event.repeat) {
      stop()
      return // stop here
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      event.stopPropagation()
    }
  }
  const onKeyUp = (event: globalThis.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      stop()
    }
  }
  const stop = () => {
    window.removeEventListener('keydown', onKeyDown, true)
    window.removeEventListener('keyup', onKeyUp, true)
  }

  window.addEventListener('keydown', onKeyDown, true)
  window.addEventListener('keyup', onKeyUp, true)
}

Chip.Group = ChipGroup

withComponentMarkers(Chip, {
  _formElement: true,
})

export default Chip
