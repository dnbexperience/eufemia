import type { MouseEvent } from 'react';
import type { FieldProps } from '../../types';
import type { CheckboxProps } from '../../../../components/Checkbox';
import type { ChipProps } from '../../../../components/Chip';
export type ToggleProps = {
    valueOn: unknown;
    valueOff: unknown;
    variant?: 'checkbox' | 'radio' | 'switch' | 'checkbox-button' | 'radio-button' | 'button' | 'buttons';
    textOn?: string;
    textOff?: string;
    /**
     * The size of the toggle. Can be `default`, `medium` or `large`. The button variants also support `small`.
     */
    size?: ChipProps['size'] | CheckboxProps['size'];
    /**
     * Will be called on click.
     */
    onClick?: (value: unknown, params: {
        event: MouseEvent<HTMLInputElement>;
    }) => void;
};
export type FieldToggleProps = Omit<FieldProps<unknown>, 'layout' | 'layoutOptions'> & ToggleProps;
declare function Toggle(props: FieldToggleProps): import("react").JSX.Element;
export default Toggle;
