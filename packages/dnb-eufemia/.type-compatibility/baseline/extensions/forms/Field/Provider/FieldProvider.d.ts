import type { ReactNode } from 'react';
import type { DataContextProviderProps as DataContextProps } from '../../DataContext/Provider';
import type { FormStatusProps } from '../../../../components/FormStatus';
import type { ContextProps } from '../../../../shared/Context';
import type { FieldProps, Path } from '../../types';
import type { JsonObject } from '../../utils';
export type FieldProviderProps = FieldProps & {
    children: ReactNode;
    /**
     * Locale (language) to use for all nested Eufemia components.
     */
    locale?: DataContextProps<JsonObject>['locale'];
    /**
     * Provide translation strings. Can be a flat or nested object keyed by locale, e.g. `{ "nb-NO": { MyKey: "value" } }`. See [Localization](/web/styling-and-themes/configuration/localization).
     */
    translations?: DataContextProps<JsonObject>['translations'];
    /**
     * Async function that receives the current locale and returns a translations object. Called on mount and when the locale changes. Loaded translations are merged on top of static `translations`. See [Load translations dynamically](/web/styling-and-themes/configuration/localization/#load-translations-dynamically).
     */
    translationsLoader?: DataContextProps<JsonObject>['translationsLoader'];
    /**
     * Message formatter for advanced message formatting (e.g. ICU MessageFormat).
     * Import and pass `icu` from `@dnb/eufemia/shared` to enable
     * pluralization, select, and other ICU features in translation strings.
     */
    messageFormatter?: DataContextProps<JsonObject>['messageFormatter'];
    /** For internal use only */
    overwriteProps?: {
        [key: Path]: FieldProps;
    };
    /** For internal use only */
    forceDisabled?: boolean;
    /** For internal use only */
    formElement?: ContextProps['formElement'];
    /** For internal use only */
    FormStatus?: {
        globalStatus: FormStatusProps;
    };
};
declare function FieldProviderProvider(props: FieldProviderProps): import("react").JSX.Element;
export default FieldProviderProvider;
