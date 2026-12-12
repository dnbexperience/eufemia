import { Input } from '../../../../components'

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
  if (!show) {
    return null
  }

  return (
    <Input
      type="search"
      label={false}
      aria-label={label}
      icon="loupe"
      iconPosition="left"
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
      showClearButton
      onClear={() => onSearchChange('')}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      className="dnb-forms-field-multi-selection__search"
    />
  )
}
