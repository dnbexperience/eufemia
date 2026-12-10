import type { ReactNode } from 'react';
export type FilterToolbarProps = {
    className?: string;
    children?: ReactNode;
};
declare function FilterToolbar({ className, children }: FilterToolbarProps): import("react").JSX.Element;
declare namespace FilterToolbar {
    export { FilterToolbarActions as Actions };
}
export type FilterToolbarActionsProps = {
    className?: string;
    children?: ReactNode;
};
declare function FilterToolbarActions({ className, children, }: FilterToolbarActionsProps): import("react").JSX.Element;
export default FilterToolbar;
