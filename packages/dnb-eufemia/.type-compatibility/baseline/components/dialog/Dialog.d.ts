import DialogBody from './parts/DialogBody';
import DialogHeader from './parts/DialogHeader';
import DialogNavigation from './parts/DialogNavigation';
import type { DialogAllProps } from './types';
export type * from './types';
declare function Dialog(localProps: DialogAllProps): import("react").JSX.Element;
declare namespace Dialog {
    var Body: typeof DialogBody;
    var Header: typeof DialogHeader;
    var Navigation: typeof DialogNavigation;
    var Action: ({ declineText, confirmText, hideDecline, hideConfirm, status, onConfirm, onDecline, className, children, ...props }: import("./parts/DialogAction").DialogActionAllProps) => import("react").JSX.Element;
}
export default Dialog;
