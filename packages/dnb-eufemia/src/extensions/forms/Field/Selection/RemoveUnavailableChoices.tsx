import { Button } from '../../../../components'
import type { ButtonClickEvent } from '../../../../components/button/types'
import close from '../../../../icons/close'
import { applyPageFocus } from '../../../../shared/helpers'
import { isPath } from '../../utils/json-pointer'
import type { ContextState } from '../../DataContext/Context'
import useTranslation from '../../hooks/useTranslation'

type Choice = string | number

export function getUnavailableChoices(
  value: Choice[] | undefined,
  { errors, getDataValue }: ContextState,
  identifier: string,
  hasOption: (choice: Choice) => boolean
) {
  const unavailable = new Set<Choice>()
  if (!errors || !Array.isArray(value) || !isPath(identifier)) {
    return unavailable
  }

  const savedValue = getDataValue?.(identifier)
  if (!Array.isArray(savedValue) || savedValue.length !== value.length) {
    return unavailable
  }

  // Error indices refer to saved data. Only remove by value when the
  // displayed selection contains the same unique choices as the saved one.
  const choices = new Set(value)
  if (
    new Set(savedValue).size !== value.length ||
    !savedValue.every((choice) => choices.has(choice))
  ) {
    return unavailable
  }

  const prefix = identifier.endsWith('/') ? identifier : identifier + '/'
  savedValue.forEach((choice, index) => {
    if (errors[prefix + index] && !hasOption(choice)) {
      unavailable.add(choice)
    }
  })
  return unavailable
}

export function RemoveUnavailableChoices({
  onRemove,
  getNextFocus,
  className,
}: {
  className?: string
  onRemove: () => void
  getNextFocus?: () => HTMLElement | null | undefined
}) {
  const { Field: translation } = useTranslation()

  return (
    <div className={className}>
      <Button
        variant="tertiary"
        icon={close}
        wrap
        onClick={({ event }: ButtonClickEvent) => {
          const field = event.currentTarget.closest<HTMLElement>(
            '.dnb-forms-field-block'
          )
          const target =
            getNextFocus?.() ??
            field?.querySelector<HTMLElement>(
              '.dnb-checkbox__input:not(:disabled), button.dnb-chip:not(:disabled)'
            ) ??
            field
          if (target === field && field) {
            applyPageFocus(field)
          } else {
            target?.focus()
          }
          onRemove()
        }}
      >
        {translation.removeUnavailableChoices}
      </Button>
    </div>
  )
}
