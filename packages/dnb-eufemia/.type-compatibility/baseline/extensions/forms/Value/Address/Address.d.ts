import type { ValueStringProps as StringValueProps } from '../String';
export type ValueAddressProps = StringValueProps;
declare function Address(props: ValueAddressProps): import("react").JSX.Element;
declare namespace Address {
    var Postal: (props: ValueAddressProps) => import("react").JSX.Element;
    var Street: (props: ValueAddressProps) => import("react").JSX.Element;
}
export default Address;
