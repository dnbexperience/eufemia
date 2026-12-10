/**
 * Web DatePicker Component
 *
 */
import type { HTMLProps, KeyboardEvent, MouseEvent, RefObject } from 'react';
import type { InternalLocale } from '../../shared/Context';
import type { DatePickerChangeEvent } from './DatePickerProvider';
import type { CalendarNavButtonProps } from './DatePickerCalendarNavigator';
export type DatePickerCalendarDay = {
    date: Date;
    isDisabled?: boolean;
    isEndDate?: boolean;
    isInactive?: boolean;
    isLastMonth?: boolean;
    isNextMonth?: boolean;
    isPreview?: boolean;
    isSelectable?: boolean;
    isStartDate?: boolean;
    isToday?: boolean;
    isWithinSelection?: boolean;
    className?: string;
};
export type DatePickerCalendarNavigationEvent = {
    nr: number;
    type?: CalendarNavButtonProps['type'];
    months?: number;
};
export type DatePickerCalendarProps = Omit<HTMLProps<HTMLElement>, 'onSelect' | 'onChange'> & {
    id?: string;
    nr?: number;
    /**
     * To display what month should be shown in the first calendar by default. Defaults to the `date` respective `startDate`.
     */
    month?: Date;
    hoverDate?: Date;
    firstDayOfWeek?: string;
    hideNavigation?: boolean;
    hideDays?: boolean;
    hideAdjacentMonthDates?: boolean;
    onlyMonth?: boolean;
    hideMonthLabel?: boolean;
    hideNextMonthWeek?: boolean;
    onSelect?(event: DatePickerChangeEvent<MouseEvent<HTMLSpanElement> | KeyboardEvent<HTMLTableElement | HTMLButtonElement>>): void;
    onKeyDown?: (event: KeyboardEvent<HTMLTableElement | HTMLButtonElement>, tableRef: RefObject<HTMLTableElement>, nr: number) => void;
    /**
     * To define the locale used in the calendar. Needs to be an `date-fns` locale object, like `import { enGB } from 'date-fns/locale/en-GB'`. Defaults to `nb-NO`.
     */
    locale?: InternalLocale;
    rtl?: boolean;
    isRange?: boolean;
    resetDate?: boolean;
};
declare function DatePickerCalendar(restOfProps: DatePickerCalendarProps): import("react").JSX.Element;
export default DatePickerCalendar;
