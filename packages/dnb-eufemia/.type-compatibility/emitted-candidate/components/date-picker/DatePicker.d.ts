/**
 * Web DatePicker Component
 *
 */
import type { ChangeEvent, FocusEvent, HTMLProps, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import type { FormStatusBaseProps } from '../form-status/FormStatus';
import type { DatePickerReturnObject } from './DatePickerProvider';
import type { DatePickerAddonProps } from './DatePickerAddon';
import type { SpacingProps } from '../../shared/types';
import type { InputElement, InputSize } from '../Input';
import type { SkeletonShow } from '../Skeleton';
import type { ButtonProps } from '../Button';
import type { FormElementProps } from '../../shared/helpers/filterValidProps';
import type { DatePickerCalendarDay, DatePickerCalendarProps } from './DatePickerCalendar';
import type { DatePickerDateType } from './DatePickerContext';
import type { DatePickerDates } from './hooks/useDates';
export type DatePickerEventAttributes = {
    day?: string;
    year?: string;
    start?: string;
    end?: string;
} & Record<string, unknown>;
export type DatePickerEvent<T> = DatePickerReturnObject<T>;
export type DisplayPickerEvent = (MouseEvent<HTMLButtonElement | HTMLAnchorElement | HTMLElement> | MouseEvent | KeyboardEvent) & DatePickerDates & {
    event?: MouseEvent<HTMLButtonElement | HTMLAnchorElement>;
};
export type DatePickerProps = {
    /**
     * Defines the pre-filled date by either a JavaScript `Date` instance or (ISO 8601) like `date="2019-05-05"`. To clear the date, set it to `null` or an empty string. Changing it to `undefined` keeps the current date.
     */
    date?: DatePickerDateType | null;
    /**
     * To set the pre-filled starting date. Is used if `range={true}` is set to `true`. Defaults to `null`, showing the `maskPlaceholder`. To clear the date, set it to `null` or an empty string. Changing it to `undefined` keeps the current date.
     */
    startDate?: DatePickerDateType | null;
    /**
     * To set the pre-filled ending date. Is used if `range={true}` is set to `true`. Defaults to `null`, showing the `maskPlaceholder`. To clear the date, set it to `null` or an empty string. Changing it to `undefined` keeps the current date.
     */
    endDate?: DatePickerDateType | null;
    /**
     * To display what month should be shown in the first calendar by default. Defaults to the `date` respective `startDate`, or the current month, or the nearest month within `minDate` and `maxDate`. In range mode, the month before is used when the second calendar would otherwise show a month after `maxDate`, unless `minDate` is in the same month.
     */
    month?: DatePickerDateType;
    /**
     * To display what month should be shown in the first calendar by default. Defaults to the `date` respective `startDate`, or the current month, or the nearest month within `minDate` and `maxDate`. In range mode, the month before is used when the second calendar would otherwise show a month after `maxDate`, unless `minDate` is in the same month.
     */
    startMonth?: DatePickerDateType;
    /**
     * To display what month should be shown in the second calendar by default. Defaults to the month after `startMonth`. When `startMonth` is not set, the month of `endDate` is used if it differs from the first calendar.
     */
    endMonth?: DatePickerDateType;
    /**
     * To limit the selectable dates in the calendar view to a minimum date. Dates before this will be disabled. Note: This does not validate dates typed in the input field. Use [Field.Date](/web/forms/feature-fields/Date/) for input validation. Defaults to `null`.
     */
    minDate?: DatePickerDateType;
    /**
     * To limit the selectable dates in the calendar view to a maximum date. Dates after this will be disabled. Note: This does not validate dates typed in the input field. Use [Field.Date](/web/forms/feature-fields/Date/) for input validation. Defaults to `null`.
     */
    maxDate?: DatePickerDateType;
    /**
     * To define the order of the masked placeholder input fields. Defaults to `dd/mm/yyyy`.
     */
    maskOrder?: string;
    /**
     * To display the placeholder on input. Defaults to `dd/mm/åååå`.
     */
    maskPlaceholder?: string;
    /**
     * Defines how the property dates (`date`, `startDate` and `endDate`) should be parsed, e.g. `yyyy/MM/dd`. Defaults to `yyyy-MM-dd`.
     */
    dateFormat?: string;
    /**
     * Defines how the returned date, as a string, should be formatted as. Defaults to `yyyy-MM-dd`.
     */
    returnFormat?: string;
    /**
     * If set to `true`, the navigation will be hidden. Defaults to `false`.
     */
    hideNavigation?: boolean;
    /**
     * If set to `true`, the week days will be hidden. Defaults to `false`.
     */
    hideDays?: boolean;
    /**
     * If set to `true`, dates from the previous and next month will be hidden. Empty grid cells remain to preserve the calendar layout. Defaults to `false`.
     */
    hideAdjacentMonthDates?: boolean;
    /**
     * If set to `true`, the calendar only displays days belonging to the currently displayed month, and month navigation via buttons and keyboard is disabled. The displayed month is determined by the `month` or `startMonth` prop, and ultimately defaults to the current month, or the nearest month within `minDate` and `maxDate`. Use `'without-label'` to also hide the month label. Defaults to `false`.
     */
    onlyMonth?: boolean | 'without-label';
    /**
     * Use `true` to only show the last week in the current month if it needs to be shown. The result is that mainly five (5) weeks (rows) will be shown instead of six (6). Defaults to `false`.
     */
    hideLastWeek?: boolean;
    /**
     * Once the date picker gets opened, there is a focus handling to ensure good accessibility. This can be disabled with this property. Defaults to `false`.
     */
    disableAutofocus?: boolean;
    /**
     * Has no effect. Keyboard navigation in the calendar is always enabled. **Deprecated**: Remove this property.
     * @deprecated Has no effect. Remove this property.
     */
    enableKeyboardNav?: boolean;
    /**
     * If the input fields with the mask should be visible. Defaults to `false`.
     */
    showInput?: boolean;
    /**
     * If set to `true`, renders the calendar inline without a button or input. The calendar is always visible and not wrapped in a Popover. Defaults to `false`.
     */
    inline?: boolean;
    /**
     * If set to `true`, a submit button will be shown. You can change the default text by using `submitButtonText="Ok"`. Defaults to `false`. If the `range` property is `true`, then the submit button is shown.
     */
    showSubmitButton?: boolean;
    /**
     * If set to `true`, a cancel button will be shown. You can change the default text by using `cancelButtonText="Avbryt"`. If the `range` property is `true`, then the cancel button is shown. Defaults to `false`.
     */
    showCancelButton?: boolean;
    /**
     * If set to `true`, a reset button will be shown. You can change the default text by using `resetButtonText="Tilbakestill"`. When clicked, the date picker reverts to the value it had when it was first rendered. If no initial value was provided, the date is cleared. Defaults to `false`.
     */
    showResetButton?: boolean;
    submitButtonText?: string;
    cancelButtonText?: string;
    resetButtonText?: string;
    resetDate?: boolean;
    /**
     * To define the first day of the week. Defaults to `monday`.
     */
    firstDay?: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
    /**
     * If the date picker should support a range of two dates (starting and ending date). Defaults to `false`.
     */
    range?: boolean;
    /**
     * If set to `true`, only one calendar is shown in range mode instead of two side-by-side calendars. Only meant to be used if `range` is set to `true`. Defaults to `false`.
     */
    rangeSingleCalendar?: boolean;
    /**
     * Link both calendars once the user navigates between months. Only meant to use if the range is set to `true`. Defaults to `false`.
     */
    link?: boolean;
    /**
     * Sync input values with the calendars views. Once the input values get changed, the calendar changes its views in sync. Defaults to `true`.
     */
    sync?: boolean;
    /**
     * A prepending label in sync with the date input field.
     */
    label?: ReactNode;
    /**
     *  Use `labelDirection="horizontal"` to change the label layout direction. Defaults to `vertical`.
     */
    labelDirection?: FormElementProps['labelDirection'];
    /**
     * Use `true` to make the label only readable by screen readers.
     */
    labelSrOnly?: boolean;
    /**
     * Gives you the possibility to use a plain/vanilla `<input />` HTML element by defining it as a string `inputElement="input"`, a React element, or a render function `inputElement={(internalProps) => (<Return />)}`. Can also be used in circumstances where the masked input should not be used, e.g. in testing environments. Defaults to custom masked input.
     */
    inputElement?: InputElement;
    /**
     * Gives you the possibility to inject a React element showing up over the footer. Use it to customize `shortcuts`.
     */
    addonElement?: ReactNode;
    /**
     * Gives you the possibility to set predefined dates and date ranges so the user can select these by one click. Define either a JSON or an object with the defined shortcuts. More info is below.
     */
    shortcuts?: DatePickerAddonProps['shortcuts'];
    disabled?: boolean;
    /**
     * If set to `true`, then the date-picker input field will be 100% in `width`.
     */
    stretch?: boolean;
    /**
     * If set to `true`, an overlaying skeleton with animation will be shown.
     */
    skeleton?: SkeletonShow;
    /**
     * The sizes you can choose are `small` (1.5rem), `default` (2rem), `medium` (2.5rem) and `large` (3rem). Defaults to `default` / `null`.
     */
    size?: InputSize;
    /**
     * Text describing the content of the DatePicker more than the label. You can also send in a React component, so it gets wrapped inside the DatePicker component.
     */
    suffix?: ReactNode;
    /**
     * To open the date-picker by default. Defaults to `false`.
     */
    open?: boolean;
    /**
     * Provide a short Tooltip content that shows up on the picker button.
     */
    tooltip?: ReactNode;
    /**
     * Props to forward to the trigger button. Can be used to change the button `variant`, add a `text` label, or override other button properties such as `icon` and `iconPosition`.
     */
    triggerProps?: Partial<Pick<ButtonProps, 'variant' | 'text' | 'icon' | 'iconPosition' | 'size'>>;
    tabIndex?: number;
    preventClose?: boolean;
    noAnimation?: boolean;
    direction?: 'auto' | 'top' | 'bottom';
    /**
     * Use `right` to change the preferred calendar alignment direction. Defaults to `left`. If the DatePicker is close to the edge of the screen, the alignment of the calendar will change automatically to fit in the viewport.
     */
    alignPicker?: 'left' | 'center' | 'right';
    /**
     * Sets the alignment of the label. Defaults to `left`.
     */
    labelAlignment?: 'left' | 'center' | 'right';
    /**
     * If set to `true`, the calendar will not be rendered inside a react portal. Defaults to `false`.
     */
    skipPortal?: boolean;
    /**
     * Will enable year navigation in the calendar if set to `true`. Defaults to `false`.
     */
    yearNavigation?: boolean;
    className?: string;
    /**
     * Will be called before the days of each calendar view are rendered, and again on interactions such as hover and selection. Receives the `days` array and the calendar number (`0` for the first calendar, `1` for the second in range mode). Change the day objects, or return a new array, to customize the days. See [Manipulate the days in the calendar view](/web/components/date-picker/#manipulate-the-days-in-the-calendar-view).
     */
    onDaysRender?: (days: Array<DatePickerCalendarDay>, nr?: DatePickerCalendarProps['nr']) => Array<DatePickerCalendarDay> | void;
    /**
     * Will be called on a date change event. Returns an object. See Returned Object below.
     */
    onChange?: (event: DatePickerEvent<ChangeEvent<HTMLInputElement>>) => void;
    /**
     * Will be called on every input and date picker interaction. Returns an `object`. See Returned Object below.
     */
    onType?: (event: DatePickerEvent<ChangeEvent<HTMLInputElement>>) => void;
    /**
     * Will be called once date-picker is visible.
     */
    onOpen?: (event: DatePickerEvent<DisplayPickerEvent>) => void;
    /**
     * Will be called once date-picker is hidden.
     */
    onClose?: (event: DatePickerEvent<DisplayPickerEvent>) => void;
    /**
     * Will be called once a user presses the submit button.
     */
    onSubmit?: (event: DatePickerEvent<MouseEvent<HTMLButtonElement>>) => void;
    /**
     * Will be called once a user presses the cancel button.
     */
    onCancel?: (event: DatePickerEvent<MouseEvent<HTMLButtonElement>>) => void;
    /**
     * Will be called once a user presses the reset button. The date picker will revert to the value it had when first rendered. If no initial value was provided, the date is cleared.
     */
    onReset?: (event: DatePickerEvent<MouseEvent<HTMLButtonElement>>) => void;
    /**
     * Will be called once the input gets focus.
     */
    onFocus?: (event: DatePickerEvent<FocusEvent<HTMLElement>>) => void;
    /**
     * Will be called once the input loses focus.
     */
    onBlur?: (event: DatePickerEvent<FocusEvent<HTMLElement>>) => void;
    /**
     * Will be called when a key is pressed while the date input has focus. Call `event.preventDefault()` to keep the key from being typed, e.g. to set the date with a keyboard shortcut. Check `event.metaKey` and `event.ctrlKey` to leave browser shortcuts alone.
     */
    onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
    /**
     * Will be called when a key is released while the date input has focus.
     */
    onKeyUp?: (event: KeyboardEvent<HTMLElement>) => void;
    /** @internal */
    _omitInputShellClass?: boolean;
};
export type DatePickerAllProps = DatePickerProps & FormStatusBaseProps & SpacingProps & Omit<HTMLProps<HTMLElement>, 'ref' | 'children' | 'label' | 'size' | 'onChange' | 'onBlur' | 'onFocus' | 'onKeyDown' | 'onKeyUp' | 'onSubmit' | 'onReset' | 'start'>;
declare function DatePicker(externalProps: DatePickerAllProps): import("react").JSX.Element;
export default DatePicker;
