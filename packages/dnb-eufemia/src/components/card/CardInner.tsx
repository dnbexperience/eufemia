import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import { Children, isValidElement, useContext } from 'react'
import type { ComponentMarkers } from '../../shared/helpers/withComponentMarkers'
import type { HTMLProps, ReactNode } from 'react'
import { clsx } from 'clsx'
import Flex from '../flex/Flex'
import type { SectionProps } from '../section/Section'
import { SectionParams } from '../section/Section'
import { combineLabelledBy } from '../../shared/component-helper'
import CardContext from './CardContext'
import Space from '../Space'
import useId from '../../shared/helpers/useId'

import type { FlexContainerProps } from '../flex/Container'
import type { FlexItemProps } from '../flex/Item'
import type { SpaceTypeMedia } from '../../shared/types'
import type { SpaceProps } from '../Space'

export type CardProps = {
  /**
   * Define a title that appears on top of the Card.
   */
  title?: ReactNode

  /**
   * Define if the card should behave responsive. Defaults to `true`, or `false` when nested inside another Card.
   */
  responsive?: boolean

  /**
   * Define if the Card should get the same background color as the outline border.
   */
  filled?: boolean

  /**
   * Define the type of element. Defaults to `section`.
   */
  element?: SpaceProps['element']

  /**
   * Direction of sub components. Can be: `horizontal` or `vertical`. Defaults to `vertical`.
   */
  direction?: FlexContainerProps['direction']

  /**
   * Align the Card itself when it is a flex item in an outer container (CSS `align-self`). Defaults to `stretch`.
   */
  alignSelf?: FlexItemProps['alignSelf']

  /**
   * How much space between the sub components. Use `false` for no space. Defaults to `false`, or `medium` when `stack` is set.
   */
  gap?: FlexContainerProps['gap']
} & Omit<FlexContainerProps, 'direction' | 'alignSelf' | 'gap'> &
  Pick<
    SectionProps,
    | 'outset'
    | 'outline'
    | 'outlineWidth'
    | 'dropShadow'
    | 'backgroundColor'
  > &
  Omit<FlexItemProps, 'alignSelf'> & {
    stack?: boolean
  } & Omit<SpaceProps, 'element'> &
  Omit<HTMLProps<HTMLElement>, 'ref' | 'wrap' | 'title' | 'span'>

function Card(props: CardProps) {
  const nestedContext = useContext(CardContext)

  const {
    className,
    stack,
    direction,
    gap,
    innerSpace,
    alignSelf = 'stretch',
    align,
    divider = 'space',
    rowGap,
    layoutEngine,
    responsive = !nestedContext?.isNested,
    filled,
    outset,
    outlineWidth = 'var(--card-outline-width)',
    dropShadow,
    title,
    element = 'section',
    children,
    ...rest
  } = props
  const content: ReactNode[] = []
  const closeControls: ReactNode[] = []
  Children.toArray(children).forEach((child) => {
    if (
      isValidElement(child) &&
      (child.type as ComponentMarkers)._cardControl === 'close'
    ) {
      closeControls.push(child)
    } else {
      content.push(child)
    }
  })

  const titleId = useId()
  const falseWhenSmall = { small: false, medium: true, large: true }
  const trueWhenSmall = { small: true, medium: false, large: false }
  const basisSpace = {
    top: 'small',
    right: 'small',
    bottom: 'small',
    left: 'small',
  }
  const smallSpace = responsive
    ? {
        ...basisSpace,
        right: 0,
        left: 0,
      }
    : basisSpace

  const params = SectionParams({
    className: clsx(
      'dnb-card',
      className,
      responsive && 'dnb-card--responsive',
      filled && 'dnb-card--filled',
      closeControls.length > 0 && 'dnb-card--closable',
      !innerSpace && innerSpace != null && 'dnb-card--no-inner-space'
    ),
    breakout: responsive ? trueWhenSmall : false,
    outset: nestedContext?.isNested
      ? false
      : outset === true
        ? falseWhenSmall
        : outset,
    roundedCorner: responsive ? falseWhenSmall : true,
    outline: 'var(--card-outline-color)',
    outlineWidth,
    dropShadow,
    backgroundColor: 'var(--card-background-color)',
    innerSpace:
      innerSpace ??
      ({
        small: smallSpace,
        medium: basisSpace,
        large: basisSpace,
      } as SpaceTypeMedia),
    ...(rest as SectionProps),
    'aria-labelledby': combineLabelledBy(rest, title && titleId),
  })

  return (
    <Flex.Item alignSelf={alignSelf} {...params} element={element}>
      <CardContext value={{ ...nestedContext, isNested: true }}>
        <Flex.Container
          layoutEngine={layoutEngine}
          direction={direction ?? 'vertical'}
          divider={divider}
          alignSelf={alignSelf}
          align={stack ? 'stretch' : align}
          wrap={!stack}
          gap={gap ?? (stack ? 'medium' : false)}
          rowGap={rowGap}
        >
          {title && (
            <Space id={titleId} className="dnb-card__title">
              {title}
            </Space>
          )}
          {content}
        </Flex.Container>
        {closeControls}
      </CardContext>
    </Flex.Item>
  )
}

withComponentMarkers(Card, {
  _supportsSpacingProps: true,
})

export default Card
