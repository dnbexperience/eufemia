import { useContext, useMemo } from 'react'
import Context from '../../../../shared/Context'
import SearchInput from '../../../../components/search/SearchInput'

export type MultiSelectionSearchProps = {
  show: boolean
  label: string
  placeholder: string
  value: string
  disabled?: boolean
  onSearchChange: (value: string) => void
  onAddCustomItem?: () => void
  customItemPending?: boolean
}

export function MultiSelectionSearch({
  show,
  label,
  placeholder,
  value,
  disabled,
  onSearchChange,
  onAddCustomItem,
  customItemPending,
}: MultiSelectionSearchProps) {
  const context = useContext(Context)

  // Context values override props that equal the Search defaults,
  // so app-wide Search settings are replaced here instead
  const searchContext = useMemo(
    () => ({
      ...context,
      Search: {
        ...context.Search,
        shortcut: false,
        variant: 'default' as const,
      },
    }),
    [context]
  )

  if (!show) {
    return null
  }

  return (
    <Context.Provider value={searchContext}>
      <SearchInput
        label={false}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onSearchChange(e.value)}
        onKeyDown={
          (onAddCustomItem || customItemPending) &&
          (({ event }) => {
            if (
              event.key === 'Enter' &&
              !event.nativeEvent.isComposing &&
              !event.defaultPrevented
            ) {
              event.preventDefault()
              onAddCustomItem?.()
            }
          })
        }
        disabled={disabled}
        stretch
        onClear={() => onSearchChange('')}
        className="dnb-forms-field-multi-selection__search"
      />
    </Context.Provider>
  )
}
