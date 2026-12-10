import DialogBody from './parts/DialogBody';
import DialogHeader from './parts/DialogHeader';
import DialogNavigation from './parts/DialogNavigation';
import type { DialogAllProps } from './types';
import DialogAction from './parts/DialogAction';
export type * from './types';
declare function Dialog(localProps: DialogAllProps): import("react").JSX.Element;
declare namespace Dialog {
    export { DialogBody as Body };
    export { DialogHeader as Header };
    export { DialogNavigation as Navigation };
    export { DialogAction as Action };
}
export default Dialog;
