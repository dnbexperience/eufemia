import DialogBody from '../../../baseline/components/dialog/parts/DialogBody';
import DialogHeader from '../../../baseline/components/dialog/parts/DialogHeader';
import DialogNavigation from '../../../baseline/components/dialog/parts/DialogNavigation';
import type { DialogAllProps } from '../../../baseline/components/dialog/types';
import DialogAction from '../../../baseline/components/dialog/parts/DialogAction';
export type * from '../../../baseline/components/dialog/types';
declare function Dialog(localProps: DialogAllProps): import("react").JSX.Element;
declare namespace Dialog {
    export { DialogBody as Body };
    export { DialogHeader as Header };
    export { DialogNavigation as Navigation };
    export { DialogAction as Action };
}
export default Dialog;
