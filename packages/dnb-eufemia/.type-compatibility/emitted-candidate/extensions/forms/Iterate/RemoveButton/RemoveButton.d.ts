import type { ButtonProps } from '../../../../components/Button';
import type { DataValueReadWriteComponentProps } from '../../types';
export type IterateRemoveButtonProps = ButtonProps & DataValueReadWriteComponentProps<unknown[]> & {
    showConfirmDialog?: boolean;
};
declare function RemoveButton(props: IterateRemoveButtonProps): import("react").JSX.Element;
export default RemoveButton;
