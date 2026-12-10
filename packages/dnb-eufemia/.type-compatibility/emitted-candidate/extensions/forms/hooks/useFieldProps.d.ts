import type { AriaAttributes, ReactNode } from 'react';
import type { FieldPropsGeneric, ProvideAdditionalEventArgs, SubmitState, Identifier, ReceiveAdditionalEventArgs } from '../types';
import type { ContextState } from '../DataContext';
import type { FieldBlockProps } from '../FieldBlock';
export type DataAttributes = {
    [property: `data-${string}`]: string | boolean | number;
};
type UseFieldPropsOptions = {
    executeOnChangeRegardlessOfError?: boolean;
    executeOnChangeRegardlessOfUnchangedValue?: boolean;
    updateContextDataInSync?: boolean;
    omitMultiplePathWarning?: boolean;
    forceUpdateWhenContextDataIsSet?: boolean;
    omitSectionPath?: boolean;
    getExternalValueSnapshot?: (value: unknown) => unknown;
    /**
     * Treat Provider schema errors for item paths (e.g. "/path/0") as errors of this field.
     * For fields that own all items of their array value.
     */
    includeItemErrors?: boolean;
};
type ChangeOptions = {
    preventUpdate?: boolean;
};
export default function useFieldProps<Value, EmptyValue, Props>(localProps: Props & FieldPropsGeneric<Value, EmptyValue>, { executeOnChangeRegardlessOfError, executeOnChangeRegardlessOfUnchangedValue, updateContextDataInSync, omitMultiplePathWarning, forceUpdateWhenContextDataIsSet, omitSectionPath, getExternalValueSnapshot, includeItemErrors, }?: UseFieldPropsOptions): typeof localProps & ReturnAdditional<Value>;
export type ReturnAdditional<Value> = {
    /** Props to pass directly to FieldBlock, including during server rendering. */
    fieldBlockProps: FieldBlockProps;
    /**
     * The transformed value ready for display, or `undefined` if the associated field is not visible.
     */
    value: Value;
    isChanged: boolean;
    htmlAttributes: AriaAttributes | DataAttributes;
    setHasFocus: (hasFocus: boolean, overrideValue?: Value, additionalArgs?: ProvideAdditionalEventArgs) => void;
    handleError: () => void;
    handleFocus: () => void;
    handleBlur: () => void;
    handleChange: (value: Value | unknown, additionalArgs?: ProvideAdditionalEventArgs, options?: ChangeOptions) => void;
    updateValue: (value: Value, options?: ChangeOptions) => void;
    setChanged: (state: boolean) => void;
    setDisplayValue: (value: ReactNode, { path, type }?: {
        path?: Identifier;
        type?: 'field';
    }) => void;
    forceUpdate: () => void;
    hasError?: boolean;
    /**
     * The DataContext state object, providing access to form-level data and methods.
     */
    dataContext: ContextState;
    /** @internal */
    fieldIdentifier: Identifier;
    fieldState: SubmitState;
    additionalArgs: ReceiveAdditionalEventArgs<Value>;
};
export { checkForError } from './useFieldError';
export declare const clearedArray: any[];
