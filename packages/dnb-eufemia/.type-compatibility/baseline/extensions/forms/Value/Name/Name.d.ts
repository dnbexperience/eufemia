import type { ValueStringProps as StringValueProps } from '../String';
export type ValueNameProps = StringValueProps;
declare function Name(props: ValueNameProps): import("react").JSX.Element;
declare namespace Name {
    var First: (props: ValueNameProps) => import("react").JSX.Element;
    var Last: (props: ValueNameProps) => import("react").JSX.Element;
    var Company: (props: ValueNameProps) => import("react").JSX.Element;
}
export default Name;
