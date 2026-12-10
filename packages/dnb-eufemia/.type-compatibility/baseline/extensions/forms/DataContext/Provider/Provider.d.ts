import type { ReactNode, RefObject } from 'react';
import type { JsonObject } from '../../utils/json-pointer';
import type { AjvInstance } from '../../utils/ajv';
import type { GlobalErrorMessagesWithPaths, Path, EventStateObject, OnSubmit, OnChange, EventReturnWithStateObject, OnSubmitRequest, Schema } from '../../types';
import type { IsolationProviderProps } from '../../Form/Isolation/Isolation';
import type { SharedStateId } from '../../../../shared/helpers/useSharedState';
import type { ContextProps } from '../../../../shared/Context';
import type { ContextState, FilterDataHandler, TransformData, VisibleDataHandler } from '../Context';
export type SharedAttachments<Data = unknown> = {
    visibleDataHandler?: VisibleDataHandler<Data>;
    filterDataHandler?: FilterDataHandler<Data>;
    validationVersion?: number;
    showAllErrors?: ContextState['showAllErrors'];
    hasErrors?: ContextState['hasErrors'];
    hasFieldError?: ContextState['hasFieldError'];
    setShowAllErrors?: ContextState['setShowAllErrors'];
    setSubmitState?: ContextState['setSubmitState'];
    updateDataValue?: ContextState['updateDataValue'];
    clearData?: () => void;
    setData?: ContextState['setData'];
    fieldConnectionsRef?: ContextState['fieldConnectionsRef'];
    fieldStatusRef?: RefObject<Record<Path, EventStateObject>>;
    fieldErrorRef?: ContextState['fieldErrorRef'];
    internalDataRef?: ContextState['internalDataRef'];
};
export type DataContextProviderProps<Data extends JsonObject> = IsolationProviderProps<Data> & {
    /**
     * Unique id for connecting Form.Handler and helper tools such as Form.useData.
     */
    id?: SharedStateId;
    /**
     * If needed, you can define a custom [GlobalStatus](/web/components/global-status) id. Defaults to `main`.
     */
    globalStatusId?: string;
    /**
     * Dynamic source data used as both initial data, and updates internal data if changed after mount.
     */
    data?: Data;
    /**
     * Default source data is used only when no other source is provided and does not trigger updates after mount. Initializing fields with an empty value is optional. If you do, use the field's `emptyValue`, which is often `undefined`.
     */
    defaultData?: Data;
    /**
     * Empty data, used to clear the data set.
     */
    emptyData?: unknown;
    /**
     * JSON Schema for validation of the data set. IMPORTANT: When using JSON Schema validation, you MUST provide an `ajvInstance` property.
     */
    schema?: Schema<Data>;
    /**
     * REQUIRED when using JSON Schema validation. Provide your own custom Ajv instance: `import Ajv from "@dnb/eufemia/extensions/forms"` and pass `ajvInstance={makeAjvInstance()}`. This ensures your bundle only includes AJV when you actually need it. More info in the [Schema validation](/web/forms/Form/schema-validation/#custom-ajv-instance-and-keywords) section.
     */
    ajvInstance?: AjvInstance;
    /**
     * Object containing error messages by either type of JSON Pointer path and type. The messages can be a `React.ReactNode` or a string.
     */
    errorMessages?: GlobalErrorMessagesWithPaths;
    /**
     * Mutate the data context (internally as well) based on your criteria: `({ path, value, data, properties, internal }) => 'new value'`. It will iterate on each data entry (/path).
     */
    transformIn?: TransformData;
    /**
     * Mutate the data before it enters `onSubmit` or `onChange` based on your criteria: `({ path, value, data, properties, internal }) => 'new value'`. It will iterate on each data entry (/path).
     */
    transformOut?: TransformData;
    /**
     * Will be called when a value of a field was changed by the user, with the data set (including the changed value) as argument. When an async function is provided, it will show an indicator on the current label during a field change. Related properties: `minimumAsyncBehaviorTime` and `asyncSubmitTimeout`. You can return an error or an object with these keys `{ info: 'Info message', warning: 'Warning message', error: Error('My error') } as const` in addition to { success: 'saved' } indicate the field was saved. Will emit unvalidated by default and validated when an async function is provided (like `onSubmit`). The second parameter is an object containing the `filterData`, `resetForm` and `clearData` functions.
     */
    onChange?: OnChange<Data>;
    /**
     * Will be called when a value of a field was changed by the user, with the `path` (JSON Pointer) and new `value` as arguments. Can be an async function. Will emit unvalidated by default and validated when `onChange` is an async function.
     */
    onPathChange?: (path: Path, value: unknown) => EventReturnWithStateObject | void | Promise<EventReturnWithStateObject | void>;
    /**
     * Will be called (on validation success) when the user submits the form (e.g. by clicking a [Form.SubmitButton](/web/forms/Form/SubmitButton) component inside), with the data set as argument. When an async function is provided, it will show an indicator on the submit button during the form submission. All form elements will be disabled during the submit. The indicator will be shown for a minimum of 1 second. Related properties: `minimumAsyncBehaviorTime` and `asyncSubmitTimeout`. You can return an error or an object with these keys `{ status: 'pending', info: 'Info message', warning: 'Warning message', error: Error('My error') } as const` to be shown in a [FormStatus](/web/components/form-status). Will only emit when every validation has passed. The second parameter is an object containing the `filterData`, `reduceToVisibleFields`, `transformData`, `resetForm` and `clearData` functions.
     */
    onSubmit?: OnSubmit<Data>;
    /**
     * Will be called when the user tries to submit, but errors stop the data from being submitted. The first parameter is an object containing the `getErrors` method, returning an array with field errors. Each error object contains the `path`, `error` and `properties` of the field. You can use this to log the errors before the form is submitted. You can return an error or an object with these keys `{ info: 'Info message', warning: 'Warning message', error: Error('My error') } as const` to be shown in a [FormStatus](/web/components/form-status) at the form level. Supports async functions.
     */
    onSubmitRequest?: OnSubmitRequest;
    /**
     * Will be called after onSubmit has finished and had no errors. It supports the same return values as `onSubmit` and will be merged together.
     */
    onSubmitComplete?: (data: Data, 
    /**
     * The result of the onSubmit function
     */
    result: unknown) => EventReturnWithStateObject | void | Promise<EventReturnWithStateObject | void>;
    /**
     * Will be called when the form is committed.
     * For internal use only.
     */
    onUpdateDataValue?: ContextState['updateDataValue'];
    /**
     * Minimum time to display the submit indicator. Defaults to 1s.
     */
    minimumAsyncBehaviorTime?: number;
    /**
     * The maximum time to display the submit indicator before it changes back to normal. In case something went wrong during submission. It also limits how long a field waits for an async `onChange` or validator before it clears its pending state. A submit waiting for that field is canceled and must be retried. Defaults to 30s.
     */
    asyncSubmitTimeout?: number;
    /**
     * True for the UI to scroll to the top of the page when data is submitted.
     */
    scrollTopOnSubmit?: boolean;
    /**
     * Key for saving active data to session storage and loading it on mount. The stored data is removed after a successful submit.
     */
    sessionStorageId?: string;
    /**
     * Will change the country code for fields supporting `countryCode`.
     * You can also set a path as the value, e.g. `/myCountryCodePath`.
     */
    countryCode?: ContextState['countryCode'];
    /**
     * Locale (language) to use for all nested Eufemia components.
     */
    locale?: ContextProps['locale'];
    /**
     * Provide translation strings. Can be a flat or nested object keyed by locale, e.g. `{ "nb-NO": { MyKey: "value" } }`. See [Localization](/web/styling-and-themes/configuration/localization).
     */
    translations?: ContextProps['translations'];
    /**
     * Async function that receives the current locale and returns a translations object. Called on mount and when the locale changes. Loaded translations are merged on top of static `translations`. See [Load translations dynamically](/web/styling-and-themes/configuration/localization/#load-translations-dynamically).
     */
    translationsLoader?: ContextProps['translationsLoader'];
    /**
     * Message formatter for advanced message formatting (e.g. ICU MessageFormat).
     * Import and pass `icu` from `@dnb/eufemia/shared` to enable
     * pluralization, select, and other ICU features in translation strings.
     */
    messageFormatter?: ContextProps['messageFormatter'];
    /**
     * Make all fields required.
     */
    required?: boolean;
    /**
     * Disable all fields.
     */
    disabled?: boolean;
    /**
     * Contents.
     */
    children: ReactNode;
};
export default function Provider<Data extends JsonObject>(props: DataContextProviderProps<Data>): import("react").JSX.Element;
export declare const clearedData: Readonly<{}>;
