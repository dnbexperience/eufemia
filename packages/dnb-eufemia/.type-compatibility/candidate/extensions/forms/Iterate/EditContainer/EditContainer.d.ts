import type { ReactNode } from 'react';
import type { FlexContainerAllProps as FlexContainerProps } from '../../../../../baseline/components/flex/Container';
import type { ArrayItemAreaProps } from '../../../../../baseline/extensions/forms/Iterate/Array/ArrayItemArea';
import DoneButton from '../../../../../baseline/extensions/forms/Iterate/EditContainer/DoneButton';
import CancelButton from '../../../../../baseline/extensions/forms/Iterate/EditContainer/CancelButton';
export type IterateEditContainerProps = {
    /**
     * The title of the container.
     */
    title?: ReactNode;
    /**
     * The title for a new item.
     */
    titleWhenNew?: ReactNode;
    /**
     * If the container should be open or not. This is taken care of internally by default.
     */
    open?: boolean;
    /**
     * An alternative toolbar to be shown in the container.
     */
    toolbar?: ReactNode;
    /**
     * Use variants to render the toolbar differently. Currently there are the `minimumOneItem` and `custom` variants. See the info section for more info.
     */
    toolbarVariant?: ArrayItemAreaProps['toolbarVariant'];
};
export type IterateEditContainerAllProps = IterateEditContainerProps & Omit<FlexContainerProps, 'onAnimationEnd'> & ArrayItemAreaProps;
declare function EditContainer(props: IterateEditContainerAllProps): import("react").JSX.Element;
export default EditContainer;
declare namespace EditContainer {
    export { DoneButton };
    export { CancelButton };
}
export declare function EditContainerWithoutToolbar(props: IterateEditContainerProps & Omit<FlexContainerProps, 'onAnimationEnd'> & {
    toolbar?: ReactNode;
}): import("react").JSX.Element;
