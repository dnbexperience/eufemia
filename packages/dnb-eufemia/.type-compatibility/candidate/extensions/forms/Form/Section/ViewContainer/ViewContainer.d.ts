import type { ReactNode } from 'react';
import type { FlexContainerAllProps as FlexContainerProps } from '../../../../../../baseline/components/flex/Container';
import type { SectionContainerProps } from '../../../../../../baseline/extensions/forms/Form/Section/containers/SectionContainer';
import EditButton from '../../../../../../baseline/extensions/forms/Form/Section/ViewContainer/EditButton';
export type FormSectionViewContainerProps = {
    title?: ReactNode;
    onEdit?: () => void;
};
export type FormSectionViewContainerAllProps = FormSectionViewContainerProps & SectionContainerProps & FlexContainerProps;
declare function ViewContainer(props: FormSectionViewContainerAllProps): import("react").JSX.Element;
declare namespace ViewContainer {
    export { EditButton };
}
export default ViewContainer;
