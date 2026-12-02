import Checkbox, {
  type CheckboxProps,
} from '@dnb/eufemia/src/components/Checkbox'
import { CheckboxProperties } from '@dnb/eufemia/src/components/checkbox/CheckboxDocs'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'

const initialValues = {
  label: 'Checkbox label',
  checked: false,
  indeterminate: false,
  size: 'default' as CheckboxProps['size'],
  labelPosition: 'right' as CheckboxProps['labelPosition'],
  disabled: false,
  readOnly: false,
  labelSrOnly: false,
  suffix: '',
  status: '',
  statusState: 'error' as CheckboxProps['statusState'],
  skeleton: false,
}

export default function Preview() {
  return (
    <ComponentPreview
      component="Checkbox"
      initialValues={initialValues}
      properties={CheckboxProperties}
      primary={['label', 'checked', 'indeterminate']}
      controls={{
        labelSrOnly: { label: 'Screen reader only label' },
        status: { label: 'Status message' },
      }}
    >
      {(values, updateValues) => (
        <Checkbox
          label={values.label || undefined}
          checked={values.checked}
          indeterminate={values.indeterminate || undefined}
          size={values.size === 'default' ? undefined : values.size}
          labelPosition={
            values.labelPosition === 'right'
              ? undefined
              : values.labelPosition
          }
          disabled={values.disabled || undefined}
          readOnly={values.readOnly || undefined}
          labelSrOnly={values.labelSrOnly || undefined}
          suffix={values.suffix || undefined}
          status={values.status || undefined}
          statusState={
            values.status && values.statusState !== 'error'
              ? values.statusState
              : undefined
          }
          skeleton={values.skeleton || undefined}
          aria-label={values.label.trim() ? undefined : 'Preview checkbox'}
          onChange={({ checked }) =>
            updateValues({ checked, indeterminate: false })
          }
        />
      )}
    </ComponentPreview>
  )
}
