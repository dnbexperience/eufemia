import type { PropertiesTableProps } from '../../shared/types'
import { NumberFormatNumberProperties } from '../number-format/NumberFormatDocs'

export const pickNumberFormatProps = (
  source: PropertiesTableProps,
  keys: string[]
): PropertiesTableProps => {
  return Object.fromEntries(keys.map((key) => [key, source[key]]))
}

export const mainSizeProperty: PropertiesTableProps[string] = {
  doc: 'Typography size for the main content. When omitted, it falls back to `fontSize` if provided.',
  type: [
    '"x-small"',
    '"small"',
    '"basis"',
    '"medium"',
    '"large"',
    '"x-large"',
    '"xx-large"',
  ],
  defaultValue:
    'large (`basis` when nested inside `Stat.Trend` or `Stat.Info`, unless `fontSize`, `mainSize`, or `auxiliarySize` is set)',
  status: 'optional',
}

export const fontSizeProperty = {
  doc: 'Typography size fallback used for both main and auxiliary content. `mainSize` and `auxiliarySize` override this value. If omitted, default is `large` (`basis` when nested inside `Stat.Trend` or `Stat.Info`, unless any size prop is set).',
  type: [
    '"x-small"',
    '"small"',
    '"basis"',
    '"medium"',
    '"large"',
    '"x-large"',
    '"xx-large"',
  ],
  status: 'optional',
} satisfies PropertiesTableProps[string]

export const amountFontSizeProperty: PropertiesTableProps[string] = {
  ...fontSizeProperty,
  doc: 'Typography size fallback used for both main and auxiliary content. Use `inherit` to match the font size and line height of the parent element. To match its font weight as well, set `mainWeight="inherit"`. `mainSize` and `auxiliarySize` override the size. If omitted, the default is `large` (`basis` when nested inside `Stat.Trend` or `Stat.Info`, unless any size prop is set).',
  type: [...fontSizeProperty.type, '"inherit"'],
}

export const mainWeightProperty: PropertiesTableProps[string] = {
  doc: 'Typography weight for the amount and its sign. Use `inherit` to match the font weight of the parent element.',
  type: ['"light"', '"regular"', '"medium"', '"bold"', '"inherit"'],
  defaultValue: 'medium (`regular` inside `Stat.Info`)',
  status: 'optional',
}

export const auxiliaryWeightProperty: PropertiesTableProps[string] = {
  doc: 'Typography weight for secondary content like the currency symbol and affixes. If omitted, it inherits the font weight of the parent element. If both parts resolve to the same size and `mainWeight` is also omitted, it defaults to `medium`.',
  type: ['"light"', '"regular"', '"medium"', '"bold"'],
  status: 'optional',
}

export const auxiliarySizeProperty: PropertiesTableProps[string] = {
  doc: 'Typography size for secondary content like currency sign and affixes (`prefix` and `suffix`). When omitted, it falls back to `fontSize` if provided.',
  type: [
    '"x-small"',
    '"small"',
    '"basis"',
    '"medium"',
    '"large"',
    '"x-large"',
    '"xx-large"',
  ],
  defaultValue:
    'large (`basis` when nested inside `Stat.Trend` or `Stat.Info`, unless `fontSize`, `mainSize`, or `auxiliarySize` is set)',
  status: 'optional',
}

export const skeletonProperty: PropertiesTableProps[string] = {
  doc: 'Applies skeleton loading state.',
  type: ['boolean'],
  status: 'optional',
}

export const colorizeBySignProperty: PropertiesTableProps[string] = {
  doc: 'If `true`, text color follows sign tone (`+` green, `-` red).',
  type: ['boolean'],
  defaultValue: 'false',
  status: 'optional',
}

export const animateProperty: PropertiesTableProps[string] = {
  doc: 'Cascades digits from left to right on Stat.Number, Stat.Currency, and Stat.Percent, 25 ms apart with a 160 ms slide per digit. New leading digits enter immediately. The direction follows the value; the unit slides horizontally only when its position changes. Initial values, newly available data and locale changes appear immediately. Respects reduced motion and exposes the final accessible value immediately. Use for selected metrics, avoiding dense tables and frequent updates. Set `{ reserveWidth: "9ch" }` to reserve enough space for the largest expected amount. The digits follow the surrounding text alignment. See [Animated updates](/web/components/stat/#animated-updates).',
  type: ['boolean', '{ reserveWidth?: string }'],
  defaultValue: 'false',
  status: 'optional',
}

export const elementProperty: PropertiesTableProps[string] = {
  doc: 'Define the HTML element of the component. Defaults to `span`.',
  type: 'string',
  status: 'optional',
}

export const spacingProperties: PropertiesTableProps[string] = {
  doc: 'Spacing properties like `top` or `bottom` are supported.',
  type: ['string', 'object'],
  status: 'optional',
}

// Stat does not read the Provider `currency`, and has no `before` default for
// `currencyDisplay="code"`, so it does not reuse the NumberFormat texts.
export const currencyProperty: PropertiesTableProps[string] = {
  doc: 'Currency code (ISO 4217) or `true` to use `NOK`. Defaults to `true` when using `Stat.Currency`.',
  type: ['string', 'boolean'],
  status: 'optional',
}

export const currencyPositionProperty: PropertiesTableProps[string] = {
  doc: 'Use either `before` or `after` to change/define the position of the currency. Defaults to `auto` (Browser API defaults, but with an exception: if the locale ends with `no`, `nb` or `nn`, such as `nb-NO`, use after as the default position). When `currencyPosition` is not set, and `signDisplay` is `always` or `suffix` starts with `/`, the currency is placed after the amount.',
  type: 'string',
  status: 'optional',
}

export const decimalsProperty: PropertiesTableProps[string] = {
  doc: 'Set a number to define the number of decimals. Like `decimals={0}` will ensure that decimals are simply not shown. Defaults to `0`.',
  type: 'number',
  status: 'optional',
}

export const SharedValueProperties: PropertiesTableProps = {
  ...pickNumberFormatProps(NumberFormatNumberProperties, [
    'value',
    'decimals',
    'rounding',
    'signDisplay',
    'compact',
    'prefix',
    'suffix',
    'locale',
    'srLabel',
    'skeleton',
    'options',
  ]),
  decimals: decimalsProperty,
  fontSize: amountFontSizeProperty,
  mainSize: mainSizeProperty,
  mainWeight: mainWeightProperty,
  auxiliaryWeight: auxiliaryWeightProperty,
  auxiliarySize: auxiliarySizeProperty,
  colorizeBySign: colorizeBySignProperty,
  animate: animateProperty,
  element: elementProperty,
  '[Space](/web/layout-and-typography/layout/space/properties)':
    spacingProperties,
}
