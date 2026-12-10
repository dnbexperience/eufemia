import type { DatePickerProps } from '../date-picker/DatePicker';
export type FilterDateProps = {
    label?: string;
    filterKey?: string;
    defaultOpen?: boolean;
} & Omit<DatePickerProps, 'onChange' | 'label'>;
declare function FilterDate({ label: labelProp, filterKey, defaultOpen, ...rest }: FilterDateProps): import("react").JSX.Element;
export default FilterDate;
