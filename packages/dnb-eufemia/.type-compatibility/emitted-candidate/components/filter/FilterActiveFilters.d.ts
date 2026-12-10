export type FilterActiveFiltersProps = {
    label?: string;
    showCategoryLabel?: boolean;
    collapsibleThreshold?: number;
    openOnFind?: boolean;
    onRemove?: (filterKey: string) => void;
    className?: string;
};
declare function FilterActiveFilters({ label, showCategoryLabel, collapsibleThreshold, openOnFind, onRemove, className, }: FilterActiveFiltersProps): import("react").JSX.Element;
export default FilterActiveFilters;
