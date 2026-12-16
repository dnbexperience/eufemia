import { useCallback, useContext, useMemo } from 'react'
import Checkbox from '../checkbox/Checkbox'
import Flex from '../flex/Flex'
import { FilterContext, FilterItemContext } from './FilterContext'
import FilterItem from './FilterItem'

export type FilterSelectionItem = {
  value: string
  label: string
}

export type FilterSelectionProps = {
  /**
   * Label for the selection filter.
   */
  label: string
  /**
   * Unique key for this filter group. Individual selections are stored as `filterKey/value` entries in the filter state.
   */
  filterKey: string
  /**
   * When `true`, the accordion starts expanded. The state is remembered across panel opens.
   */
  defaultOpen?: boolean
  /**
   * Array of selectable items. Each item has a `value` (string) and `label` (string).
   */
  data: FilterSelectionItem[]
}

function FilterSelection({
  label,
  filterKey,
  defaultOpen,
  data: options,
}: FilterSelectionProps) {
  const context = useContext(FilterContext)

  if (!context) {
    throw new Error('Filter.Selection must be used inside a Filter.Root.')
  }

  const { state, setFilter, removeFilter } = context
  const itemContext = useContext(FilterItemContext)

  const prefix = `${filterKey}/`

  const currentValue = useMemo(() => {
    return Object.keys(state.filters)
      .filter((key) => key.startsWith(prefix))
      .map((key) => key.slice(prefix.length))
  }, [state.filters, prefix])

  const handleChange = useCallback(
    (optionValue: string, checked: boolean) => {
      const key = `${prefix}${optionValue}`

      if (checked) {
        const option = options.find((opt) => opt.value === optionValue)
        setFilter(key, {
          value: optionValue,
          label: option?.label ?? optionValue,
          categoryLabel: label,
        })
      } else {
        if (itemContext) {
          setFilter(key, undefined)
        } else {
          removeFilter(key)
        }
      }
    },
    [itemContext, setFilter, removeFilter, prefix, label, options]
  )

  return (
    <FilterItem
      label={label}
      filterKey={filterKey}
      defaultOpen={defaultOpen}
    >
      <Flex.Vertical layoutEngine="css" gap="small">
        {options.map((option) => (
          <Flex.Item key={option.value}>
            <Checkbox
              label={option.label}
              checked={currentValue.includes(option.value)}
              onChange={({ checked }) =>
                handleChange(option.value, checked)
              }
            />
          </Flex.Item>
        ))}
      </Flex.Vertical>
    </FilterItem>
  )
}

export default FilterSelection
