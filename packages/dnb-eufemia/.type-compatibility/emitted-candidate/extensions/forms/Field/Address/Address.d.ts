import type { ElementType } from 'react';
import type { FieldStringProps as StringFieldProps } from '../String';
import type { AutocompleteAllProps } from '../../../../components/autocomplete/Autocomplete';
export type FieldAddressProps = StringFieldProps & {
    element?: ElementType<FieldAddressProps>;
    autocompleteProps?: AutocompleteAllProps;
};
declare function Address(props: FieldAddressProps): import("react").JSX.Element;
declare namespace Address {
    var Postal: (props: FieldAddressProps) => import("react").JSX.Element;
    var Street: (props: FieldAddressProps) => import("react").JSX.Element;
}
export default Address;
