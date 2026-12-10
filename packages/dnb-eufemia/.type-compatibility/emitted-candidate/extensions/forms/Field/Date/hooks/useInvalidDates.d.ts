import type { RefObject } from 'react';
import type { DatePickerInvalidDates } from '../../../../../components/date-picker/DatePickerInput';
export default function useInvalidDates(): {
    invalidDatesRef: RefObject<DatePickerInvalidDates>;
    setInvalidDates: (invalidDates: DatePickerInvalidDates) => void;
};
