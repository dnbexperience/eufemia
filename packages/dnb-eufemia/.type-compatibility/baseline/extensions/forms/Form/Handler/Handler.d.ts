import type { JsonObject } from '../../utils/json-pointer';
import type { DataContextProviderProps as ProviderProps } from '../../DataContext/Provider';
import type { FormElementProps as FormElementProps } from '../Element';
export type FormHandlerProps = FormElementProps & {
    /**
     * Will set `autoComplete="on"` on all nested [Field.String](/web/forms/base-fields/String/)-fields.
     */
    autoComplete?: boolean;
    /**
     * Will not render the form element, so you can place it yourself with `Form.Element`. Read more about [decoupling the form element](/web/forms/Form/Handler/#decoupling-the-form-element).
     */
    decoupleForm?: boolean;
};
export default function FormHandler<Data extends JsonObject>(props: ProviderProps<Data> & Omit<FormHandlerProps, keyof ProviderProps<Data>>): import("react").JSX.Element;
