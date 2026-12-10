import type { JSX } from 'react';
import type { ComponentProps } from '../../types';
import type { ButtonProps } from '../../../../components/button/Button';
export type WizardNextButtonProps = ComponentProps & Omit<ButtonProps, 'variant' | 'icon' | 'iconPosition'> & {
    /**
     * The icon shown in the button. Defaults to `chevron_right`.
     */
    icon?: ButtonProps['icon'];
    /**
     * Position of the icon inside the button. Defaults to `right`.
     */
    iconPosition?: ButtonProps['iconPosition'];
};
declare function NextButton(props: WizardNextButtonProps): JSX.Element;
export default NextButton;
