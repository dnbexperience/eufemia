import type { JSX } from 'react';
import type { ComponentProps } from '../../types';
import type { ButtonProps } from '../../../../components/button/Button';
export type WizardPreviousButtonProps = ComponentProps & Omit<ButtonProps, 'variant' | 'icon' | 'iconPosition'> & {
    /**
     * Defines the kind of button. Defaults to `tertiary`.
     */
    variant?: ButtonProps['variant'];
    /**
     * The icon shown in the button. Defaults to `chevron_left`.
     */
    icon?: ButtonProps['icon'];
    /**
     * Position of the icon inside the button. Defaults to `left`.
     */
    iconPosition?: ButtonProps['iconPosition'];
};
declare function PreviousButton(props: WizardPreviousButtonProps): JSX.Element;
export default PreviousButton;
