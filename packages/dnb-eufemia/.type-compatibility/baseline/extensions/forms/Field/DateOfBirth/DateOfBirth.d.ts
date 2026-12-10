import { DEFAULT_DATE_FORMAT } from './validators';
import type { FieldPropsWithExtraValue, Validator, ValidatorWithCustomValidators } from '../../types';
export type AdditionalArgs = {
    day: string;
    month: string;
    year: string;
};
export type DateOfBirthValidator = ValidatorWithCustomValidators<string, {
    dateOfBirthValidator: Validator<string>;
}>;
export type FieldDateOfBirthProps = Omit<FieldPropsWithExtraValue<string, AdditionalArgs, undefined | string>, 'layout' | 'layoutOptions'> & {
    validate?: boolean;
    dateFormat?: string;
    onDayChange?: (value: string | undefined) => void;
    onMonthChange?: (value: string | undefined) => void;
    onYearChange?: (value: string | undefined) => void;
    onBlurValidator?: DateOfBirthValidator | false;
};
export { DEFAULT_DATE_FORMAT };
declare function DateOfBirth(props: FieldDateOfBirthProps): import("react").JSX.Element;
export default DateOfBirth;
