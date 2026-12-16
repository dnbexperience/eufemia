import type { ReactNode } from 'react'
import Provider from '../../../../shared/Provider'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'

export type FormAppearanceProps = {
  /**
   * The size of the nested form fields. Can be `medium` or `large`. When not set, the fields use their default size.
   */
  size?: 'medium' | 'large'
  /**
   * The nested form fields and content the `size` applies to.
   */
  children: ReactNode
}

function FormAppearance({ children, size, ...rest }: FormAppearanceProps) {
  return (
    <Provider
      Input={{ size }}
      Textarea={{ size }}
      DatePicker={{ size }}
      Autocomplete={{ size }}
      Dropdown={{ size }}
      {...rest}
    >
      {children}
    </Provider>
  )
}

withComponentMarkers(FormAppearance, {
  _supportsSpacingProps: 'passthrough',
})

export default FormAppearance
