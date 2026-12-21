import { Fragment, useCallback, useId, useRef } from 'react'
import type { ReactNode, MouseEvent } from 'react'
import { clsx } from 'clsx'
import {
  Checkbox,
  HeightAnimation,
  ProgressIndicator,
} from '../../../../components'
import { combineDescribedBy } from '../../../../shared/component-helper'
import mergeProps from '../../../../shared/helpers/mergeProps'
import ScrollView from '../../../../components/scroll-view/ScrollView'
import { P } from '../../../../elements'
import { useHighlightText } from '../../../../shared/helpers/highlightText'
import type {
  FieldMultiSelectionProps,
  MultiSelectionListDriver,
  MultiSelectionListDriverProps,
  MultiSelectionListDriverRow,
  MultiSelectionListDriverRowProps,
  MultiSelectionItem,
  MultiSelectionCustomItem,
} from './MultiSelection'

export type MultiSelectionItemInternal = MultiSelectionItem & {
  error?: Error
  help?: { title: string; content: ReactNode }
  className?: string
  [key: string]: any
}

export type MultiSelectionItemListProps = {
  disabled?: boolean
  filteredItems: MultiSelectionItem[]
  suggestedItem?: MultiSelectionCustomItem
  allowCustomItems?: boolean
  checkingLabel?: string
  animateHeight?: boolean
  searchValue: string
  /**
   * Show a "Select all" checkbox at the top of the list.
   */
  showSelectAll: boolean
  htmlAttributes?: FieldMultiSelectionProps['htmlAttributes']
  translation: {
    selectAll: string
    noOptions?: string
  }
  getItemState: (item: MultiSelectionItemInternal) => {
    checked: boolean
    indeterminate: boolean
  }
  onToggleItem: (value: number | string) => void
  onToggleParent: (item: MultiSelectionItemInternal) => void
  onToggleSelectAll: () => void
  allFilteredSelected: boolean
  someFilteredSelected: boolean
  /**
   * Sets the maximum height of the scrollable item list for the `inline` variant. Numbers are interpreted as rem.
   */
  maxHeight?: string | number
  /**
   * Opt in to a custom item-list renderer. Use `createMultiSelectionVirtualization` from `@dnb/eufemia/extensions/forms/Field/MultiSelection/Virtualization` for large data sets. Install the optional `@tanstack/react-virtual` peer dependency when using this driver. The inline variant defaults to a `32rem` maximum height when virtualized; use `maxHeight` to override it.
   */
  listDriver?: MultiSelectionListDriver
  open: boolean
  registerListDriver: MultiSelectionListDriverProps['registerListDriver']
}

