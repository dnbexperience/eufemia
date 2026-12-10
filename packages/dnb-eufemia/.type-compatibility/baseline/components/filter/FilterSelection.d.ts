export type FilterSelectionItem = {
    value: string;
    label: string;
};
export type FilterSelectionProps = {
    label: string;
    filterKey: string;
    defaultOpen?: boolean;
    data: FilterSelectionItem[];
};
declare function FilterSelection({ label, filterKey, defaultOpen, data: options, }: FilterSelectionProps): import("react").JSX.Element;
export default FilterSelection;
