import type { RefObject } from 'react';
import type { ValidateFunction } from 'ajv/dist/2020.js';
import { FormError } from '../utils';
import type { AjvInstance } from '../utils/ajv';
import type * as z from 'zod';
import type { FieldPropsGeneric, ReceiveAdditionalEventArgs, Validator, Identifier } from '../types';
import type { ContextState } from '../DataContext';
import type { TransformerFns } from './useFieldTransform';
import type { SubmitStateWithValidating, PersistErrorStateMethod, ErrorInitiator } from './useFieldError';
import type { AsyncProcesses } from './useFieldAsync';
export type UseFieldValidationParams<Value> = {
    finalSchema: unknown;
    hasZodSchema: boolean;
    onChangeValidatorProp: Validator<Value>;
    onBlurValidator: Validator<Value>;
    validateInitially: boolean;
    validateUnchanged: boolean;
    validateContinuously: boolean;
    identifier: Identifier;
    disabled: boolean;
    emptyValue: unknown;
    required: boolean;
    hasDataContext: boolean;
    getAjvInstanceDataContext: () => AjvInstance;
    setFieldInternalsDataContext: ContextState['setFieldInternals'];
    setFieldEventListener(identifier: Identifier, event: string, fn: () => void): void;
    getValueByPath: (path: string) => unknown;
    getSourceValue: (path: string) => unknown;
    exportValidators: Record<string, Validator<Value>>;
    props: unknown;
    dataContext: unknown;
    combinedErrorMessages: Record<string, string>;
    makeIteratePath: (path: string, suffix?: string, options?: unknown) => string;
    errorPrioritization: string[];
    sectionPath: string;
    hasSectionSchema: boolean;
    dataContextSchema: unknown;
    valueRef: RefObject<Value>;
    changedRef: RefObject<boolean>;
    transformers: RefObject<TransformerFns<Value>>;
    schemaValidatorRef: RefObject<ValidateFunction | ((value: unknown) => true | z.ZodError<unknown>)>;
    asyncProcessRef: RefObject<AsyncProcesses | null>;
    validatedValueRef: RefObject<Value>;
    changeEventResultRef: RefObject<unknown>;
    localErrorInitiatorRef: RefObject<ErrorInitiator>;
    error: FieldPropsGeneric<Value>['error'];
    persistErrorState: (method: PersistErrorStateMethod, initiator: ErrorInitiator, error?: Error | FormError | Array<Error | FormError>) => void;
    clearErrorState: () => void;
    revealError: () => void;
    hideError: () => void;
    setFieldState: (state: SubmitStateWithValidating) => void;
    ensureErrorMessageObject: <T>(error: T) => T;
    asyncBehaviorIsEnabled: boolean;
    defineAsyncProcess: (name: AsyncProcesses) => void;
    forceUpdate: () => void;
    revealErrorRef: RefObject<boolean | null>;
};
export default function useFieldValidation<Value>({ finalSchema, hasZodSchema, onChangeValidatorProp, onBlurValidator, validateInitially, validateUnchanged, validateContinuously, identifier, disabled, emptyValue, required, hasDataContext, getAjvInstanceDataContext, setFieldInternalsDataContext, setFieldEventListener, getValueByPath, getSourceValue, exportValidators, props, dataContext, combinedErrorMessages, makeIteratePath, errorPrioritization, sectionPath, hasSectionSchema, dataContextSchema, valueRef, changedRef, transformers, schemaValidatorRef, asyncProcessRef, validatedValueRef, changeEventResultRef, localErrorInitiatorRef, error, persistErrorState, clearErrorState, revealError, hideError, setFieldState, ensureErrorMessageObject, asyncBehaviorIsEnabled, defineAsyncProcess, forceUpdate, revealErrorRef, }: UseFieldValidationParams<Value>): {
    validateValue: ({ keepPendingForAsyncBehavior, }?: {
        keepPendingForAsyncBehavior?: boolean;
    }) => Promise<any>;
    startOnChangeValidatorValidation: ({ keepPendingForAsyncBehavior, }?: {
        keepPendingForAsyncBehavior?: boolean;
    }) => Promise<{
        result: any;
        isCurrent: boolean;
    } | {
        result: import("..").ValidatorReturnSync<Value>;
        isCurrent?: undefined;
    }>;
    startOnBlurValidatorProcess: ({ overrideValue, reveal, }?: {
        overrideValue?: Value;
        /** When false, the result is stored, but not shown as a new visible error */
        reveal?: boolean;
    }) => Promise<{
        result: import("..").ValidatorReturnSync<Value>;
    }>;
    runOnChangeValidator: () => Promise<any>;
    runOnBlurValidator: () => Promise<any>;
    callOnBlurValidator: ({ overrideValue, }?: {
        overrideValue?: Value;
    }) => Promise<{
        result?: undefined;
        runAsync?: undefined;
        isCurrent?: undefined;
    } | {
        result: import("..").ValidatorReturnSync<Value>;
        runAsync: boolean;
        isCurrent: boolean;
    }>;
    handleConnectWithPath: (path: Identifier) => {
        getValue: () => unknown;
    };
    onChangeValidator: Validator<Value>;
    onChangeValidatorRef: RefObject<Validator<Value>>;
    onBlurValidatorRef: RefObject<Validator<Value>>;
    additionalArgs: ReceiveAdditionalEventArgs<Value>;
};
