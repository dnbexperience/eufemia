import { Skeleton, Heading, P, Button } from '@dnb/eufemia/src'
import { SkeletonProperties } from '@dnb/eufemia/src/components/skeleton/SkeletonDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="Skeleton"
      components={{ Skeleton, Heading, P, Button }}
      initialValues={{ show: true, noAnimation: false }}
      properties={SkeletonProperties}
    >
      <Skeleton>
        <Heading size="medium">Account details</Heading>
        <P>Some additional information about this account.</P>
        <Button text="View details" />
      </Skeleton>
    </DemoPreview>
  )
}
