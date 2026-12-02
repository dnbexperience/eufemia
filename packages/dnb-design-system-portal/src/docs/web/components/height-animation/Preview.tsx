import { HeightAnimation, P } from '@dnb/eufemia/src'
import { HeightAnimationProperties } from '@dnb/eufemia/src/components/height-animation/HeightAnimationDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="HeightAnimation"
      components={{ HeightAnimation, P }}
      initialValues={{ open: true, animate: true, duration: 300 }}
      properties={HeightAnimationProperties}
      controls={{
        duration: {
          options: { '150': '150 ms', '300': '300 ms', '600': '600 ms' },
        },
      }}
    >
      <HeightAnimation>
        <P>Content that expands and collapses.</P>
      </HeightAnimation>
    </DemoPreview>
  )
}
