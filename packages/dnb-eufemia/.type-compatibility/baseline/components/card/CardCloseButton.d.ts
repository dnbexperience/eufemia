import type { ButtonProps } from '../button/Button';
export type CardCloseButtonProps = Omit<ButtonProps, 'href' | 'type'>;
/** Optional Card child. The application controls dismissal and focus. */
declare function CardCloseButton(props: CardCloseButtonProps): import("react").JSX.Element;
export default CardCloseButton;
