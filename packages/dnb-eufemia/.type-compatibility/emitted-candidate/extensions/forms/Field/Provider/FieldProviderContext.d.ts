import type { UseFieldProps } from '../../types';
export type FieldProviderContextProps = {
    extend: <T = UseFieldProps>(props: T) => T;
    inheritedProps?: UseFieldProps;
    inheritedContext?: UseFieldProps;
    forceDisabled?: boolean;
};
declare const FieldProviderContext: import("react").Context<FieldProviderContextProps>;
export default FieldProviderContext;
