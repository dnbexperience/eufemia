/**
 * Web DatePicker Component
 *
 */
import type { HTMLProps, ReactNode } from 'react';
type DatePickerShortcutDate = string | Date | ((...args: unknown[]) => Date);
type DatePickerShortcut = {
    title?: string;
    date?: DatePickerShortcutDate;
    startDate?: DatePickerShortcutDate;
    endDate?: DatePickerShortcutDate;
    /**
     * The month to show in the first calendar. Defaults to the month of `startDate`.
     */
    startMonth?: DatePickerShortcutDate;
    /**
     * The month to show in the second calendar, in range mode. Defaults to the month of `endDate`. When it is not a later month than `startMonth`, the month after `startMonth` is shown.
     */
    endMonth?: DatePickerShortcutDate;
    closeOnSelect?: boolean;
};
export type DatePickerAddonProps = HTMLProps<HTMLElement> & {
    /**
     * Gives you the possibility to set predefined dates and date ranges so the user can select these by one click. Define either a JSON or an object with the defined shortcuts. More info is below.
     */
    shortcuts?: Array<DatePickerShortcut> | string;
    renderElement?: ReactNode;
};
declare function DatePickerAddon(props: DatePickerAddonProps): import("react").JSX.Element;
export default DatePickerAddon;
