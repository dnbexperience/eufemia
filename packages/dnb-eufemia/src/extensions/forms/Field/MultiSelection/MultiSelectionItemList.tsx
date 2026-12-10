import { Fragment, useCallback, useRef } from 'react'
import type { ReactNode, MouseEvent } from 'react'
import { clsx } from 'clsx'
import {
  Button,
  Checkbox,
  Flex,
  HeightAnimation,
  ProgressIndicator,
} from '../../../../components'
import add from '../../../../icons/add'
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
  customAction?: { title: string; label: string; onClick: () => void }
  checkingLabel?: string
  animateHeight?: boolean
  searchValue: string
  showSelectAll: boolean
  htmlAttributes?: FieldMultiSelectionProps['htmlAttributes']
  translation: {
    selectAll: string
    noOptions?: string
    addCustomItemButton: string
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
  maxHeight?: string | number
  listDriver?: MultiSelectionListDriver
  open: boolean
  registerListDriver: MultiSelectionListDriverProps['registerListDriver']
}

export function MultiSelectionItemList({
  disabled,
  filteredItems,
  customAction,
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
    const { checked, indeterminate } = getItemState(item)

    return (
      // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/click-events-have-key-events
      <li
        {...itemProps}
        className={clsx(
          'dnb-forms-field-multi-selection__item',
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
          label={highlight(item.title)}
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
        />
        {(item.text || item.description) && (
          <div className="dnb-forms-field-multi-selection__item-details">
            {item.text && (
              <span className="dnb-t__size--small dnb-forms-field-multi-selection__item-text">
                {highlight(item.text)}
              </span>
            )}
            {item.description && (
              <span className="dnb-t__size--small dnb-forms-field-multi-selection__item-description">
                {highlight(item.description)}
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

        {customAction ? (
          <li className="dnb-forms-field-multi-selection__custom-action">
            <Flex.Horizontal
              layoutEngine="css"
              align="center"
              gap="medium"
            >
              <Button
                variant="tertiary"
                type="button"
                icon={add}
                iconPosition="left"
                text={translation.addCustomItemButton}
                aria-label={customAction.label}
                onClick={customAction.onClick}
              />
              <span>{customAction.title}</span>
            </Flex.Horizontal>
          </li>
        ) : filteredItems.length === 0 && searchValue ? (
          <li className="dnb-forms-field-multi-selection__no-options">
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
