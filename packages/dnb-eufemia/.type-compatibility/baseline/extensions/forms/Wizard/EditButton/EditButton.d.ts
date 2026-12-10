import type { ComponentProps } from '../../types';
import type { ButtonProps } from '../../../../components/button/Button';
import type { StepIndex } from '../Context/types';
export type WizardEditButtonProps = ComponentProps & ButtonProps & {
    toStep?: StepIndex;
};
declare function EditButton(props: WizardEditButtonProps): import("react").JSX.Element;
export default EditButton;
