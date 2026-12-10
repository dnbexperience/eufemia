import type { CardProps } from './CardInner';
import type { CardActionProps } from './CardAction';
import CardCloseButton from './CardCloseButton';
import CardMediaButton from './CardMediaButton';
import CardOverlay from './CardOverlay';
type CardInfoDefaultProps = {
    /**
     * Define if the card should behave responsive. Defaults to `false`.
     */
    responsive?: boolean;
    /**
     * Define if the Card should have drop shadow. Uses Section `dropShadow`. Defaults to `true`.
     */
    dropShadow?: CardProps['dropShadow'];
    /**
     * True to stack the sub components with space between. Defaults to `true`.
     */
    stack?: boolean;
    /**
     * How much space between the sub components. Use `false` for no space. Defaults to `small`.
     */
    gap?: CardProps['gap'];
    /**
     * The space inside the card. Defaults to `small` on small screens and `medium` on larger screens.
     */
    innerSpace?: CardProps['innerSpace'];
};
export type CardInfoProps = ((Omit<CardProps, 'onClick' | keyof CardInfoDefaultProps> & {
    onClick?: never;
    href?: never;
    to?: never;
}) | Omit<CardActionProps, keyof CardInfoDefaultProps>) & CardInfoDefaultProps;
declare function CardInfo(props: CardInfoProps): import("react").JSX.Element;
declare const _default: typeof CardInfo & {
    CloseButton: typeof CardCloseButton;
    MediaButton: typeof CardMediaButton;
    Overlay: typeof CardOverlay;
};
export default _default;
