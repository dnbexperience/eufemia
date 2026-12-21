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
  description?: string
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

function flattenItems(
  items: MultiSelectionData | undefined
): MultiSelectionData {
  return (
    items?.flatMap((item) => [
      item,
      ...(item.children ? flattenItems(item.children) : []),
    ]) ?? []
  )
}

function getSelectedItems<T extends MultiSelectionItem>(
  items: T[],
  values: Set<MultiSelectionItem['value']>
) {
  return items.filter((item) => values.has(item.value))
}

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
   * Show selected items as removable chips inside the popover. When enabled and nothing is selected, a placeholder text is shown.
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
   * Keeps collapsed selected chips findable by the browser's find-in-page feature. Matching content expands the selected chips. Defaults to `false`.
   */
  openOnFind?: boolean

  /**
   * Text shown instead of the selection count when nothing is selected, for example `All accounts` when an empty filter means all accounts. Also replaces the text shown in place of the selected chips.
   */
  placeholder?: ReactNode

  /**
   * Configure search behavior when `showSearchField` is enabled. An object with optional keys: `filter` (enable result filtering, default `true`), `reorder` (enable relevance reordering, default `true`), `numbers` (enable number-optimized matching, default `false`), `matchInsideWordsFrom` (threshold for in-word search, default `3`), and `match` (matching mode `"word"` or `"starts-with"`, default `"word"`). When `filter` is `false`, items are not filtered out but are still reordered by relevance unless `reorder` is also `false`. Example: `search={{ numbers: true }}`.
   */
  search?: Omit<SearchOptions, 'highlight'>

  /**
   * Return a custom item for a non-empty search with no results, or undefined to show a hint to keep typing. Adding items requires a visible search field with filtering enabled. Also receives saved values missing from the list as strings to resolve their titles and optional descriptions.
   */
  resolveCustomItem?: (
    query: string
  ) => MultiSelectionCustomItem | undefined

  /**
   * Optionally check a search suggestion from `resolveCustomItem` before offering it. Return false to suppress it. The signal is aborted if the suggestion changes or the field closes.
   */
  validateCustomItem?: (
    item: MultiSelectionCustomItem,
    signal: AbortSignal
  ) => Promise<boolean>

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

  /**
   * Custom error messages for each type of error, overriding default messages. Use the `minItems` and `maxItems` keys to customize the messages shown when too few or too many items are selected.
   */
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
    resolveCustomItem,
    validateCustomItem,
    showSearchField = false,
    showSelectedTags = false,
    maxHeight,
    listDriver,
    showConfirmButton = false,
    showSelectAll = false,
    selectedItemsCollapsibleThreshold = 10,
    openOnFind = false,
    placeholder,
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

  const allFlatItems = useMemo(() => flattenItems(dataList), [dataList])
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

  const availableCustomItems = useMemo(() => {
    const items = customItems.filter(
      (item) => !allItemsByValue.has(item.value)
    )
    if (resolveCustomItem) {
      for (const value of valueSet) {
        if (
          !allItemsByValue.has(value) &&
          !items.some((item) => item.value === value)
        ) {
          const item = resolveCustomItem(String(value))
          if (item) {
            items.push({ ...item, value })
          }
        }
      }
    }
    return items
  }, [customItems, allItemsByValue, resolveCustomItem, valueSet])
  const allKnownItems = useMemo(
    () =>
      availableCustomItems.length > 0
        ? [...allFlatItems, ...availableCustomItems]
        : allFlatItems,
    [allFlatItems, availableCustomItems]
  )
  const { items, activeCustomCount } = useMemo(() => {
    const activeItems = getSelectedItems(
      availableCustomItems,
      selectedValueSet
    )
    return {
      items: activeItems.length
        ? [...activeItems, ...(dataList || [])]
        : dataList,
      activeCustomCount: activeItems.length,
    }
  }, [dataList, availableCustomItems, selectedValueSet])
  const confirmedItems = useMemo(
    () => getSelectedItems(allKnownItems, valueSet),
    [allKnownItems, valueSet]
  )

  // Sync field internals during render so Value.MultiSelection can resolve
  // titles before any user interaction has occurred.
  if (path && allKnownItems.length > 0 && value) {
    setFieldInternals?.(path + '/multiSelectionData', {
      props: confirmedItems,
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
  const canAddCustomItem =
    resolveCustomItem && showSearchField && !disabled && !disableFilter
  const canSuggestCustomItem =
    canAddCustomItem &&
    (isInline || isOpen) &&
    filteredItems.length === 0 &&
    Boolean(customQuery)
  const customItem = useMemo(
    () =>
      canSuggestCustomItem ? resolveCustomItem(customQuery) : undefined,
    [canSuggestCustomItem, resolveCustomItem, customQuery]
  )
  const customItemHint =
    canSuggestCustomItem && customItem === undefined
      ? translation.continueTyping
      : undefined

  const canOfferCustomItem =
    customItem &&
    !allItemsByValue.has(customItem.value) &&
    !selectedValueSet.has(customItem.value)
  const itemToValidate =
    canOfferCustomItem && validateCustomItem ? customItem : undefined
  const {
    value: customItemValue,
    title,
    description,
  } = itemToValidate ?? {}
  const customItemCheck = useMemo(
    () =>
      customItemValue !== undefined && title !== undefined
        ? { value: customItemValue, title, description }
        : undefined,
    [customItemValue, title, description]
  )
  const [customItemValidation, setCustomItemValidation] = useState<{
    check: NonNullable<typeof customItemCheck>
    status: 'valid' | 'invalid'
  }>()

  const validateCustomItemRef = useRef(validateCustomItem)
  useEffect(() => {
    validateCustomItemRef.current = validateCustomItem
  }, [validateCustomItem])

  useEffect(() => {
    const validate = validateCustomItemRef.current
    if (!customItemCheck || !validate) {
      return undefined
    }

    const controller = new AbortController()
    const { signal } = controller

    const finish = (valid: boolean) => {
      if (!signal.aborted) {
        setCustomItemValidation({
          check: customItemCheck,
          status: valid ? 'valid' : 'invalid',
        })
      }
    }
    const check = async () => validate(customItemCheck, signal)
    void check().then(finish, () => finish(false))

    return () => {
      controller.abort()
    }
  }, [customItemCheck])

  const customItemStatus =
    customItemValidation?.check === customItemCheck
      ? customItemValidation?.status
      : undefined
  const customItemPending =
    Boolean(customItemCheck) && customItemStatus === undefined
  const customItemCheckingLabel = customItemPending
    ? translation.checkingCustomItem
    : undefined

  const selectedItems = useMemo(
    () => getSelectedItems(allKnownItems, selectedValueSet),
    [allKnownItems, selectedValueSet]
  )

  const totalCount = allFlatItems.length + activeCustomCount
  const isCollapsible = totalCount > selectedItemsCollapsibleThreshold

  // When showConfirmButton is enabled, show the confirmed value count in the
  // trigger, not the temporary count. This prevents the trigger from updating
  // live as the user makes selections.
  const triggerTotalCount = showConfirmButton
    ? allFlatItems.length +
      getSelectedItems(availableCustomItems, valueSet).length
    : totalCount
  const displayCount = (showConfirmButton ? confirmedItems : selectedItems)
    .length

  // Show the placeholder only when no value is selected at all. A selected
  // value that is missing from the list still counts as a selection.
  const triggerPlaceholder =
    placeholder &&
    (showConfirmButton ? valueSet : selectedValueSet).size === 0
      ? placeholder
      : undefined
  const tagsPlaceholder =
    placeholder && selectedValueSet.size === 0
      ? placeholder
      : translation.placeholder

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

  const getItemState = useCallback(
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
    [selectedValueSet]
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
    [allFlatItems, allItemsByValue]
  )

  const applyChange = useCallback(
    (
      nextValue: Array<number | string>,
      newItem?: MultiSelectionCustomItem
    ) => {
      const normalizedValue = normalizeValue(nextValue)
      const finalValue =
        normalizedValue.length === 0
          ? (emptyValue as typeof value)
          : normalizedValue
      handleChange?.(finalValue)
      const nextSelectedItems = getSelectedItems(
        allKnownItems,
        new Set(normalizedValue)
      )
      if (newItem) {
        nextSelectedItems.push(newItem)
      }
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
      applyImmediately = false,
      newItem?: MultiSelectionCustomItem
    ) => {
      pendingCheckedCountAnnouncementRef.current = true
      setTempValue(next)
      if (applyImmediately || !showConfirmButton) {
        applyChange(next, newItem)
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

  const getCheckboxes = useCallback(
    () =>
      Array.from(
        contentRef.current?.querySelectorAll<HTMLInputElement>(
          '.dnb-checkbox__input:not(:disabled)'
        ) || []
      ),
    []
  )

  // Where focus goes when no removable chip is left after a removal or "Clear all"
  const getFocusAfterSelectedItems = useCallback(
    () =>
      getSearchInput() ??
      (isInline ? getCheckboxes()[0] : contentRef.current) ??
      null,
    [getSearchInput, getCheckboxes, isInline]
  )

  const suggestedItem =
    canOfferCustomItem &&
    (!customItemCheck || customItemStatus === 'valid')
      ? customItem
      : undefined

  const addCustomItem = useCallback(() => {
    if (!suggestedItem) {
      return
    }

    const { value } = suggestedItem
    const knownItem = availableCustomItems.find(
      (item) => item.value === value
    )
    const item = knownItem ?? suggestedItem
    setCustomItems((items) => [
      item,
      ...items.filter((item) => item.value !== value),
    ])
    updateSelection(
      [...tempValue, value],
      false,
      knownItem ? undefined : item
    )
    setSearchValue('')
    queueMicrotask(() => getSearchInput()?.focus())
  }, [
    suggestedItem,
    availableCustomItems,
    updateSelection,
    tempValue,
    getSearchInput,
  ])

  const handleToggleItem = useCallback(
    (itemValue: number | string) => {
      if (itemValue === suggestedItem?.value) {
        addCustomItem()
        return
      }

      const next = selectedValueSet.has(itemValue)
        ? tempValue.filter((v) => v !== itemValue)
        : [...tempValue, itemValue]
      updateSelection(next)
      if (!allItemsByValue.has(itemValue)) {
        // Move focus after Checkbox finishes handling the change.
        queueMicrotask(() => {
          const content = contentRef.current
          const target =
            getSearchInput() ??
            getCheckboxes()[0] ??
            content?.querySelector<HTMLButtonElement>(
              '.dnb-forms-field-multi-selection__confirm-button:not(:disabled)'
            ) ??
            content
          target?.focus()
        })
      }
    },
    [
      suggestedItem,
      addCustomItem,
      tempValue,
      selectedValueSet,
      updateSelection,
      allItemsByValue,
      getSearchInput,
      getCheckboxes,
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
    [tempValue, selectedValueSet, updateSelection]
  )

  const selectableFilteredFlat = useMemo(
    () => flattenItems(filteredItems).filter((item) => !item.disabled),
    [filteredItems]
  )
  const allFilteredSelected =
    selectableFilteredFlat.length > 0 &&
    selectableFilteredFlat.every((item) =>
      selectedValueSet.has(item.value)
    )
  const someFilteredSelected =
    !allFilteredSelected &&
    selectableFilteredFlat.some((item) => selectedValueSet.has(item.value))

  const handleSelectAll = useCallback(() => {
    const selectableValues = new Set(
      selectableFilteredFlat.map((item) => item.value)
    )
    const next = allFilteredSelected
      ? tempValue.filter((value) => !selectableValues.has(value))
      : Array.from(new Set([...tempValue, ...selectableValues]))

    updateSelection(next)
  }, [
    selectableFilteredFlat,
    allFilteredSelected,
    tempValue,
    updateSelection,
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

  const confirmButtonId = `${id}-confirm-button`
  const showSkipToActions =
    showConfirmButton && selectableFilteredFlat.length > 20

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
      onAddCustomItem={suggestedItem ? addCustomItem : undefined}
      customItemPending={customItemPending}
    />
  )

  const itemListContent = (
    <MultiSelectionItemList
      disabled={disabled}
      filteredItems={filteredItems}
      suggestedItem={suggestedItem}
      allowCustomItems={Boolean(canAddCustomItem)}
      checkingLabel={customItemCheckingLabel}
      animateHeight={!isInline && !listDriver && Boolean(canAddCustomItem)}
      searchValue={searchValue}
      showSelectAll={showSelectAll && selectableFilteredFlat.length > 0}
      htmlAttributes={htmlAttributes}
      translation={{
        selectAll: translation.selectAll,
        noOptions: customItemPending
          ? undefined
          : (customItemHint ?? translation.noOptions),
      }}
      getItemState={getItemState}
      onToggleItem={handleToggleItem}
      onToggleParent={handleToggleParent}
      onToggleSelectAll={handleSelectAll}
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
        placeholder: tagsPlaceholder,
      }}
      onRemoveTag={handleRemoveTag}
      getFocusAfterLastChip={getFocusAfterSelectedItems}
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
          updateSelection(next, isInline)
        }}
      />
    ) : null

  const announcements = (
    <>
      <AriaLive priority="high">{ariaLiveCheckedCount}</AriaLive>
      {resolveCustomItem && (
        <AriaLive delay={customItemCheckingLabel ? 0 : undefined}>
          {suggestedItem
            ? [suggestedItem.title, suggestedItem.description]
                .filter(Boolean)
                .join('. ')
            : (customItemCheckingLabel ??
              customItemHint ??
              (customItemStatus === 'invalid'
                ? translation.noOptions
                : undefined))}
        </AriaLive>
      )}
    </>
  )

  if (isInline) {
    return (
      <FieldBlock {...fieldBlockProps}>
        <div className="dnb-forms-field-multi-selection__container">
          {announcements}

          <div
            className="dnb-forms-field-multi-selection__inline-content"
            ref={contentRef}
            tabIndex={resolveCustomItem ? -1 : undefined}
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
        {announcements}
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
              placeholder={triggerPlaceholder}
              onKeyDown={handleTriggerKeyDown}
              triggerProps={triggerProps}
            />
          )}
        >
          <div
            className="dnb-forms-field-multi-selection__popover-content"
            ref={contentRef}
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
