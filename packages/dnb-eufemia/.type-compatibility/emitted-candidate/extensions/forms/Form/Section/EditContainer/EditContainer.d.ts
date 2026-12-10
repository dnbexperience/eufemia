import type { ReactNode } from 'react';
import type { FlexContainerAllProps as FlexContainerProps } from '../../../../../components/flex/Container';
import DoneButton from './DoneButton';
import CancelButton from './CancelButton';
import type { SectionContainerProps } from '../containers/SectionContainer';
export type FormSectionEditContainerProps = {
    title?: ReactNode;
    onDone?: () => void;
    onCancel?: () => void;
    /**
     * Prevents form submission and Wizard navigation while the section is in edit mode, until the Done or Cancel button is selected. Requires Form.Section to have a path.
     */
    preventUncommittedChanges?: boolean;
};
export type FormSectionEditContainerAllProps = FormSectionEditContainerProps & SectionContainerProps & FlexContainerProps;
declare function EditContainer(props: FormSectionEditContainerAllProps): import("react").JSX.Element;
declare namespace EditContainer {
    export { DoneButton };
    export { CancelButton };
}
export default EditContainer;
