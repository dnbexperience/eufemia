import type { ReactNode } from 'react';
export type FilterItemProps = {
    label: string;
    filterKey: string;
    defaultOpen?: boolean;
    className?: string;
    onOpenChange?: (open: boolean) => void;
    children?: ReactNode;
};
declare function FilterItem({ label, filterKey, defaultOpen, className, onOpenChange, children, }: FilterItemProps): import("react").JSX.Element;
export default FilterItem;
