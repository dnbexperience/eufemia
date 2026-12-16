import type { PropertiesTableProps } from '../shared/types'

export const ThemeProperties: PropertiesTableProps = {
  brand: {
    doc: 'The branding theme. Can be `ui` (universal identity), `eiendom`, `sbanken` or `carnegie`.',
    type: ['"ui"', '"eiendom"', '"sbanken"', '"carnegie"'],
    status: 'optional',
  },
  name: {
    doc: 'Deprecated. Use `brand` instead.',
    type: ['"ui"', '"eiendom"', '"sbanken"', '"carnegie"'],
    status: 'deprecated',
  },
  density: {
    doc: 'Defines the component density (WIP).',
    type: '"basis"',
    status: 'optional',
  },
  size: {
    doc: 'Deprecated. Use `density` instead.',
    type: '"basis"',
    status: 'deprecated',
  },
  variant: {
    doc: '(WIP).',
    type: 'string',
    status: 'optional',
  },
  contrastMode: {
    doc: 'When a component supports a contrast style, it will be used instead for the dedicated area.',
    type: 'boolean',
    status: 'optional',
  },
  colorScheme: {
    doc: 'Controls the color scheme. Use `auto` to follow system preference and switch automatically between light and dark, `light` for light mode or `dark` for dark mode. When not set, the color scheme of a parent Theme is used.',
    type: ['"auto"', '"light"', '"dark"'],
    status: 'optional',
  },
  surface: {
    doc: "Adjusts component appearance based on background. Use `dark` when content is placed on a dark surface, `light` for light, or `initial` to reset to the component's default behavior, ignoring any parent surface context. Defaults to `undefined`.",
    type: ['"dark"', '"light"', '"initial"'],
    status: 'optional',
  },
  typography: {
    doc: "Selects the brand's native app or web font size for body text and control labels in this Theme and its Eufemia React portals. Inherits from the parent Theme. Use web to override a native parent. Line heights and control dimensions stay the same.",
    type: ['"native"', '"web"'],
    status: 'optional',
  },
  element: {
    doc: 'Define the type of element that wraps the content and gets the theme classes. Use `false` to render no wrapper element. Defaults to `div`.',
    type: ['string', 'React.Element', 'false'],
    status: 'optional',
  },
}
