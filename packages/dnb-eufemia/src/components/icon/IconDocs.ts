import type { PropertiesTableProps } from '../../shared/types'

export const IconProperties: PropertiesTableProps = {
  icon: {
    doc: 'A React SVG component or an icon name. Names load from the asset CDN. Set `iconBaseUrl` on [Provider](/web/styling-and-themes/configuration/provider) to use self-hosted SVGs. IconPrimary uses bundled primary icons before falling back to the CDN.',
    type: ['React.ReactNode', 'string'],
    status: 'optional',
  },
  children: {
    doc: 'The icon to render, as an alternative to `icon`. When both are set, `icon` is used.',
    type: ['React.ReactNode', 'string'],
    status: 'optional',
  },
  title: {
    doc: 'Use a title to provide extra information about the icon used.',
    type: 'string',
    status: 'optional',
  },
  border: {
    doc: 'Use `true` to display a rounded border with an inherited color. Keep in mind that the icon will have a larger total width and height of `+0.5em`.',
    type: 'boolean',
    status: 'optional',
  },
  fill: {
    doc: 'If set to `true`, the icon paths will be filled with `currentColor`.',
    type: 'boolean',
    status: 'optional',
  },
  alt: {
    doc: 'The accessible name of the icon. Without it, the icon is decorative and hidden from assistive technology.',
    type: 'string',
    status: 'optional',
  },
  size: {
    doc: 'The dimension of the icon. This will be the `viewBox` and represent `width` and `height`. Defaults to `16`. You can use `small`, `medium`, `large` or `auto`. Auto will enable that the icon size gets inherited by the parent HTML element if it provides a `font-size`.',
    type: [
      '"default"',
      '"small"',
      '"medium"',
      '"large"',
      '"x-large"',
      '"xx-large"',
      '"basis"',
      '"auto"',
      'number',
    ],
    status: 'optional',
  },
  width: {
    doc: 'Sets the `width` of the SVG element in pixels. Overrides the width given by `size`.',
    type: ['number', 'string'],
    status: 'optional',
  },
  height: {
    doc: 'Sets the `height` of the SVG element in pixels. Overrides the height given by `size`.',
    type: ['number', 'string'],
    status: 'optional',
  },
  color: {
    doc: 'The color can be any valid color property, such as Hex, RGB or preferable – any CSS variable from the [colors table](/web/styling-and-themes/legacy-colors), e.g. `var(--color-ocean-green)`. Defaults to no color, which means `--color-black-80`.',
    type: 'Various',
    status: 'optional',
  },
  inheritColor: {
    doc: 'Defaults to `true`. Set to `false` if you do not want to inherit the color by `currentColor`.',
    type: 'boolean',
    status: 'optional',
  },
  modifier: {
    doc: 'Modifier class to define. Will result in: `dnb-icon--${modifier}`.',
    type: 'string',
    status: 'optional',
  },
  animate: {
    doc: 'Plays motion provided by an explicitly imported animated icon. Use `true` or `once` to play once, or `loop` to repeat the animation.',
    type: ['boolean', '"once"', '"loop"'],
    status: 'optional',
  },
  animateWhen: {
    doc: 'Plays an animated icon when the icon itself, or an interactive parent such as a button or link, is hovered. Use `hover-or-focus` to also play it when the parent receives keyboard focus.',
    type: ['"hover"', '"hover-or-focus"'],
    status: 'optional',
  },
  animationKey: {
    doc: 'Change this value to replay an animated icon while `animate` remains enabled.',
    type: ['string', 'number'],
    status: 'optional',
  },
  transitionState: {
    doc: 'Activates a named `Icon.transition()` state on the icon element.',
    type: 'string',
    status: 'optional',
  },
  skeleton: {
    doc: 'If set to `true`, an overlaying skeleton with animation will be shown.',
    type: 'boolean',
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}
