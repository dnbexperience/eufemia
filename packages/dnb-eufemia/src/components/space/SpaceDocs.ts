import type { PropertiesTableProps } from '../../shared/types'

export const SpaceGlobalProperties: PropertiesTableProps = {
  space: {
    doc: 'Has to be an object with either: `top`, `right`, `bottom`, `left`, `inline`, or `block`. Also supports media query breakpoints like `{small: "medium", medium: "large", large: "x-large"}` and shorthand directions `inline`/`block`. Use spacing values like: `small`, `1rem`, `1` or `16px`.',
    type: ['object'],
    status: 'optional',
  },
  top: {
    doc: 'Use spacing values like: `small`, `1rem`, `1` or `16px`. Will use `margin-top`.',
    type: ['string', 'number', 'boolean'],
    status: 'optional',
  },
  right: {
    doc: 'Use spacing values like: `small`, `1rem`, `1` or `16px`. Will use `margin-right`.',
    type: ['string', 'number', 'boolean'],
    status: 'optional',
  },
  bottom: {
    doc: 'Use spacing values like: `small`, `1rem`, `1` or `16px`. Will use `margin-bottom`.',
    type: ['string', 'number', 'boolean'],
    status: 'optional',
  },
  left: {
    doc: 'Use spacing values like: `small`, `1rem`, `1` or `16px`. Will use `margin-left`.',
    type: ['string', 'number', 'boolean'],
    status: 'optional',
  },
  innerSpace: {
    doc: 'Will add a padding around the content. Only supported by components that render a Space element, such as [Flex.Container](/web/layout-and-typography/layout/flex/container). Also supports media query breakpoints like `{small: { top: "medium" }}`.',
    type: ['object', 'string', 'number', 'boolean'],
    status: 'optional',
  },
}

export const SpaceProperties: PropertiesTableProps = {
  element: {
    doc: 'Defines the HTML element used. Defaults to `div`.',
    type: ['string', 'React.Element'],
    status: 'optional',
  },
  stretch: {
    doc: 'If set to `true`, then the space element will be 100% in `width`.',
    type: 'boolean',
    status: 'optional',
  },
  inline: {
    doc: 'If set to `true`, then `display: inline-block;` is used, so the HTML elements get aligned horizontally. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  innerSpace: {
    doc: "Will add a padding around the content. Also supports media query breakpoints like `{small: { top: 'medium' }}` and shorthand directions `inline`/`block`.",
    type: ['object', 'string', 'number', 'boolean'],
    status: 'optional',
  },
  noCollapse: {
    doc: "If set to `true`, then a wrapper with `display: flow-root;` is used. This way you avoid **Margin Collapsing**. Defaults to `false`. _Note:_ You can't use `inline={true}` in combination.",
    type: 'boolean',
    status: 'optional',
  },
  skeleton: {
    doc: 'If set to `true`, a loading skeleton will be shown. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  ref: {
    doc: 'Ref forwarded to the rendered element.',
    type: 'React.Ref<HTMLElement>',
    status: 'optional',
  },
}

export const SpaceResponsiveContextProperties: PropertiesTableProps = {
  density: {
    doc: 'Forces a specific spacing density for descendants. Overrides `breakOn` when set. Use `false` to disable.',
    type: ['"compact"', '"basis"', 'false'],
    status: 'optional',
  },
  breakOn: {
    doc: 'Sets the breakpoint at which density switches from `compact` to `basis`. Default: `small`.',
    type: ['"small"', '"medium"'],
    status: 'optional',
  },
  off: {
    doc: 'When `true`, disables responsive spacing for descendants, overriding a parent `Space.ResponsiveContext`. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
}
