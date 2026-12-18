import { useContext, useRef } from 'react'
import type { SyntheticEvent } from 'react'
import { clsx } from 'clsx'
import useId from '../../shared/helpers/useId'
import useIsomorphicLayoutEffect from '../../shared/helpers/useIsomorphicLayoutEffect'
import SharedContext from '../../shared/Context'
import { FilterContext } from './FilterContext'
import Chip from '../chip/Chip'
import HeightAnimation from '../height-animation/HeightAnimation'
import Accordion from '../accordion/Accordion'
import Button from '../button/Button'
import ScrollView from '../scroll-view/ScrollView'
import Flex from '../flex/Flex'

export type FilterActiveFiltersProps = {
  /**
   * Accessible label for the active filters group. Defaults to `"Aktive filtre"`.
   */
  label?: string
  /**
   * When `true`, each chip is prefixed with the category name (e.g. "Betalingstype: Kort" instead of "Kort").
   */
  showCategoryLabel?: boolean
  /**
   * When the number of active filters exceeds this threshold, chips are shown inside a collapsible accordion with a scrollable area and a "Clear all" button.
   */
  collapsibleThreshold?: number
  /**
   * Keeps collapsed active filters findable by the browser's find-in-page feature. Matching content expands the active filters. Defaults to `false`.
   */
  openOnFind?: boolean
  /**
   * Called when a filter chip is removed by the user. Receives the `filterKey` of the removed filter.
   */
  onRemove?: (filterKey: string) => void
  /**
   * Custom CSS class name.
   */
  className?: string
}

function FilterActiveFilters({
  label,
  showCategoryLabel,
  collapsibleThreshold,
  openOnFind = false,
  onRemove,
  className,
}: FilterActiveFiltersProps) {
  const sharedContext = useContext(SharedContext)
  const { activeFiltersLabel, activeFiltersCountLabel, clearAllLabel } =
    sharedContext.getTranslation({}).Filter
  const resolvedLabel = label ?? activeFiltersLabel
  const context = useContext(FilterContext)
  const accordionId = useId()

  if (!context) {
    throw new Error(
      'Filter.ActiveFilters must be used inside a Filter.Root.'
    )
  }

  const entries = Object.entries(
    context.behavior === 'manual'
      ? context.appliedState.filters
      : context.state.filters
  )
  const hasEntries = entries.length > 0
  const isCollapsible =
    collapsibleThreshold != null && entries.length > collapsibleThreshold

  const containerRef = useRef<HTMLDivElement>(null)
  const focusAfterRemoveRef = useRef<{ filterKey?: string } | null>(null)

  // Crossing the collapsible threshold mounts the chips again, so the chip
  // that got focus can be gone after the render: focus it again by its key.
  useIsomorphicLayoutEffect(() => {
    const pending = focusAfterRemoveRef.current
    focusAfterRemoveRef.current = null

    const active = document.activeElement
    if (
      !pending ||
      (active && active !== document.body && active.isConnected)
    ) {
      return
    }

    const chip = Array.from(
      containerRef.current?.querySelectorAll<HTMLButtonElement>(
        '.dnb-chip__button'
      ) ?? []
    ).find((button) => button.value === pending.filterKey)
    ;(chip ?? context.panelButtonRef.current)?.focus()
  })

  const handleRemove = (filterKey: string, event: SyntheticEvent) => {
    // Keep the keyboard position: the next chip, the previous chip, or the panel button.
    const chip = event.currentTarget as HTMLButtonElement
    const chips = Array.from(
      chip
        .closest('.dnb-chip-group')
        ?.querySelectorAll<HTMLButtonElement>('.dnb-chip__button') ?? []
    )
    const index = chips.indexOf(chip)
    const nextFocus =
      chips[index + 1] ??
      chips[index - 1] ??
      context.panelButtonRef.current

    if (context.behavior === 'manual') {
      context.removeAppliedFilter(filterKey)
    } else {
      context.removeFilter(filterKey)
    }
    onRemove?.(filterKey)
    nextFocus?.focus()
    focusAfterRemoveRef.current = {
      filterKey:
        nextFocus instanceof HTMLButtonElement && nextFocus !== chip
          ? nextFocus.value
          : undefined,
    }
  }

  const handleClearAll = () => {
    context.clearFilters()
    context.setPanelOpen(false)
    context.panelButtonRef.current?.focus()
  }

  const tags = (
    <Chip.Group
      label={resolvedLabel}
      labelSrOnly
      variant="removable"
      selectionMode="multiple"
      rowGap="x-small"
    >
      {entries.map(([filterKey, filterValue]) => {
        const tagLabel =
          showCategoryLabel && filterValue.categoryLabel
            ? `${filterValue.categoryLabel}: ${filterValue.label}`
            : filterValue.label

        return (
          <Chip
            key={filterKey}
            value={filterKey}
            onRemove={({ event }) => handleRemove(filterKey, event)}
          >
            {tagLabel}
          </Chip>
        )
      })}
    </Chip.Group>
  )

  return (
    <HeightAnimation>
      {hasEntries && (
        <div
          ref={containerRef}
          className={clsx('dnb-filter__active-filters', className)}
        >
          {isCollapsible ? (
            <>
              <Flex.Horizontal
                layoutEngine="css"
                className="dnb-filter__active-filters__header"
                justify="space-between"
                align="center"
              >
                <Accordion
                  variant="tertiary"
                  title={activeFiltersCountLabel.replace(
                    '%s',
                    String(entries.length)
                  )}
                  id={accordionId}
                  iconPosition="right"
                  openOnFind={openOnFind}
                />
                <Button
                  variant="tertiary"
                  icon={false}
                  onClick={handleClearAll}
                >
                  {clearAllLabel}
                </Button>
              </Flex.Horizontal>

              <Accordion.Content id={accordionId} openOnFind={openOnFind}>
                <ScrollView className="dnb-filter__active-filters__scroll">
                  {tags}
                </ScrollView>
              </Accordion.Content>
            </>
          ) : (
            <>
              <Flex.Horizontal
                layoutEngine="css"
                className="dnb-filter__active-filters__header"
                justify="space-between"
                align="center"
              >
                <span
                  className="dnb-filter__active-filters__label"
                  aria-hidden
                >
                  {resolvedLabel}
                </span>
                <Button
                  variant="tertiary"
                  icon={false}
                  onClick={handleClearAll}
                >
                  {clearAllLabel}
                </Button>
              </Flex.Horizontal>
              {tags}
            </>
          )}
        </div>
      )}
    </HeightAnimation>
  )
}

export default FilterActiveFilters
