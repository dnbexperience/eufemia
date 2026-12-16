import { useContext, useMemo, useRef } from 'react'
import type { HTMLAttributes } from 'react'
import { clsx } from 'clsx'
import { toPascalCase } from '../../shared/component-helper'
import Context from '../../shared/Context'
import AriaLive from '../../components/AriaLive'
import Icon from '../../components/icon/Icon'
import exclamation_triangle from '../../icons/exclamation_triangle'
import type { LocaleProps, SpacingProps } from '../../shared/types'
import P from '../../elements/P'

export type TextCounterProps = {
  /**
   * The counting variant. Can be either `up` (counts up from zero) or `down` (counts down from max). Defaults to `down`.
   */
  variant?: 'down' | 'up' | true
  /**
   * The text to count characters from.
   */
  text: string
  /**
   * The maximum number of characters allowed.
   */
  max: number
} & HTMLAttributes<HTMLParagraphElement> &
  LocaleProps &
  SpacingProps

export default function TextCounter(localProps: TextCounterProps) {
  const context = useContext(Context)

  const {
    variant: _variant,
    text,
    max,
    className,
    locale,
    id,
    ...rest
  } = localProps

  const textRef = useRef(text)
  const variant = /up|down/.test(String(_variant)) ? _variant : 'down'
  const length = (text || '').length
  const message = useMemo(() => {
    if (!(max > 0)) {
      return ''
    }

    const isExceeded = length > max

    const count =
      variant === 'down' || isExceeded ? Math.abs(max - length) : length
    const key = `character${
      isExceeded ? 'Exceeded' : toPascalCase(String(variant))
    }`

    return context
      .getTranslation(localProps)
      .TextCounter[key].replace('%count', String(count))
      .replace('%max', String(max))
  }, [max, length, variant, context, localProps])

  const bypassAria = useMemo(() => {
    const bypass = textRef.current === text
    textRef.current = text
    return bypass
  }, [text])

  return (
    <P
      size="small"
      className={clsx(
        'dnb-text-counter',
        length > max && 'dnb-text-counter--exceeded',
        className
      )}
      id={id}
      {...rest}
    >
      <Icon icon={exclamation_triangle} />
      <span
        className="dnb-text-counter__message"
        id={id ? `${id}-message` : undefined}
      >
        {message}
      </span>
      <AriaLive element="span" disabled={bypassAria} delay={2000}>
        {message}
      </AriaLive>
    </P>
  )
}
