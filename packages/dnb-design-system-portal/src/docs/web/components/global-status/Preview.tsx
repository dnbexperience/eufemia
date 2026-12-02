import { GlobalStatus } from '@dnb/eufemia/src'
import { GlobalStatusProperties } from '@dnb/eufemia/src/components/global-status/GlobalStatusDocs'
import ComponentPreview from '../../../../shared/parts/ComponentPreview'
import { elementCode } from '../../../../shared/parts/DemoPreview'

export default function Preview() {
  return (
    <ComponentPreview
      component="GlobalStatus"
      code={(element) => elementCode(element, { GlobalStatus })}
      initialValues={{
        title: 'Some information needs attention',
        text: 'Review the highlighted details.',
        state: 'error' as const,
        show: true as boolean,
        hideCloseButton: false,
      }}
      properties={GlobalStatusProperties}
    >
      {(values, updateValues) => (
        <GlobalStatus
          {...values}
          id="preview-global-status"
          autoScroll={false}
          omitSetFocus
          onHide={() => updateValues({ show: false })}
        />
      )}
    </ComponentPreview>
  )
}
