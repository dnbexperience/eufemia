import type { RefObject } from 'react';
import type { EventReturnWithStateObjectAndSuccess, EventStateObjectWithSuccess, Identifier, FieldStatus } from '../../../../baseline/extensions/forms/types';
import type { FormError } from '../../../../baseline/extensions/forms/utils/index';
import type { SubmitStateWithValidating, PersistErrorStateMethod, ErrorInitiator } from '../../../../baseline/extensions/forms/hooks/useFieldError';
export type AsyncProcesses = 'onChangeValidator' | 'onBlurValidator' | 'onChangeLocal' | 'onChangeContext';
export type UseFieldAsyncParams<Value> = {
    onChange(...args: unknown[]): unknown;
    onChangeContext(...args: unknown[]): unknown;
    valueRef: RefObject<Value>;
    forceUpdate: () => void;
    persistErrorState: (method: PersistErrorStateMethod, initiator: ErrorInitiator, error?: Error | FormError | Array<Error | FormError>) => void;
    revealError: () => void;
    setFieldState: (state: SubmitStateWithValidating) => void;
    hasError: () => boolean;
    warningRef: RefObject<FieldStatus['warning']>;
    infoRef: RefObject<FieldStatus['info']>;
    fieldStateRef: RefObject<SubmitStateWithValidating>;
    removeErrorRef: RefObject<() => void>;
    hasPath: boolean;
    identifier: Identifier;
    executeOnChangeRegardlessOfError: boolean;
    handlePathChangeDataContext(identifier: Identifier): EventReturnWithStateObjectAndSuccess | Promise<EventReturnWithStateObjectAndSuccess>;
};
export default function useFieldAsync<Value>({ onChange, onChangeContext, valueRef, forceUpdate, persistErrorState, revealError, setFieldState, hasError, warningRef, infoRef, fieldStateRef, removeErrorRef, hasPath, identifier, executeOnChangeRegardlessOfError, handlePathChangeDataContext, }: UseFieldAsyncParams<Value>): {
    asyncBehaviorIsEnabled: boolean;
    defineAsyncProcess: (name: AsyncProcesses) => void;
    addToPool: (name: "onBlurValidator" | "onChangeContext" | "onChangeLocal" | "onChangeValidator", fn: any, runAsync: any) => void;
    runPool: (cb?: any) => Promise<void>;
    yieldAsyncProcess: ({ name, waitFor, }: {
        name: 'onChangeLocal' | 'onChangeContext' | 'onSubmitContext';
        waitFor: Array<{
            processName?: AsyncProcesses;
            withStates: Array<SubmitStateWithValidating>;
            hasValue?: Value;
        }>;
    }) => Promise<void>;
    handleChangeEventResult: () => Promise<void>;
    setEventResult: (result: EventReturnWithStateObjectAndSuccess) => Promise<void>;
    callOnChangeContext: () => Promise<void>;
    asyncProcessRef: RefObject<AsyncProcesses>;
    validatedValueRef: RefObject<Value>;
    changeEventResultRef: RefObject<EventStateObjectWithSuccess>;
};
