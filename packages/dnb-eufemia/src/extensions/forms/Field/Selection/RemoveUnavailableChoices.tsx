import { Button } from '../../../../components'
import type { ButtonClickEvent } from '../../../../components/button/types'
import close from '../../../../icons/close'
import type { ContextState } from '../../DataContext/Context'
import useTranslation from '../../hooks/useTranslation'

type Choice = string | number

export function getUnavailableChoiceIndices(
  value: Choice[] | undefined,
  errors: ContextState['errors'],
  identifier: string,
  hasOption: (choice: Choice) => boolean
) {
  const indices = new Set<number>()
  if (errors && Array.isArray(value)) {
    const prefix = identifier.endsWith('/') ? identifier : identifier + '/'
    value.forEach((choice, index) => {
      if (errors[prefix + index] && !hasOption(choice)) {
        indices.add(index)
      }
    })
  }
  return indices
}

export function RemoveUnavailableChoices({
  onRemove,
  getNextFocus,
}: {
  onRemove: () => void
  getNextFocus?: () => HTMLElement | null | undefined
}) {
  const { Field: translation } = useTranslation()

  return (
    <div>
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
          target?.focus()
          onRemove()
        }}
      >
        {translation.removeUnavailableChoices}
      </Button>
    </div>
  )
}
