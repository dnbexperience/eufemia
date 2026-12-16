import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { clsx } from 'clsx'
import type { InputProps } from '../input/Input'
import SearchInput from '../search/SearchInput'
import ProgressIndicator from '../progress-indicator/ProgressIndicator'
import { FilterContext } from './FilterContext'

export type FilterSearchProps = {
  /**
   * Label for the search input.
   */
  label: string
  /**
   * When set to `"manual"`, the search state is only updated when the user presses Enter or clicks the submit button. Automatically applies `type="search"` and explicitly shows the submit button.
   */
  submitBehavior?: 'manual'
  /**
   * Called when the search input value changes. Receives the new value string.
   */
  onChange?: (value: string) => void
  /**
   * Custom CSS class name.
   */
  className?: string
} & Omit<
  InputProps,
  | 'label'
  | 'labelDirection'
  | 'value'
  | 'onChange'
  | 'icon'
  | 'stretch'
  | 'size'
  | 'iconPosition'
  | 'showClearButton'
  | 'showSubmitButton'
  | 'type'
  | 'className'
  | 'autoCapitalize'
  | 'autoCorrect'
  | 'spellCheck'
>

function FilterSearch({
  label,
  submitBehavior,
  onChange: onChangeProp,
  className,
  ...rest
}: FilterSearchProps) {
  const context = useContext(FilterContext)

  if (!context) {
    throw new Error('Filter.Search must be used inside a Filter.Root.')
  }

  const isManual = submitBehavior === 'manual'
  const isTypingRef = useRef(false)
  const [localValue, setLocalValue] = useState(context.state.search)

  const { setSearch } = context

  const handleChange = useCallback(
    ({ value }: { value: string }) => {
      isTypingRef.current = true

      if (isManual) {
        setLocalValue(value)

        if (value === '') {
          setSearch(value)
        }
      } else {
        setSearch(value)
      }

      onChangeProp?.(value)
    },
    [isManual, setSearch, onChangeProp]
  )

  const handleSubmit = useCallback(
    ({ value }: { value: string }) => {
      setSearch(value)
    },
    [setSearch]
  )

  const handleClear = useCallback(() => {
    setLocalValue('')
    setSearch('')
  }, [setSearch])

  useEffect(() => {
    if (!context.resultLoading) {
      isTypingRef.current = false
    }
  }, [context.resultLoading])

  useEffect(() => {
    if (!isManual) {
      setLocalValue(context.state.search)
    } else if (context.state.search === '') {
      setLocalValue('')
    }
  }, [isManual, context.state.search])

  const showIndicator = context.resultLoading && isTypingRef.current

  return (
    <div
      className={clsx(
        'dnb-filter__search',
        showIndicator && 'dnb-filter__search--show-indicator',
        className
      )}
    >
      <SearchInput
        {...rest}
        shape="rounded"
        label={label}
        labelSrOnly={rest.labelSrOnly ?? false}
        labelDirection="vertical"
        value={isManual ? localValue : context.state.search}
        onChange={handleChange}
        {...(isManual
          ? { onSubmit: handleSubmit, onClear: handleClear }
          : undefined)}
        showSubmitButton={isManual}
        icon={
          showIndicator ? (
            <ProgressIndicator type="circular" size="small" />
          ) : undefined
        }
        stretch
        size="medium"
        showClearButton
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
      />
    </div>
  )
}

export default FilterSearch
