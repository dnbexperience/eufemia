import type { HTMLProps, KeyboardEvent } from 'react';
import type { InternalLocale } from '../../shared/Context';
type CalendarNavigationDateType = 'month' | 'year';
type CalendarNavigationType = 'both' | CalendarNavigationDateType;
type DatePickerCalendarNavigationProps = Omit<HTMLProps<HTMLElement>, 'onSelect' | 'onChange'> & {
    type: CalendarNavigationType;
    id: string;
    nr?: number;
    /**
     * To display what month should be shown in the first calendar by default. Defaults to the `date` respective `startDate`.
     */
    date?: Date;
    /**
     * To define the locale used in the calendar. Needs to be an `date-fns` locale object, like `import { enGB } from 'date-fns/locale/en-GB'`. Defaults to `nb-NO`.
     */
    locale?: InternalLocale;
};
export declare function DatePickerCalendarNav({ type, id, nr, date, locale, }: DatePickerCalendarNavigationProps): import("react").JSX.Element;
type CalendarNavButtonType = 'prev' | 'next';
export type CalendarNavButtonProps = {
    dateType: CalendarNavigationDateType;
    type: CalendarNavButtonType;
    nr: number;
    dateFormat: Intl.DateTimeFormatOptions;
    date: Date;
    /**
     * The month that decides if the button is disabled. Defaults to `date`.
     */
    edgeDate?: Date;
    dateLimit: Date;
    locale: InternalLocale;
    onClick: ({ nr, type, months, }: {
        nr: number;
        type: CalendarNavButtonProps['type'];
        months?: number;
    }) => void;
    onKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void;
};
export {};
