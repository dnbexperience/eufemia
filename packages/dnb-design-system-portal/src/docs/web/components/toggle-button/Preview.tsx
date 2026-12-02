import { ToggleButton } from '@dnb/eufemia/src'
import { ToggleButtonProperties } from '@dnb/eufemia/src/components/toggle-button/ToggleButtonDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="ToggleButton"
      components={{ ToggleButton }}
      initialValues={{
        text: 'Show details',
        variant: 'checkbox',
        icon: '',
        size: 'default',
        disabled: false,
      }}
      properties={ToggleButtonProperties}
      controls={{
        icon: {
          options: { '': 'None', bell: 'Bell', calendar: 'Calendar' },
        },
      }}
    >
      <ToggleButton />
    </DemoPreview>
  )
}
