import { Button } from '../../../../components'
import close from '../../../../icons/close'

export type MultiSelectionActionsProps = {
  id: string
  show: boolean
  disabled?: boolean
  tempValueLength: number
  formatMessage: (
    key: string,
    values?: Record<string, string | number>
  ) => string
  translation: {
    confirmButton: string
    cancelButton: string
  }
  onConfirm: () => void
  onCancel: () => void
}

export function MultiSelectionActions({
  id,
  show,
  disabled,
  tempValueLength,
  formatMessage,
  translation,
  onConfirm,
  onCancel,
}: MultiSelectionActionsProps) {
  if (!show) {
    return null
  }

  return (
    <div className="dnb-forms-field-multi-selection__actions">
      <Button
        variant="tertiary"
        onClick={onCancel}
        disabled={disabled}
        icon={close}
        iconPosition="left"
      >
        {translation.cancelButton}
      </Button>
      <Button
        id={id}
        variant="primary"
        onClick={onConfirm}
        disabled={disabled}
        className="dnb-forms-field-multi-selection__confirm-button"
      >
        {formatMessage(translation.confirmButton, {
          count: tempValueLength,
        })}
      </Button>
    </div>
  )
}
