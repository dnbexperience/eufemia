import type { PropertiesTableProps } from '../../shared/types'

export const SkeletonProperties: PropertiesTableProps = {
  show: {
    doc: 'Use `true` to enable/show the skeleton for the component used inside. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  skeleton: {
    doc: 'Used instead of `show` when `show` is not set. Inherited from the `skeleton` property of the Provider.',
    type: 'boolean',
    status: 'optional',
  },
  figure: {
    doc: 'Define a figure to use, like `article`. The wrapped content will be hidden while the skeleton figure is shown.',
    type: ['string', 'React.Element', 'function'],
    status: 'optional',
  },
  noAnimation: {
    doc: 'Use `true` to disable the animation.',
    type: 'boolean',
    status: 'optional',
  },
  ariaBusy: {
    doc: 'Is used for screen reader text translation, defined in the translation files. You can set a custom text if needed.',
    type: 'string',
    status: 'optional',
  },
  ariaReady: {
    doc: 'Is used for screen reader text translation, defined in the translation files. You can set a custom text if needed.',
    type: 'string',
    status: 'optional',
  },
  element: {
    doc: 'Set any HTML element type you have to use. A couple of aria attributes will be set on this element while active. Defaults to `div`.',
    type: ['string', 'React.Element'],
    status: 'optional',
  },
  children: {
    doc: 'The content to wrap. Nested Eufemia components show their skeleton while `show` is `true`. When `figure` is set, the content is hidden while the skeleton figure is shown.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}
