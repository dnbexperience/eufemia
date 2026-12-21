import { useContext, useRef } from 'react'
import { clsx } from 'clsx'
import useId from '../../shared/helpers/useId'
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

  // After the last chip: the panel button, or else the search field
  const getFocusAfterLastChip = () => {
    const panelButton = context.panelButtonRef.current

    if (panelButton?.isConnected) {
      return panelButton
    }

    return containerRef.current
      ?.closest('.dnb-filter')
      ?.querySelector<HTMLInputElement>(
        '.dnb-filter__search input:not(:disabled)'
      )
  }

  const handleRemove = (filterKey: string) => {
    if (context.behavior === 'manual') {
      context.removeAppliedFilter(filterKey)
    } else {
      context.removeFilter(filterKey)
    }
    onRemove?.(filterKey)
  }

  const handleClearAll = () => {
    const nextFocus = getFocusAfterLastChip()
    context.clearFilters()
    context.setPanelOpen(false)
    nextFocus?.focus()
  }

  const tags = (
    <Chip.Group
      // The chips mount again when the list becomes collapsible, and the
      // group finds them by this id to keep focus on the next chip
      id={`${accordionId}-chips`}
      getFocusAfterLastChip={getFocusAfterLastChip}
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
            onRemove={() => handleRemove(filterKey)}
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
