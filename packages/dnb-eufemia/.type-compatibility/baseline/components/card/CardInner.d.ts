import type { HTMLProps, ReactNode } from 'react';
import type { SectionProps } from '../section/Section';
import type { FlexContainerProps } from '../flex/Container';
import type { FlexItemProps } from '../flex/Item';
import type { SpaceProps } from '../Space';
export type CardProps = {
    /**
     * Define a title that appears on top of the Card.
     */
    title?: ReactNode;
    /**
     * Define if the card should behave responsive. Defaults to `true`.
     */
    responsive?: boolean;
    /**
     * Define if the Card should get the same background color as the outline border.
     */
    filled?: boolean;
    /**
     * Define the type of element. Defaults to `section`.
     */
    element?: SpaceProps['element'];
    /**
     * Direction of sub components. Can be: `horizontal` or `vertical`. Defaults to `vertical`.
     */
    direction?: FlexContainerProps['direction'];
    /**
     * Align the Card itself when it is a flex item in an outer container (CSS `align-self`). Defaults to `stretch`.
     */
    alignSelf?: FlexItemProps['alignSelf'];
    /**
     * How much space between the sub components. Use `false` for no space. Defaults to `false`, or `medium` when `stack` is set.
     */
    gap?: FlexContainerProps['gap'];
} & Omit<FlexContainerProps, 'direction' | 'alignSelf' | 'gap'> & Pick<SectionProps, 'outset' | 'outline' | 'outlineWidth' | 'dropShadow' | 'backgroundColor'> & Omit<FlexItemProps, 'alignSelf'> & {
    stack?: boolean;
} & Omit<SpaceProps, 'element'> & Omit<HTMLProps<HTMLElement>, 'ref' | 'wrap' | 'title' | 'span'>;
declare function Card(props: CardProps): import("react").JSX.Element;
export default Card;
