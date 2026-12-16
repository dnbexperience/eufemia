import { clsx } from 'clsx'
import { useRef } from 'react'
import useLayoutEffect from '../../shared/helpers/useIsomorphicLayoutEffect'
import hasRtlText from './hasRtlText'

export type AnimatedDigitsProps = {
  /**
   * Already formatted text to display. Formatting and update timing belong to the consumer.
   */
  value: string
  /**
   * Previous formatted text. Omit to display the value without motion, for example after a locale change. Defaults to `value`.
   */
  previousValue?: string
  /**
   * Direction in which the digits slide during the cascade. Defaults to `up`.
   */
  direction?: 'up' | 'down'
  /**
   * Minimum inline size, for example `'6ch'`. Reserves space for the largest expected value and follows the surrounding text alignment.
   */
  reserveWidth?: string
  /**
   * Generates decorative text when a parent already provides the complete accessible value. Defaults to `false`.
   */
  decorative?: boolean
}

const isDigit = (character: string) => /\p{Nd}/u.test(character)

export default function AnimatedDigits({
  value,
  previousValue = value,
  direction = 'up',
  reserveWidth,
  decorative = false,
}: AnimatedDigitsProps) {
  const isRtl = hasRtlText(value)
  const ref = useRef<HTMLSpanElement>(null)
  const previous = useRef<{
    value: string
    width: number
  }>(null)
  const animation = useRef<Animation>(null)

  useLayoutEffect(() => {
    const element = ref.current
    const old = previous.current
    if (!element) {
      previous.current = null
      animation.current?.cancel()
      animation.current = null
      return undefined
    }
    const width = animation.current
      ? element.getBoundingClientRect().width
      : old?.width
    animation.current?.cancel()
    animation.current = null

    const targetWidth = element.getBoundingClientRect().width
    previous.current = { value, width: targetWidth }
    const media = window.matchMedia?.(
      '(prefers-reduced-motion: reduce), (forced-colors: active)'
    )

    if (
      !element.animate ||
      media?.matches ||
      !old ||
      !Number.isFinite(width) ||
      width <= 0 ||
      targetWidth <= 0 ||
      old.value !== previousValue ||
      value === previousValue ||
      Math.abs(width - targetWidth) < 0.5
    ) {
      return undefined
    }

    // Animate layout so the digits and surrounding symbols move together.
    const current = element.animate(
      [{ width: `${width}px` }, { width: `${targetWidth}px` }],
      { duration: 160, easing: 'ease-out' }
    )
    animation.current = current
    const cancel = () => {
      current.cancel()
      animation.current = null
      media?.removeEventListener('change', cancel)
    }
    current.onfinish = cancel
    media?.addEventListener('change', cancel)

    return () => {
      media?.removeEventListener('change', cancel)
    }
  }, [value, previousValue])

  useLayoutEffect(() => () => animation.current?.cancel(), [])

  useLayoutEffect(() => {
    const element = ref.current
    if (
      !element ||
      !element.animate ||
      typeof ResizeObserver === 'undefined'
    ) {
      return undefined
    }

    const observer = new ResizeObserver(() => {
      if (previous.current && !animation.current) {
        previous.current.width = element.getBoundingClientRect().width
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [isRtl])

  if (isRtl) {
    return <>{value}</>
  }

  const characters = Array.from(value)
  const previousCharacters = Array.from(previousValue)
  const previousIndexes = previousCharacters.flatMap((character, index) =>
    isDigit(character) ? [index] : []
  )
  const previousDigits = previousIndexes.map(
    (index) => previousCharacters[index]
  )
  const prefixEnd = characters.findIndex(isDigit)
  const prefix = characters.slice(
    0,
    prefixEnd < 0 ? characters.length : prefixEnd
  )
  const previousPrefix = previousCharacters.slice(
    0,
    previousIndexes[0] ?? previousCharacters.length
  )
  let sharedPrefix = 0
  while (
    sharedPrefix < prefix.length &&
    prefix[sharedPrefix] === previousPrefix[sharedPrefix]
  ) {
    sharedPrefix++
  }
  const digits = characters.filter(isDigit)
  const animateDigits = digits.join('') !== previousDigits.join('')
  let cascadeIndex = 0
  let digitIndex = previousDigits.length - digits.length
  const removed =
    digitIndex > 0
      ? previousCharacters
          .slice(sharedPrefix, previousIndexes[digitIndex])
          .join('')
      : previousPrefix
          .slice(
            sharedPrefix,
            sharedPrefix +
              Math.max(0, previousPrefix.length - prefix.length)
          )
          .join('')

  return (
    <span
      className={clsx(
        'dnb-animated-digits',
        `dnb-animated-digits--${direction}`,
        reserveWidth && 'dnb-animated-digits--reserved'
      )}
      ref={ref}
      aria-hidden={decorative || undefined}
      style={{ minInlineSize: reserveWidth }}
    >
      <span
        className="dnb-animated-digits__text"
        data-text={decorative ? value : undefined}
      >
        {decorative ? undefined : value}
      </span>
      <span className="dnb-animated-digits__visual" aria-hidden="true">
        <span data-text={prefix.slice(0, sharedPrefix).join('')} />
        <span className="dnb-animated-digits__viewport">
          <span
            key={previousValue + ':' + value}
            className="dnb-animated-digits__content"
          >
            <span
              className="dnb-animated-digits__prefix"
              data-text={prefix.slice(0, sharedPrefix).join('')}
            />
            {removed && (
              <span
                className="dnb-animated-digits__removed"
                aria-hidden="true"
              >
                <span data-previous={removed} />
              </span>
            )}
            {characters.slice(sharedPrefix).map((character, index) => {
              const digit = isDigit(character)
              const from = digit ? previousDigits[digitIndex++] : undefined
              const animated = digit && animateDigits

              return (
                <span
                  key={characters.length - index}
                  className={clsx(
                    'dnb-animated-digits__character',
                    animated && 'dnb-animated-digits__character--animated'
                  )}
                  style={
                    animated
                      ? {
                          animationDelay: `${from === undefined ? 0 : cascadeIndex++ * 25}ms`,
                        }
                      : undefined
                  }
                >
                  {animated && from !== undefined && (
                    <span
                      className="dnb-animated-digits__previous"
                      data-previous={from}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className="dnb-animated-digits__value"
                    data-text={character}
                  />
                </span>
              )
            })}
          </span>
        </span>
      </span>
    </span>
  )
}
