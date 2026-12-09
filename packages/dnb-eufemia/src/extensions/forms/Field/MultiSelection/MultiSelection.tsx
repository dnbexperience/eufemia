import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  ComponentType,
  CSSProperties,
  ReactNode,
  Ref,
  RefObject,
} from 'react'
import * as z from 'zod'
import { clsx } from 'clsx'
import { AriaLive, Popover, SkipContent } from '../../../../components'
import { P } from '../../../../elements'
import type { FieldBlockProps, FieldBlockWidth } from '../../FieldBlock'
import FieldBlock from '../../FieldBlock'
import { useFieldProps } from '../../hooks'
import type { DefaultErrorMessages, FieldProps, Path } from '../../types'
import { pickSpacingProps } from '../../../../components/flex/utils'
import useDataValue from '../../hooks/useDataValue'
import useTranslation from '../../hooks/useTranslation'
import { convertJsxToString } from '../../../../shared/component-helper'
import type { SearchOptions } from '../../../../shared/search'
import {
  prepareSearchWords,
  findMatchingWords,
  calculateTotalScore,
  passesNumericTermsCheck,
} from '../../../../shared/search'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'
import { createSharedState } from '../../../../shared/helpers/useSharedState'
import { MultiSelectionTrigger } from './MultiSelectionTrigger'
import { MultiSelectionSearch } from './MultiSelectionSearch'
import { MultiSelectionSelectedTags } from './MultiSelectionSelectedTags'
import type { MultiSelectionItemInternal } from './MultiSelectionItemList'
import { MultiSelectionItemList } from './MultiSelectionItemList'
import { MultiSelectionActions } from './MultiSelectionActions'
import {
  getUnavailableChoices,
  RemoveUnavailableChoices,
} from '../Selection/RemoveUnavailableChoices'

export type MultiSelectionItem = {
  value: number | string
  title: ReactNode
  text?: ReactNode
  description?: ReactNode
  disabled?: boolean
  children?: Array<MultiSelectionItem>
}

export type MultiSelectionCustomItem = {
  value: MultiSelectionItem['value']
  title: string
}

export type MultiSelectionListDriverRowProps = {
  ref?: Ref<HTMLLIElement>
  className?: string
  style?: CSSProperties
  'data-index'?: number
  'data-multi-selection-index'?: number
}

export type MultiSelectionListDriverRow = {
  key: string
  disabled?: boolean
  render: (props?: MultiSelectionListDriverRowProps) => ReactNode
}

export type MultiSelectionListDriverProps = {
  rows: MultiSelectionListDriverRow[]
  open: boolean
  scrollRef: RefObject<HTMLDivElement>
  registerListDriver: (driver: {
    focusIndex: (index: number, direction?: -1 | 1) => void
    itemCount: number
  }) => () => void
}

export type MultiSelectionListDriver = {
  Renderer: ComponentType<MultiSelectionListDriverProps>
}

type MultiSelectionData = Array<MultiSelectionItem>

type MultiSelectionFieldBlockWidth = Exclude<
  FieldBlockWidth,
  'small' | 'stretch'
>

export type FieldMultiSelectionProps = FieldProps<
  Array<number | string> | undefined
