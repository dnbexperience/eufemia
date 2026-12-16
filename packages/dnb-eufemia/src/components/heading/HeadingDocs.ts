import type { PropertiesTableProps } from '../../shared/types'
import { TypographyProperties } from '../../elements/typography/TypographyDocs'

export const HeadingProperties: PropertiesTableProps = {
  family: TypographyProperties.family,
  text: {
    doc: 'A heading, can be text or `React.ReactNode`.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  children: {
    doc: 'A heading, can be text or `React.ReactNode`.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  id: {
    doc: 'The `id` of the heading element.',
    type: 'string',
    status: 'optional',
  },
  size: {
    doc: 'Define the typography [font-size](/web/layout-and-typography/typography/font-size) by a size _type_, e.g. `x-large`. Defaults to the predefined heading sizes.',
    type: [
      '"xx-large"',
      '"x-large"',
      '"large"',
      '"medium"',
      '"basis"',
      '"small"',
      '"x-small"',
    ],
    status: 'optional',
  },
  level: {
    doc: 'Overwrite the automated level handling to use a specific value to ensure correct level hierarchy. Accepts `1` to `6` as a string or number.',
    type: ['"1"', '"2"', '"3"', '"4"', '"5"', '"6"', 'number'],
    status: 'optional',
  },
  increase: {
    doc: 'If set to `true`, the heading level will be incremented by 1.',
    type: 'boolean',
    status: 'optional',
  },
  decrease: {
    doc: 'If set to `true`, the heading level will be decremented by 1.',
    type: 'boolean',
    status: 'optional',
  },
  up: {
    doc: 'Same as `increase`.',
    type: 'boolean',
    status: 'optional',
  },
  down: {
    doc: 'Same as `decrease`.',
    type: 'boolean',
    status: 'optional',
  },
  inherit: {
    doc: 'If set to `true`, the heading last used level will be inherited. Also from inside a level context.',
    type: 'boolean',
    status: 'optional',
  },
  reset: {
    doc: 'If set to `true`, the heading level will be reset to 2. You can give it a custom level if you need to, e.g. `reset(1)`.',
    type: ['boolean', 'number'],
    status: 'optional',
  },
  skipCorrection: {
    doc: 'If set to `true`, the heading will not be corrected and warnings will not be shown. Warnings do not show up in **production builds** else either.',
    type: 'boolean',
    status: 'optional',
  },
  proseMaxWidth: {
    doc: 'Sets the maximum width based on character count. This will limit the text width to approximately the specified number of characters. Use `true` for a default value of 60ch.',
    type: ['number', 'boolean'],
    status: 'optional',
  },
  debug: {
    doc: 'If set to `true`, the content will have a prefix, showing the heading level.',
    type: ['boolean', 'function'],
    status: 'optional',
  },
  debugCounter: {
    doc: 'If set to `true`, the content will have both a prefix and a JSON log attached to both headings and level contexts.',
    type: ['boolean', 'function'],
    status: 'optional',
  },
  group: {
    doc: 'A name for the heading level counter, shown in the `debugCounter` output.',
    type: 'string',
    status: 'optional',
  },
  element: {
    doc: 'Define what HTML element should be used. If you use, e.g. a `span`, then `role="heading"` and `aria-level` gets set. Defaults to semantic heading element.',
    type: ['string', 'React.Element'],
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
