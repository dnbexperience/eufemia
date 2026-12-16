import type { PropertiesTableProps } from '../../shared/types'

export const HeightAnimationProperties: PropertiesTableProps = {
  open: {
    doc: 'Set to `true` on second re-render when the view should animate from 0px to auto. Defaults to `true`.',
    type: 'boolean',
    status: 'optional',
  },
  animate: {
    doc: 'Set to `false` to omit the animation. Defaults to `true`.',
    type: 'boolean',
    status: 'optional',
  },
  keepInDOM: {
    doc: 'Set to `true` to ensure the nested children content will be kept in the DOM. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  openOnFind: {
    doc: 'Set to `true` to keep closed content available to the browser find-in-page feature with `hidden="until-found"`. This implies `keepInDOM`. Unsupported browsers fall back to regular `keepInDOM` hiding. Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  untilFound: {
    doc: 'Deprecated. Use `openOnFind` instead.',
    type: 'boolean',
    status: 'deprecated',
  },
  compensateForGap: {
    doc: 'To compensate for CSS gap between the rows, so animation does not jump during the animation. Provide a CSS unit or `auto`. Defaults to `null`.',
    type: 'string',
    status: 'optional',
  },
  showOverflow: {
    doc: 'Set to `true` to omit the usage of "overflow: hidden;". Defaults to `false`.',
    type: 'boolean',
    status: 'optional',
  },
  duration: {
    doc: 'Custom duration of the animation in milliseconds. Defaults to `400`.',
    type: 'number',
    status: 'optional',
  },
  delay: {
    doc: 'Custom delay of the animation in milliseconds. Defaults to `0`.',
    type: 'number',
    status: 'optional',
  },
  element: {
    doc: 'Custom HTML element for the component. Defaults to `div` HTML Element.',
    type: ['string', 'React.ElementType'],
    status: 'optional',
  },
  ref: {
    doc: 'Send along a custom `React.Ref`.',
    type: 'React.RefObject',
    status: 'optional',
  },
  children: {
    doc: 'The content to animate. When the content changes while open, the height animates to the new content height.',
    type: 'React.ReactNode',
    status: 'optional',
  },
  '[Space](/web/layout-and-typography/layout/space/properties)': {
    doc: 'Spacing properties like `top` or `bottom` are supported.',
    type: ['string', 'object'],
    status: 'optional',
  },
}

export const HeightAnimationEvents: PropertiesTableProps = {
  onBeforeMatch: {
    doc: 'Is called after matching content inside a closed animation is opened using `openOnFind`. Use it to synchronize external open state and controls.',
    type: 'function',
    status: 'optional',
  },
  onOpen: {
    doc: 'Is called when fully opened or closed. Returns `true` or `false` depending on the state.',
    type: 'function',
    status: 'optional',
  },
  onAnimationStart: {
    doc: 'Is called when animation has started. The first parameter is a string. Depending on the state, the value can be `opening`, `closing` or `adjusting`.',
    type: 'function',
    status: 'optional',
  },
  onAnimationEnd: {
    doc: 'Is called when animation is done and the full height is reached. The first parameter is a string. Depending on the state, the value can be `opened`, `closed` or `adjusted`.',
    type: 'function',
    status: 'optional',
  },
  onInit: {
    doc: 'Is called once before mounting the component (useLayoutEffect). Returns the instance of the internal animation class.',
    type: 'function',
    status: 'optional',
  },
}