> & {
  /**
   * Array of objects where each object contains at least `value` and `title`. Can also include `text` for an optional primary extra line, `description` for an optional secondary gray line, plus `disabled`, `help`, and `className`.
   */
  data?: MultiSelectionData

  /**
   * Path to data in Form.Handler context. The context data array should contain objects with `value` and `title` properties.
   */
  dataPath?: Path

  /**
   * Defines the variant of the component. `popover` renders a trigger button that opens a popover with the item list. `inline` renders the item list inline as checkboxes.
   */
  variant?: 'popover' | 'inline'

  /**
   * The width of the component. Supported values: `"medium"` and `"large"`. Defaults to `"large"`.
   */
  width?: MultiSelectionFieldBlockWidth

  /**
   * Show a search/filter input field to search through items.
   */
  showSearchField?: boolean

  /**
   * Show a "Select all" checkbox at the top of the list.
   */
  showSelectAll?: boolean

  /**
   * Show selected items as removable tags inside the popover. When enabled and nothing is selected, a placeholder text is shown.
   */
  showSelectedTags?: boolean

  /**
   * Sets the maximum height of the scrollable item list for the `inline` variant. Numbers are interpreted as rem.
   */
  maxHeight?: string | number

  /**
   * Opt in to a custom item-list renderer. Use `createMultiSelectionVirtualization` from `@dnb/eufemia/extensions/forms/Field/MultiSelection/Virtualization` for large data sets. Install the optional `@tanstack/react-virtual` peer dependency when using this driver. The inline variant defaults to a `32rem` maximum height when virtualized; use `maxHeight` to override it.
   */
  listDriver?: MultiSelectionListDriver

  /**
   * When the total number of items exceeds this threshold, the selected items are hidden by default and can be toggled with a header. Defaults to `10`.
   */
  selectedItemsCollapsibleThreshold?: number

  /**
   * Keeps collapsed selected tags findable by the browser's find-in-page feature. Matching content expands the selected tags. Defaults to `false`.
   */
  openOnFind?: boolean

  /**
   * Configure search behavior when `showSearchField` is enabled. An object with optional keys: `filter` (enable result filtering, default `true`), `reorder` (enable relevance reordering, default `true`), `numbers` (enable number-optimized matching, default `false`), `matchInsideWordsFrom` (threshold for in-word search, default `3`), and `match` (matching mode `"word"` or `"starts-with"`, default `"word"`). When `filter` is `false`, items are not filtered out but are still reordered by relevance unless `reorder` is also `false`. Example: `search={{ numbers: true }}`.
   */
  search?: Omit<SearchOptions, 'highlight'>

  /**
   * Return a custom item for a non-empty search with no results, or undefined to keep the empty state. Requires a visible search field with filtering enabled.
   */
  getCustomItem?: (query: string) => MultiSelectionCustomItem | undefined

  /**
   * Show confirm and cancel buttons at the bottom of the popover. Selections are only applied when the user confirms.
   */
  showConfirmButton?: boolean

  /**
   * Minimum number of items required to be selected. Triggers a validation error if fewer items are selected.
   */
  minItems?: number

  /**
   * Maximum number of items allowed to be selected. Triggers a validation error if more items are selected.
   */
  maxItems?: number

  errorMessages?: DefaultErrorMessages & {
    minItems?: string
    maxItems?: string
  }
}

