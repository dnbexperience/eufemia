import Switch, {
  type SwitchProps,
} from '@dnb/eufemia/src/components/Switch'
import { SwitchProperties } from '@dnb/eufemia/src/components/switch/SwitchDocs'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'

const initialValues = {
  label: 'Enable notifications',
  checked: false,
  size: 'medium' as SwitchProps['size'],
  labelPosition: 'right' as SwitchProps['labelPosition'],
  disabled: false,
  status: '',
  statusState: 'error' as SwitchProps['statusState'],
  skeleton: false,
}

export default function Preview() {
  return (
    <ComponentPreview
      component="Switch"
      initialValues={initialValues}
      properties={SwitchProperties}
      primary={['label', 'checked', 'size']}
      controls={{
        size: { options: { medium: 'Medium', large: 'Large' } },
        status: { label: 'Status message' },
      }}
    >
      {(values, updateValues) => (
        <Switch
          label={values.label || undefined}
          aria-label={values.label.trim() ? undefined : 'Preview switch'}
          checked={values.checked}
          size={values.size === 'medium' ? undefined : values.size}
          labelPosition={
            values.labelPosition === 'right'
              ? undefined
              : values.labelPosition
          }
          disabled={values.disabled || undefined}
          status={values.status || undefined}
          statusState={
            values.status && values.statusState !== 'error'
              ? values.statusState
              : undefined
          }
          skeleton={values.skeleton || undefined}
          onChange={({ checked }) => updateValues({ checked })}
        />
      )}
    </ComponentPreview>
  )
}
