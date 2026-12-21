import { useCallback, useRef } from 'react'
import type { SyntheticEvent } from 'react'
import useIsomorphicLayoutEffect from '../../shared/helpers/useIsomorphicLayoutEffect'

const chipSelector = '.dnb-chip__button:not(:disabled)'

type Options = {
  /** The element that holds the removable chips. */
  getContainer: () => HTMLElement | null
  /** Where focus goes when no chip is left. */
  getFocusAfterLastChip?: () => HTMLElement | null | undefined
}

/**
 * Keeps the keyboard position when a removable chip is removed:
 * focus moves to the next chip, the previous chip, or the given fallback.
 * Call `prepareRemove` before the chip is removed, and `chipUnmounted`
 * when a chip unmounts.
 */
export default function useRemovableChipFocus(options: Options) {
  const optionsRef = useRef(options)
  optionsRef.current = options

  const pendingRef = useRef<{ chip: HTMLElement; index: number } | null>(
    null
  )

  const getChips = () =>
    Array.from(
      optionsRef.current
        .getContainer()
        ?.querySelectorAll<HTMLElement>(chipSelector) ?? []
    )

  // Runs after each render: focus moves only once the chip is gone,
  // and only when focus went with it
  const restoreFocus = () => {
    const pending = pendingRef.current
    if (!pending || pending.chip.isConnected) {
      return // stop here
    }
    pendingRef.current = null

    const active = document.activeElement
    if (active && active !== document.body && active.isConnected) {
      return // stop here
    }

    const chips = getChips()
    const next =
      chips[pending.index] ??
      chips[pending.index - 1] ??
      optionsRef.current.getFocusAfterLastChip?.()
    next?.focus()
  }

  useIsomorphicLayoutEffect(restoreFocus)

  // Look up the chips once the render that removed the chip is done.
  // This also covers chips that mount again in a new container, for example
  // when a list becomes collapsible, and chips that keep their own state.
  const chipUnmounted = useCallback(() => {
    if (pendingRef.current) {
      queueMicrotask(restoreFocus)
    }
  }, [])

  useIsomorphicLayoutEffect(() => chipUnmounted, [chipUnmounted])

  const prepareRemove = useCallback((event: SyntheticEvent) => {
    const chip = event.currentTarget as HTMLElement
    const chips = getChips()
    const index = chips.indexOf(chip)

    if (index === -1) {
      return // stop here
    }

    if (chips.length === 1) {
      // The fallback is outside the chips, so it can take focus right away
      pendingRef.current = null
      optionsRef.current.getFocusAfterLastChip?.()?.focus()
      return // stop here
    }

    pendingRef.current = { chip, index }
  }, [])

  return { prepareRemove, chipUnmounted }
}
