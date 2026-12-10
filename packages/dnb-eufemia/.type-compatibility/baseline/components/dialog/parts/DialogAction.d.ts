import type { HTMLAttributes, MouseEvent, ReactElement, ReactNode } from 'react';
import type { SpacingProps } from '../../../shared/types';
type ExtendedMouseEvent = {
    event: MouseEvent<HTMLElement>;
    close: () => void;
};
export type DialogActionProps = {
    /**
     * For dialog actions, give a custom text for the decline button.
     */
    declineText?: ReactNode;
    /**
     * For dialog actions, give a custom text for the confirm button.
     */
    confirmText?: ReactNode;
    /**
     * For variant confirmation, handle the confirm action click.
     */
    onConfirm?: (event: ExtendedMouseEvent) => void;
    /**
     * For variant confirmation, handle the decline action click.
     */
    onDecline?: (event: ExtendedMouseEvent) => void;
    /**
     * For variant confirmation, hide the default decline button and only show the confirm button.
     */
    hideDecline?: boolean;
    /**
     * For variant confirmation, hide the default confirm button and only show the decline button.
     */
    hideConfirm?: boolean;
    /**
     * Pass in custom confirm/decline buttons for action handling. Every child of type Button will be provided with a `close` function attribute.
     */
    children?: ReactElement | Array<ReactElement>;
    /**
     * Provide a status message that will be displayed below the action buttons.
     */
    status?: ReactNode;
};
export type DialogActionAllProps = DialogActionProps & SpacingProps & Omit<HTMLAttributes<HTMLElement>, 'children'>;
declare const DialogAction: ({ declineText, confirmText, hideDecline, hideConfirm, status, onConfirm, onDecline, className, children, ...props }: DialogActionAllProps) => import("react").JSX.Element;
export default DialogAction;
