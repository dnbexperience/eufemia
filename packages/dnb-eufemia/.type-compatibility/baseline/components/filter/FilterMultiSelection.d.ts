import type { MultiSelectionItem } from '../../extensions/forms/Field/MultiSelection/MultiSelection';
export type FilterMultiSelectionProps = {
    label: string;
    filterKey: string;
    defaultOpen?: boolean;
    data: MultiSelectionItem[];
};
declare function FilterMultiSelection({ label, filterKey, defaultOpen, data, }: FilterMultiSelectionProps): import("react").JSX.Element;
export default FilterMultiSelection;
