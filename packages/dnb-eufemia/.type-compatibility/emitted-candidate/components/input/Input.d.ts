/**
 * Web Input Component
 */
import type { JSX, ReactNode, Ref } from 'react';
import type { ComponentMarkers } from '../../shared/helpers/withComponentMarkers';
import type { InputProps, InputSubmitButtonProps } from './types';
export type * from './types';
export declare const inputDefaultProps: Partial<InputProps>;
declare function hasValue(value: string | number | null | undefined): boolean;
declare function getValue(props: InputProps): any;
declare function InputSubmitButton({ ref, ...ownProps }: InputSubmitButtonProps & {
    value?: string;
    attributes?: Record<string, unknown>;
    tooltip?: ReactNode;
    ref?: Ref<HTMLElement>;
}): JSX.Element;
export { InputSubmitButton as SubmitButton };
type InputComponentType = ((props: InputProps) => JSX.Element) & {
    getValue: typeof getValue;
    hasValue: typeof hasValue;
} & ComponentMarkers;
declare const Input: InputComponentType;
export default Input;
