import type { FieldStringProps as StringFieldProps } from '../String';
import type { Validator, ValidatorWithCustomValidators } from '../../types';
import { FormError } from '../../utils';
export type NationalIdentityNumberValidator = ValidatorWithCustomValidators<string, {
    dnrValidator: Validator<string>;
    fnrValidator: Validator<string>;
    dnrAndFnrValidator: Validator<string>;
}>;
export type FieldNationalIdentityNumberProps = Omit<StringFieldProps, 'onBlurValidator'> & {
    omitMask?: boolean;
    validate?: boolean;
    onBlurValidator?: NationalIdentityNumberValidator | false;
};
declare function NationalIdentityNumber(props: FieldNationalIdentityNumberProps): import("react").JSX.Element;
export declare function getAgeByBirthDate(birthDate: Date, today?: Date): number;
export declare function getBirthDateByFnrOrDnr(value: string): Date;
export declare function createMinimumAgeValidator(age: number, getToday?: () => Date): (value: string) => FormError;
export declare function createMinimumAgeVerifier(age: number, getToday?: () => Date): (value: string) => boolean;
export default NationalIdentityNumber;
