import type { StackProps } from '../flex/Stack';
export type CardOverlayProps = Omit<StackProps, 'gap' | 'layoutEngine'> & {
    /**
     * How much space between child items. Use `false` for no spacing. In vertical direction, `rowGap` is used instead when both are set. Defaults to `small`.
     */
    gap?: StackProps['gap'];
    /**
     * Select the internal Flex layout engine. Defaults to `css`.
     */
    layoutEngine?: StackProps['layoutEngine'];
    /** Add a transparent-to-dark gradient behind the content. Defaults to true. */
    gradient?: boolean;
    /** Add progressive backdrop blur behind the content. Defaults to true. */
    blur?: boolean;
};
declare function CardOverlay({ className, gradient, blur, children, ...rest }: CardOverlayProps): import("react").JSX.Element;
export default CardOverlay;
