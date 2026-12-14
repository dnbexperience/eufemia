import { AriaLive } from '@dnb/eufemia/src'
import { AriaLiveProperties } from '@dnb/eufemia/src/components/aria-live/AriaLiveDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  const message = 'This message can be announced by a screen reader.'

  return (
    <DemoPreview
      component="AriaLive"
      components={{ AriaLive }}
      initialValues={{
        children: message,
        priority: 'low',
        disabled: true,
        delay: 1000,
      }}
      properties={AriaLiveProperties}
      controls={{
        priority: { options: { low: 'Polite', high: 'Assertive' } },
        delay: {
          options: { '0': 'None', '500': '500 ms', '1000': '1 second' },
        },
      }}
    >
      <AriaLive showAnnouncement>{message}</AriaLive>
    </DemoPreview>
  )
}
