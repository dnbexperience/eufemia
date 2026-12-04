import { Logo } from '@dnb/eufemia/src'
import { LogoProperties } from '@dnb/eufemia/src/components/logo/LogoDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Logo"
      components={{ Logo }}
      initialValues={{
        height: '',
        inheritColor: false,
        inheritSize: false,
      }}
      properties={LogoProperties}
      omitEmpty={['height']}
      controls={{
        height: {
          options: {
            '': 'Default',
            '32': '32 px',
            '48': '48 px',
            '64': '64 px',
            '96': '96 px',
          },
        },
      }}
    >
      <Logo />
    </DemoPreview>
  )
}
