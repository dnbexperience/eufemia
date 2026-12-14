import { Dialog, P } from '@dnb/eufemia/src'
import { DialogProperties } from '@dnb/eufemia/src/components/dialog/DialogDocs'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'
import { elementCode } from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <ComponentPreview
      component="Dialog"
      sourceImports={["import { Dialog, P } from '@dnb/eufemia'"]}
      code={(element) => elementCode(element, { Dialog, P })}
      initialValues={{
        title: 'Dialog title',
        variant: 'information' as const,
        description: '',
        verticalAlignment: 'center' as const,
        alignContent: '' as '' | 'left' | 'center' | 'centered' | 'right',
        fullscreen: '',
        spacing: true,
      }}
      properties={DialogProperties}
      controls={{
        fullscreen: {
          options: {
            '': 'Default',
            auto: 'Automatic',
            always: 'Always',
            never: 'Never',
          },
        },
        alignContent: {
          options: {
            '': 'Default',
            left: 'Left',
            center: 'Center',
            centered: 'Centered',
            right: 'Right',
          },
        },
      }}
    >
      {({ fullscreen, alignContent, ...values }) => (
        <Dialog
          {...values}
          fullscreen={
            fullscreen === ''
              ? undefined
              : fullscreen === 'auto'
                ? fullscreen
                : fullscreen === 'always'
          }
          alignContent={alignContent || undefined}
          triggerProps={{ text: 'Open dialog' }}
        >
          <P>Some additional information goes here.</P>
        </Dialog>
      )}
    </ComponentPreview>
  )
}
