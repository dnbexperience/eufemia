import type { FieldStringProps as StringFieldProps } from '../String';
import type { Validator, ValidatorWithCustomValidators } from '../../types';
export type NameValidator = ValidatorWithCustomValidators<string, {
    nameValidator: Validator<string>;
}>;
export type CompanyNameValidator = ValidatorWithCustomValidators<string, {
    companyValidator: Validator<string>;
}>;
export type FieldNameProps = Omit<StringFieldProps, 'onBlurValidator'> & {
    onBlurValidator?: NameValidator | false;
};
export type FieldNameCompanyProps = Omit<StringFieldProps, 'onBlurValidator'> & {
    onBlurValidator?: ValidatorWithCustomValidators<string, {
        companyValidator: Validator<string>;
        /**
         * @deprecated Not provided by `Field.Name.Company`, use `companyValidator` instead. Only typed so validators typed as `NameValidator` still compile. This will be removed in v13.
         */
        nameValidator: Validator<string>;
    }> | false;
};
export declare const namePattern = "^(?!.*[-\\s]{2})[\\p{L}]([\\p{L}\\p{M}\\p{Zs}-]*[\\p{L}])?$";
export declare const companyPattern = "^(?!.*[-\\s]{2})(?!.*[\\.]{2})[\\p{L}\\p{N}]([\\p{L}\\p{N}\\p{P}\\p{Zs}.]*[\\p{L}\\p{N}])?$";
declare function Name(props: FieldNameProps): import("react").JSX.Element;
declare namespace Name {
    var First: (props: FieldNameProps) => import("react").JSX.Element;
    var Last: (props: FieldNameProps) => import("react").JSX.Element;
    var Company: (props: FieldNameCompanyProps) => import("react").JSX.Element;
}
export default Name;
