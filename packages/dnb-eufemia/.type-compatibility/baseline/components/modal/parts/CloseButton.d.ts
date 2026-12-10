import type { ButtonProps } from '../../button/Button';
export type CloseButtonProps = {
    /**
     * The title of the close button. Defaults to `Close` or `Lukk`.
     */
    closeTitle?: string;
} & Partial<ButtonProps>;
declare function CloseButton(props: CloseButtonProps): import("react").JSX.Element;
export default CloseButton;
