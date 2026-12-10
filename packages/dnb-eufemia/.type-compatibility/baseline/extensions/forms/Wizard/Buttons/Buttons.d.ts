import type { JSX } from 'react';
import type { ComponentProps } from '../../types';
export type WizardButtonsProps = ComponentProps & {
    children?: string;
};
declare function Buttons(props: WizardButtonsProps): JSX.Element;
export default Buttons;
