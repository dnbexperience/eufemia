import type { PropertiesTableProps } from '../../../../shared/types'
import {
  ProviderEvents,
  ProviderProperties,
} from '../../DataContext/Provider/ProviderDocs'

export const HandlerProperties: PropertiesTableProps = {
  ...ProviderProperties,
  disabled: {
    doc: 'Will disable all nested form fields.',
    type: 'boolean',
    status: 'optional',
  },
  required: {
    doc: 'Will make all nested form fields required.',
    type: 'boolean',
    status: 'optional',
  },
  autoComplete: {
    doc: 'Will set `autoComplete="on"` on all nested [Field.String](/web/forms/base-fields/String/)-fields.',
    type: 'boolean',
    status: 'optional',
  },
  decoupleForm: {
    doc: 'Will not render the form element, so you can place it yourself with `Form.Element`. Read more about [decoupling the form element](/web/forms/Form/Handler/#decoupling-the-form-element).',
    type: 'boolean',
    status: 'optional',
  },
  preventDefaultOnSubmit: {
    doc: "Set to `false` to allow the browser's native form submission, such as a native `POST` to the given `action` URL.",
    type: 'boolean',
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
  '[DataContext.Provider](/web/forms/DataContext/Provider/properties)': {
    doc: 'Provider properties such as `data`.',
    type: 'Various',
    status: 'optional',
  },
  '[Form Attributes](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/form#attributes)':
    {
      doc: 'All supported form element attributes.',
      type: 'string',
      status: 'optional',
    },
}

export const HandlerEvents: PropertiesTableProps = {
  ...ProviderEvents,
  '[DataContext.Provider](/web/forms/DataContext/Provider/properties#events)':
    {
      doc: 'Events such as `onSubmit`.',
      type: 'function',
      status: 'optional',
    },
}
