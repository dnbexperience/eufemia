import type { FieldProps, Validator, ValidatorWithCustomValidators } from '../../types';
import type { SegmentedFieldProps } from '../../../../components/input-masked/segmented-field/SegmentedField';
export type ExpiryValidator = ValidatorWithCustomValidators<string, {
    expiryValidator: Validator<string>;
}>;
export type ExpiryProps = Omit<FieldProps<string, undefined | ''>, 'width' | 'contentWidth'> & {
    /**
     * The size of the component.
     */
    size?: SegmentedFieldProps<'month' | 'year'>['size'];
};
declare function Expiry(props?: ExpiryProps): import("react").JSX.Element;
declare namespace Expiry {
    var _supportsEufemiaSpacingProps: boolean;
}
export default Expiry;
