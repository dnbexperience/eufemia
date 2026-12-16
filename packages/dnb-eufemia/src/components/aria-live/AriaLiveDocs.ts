import type { PropertiesTableProps } from '../../shared/types'

export const AriaLiveProperties: PropertiesTableProps = {
  element: {
    doc: 'Define the type of element used for the live region wrapper. Defaults to `section`.',
    type: ['string', 'React.Element'],
    status: 'optional',
  },
  variant: {
    doc: 'Can be `text` for text messages or `content` for whole application content. Defaults to `text`.',
    type: ['"text"', '"content"'],
    status: 'optional',
  },
  priority: {
    doc: 'Priority of the announcement. Can be `low` or `high`. Defaults to `low`.',
    type: ['"low"', '"high"'],
    status: 'optional',
  },
  delay: {
    doc: 'Delay in milliseconds before the announcement is made. Defaults to `1000` for the `text` variant and `-1` (announced as content changes, without a delay) for the `content` variant.',
    type: 'number',
    status: 'optional',
  },
  disabled: {
    doc: 'If `true`, the announcement will not be made. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  atomic: {
    doc: 'If `true`, assistive technologies will present the entire region as a whole. If `false`, only additions will be announced. Defaults to `true` for the `text` variant and `false` for the `content` variant.',
    type: 'boolean',
    status: 'optional',
  },
  politeness: {
    doc: 'The politeness level of the announcement. Can be `off`, `polite`, or `assertive`.',
    type: 'string',
    status: 'optional',
  },
  relevant: {
    doc: 'A space-separated list of the types of changes that should be announced. Can be `additions`, `removals`, `text`, or `all`.',
    type: 'string',
    status: 'optional',
  },
  showAnnouncement: {
    doc: 'Whether to show the children or not. Defaults to `false` for the `text` variant and `true` for the `content` variant.',
    type: 'boolean',
    status: 'optional',
  },
  children: {
    doc: 'The content that will be announced to the user.',
    type: 'React.ReactNode',
    status: 'required',
  },
}