export function MultiSelectionItemList({
  disabled,
  filteredItems,
  suggestedItem,
  allowCustomItems,
  checkingLabel,
  animateHeight,
  searchValue,
  showSelectAll,
  htmlAttributes,
  translation,
  getItemState,
  onToggleItem,
  onToggleParent,
  onToggleSelectAll,
  allFilteredSelected,
  someFilteredSelected,
  maxHeight,
  listDriver,
  open,
  registerListDriver,
}: MultiSelectionItemListProps) {
  const suggestionDescriptionId = useId()
  const scrollRef = useRef<HTMLDivElement>(null)
  const highlight = useHighlightText({
    search: searchValue,
    className: 'dnb-forms-field-multi-selection__highlighting',
    tag: 'mark',
  })

  const handleItemClick = useCallback(
    (
      event: MouseEvent<HTMLLIElement>,
      item: MultiSelectionItemInternal
    ) => {
      if (disabled || item.disabled) {
        return
      }

      const target = event.target as HTMLElement | null

      if (
        target?.closest('.dnb-checkbox__input') ||
        target?.closest('.dnb-checkbox__label')
      ) {
        return
      }

      if (item.children) {
        onToggleParent(item)
        return
      }

      onToggleItem(item.value)
    },
    [disabled, onToggleItem, onToggleParent]
  )

  const renderItem = (
    item: MultiSelectionItemInternal,
    depth: number,
    itemProps: MultiSelectionListDriverRowProps = {}
  ) => {
    const isSuggestion = item === suggestedItem
    const descriptionId =
      isSuggestion && item.description
        ? suggestionDescriptionId
        : undefined
    const { checked, indeterminate } = getItemState(item)

    return (
      // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/click-events-have-key-events
      <li
        {...itemProps}
        className={clsx(
          'dnb-forms-field-multi-selection__item',
          isSuggestion && 'dnb-forms-field-multi-selection__custom-result',
          item.children && 'dnb-forms-field-multi-selection__item--parent',
          checked && 'dnb-forms-field-multi-selection__item--selected',
          item.disabled &&
            'dnb-forms-field-multi-selection__item--disabled',
          depth > 0 &&
            `dnb-forms-field-multi-selection__item--level-${depth}`,
          itemProps.className
        )}
        onClick={(event) => handleItemClick(event, item)}
      >
        <Checkbox
          checked={checked}
          indeterminate={indeterminate}
          disabled={disabled || item.disabled}
          label={isSuggestion ? item.title : highlight(item.title)}
          {...mergeProps(
            {
              className: 'dnb-forms-field-multi-selection__checkbox',
              onChange: () =>
                item.children
                  ? onToggleParent(item)
                  : onToggleItem(item.value),
            },
            htmlAttributes
          )}
          {...(descriptionId && {
            'aria-describedby': combineDescribedBy(
              htmlAttributes,
              descriptionId
            ),
          })}
        />
        {(item.text || item.description) && (
          <div className="dnb-forms-field-multi-selection__item-details">
            {item.text && (
              <span className="dnb-t__size--small dnb-forms-field-multi-selection__item-text">
                {highlight(item.text)}
              </span>
            )}
            {item.description && (
              <span
                id={descriptionId}
                className="dnb-t__size--small dnb-forms-field-multi-selection__item-description"
              >
                {isSuggestion
                  ? item.description
                  : highlight(item.description)}
              </span>
            )}
          </div>
        )}
      </li>
    )
  }

  const renderItems = (items: MultiSelectionItem[], depth = 0) => {
    return items.map((item) => (
      <Fragment key={item.value}>
        {renderItem(item, depth)}
        {item.children && item.children.length > 0 && (
          <ul className="dnb-forms-field-multi-selection__nested-items">
            {renderItems(item.children, depth + 1)}
          </ul>
        )}
      </Fragment>
    ))
  }

  const renderSelectAll = (
    itemProps: MultiSelectionListDriverRowProps = {}
  ) => (
    <li
      {...itemProps}
      className={clsx(
        'dnb-forms-field-multi-selection__item',
        'dnb-forms-field-multi-selection__item--select-all',
        itemProps.className
      )}
    >
      <Checkbox
        checked={allFilteredSelected}
        indeterminate={someFilteredSelected}
        onChange={onToggleSelectAll}
        disabled={disabled}
        label={translation.selectAll}
        className="dnb-forms-field-multi-selection__checkbox"
      />
    </li>
  )

  const getDriverRows = () => {
    let index = 0
    const rows: MultiSelectionListDriverRow[] = []

    if (showSelectAll) {
      const itemIndex = index++
      rows.push({
        key: 'select-all',
        disabled,
        render: (props = {}) =>
          renderSelectAll({
            ...props,
            'data-multi-selection-index': itemIndex,
          }),
      })
    }

    const addItems = (items: MultiSelectionItem[], depth = 0) => {
      items.forEach((item: MultiSelectionItemInternal) => {
        const itemIndex = index++
        rows.push({
          key: String(item.value),
          disabled: disabled || item.disabled,
          render: (props = {}) =>
            renderItem(item, depth, {
              ...props,
              'data-multi-selection-index': itemIndex,
            }),
        })
        if (item.children) {
          addItems(item.children, depth + 1)
        }
      })
    }

    addItems(filteredItems)
    return rows
  }

  const Items = animateHeight ? HeightAnimation : ScrollView

  return (
    <Items
      className="dnb-forms-field-multi-selection__items"
      {...(animateHeight && { element: ScrollView, duration: 160 })}
      ref={scrollRef}
      interactive={maxHeight === undefined ? undefined : 'auto'}
      style={
        maxHeight === undefined
          ? undefined
          : {
              maxHeight:
                typeof maxHeight === 'number'
                  ? `${maxHeight}rem`
                  : maxHeight,
            }
      }
    >
      <ul className="dnb-forms-field-multi-selection__list">
        {!listDriver && showSelectAll && renderSelectAll()}

        {suggestedItem ? (
          renderItem(suggestedItem, 0)
        ) : filteredItems.length === 0 && searchValue ? (
          <li
            className={clsx(
              'dnb-forms-field-multi-selection__no-options',
              allowCustomItems &&
                'dnb-forms-field-multi-selection__custom-result'
            )}
          >
            {checkingLabel ? (
              <ProgressIndicator
                aria-hidden="true"
                size="small"
                noAnimation
                label={checkingLabel}
                labelDirection="horizontal"
              />
            ) : (
              <P className="dnb-forms-field-multi-selection__no-options-text">
                {translation.noOptions}
              </P>
            )}
          </li>
        ) : listDriver ? (
          <listDriver.Renderer
            rows={getDriverRows()}
            open={open}
            scrollRef={scrollRef}
            registerListDriver={registerListDriver}
          />
        ) : (
          renderItems(filteredItems)
        )}
      </ul>
    </Items>
  )
}
