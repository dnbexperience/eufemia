import { P, PortalRoot } from '@dnb/eufemia/src'
import { PortalRootProperties } from '@dnb/eufemia/src/components/portal-root/PortalRootDocs'
import DemoPreview from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <DemoPreview
      component="PortalRoot"
      components={{ PortalRoot, P }}
      initialValues={{
        children: 'This content is rendered inside the target container.',
      }}
      properties={PortalRootProperties}
      controls={{ children: { label: 'Portal content' } }}
    >
      <div>
        <div id="component-preview-portal" role="presentation" />
        <PortalRoot id="component-preview-portal" />
        <P top="small">This paragraph stays at its original position.</P>
      </div>
    </DemoPreview>
  )
}
