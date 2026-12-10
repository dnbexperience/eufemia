/**
 * HTML Element
 *
 */
import type { HTMLAttributes } from 'react';
import type { SpacingProps } from '../../shared/types';
import type { ElementProps } from '../Element';
import type { HeadingSize } from '../../components/heading/Heading';
import type { TypographyProps } from './Typography';
export type HSize = HeadingSize;
type HProps = Pick<TypographyProps, 'family'> & SpacingProps & HTMLAttributes<HTMLHeadingElement> & {
    /**
     * Defines the HTML element of `H`, like `h2`. `H1` to `H6` always use their own heading element. Defaults to `h1`.
     */
    element?: string;
    /**
     * Set to `use` to let the automated [Heading](/web/components/heading) levels continue from the level of this element. For example, `<H3 level="use" />` makes the next `Heading` use level 3.
     */
    level?: 'use';
    /**
     * Define the typography [font-size](/web/layout-and-typography/typography/font-size) by a size _type_, e.g. `x-large`. Use `auto` to use the size of the heading level. `H` defaults to `xx-large`, and `H1` to `H6` default to `auto`.
     */
    size?: HSize | 'auto';
    /**
     * Sets the maximum width based on character count. This will limit the text width to approximately the specified number of characters. Use `true` for a default value of 60ch.
     */
    proseMaxWidth?: number | boolean;
} & ElementProps;
export type SharedHProps = Omit<HProps, 'element'>;
declare const H: (props: HProps) => import("react").JSX.Element;
export default H;
