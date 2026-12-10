import type { FieldStringProps as StringFieldProps } from '../String';
import type { Validator, ValidatorWithCustomValidators } from '../../types';
export type OrganizationNumberValidator = ValidatorWithCustomValidators<string, {
    organizationNumberValidator: Validator<string>;
}>;
export type FieldOrganizationNumberProps = Omit<StringFieldProps, 'onBlurValidator'> & {
    validate?: boolean;
    omitMask?: boolean;
    onBlurValidator?: OrganizationNumberValidator | false;
};
declare function OrganizationNumber(props: FieldOrganizationNumberProps): import("react").JSX.Element;
export default OrganizationNumber;
