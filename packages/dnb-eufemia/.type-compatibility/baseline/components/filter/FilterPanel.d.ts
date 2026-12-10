import type { ReactNode } from 'react';
export type FilterPanelProps = {
    className?: string;
    /**
     * Keeps closed panel content findable by the browser's find-in-page feature. Matching content opens the panel. Defaults to `false`.
     */
    openOnFind?: boolean;
    children?: ReactNode;
};
declare function FilterPanel({ className, openOnFind, children, }: FilterPanelProps): import("react").JSX.Element;
export default FilterPanel;