function MultiSelection(props: FieldMultiSelectionProps) {
  const { minItems, maxItems, errorMessages, schema: schemaProp } = props

  // Keep the schema stable, so the field does not revalidate on every render
  const schema = useMemo(() => {
    if (typeof minItems === 'number' || typeof maxItems === 'number') {
      return (p: FieldMultiSelectionProps) => {
        let s = z.array(z.union([z.string(), z.number()]))
        if (typeof p.minItems === 'number') {
          s = s.min(p.minItems, {
            message:
              p.errorMessages?.minItems ??
              'MultiSelectionField.errorMinItems',
          })
        }
        if (typeof p.maxItems === 'number') {
          s = s.max(p.maxItems, {
            message:
              p.errorMessages?.maxItems ??
              'MultiSelectionField.errorMaxItems',
          })
        }
        return s
      }
    }
    return schemaProp

    // The messages are read from the props given to the factory, but a change has to create a new one
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    minItems,
    maxItems,
    errorMessages?.minItems,
    errorMessages?.maxItems,
    schemaProp,
  ])

  const {
    fieldBlockProps: sharedFieldBlockProps,
    id,
    path,
    dataPath,
    data,
    className,
    variant = 'popover',
    width,
    search,
    getCustomItem,
    showSearchField = false,
    showSelectedTags = false,
    maxHeight,
    listDriver,
    showConfirmButton = false,
    showSelectAll = false,
    selectedItemsCollapsibleThreshold = 10,
    openOnFind = false,
    value,
    hasError,
    disabled,
    readOnly,
    emptyValue,
    htmlAttributes,
    handleChange,
    setDisplayValue,
    fieldIdentifier,
    dataContext,
  } = useFieldProps({ ...props, schema }, { includeItemErrors: true })

  const {
    Field: fieldTranslation,
    MultiSelectionField: translation,
    formatMessage,
  } = useTranslation()

  const formatSelectionCount = useCallback(
    (count: number, total: number) =>
      formatMessage(translation.selectionCount, { count, total }),
    [formatMessage, translation.selectionCount]
  )

  const { value: dataPathValue } = useDataValue(dataPath, undefined, {
    pathType: 'absolute',
  })
  const { setFieldInternals } = dataContext
  const dataList = dataPath ? dataPathValue : data

  const [isOpen, setIsOpen] = useState(false)
  const [searchValue, setSearchValue] = useState('')
  const [customItems, setCustomItems] = useState<
    MultiSelectionCustomItem[]
  >([])
  const [tempValue, setTempValue] = useState<Array<number | string>>(
    value || []
  )
  const [ariaLiveCheckedCount, setAriaLiveCheckedCount] = useState('')
  const confirmedRef = useRef(false)

  // Sync tempValue when the external value changes (e.g. form reset,
  // another field writing to the same path). Skip the sync while the
  // popover is open so we don't overwrite in-progress selections.
  const isInline = variant === 'inline'
  useEffect(() => {
    if (!isOpen || isInline) {
      setTempValue(value || [])
    }
  }, [value, isOpen, isInline])
  const contentRef = useRef<HTMLDivElement>(null)
  const listDriverRef = useRef<{
    focusIndex: (index: number, direction?: -1 | 1) => void
    itemCount: number
  } | null>(null)
  const triggerRef = useRef<HTMLElement | null>(null)

  // Calculate max height of popover content to prevent it from growing too large and going off-screen
  const handlePopoverContentRef = useCallback(
    (el: HTMLDivElement | null) => {
      contentRef.current = el

      if (!el || !isOpen) {
        return
      }

      // Defer until after browser paints and positions the element
      requestAnimationFrame(() => {
        const trigger =
          triggerRef.current ??
          (document.getElementById(id) as HTMLElement)
        triggerRef.current = trigger

        const contentRect = el.getBoundingClientRect()
        const triggerRect = trigger?.getBoundingClientRect()
        const margin = 16

        // Determine placement from the rendered geometry so max-height matches the resolved popover position.
        const isBottomPlacement =
          !triggerRect || contentRect.top >= triggerRect.bottom

        const maxHeight = isBottomPlacement
          ? window.innerHeight - contentRect.top - margin
          : contentRect.bottom - margin

        if (maxHeight > 100) {
          el.style.setProperty(
            '--popover-max-height',
            `${Math.max(0, maxHeight)}px`
          )
        }
      })
    },
    [id, isOpen]
  )
  const pendingTriggerNavigationRef = useRef<-1 | 1 | null>(null)
  const pendingCheckedCountAnnouncementRef = useRef(false)
  const previousTempValueRef = useRef<Array<number | string>>(value || [])
  const hasFeature =
    showSearchField || showSelectedTags || showConfirmButton
  const registerListDriver = useCallback(
    (driver: {
      focusIndex: (index: number, direction?: -1 | 1) => void
      itemCount: number
    }) => {
      listDriverRef.current = driver
      return () => {
        if (listDriverRef.current === driver) {
          listDriverRef.current = null
        }
      }
    },
    []
  )

  // Flatten nested items to a single array for searching and counting
  const flattenItems = useCallback(
    (items: MultiSelectionData | undefined): MultiSelectionData => {
      if (!items) {
        return []
      }
      return items.flatMap((item: MultiSelectionItemInternal) => [
        item,
        ...(item.children ? flattenItems(item.children) : []),
      ])
    },
    []
  )

  const allFlatItems = useMemo(
    () => flattenItems(dataList),
    [dataList, flattenItems]
  )
  const allItemsByValue = useMemo(
    () => new Map(allFlatItems.map((item) => [item.value, item])),
    [allFlatItems]
  )
  const selectedValueSet = useMemo(() => new Set(tempValue), [tempValue])
  const valueSet = useMemo(() => new Set(value || []), [value])

  // Keep the titles of confirmed items available if a draft removal is canceled.
  useEffect(() => {
    const retained = customItems.filter(
      (item) =>
        selectedValueSet.has(item.value) || valueSet.has(item.value)
    )
    if (retained.length !== customItems.length) {
      setCustomItems(retained)
    }
  }, [customItems, selectedValueSet, valueSet])

  const availableCustomItems = useMemo(
    () => customItems.filter((item) => !allItemsByValue.has(item.value)),
    [customItems, allItemsByValue]
  )
  const activeCustomItems = useMemo(
    () =>
      availableCustomItems.filter((item) =>
        selectedValueSet.has(item.value)
      ),
    [availableCustomItems, selectedValueSet]
  )
  const allKnownItems = useMemo(
    () =>
      availableCustomItems.length > 0
        ? [...allFlatItems, ...availableCustomItems]
        : allFlatItems,
    [allFlatItems, availableCustomItems]
  )
  const items = useMemo(
    () =>
      activeCustomItems.length > 0
        ? [...(dataList || []), ...activeCustomItems]
        : dataList,
    [dataList, activeCustomItems]
  )

  // Sync field internals during render so Value.MultiSelection can resolve
  // titles before any user interaction has occurred.
  if (path && allKnownItems.length > 0 && value) {
    const selectedItems = allKnownItems.filter((item) =>
      valueSet.has(item.value)
    )
    setFieldInternals?.(path + '/multiSelectionData', {
      props: selectedItems,
    })
  }

  const disableFilter = search?.filter === false
  const disableReorder = search?.reorder === false

  // Filter and/or reorder items based on search (includes nested items)
  const filteredItems = useMemo(() => {
    if (!items) {
      return []
    }
    if (!searchValue) {
      return items
    }

    const searchOptions = {
      numbers: search?.numbers,
      matchInsideWordsFrom: search?.matchInsideWordsFrom ?? 3,
      match: search?.match,
    }
    const prepared = prepareSearchWords(searchValue, searchOptions)
    const shouldScore = !disableReorder

    type ScoredItem = MultiSelectionItem & { __score?: number }

    const filterRecursive = (items: MultiSelectionData): ScoredItem[] => {
      return items
        .map((item: MultiSelectionItemInternal): ScoredItem | null => {
          const title = convertJsxToString(item.title)
          const text = convertJsxToString(item.text || '')
          const description = convertJsxToString(item.description || '')

          const contentChunk = [title, text, description]
            .filter(Boolean)
            .join(' ')

          const matchedWords = findMatchingWords(contentChunk, prepared)

          if (!passesNumericTermsCheck(matchedWords, prepared)) {
            if (disableFilter) {
              return item
            }

            const children = item.children
              ? filterRecursive(item.children)
              : []

            if (children.length > 0) {
              return {
                ...item,
                children,
              }
            }

            return null
          }

          // An item matches if any search word is found (OR semantics),
          // mirroring Autocomplete. Multiple numeric terms still require all
          // to match, which is enforced by passesNumericTermsCheck above.
          const matches = matchedWords.length > 0

          const children = item.children
            ? filterRecursive(item.children)
            : []

          if (disableFilter || matches || children.length > 0) {
            return {
              ...item,
              children: children.length > 0 ? children : item.children,
              ...(shouldScore && {
                __score: matches ? calculateTotalScore(matchedWords) : 0,
              }),
            }
          }

          return null
        })
        .filter(Boolean) as ScoredItem[]
    }

    const result = filterRecursive(items)

    if (shouldScore) {
      result.sort((a, b) => (b.__score ?? 0) - (a.__score ?? 0))

      const stripScores = (items: ScoredItem[]): MultiSelectionData => {
        return items.map(({ __score, ...item }) => {
          if (item.children) {
            return {
              ...item,
              children: stripScores(item.children as ScoredItem[]),
            }
          }
          return item
        })
      }

      return stripScores(result)
    }

    return result
  }, [
    items,
    searchValue,
    disableFilter,
    disableReorder,
    search?.numbers,
    search?.matchInsideWordsFrom,
    search?.match,
  ])

  const customQuery = searchValue.trim()
  const customItem =
    showSearchField &&
    !disabled &&
    !disableFilter &&
    filteredItems.length === 0 &&
    customQuery
      ? getCustomItem?.(customQuery)
      : undefined

  // Get items of selected values (based on tempValue)
  const selectedItems = useMemo(() => {
    return allKnownItems.filter((item) => selectedValueSet.has(item.value))
  }, [allKnownItems, selectedValueSet])

  const totalCount = allFlatItems.length + activeCustomItems.length
  const selectedCount = selectedItems.length
  const isCollapsible = totalCount > selectedItemsCollapsibleThreshold

  // When showConfirmButton is enabled, show the confirmed value count in the
  // trigger, not the temporary count. This prevents the trigger from updating
  // live as the user makes selections.
  const confirmedItems = useMemo(() => {
    if (!value) {
      return []
    }
    return allKnownItems.filter((item) => valueSet.has(item.value))
  }, [allKnownItems, value, valueSet])
  const triggerTotalCount = showConfirmButton
    ? allFlatItems.length +
      availableCustomItems.filter((item) => valueSet.has(item.value))
        .length
    : totalCount
  const displayCount = showConfirmButton
    ? confirmedItems.length
    : selectedCount

  useEffect(() => {
    const previousValue = previousTempValueRef.current
    const hasChanged =
      previousValue.length !== tempValue.length ||
      previousValue.some((item, index) => item !== tempValue[index])

    if (!hasChanged) {
      previousTempValueRef.current = tempValue
      return
    }

    previousTempValueRef.current = tempValue

    if (!pendingCheckedCountAnnouncementRef.current) {
      return
    }

    pendingCheckedCountAnnouncementRef.current = false
    setAriaLiveCheckedCount(
      formatSelectionCount(tempValue.length, totalCount)
    )
  }, [tempValue, totalCount, formatSelectionCount])

  // Calculate indeterminate state for a parent item based on its children
  const getParentState = useCallback(
    (item: MultiSelectionItemInternal) => {
      if (!item.children || item.children.length === 0) {
        return {
          checked: selectedValueSet.has(item.value),
          indeterminate: false,
        }
      }

      const children = flattenItems(item.children)
      const checkedChildren = children.filter((child) =>
        selectedValueSet.has(child.value)
      ).length

      return {
        checked: checkedChildren === children.length,
        indeterminate:
          checkedChildren > 0 && checkedChildren < children.length,
      }
    },
    [selectedValueSet, flattenItems]
  )

  // Normalize value to remove parent items when not all children are selected
  // and add parent items when all their children are selected
  const normalizeValue = useCallback(
    (nextValue: Array<number | string>) => {
      const normalized = new Set(nextValue)

      // Remove parents that don't have all children selected
      normalized.forEach((itemValue) => {
        const item = allItemsByValue.get(itemValue)
        if (item?.children) {
          const childValues = flattenItems(item.children).map(
            (c) => c.value
          )
          const allChildrenInValue = childValues.every((childVal) =>
            normalized.has(childVal)
          )
          if (!allChildrenInValue) {
            normalized.delete(itemValue)
          }
        }
      })

      // Add parents when all their children are selected
      const parentItems = allFlatItems.filter((item) => item.children)
      parentItems.forEach((item) => {
        const childValues = flattenItems(item.children).map((c) => c.value)
        const allChildrenInValue = childValues.every((childVal) =>
          normalized.has(childVal)
        )
        if (allChildrenInValue && childValues.length > 0) {
          normalized.add(item.value)
        }
      })

      return Array.from(normalized)
    },
    [allFlatItems, allItemsByValue, flattenItems]
  )

  const applyChange = useCallback(
    (nextValue: Array<number | string>, items = allKnownItems) => {
      const normalizedValue = normalizeValue(nextValue)
      const finalValue =
        normalizedValue.length === 0
          ? (emptyValue as typeof value)
          : normalizedValue
      handleChange?.(finalValue)
      const normalizedValueSet = new Set(normalizedValue)
      const nextSelectedItems = items.filter((item) =>
        normalizedValueSet.has(item.value)
      )
      setDisplayValue(nextSelectedItems.map((item) => item.title))
      if (path) {
        setFieldInternals?.(path + '/multiSelectionData', {
          props: nextSelectedItems,
        })
      }
    },
    [
      allKnownItems,
      emptyValue,
      handleChange,
      setDisplayValue,
      path,
      setFieldInternals,
      normalizeValue,
    ]
  )

  const updateSelection = useCallback(
    (
      next: Array<number | string>,
      {
        applyImmediately,
        items,
      }: {
        applyImmediately?: boolean
        items?: MultiSelectionItem[]
      } = {}
    ) => {
      pendingCheckedCountAnnouncementRef.current = true
      setTempValue(next)
      if (applyImmediately || !showConfirmButton) {
        applyChange(next, items)
      }
    },
    [applyChange, showConfirmButton]
  )

  const getSearchInput = useCallback(
    () =>
      contentRef.current?.querySelector<HTMLInputElement>(
        '.dnb-forms-field-multi-selection__search input:not(:disabled)'
      ) ?? null,
    []
  )

  const handleToggleItem = useCallback(
    (itemValue: number | string) => {
      const next = selectedValueSet.has(itemValue)
        ? tempValue.filter((v) => v !== itemValue)
        : [...tempValue, itemValue]
      updateSelection(next)
      if (activeCustomItems.some((item) => item.value === itemValue)) {
        // Move focus after Checkbox finishes handling the change.
        queueMicrotask(() => getSearchInput()?.focus())
      }
    },
    [
      tempValue,
      selectedValueSet,
      updateSelection,
      activeCustomItems,
      getSearchInput,
    ]
  )

  // Toggle parent item and all its children
  const handleToggleParent = useCallback(
    (item: MultiSelectionItemInternal) => {
      const children = item.children ? flattenItems(item.children) : []
      const allChildValues = children.map((child) => child.value)
      const allChildrenChecked = allChildValues.every((childVal) =>
        selectedValueSet.has(childVal)
      )

      let next = [...tempValue]

      if (allChildrenChecked) {
        // Uncheck all children and parent
        next = next.filter(
          (v) => ![item.value, ...allChildValues].includes(v)
        )
      } else {
        // Check all children (parent will be added by applyChange normalization
        // once all children are selected)
        next = Array.from(new Set([...next, ...allChildValues]))
      }

      updateSelection(next)
    },
    [tempValue, selectedValueSet, updateSelection, flattenItems]
  )

  const handleSelectAll = useCallback(() => {
    const allFilteredFlat = flattenItems(filteredItems)
    const selectableItems = allFilteredFlat.filter(
      (item) => !item.disabled
    )
    const selectableValueSet = new Set(
      selectableItems.map((item) => item.value)
    )
    const allSelectableChecked = selectableItems.every((item) =>
      selectedValueSet.has(item.value)
    )

    const next = allSelectableChecked
      ? tempValue.filter((value) => !selectableValueSet.has(value))
      : Array.from(
          new Set([
            ...tempValue,
            ...selectableItems.map((item) => item.value),
          ])
        )

    updateSelection(next)
  }, [
    filteredItems,
    tempValue,
    selectedValueSet,
    updateSelection,
    flattenItems,
  ])

  const handleRemoveTag = useCallback(
    (itemValue: number | string) => {
      const item = allItemsByValue.get(itemValue)
      if (item?.disabled) {
        return
      }
      const next = tempValue.filter((v) => v !== itemValue)
      updateSelection(next)
    },
    [allItemsByValue, tempValue, updateSelection]
  )

  const handleConfirm = useCallback(() => {
    applyChange(tempValue)
    confirmedRef.current = true
    setIsOpen(false)
  }, [tempValue, applyChange])

  const handleCancel = useCallback(() => {
    setTempValue(value || [])
    setSearchValue('')
    setIsOpen(false)
  }, [value])

  // Calculate select-all state based on filtered items (excluding disabled)
  const allFilteredFlat = useMemo(
    () => flattenItems(filteredItems),
    [filteredItems, flattenItems]
  )
  const selectableFilteredFlat = useMemo(
    () => allFilteredFlat.filter((item) => !item.disabled),
    [allFilteredFlat]
  )
  const allFilteredSelected =
    selectableFilteredFlat.length > 0 &&
    selectableFilteredFlat.every((item) =>
      selectedValueSet.has(item.value)
    )
  const someFilteredSelected =
    !allFilteredSelected &&
    selectableFilteredFlat.some((item) => selectedValueSet.has(item.value))
  const confirmButtonId = `${id}-confirm-button`
  const showSkipToActions =
    showConfirmButton && selectableFilteredFlat.length > 20

  const getCheckboxes = useCallback(
    () =>
      Array.from(
        contentRef.current?.querySelectorAll<HTMLInputElement>(
          '.dnb-checkbox__input:not(:disabled)'
        ) || []
      ),
    []
  )

  const customAction =
    customItem &&
    !allItemsByValue.has(customItem.value) &&
    !selectedValueSet.has(customItem.value)
      ? {
          label: formatMessage('MultiSelectionField.useCustomItem', {
            title: customItem.title,
          }),
          onClick: () => {
            const { value, title } = customItem
            const item = { value, title }
            const exists = availableCustomItems.some(
              (item) => item.value === value
            )
            if (!exists) {
              setCustomItems((items) => [...items, item])
            }
            updateSelection([...tempValue, value], {
              items: exists ? allKnownItems : [...allKnownItems, item],
            })
            setSearchValue('')
            getSearchInput()?.focus()
          },
        }
      : undefined

  const handlePopoverKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
        return
      }

      event.preventDefault()

      if (disabled) {
        return
      }

      const checkboxes = getCheckboxes()
      const searchInput = getSearchInput()
      const listDriver = listDriverRef.current

      if (listDriver) {
        const activeItem = (
          document.activeElement as HTMLElement
        )?.closest('[data-multi-selection-index]') as HTMLElement | null
        const currentIndex = Number(
          activeItem?.getAttribute('data-multi-selection-index')
        )
        const hasCurrentIndex = Number.isInteger(currentIndex)

        if (event.key === 'ArrowDown') {
          if (document.activeElement === searchInput || !hasCurrentIndex) {
            listDriver.focusIndex(0, 1)
          } else if (currentIndex < listDriver.itemCount - 1) {
            listDriver.focusIndex(currentIndex + 1, 1)
          } else if (searchInput) {
            searchInput.focus()
          } else {
            listDriver.focusIndex(0, 1)
          }
        } else if (document.activeElement === searchInput) {
          listDriver.focusIndex(listDriver.itemCount - 1, -1)
        } else if (hasCurrentIndex && currentIndex > 0) {
          listDriver.focusIndex(currentIndex - 1, -1)
        } else if (searchInput) {
          searchInput.focus()
        } else {
          listDriver.focusIndex(listDriver.itemCount - 1, -1)
        }

        return
      }

      const navigable: Array<HTMLInputElement> = [
        ...(searchInput ? [searchInput] : []),
        ...checkboxes,
      ]

      if (!navigable.length) {
        return
      }

      const active = document.activeElement
      const rowCheckbox = (active as HTMLElement)
        ?.closest('.dnb-forms-field-multi-selection__item')
        ?.querySelector<HTMLInputElement>('.dnb-checkbox__input')
      const current = navigable.includes(active as HTMLInputElement)
        ? (active as HTMLInputElement)
        : rowCheckbox && navigable.includes(rowCheckbox)
          ? rowCheckbox
          : null
      const index = current ? navigable.indexOf(current) : -1

      const next =
        index === -1
          ? event.key === 'ArrowDown'
            ? navigable[0]
            : navigable[navigable.length - 1]
          : event.key === 'ArrowDown'
            ? navigable[(index + 1) % navigable.length]
            : navigable[(index - 1 + navigable.length) % navigable.length]

      next?.focus()

      if (next !== searchInput) {
        next
          ?.closest('.dnb-forms-field-multi-selection__item')
          ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }
    },
    [disabled, getCheckboxes, getSearchInput]
  )

  const resolveFocusOnOpenElement = useCallback(() => {
    const dir = pendingTriggerNavigationRef.current
    const checkboxes = getCheckboxes()
    const searchInput = getSearchInput()

    if (dir === null) {
      // Mouse-open: focus the content wrapper so arrow keys work via handlePopoverKeyDown
      return contentRef.current
    }

    if (dir === 1) {
      return searchInput ?? checkboxes[0]
    }

    return checkboxes[checkboxes.length - 1]
  }, [getCheckboxes, getSearchInput])

  const handleFocusComplete = useCallback(() => {
    const dir = pendingTriggerNavigationRef.current
    const listDriver = listDriverRef.current

    if (listDriver && dir !== null && !getSearchInput()) {
      listDriver.focusIndex(dir === 1 ? 0 : listDriver.itemCount - 1, dir)
    }
    pendingTriggerNavigationRef.current = null
  }, [getSearchInput])

  const fieldBlockProps: FieldBlockProps = {
    ...sharedFieldBlockProps,
    forId: id,
    className: clsx(
      'dnb-forms-field-multi-selection',
      isInline && 'dnb-forms-field-multi-selection--inline',
      className
    ),
    contentClassName: 'dnb-forms-field-multi-selection__field-content',
    disableStatusSummary: true,
    asFieldset: isInline,
    ...pickSpacingProps(props),
  }

  if (!isInline) {
    fieldBlockProps.contentWidth = width ?? 'large'
  }

  const handleTriggerKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
        return
      }

      event.preventDefault()

      if (disabled) {
        return
      }

      if (isOpen) {
        const checkboxes = getCheckboxes()
        const searchInput = getSearchInput()
        const target =
          event.key === 'ArrowDown'
            ? (searchInput ?? checkboxes[0])
            : checkboxes[checkboxes.length - 1]
        target?.focus()
        return
      }

      pendingTriggerNavigationRef.current =
        event.key === 'ArrowDown' ? 1 : -1
      setIsOpen(true)
    },
    [disabled, getCheckboxes, getSearchInput, isOpen]
  )

  const searchContent = (
    <MultiSelectionSearch
      show={showSearchField}
      label={translation.searchLabel}
      placeholder={translation.searchPlaceholder}
      value={searchValue}
      disabled={disabled}
      onSearchChange={setSearchValue}
      onAddCustomItem={customAction?.onClick}
    />
  )

  const itemListContent = (
    <MultiSelectionItemList
      disabled={disabled}
      filteredItems={filteredItems}
      customAction={customAction}
      tempValue={tempValue}
      searchValue={searchValue}
      showSelectAll={showSelectAll}
      htmlAttributes={htmlAttributes}
      translation={{
        selectAll: translation.selectAll,
        noOptions: translation.noOptions,
      }}
      getParentState={getParentState}
      onToggleItem={handleToggleItem}
      onToggleParent={handleToggleParent}
      onToggleSelectAll={handleSelectAll}
      selectableFilteredFlat={selectableFilteredFlat}
      allFilteredSelected={allFilteredSelected}
      someFilteredSelected={someFilteredSelected}
      maxHeight={
        isInline
          ? (maxHeight ?? (listDriver ? '32rem' : undefined))
          : undefined
      }
      listDriver={listDriver}
      open={isInline || isOpen}
      registerListDriver={registerListDriver}
    />
  )

  const selectedTagsContent = (
    <MultiSelectionSelectedTags
      id={id}
      show={showSelectedTags}
      disabled={disabled}
      isCollapsible={isCollapsible}
      openOnFind={openOnFind}
      selectedItems={selectedItems}
      totalCount={totalCount}
      formatSelectionCount={formatSelectionCount}
      translation={{
        clearAll: translation.clearAll,
        placeholder: translation.placeholder,
      }}
      onRemoveTag={handleRemoveTag}
      onClearAll={() => {
        const disabledValues = allFlatItems
          .filter(
            (item) => item.disabled && selectedValueSet.has(item.value)
          )
          .map((item) => item.value)
        setTempValue(disabledValues)
        createSharedState(`${id}-selected-accordion`).set({
          expanded: true,
        })
        if (!showConfirmButton) {
          applyChange(disabledValues)
        }
      }}
    />
  )

  const unavailableChoices =
    hasError && !disabled && !readOnly && Array.isArray(dataList)
      ? getUnavailableChoices(
          value,
          dataContext,
          fieldIdentifier,
          (choice) =>
            allItemsByValue.has(choice) ||
            availableCustomItems.some((item) => item.value === choice)
        )
      : undefined

  const removeUnavailable =
    unavailableChoices &&
    tempValue.some((choice) => unavailableChoices.has(choice)) ? (
      <RemoveUnavailableChoices
        getNextFocus={
          isInline
            ? undefined
            : () =>
                document.getElementById(confirmButtonId) ??
                getSearchInput() ??
                getCheckboxes()[0] ??
                contentRef.current
        }
        onRemove={() => {
          const next = tempValue.filter(
            (choice) => !unavailableChoices.has(choice)
          )
          updateSelection(next, { applyImmediately: isInline })
        }}
      />
    ) : null

  if (isInline) {
    return (
      <FieldBlock {...fieldBlockProps}>
        <div className="dnb-forms-field-multi-selection__container">
          <AriaLive priority="high">{ariaLiveCheckedCount}</AriaLive>

          <div
            className="dnb-forms-field-multi-selection__inline-content"
            ref={contentRef}
          >
            {selectedTagsContent}
            {searchContent}
            {itemListContent}
            {removeUnavailable}
          </div>
        </div>
      </FieldBlock>
    )
  }

  const recoveryHintId =
    removeUnavailable && !isOpen ? `${id}-recovery-hint` : undefined

  return (
    <FieldBlock {...fieldBlockProps}>
      <div className="dnb-forms-field-multi-selection__container">
        <AriaLive priority="high">{ariaLiveCheckedCount}</AriaLive>
        <Popover
          open={isOpen}
          focusOnOpen
          focusOnOpenElement={resolveFocusOnOpenElement}
          onFocusComplete={handleFocusComplete}
          onOpenChange={(open) => {
            setIsOpen(open)
            if (!open && !confirmedRef.current) {
              setTempValue(value || [])
              setSearchValue('')
            }
            if (!open) {
              confirmedRef.current = false
            }
          }}
          placement="bottom"
          triggerOffset={8}
          autoAlignViewportThreshold={getCustomItem ? undefined : 0.75}
          horizontalOffset={width === 'medium' ? 40 : 0}
          hideCloseButton
          noInnerSpace={!hasFeature && !removeUnavailable}
          hideArrow
          className="dnb-forms-field-multi-selection__popover"
          triggerProps={{ 'aria-describedby': recoveryHintId }}
          trigger={({ active, ...triggerProps }) => (
            <MultiSelectionTrigger
              id={id}
              active={active}
              disabled={disabled}
              displayCount={displayCount}
              totalCount={triggerTotalCount}
              formatSelectionCount={formatSelectionCount}
              onKeyDown={handleTriggerKeyDown}
              triggerProps={triggerProps}
            />
          )}
        >
          <div
            className="dnb-forms-field-multi-selection__popover-content"
            ref={handlePopoverContentRef}
            tabIndex={-1}
            onKeyDownCapture={handlePopoverKeyDown}
          >
            {selectedTagsContent}

            {searchContent}

            {showSkipToActions && (
              <SkipContent
                selector={`#${confirmButtonId}`}
                text={translation.skipToActions}
                focusDelay={0}
              />
            )}

            {itemListContent}

            {removeUnavailable}

            <MultiSelectionActions
              id={confirmButtonId}
              show={showConfirmButton}
              disabled={disabled}
              tempValueLength={tempValue.length}
              formatMessage={formatMessage}
              translation={{
                confirmButton: translation.confirmButton,
                cancelButton: translation.cancelButton,
              }}
              onConfirm={handleConfirm}
              onCancel={handleCancel}
            />
          </div>
        </Popover>
        {recoveryHintId && (
          <P id={recoveryHintId}>
            {formatMessage(
              'MultiSelectionField.removeUnavailableChoicesHint',
              { action: fieldTranslation.removeUnavailableChoices }
            )}
          </P>
        )}
      </div>
    </FieldBlock>
  )
}

withComponentMarkers(MultiSelection, {
  _supportsSpacingProps: true,
})

export default MultiSelection
