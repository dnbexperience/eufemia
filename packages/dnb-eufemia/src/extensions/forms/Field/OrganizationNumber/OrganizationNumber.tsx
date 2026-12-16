import { useCallback, useMemo } from 'react'
import { clsx } from 'clsx'
import type { FieldStringProps as StringFieldProps } from '../String'
import StringField from '../String'
import { norwegianOrgNumberValidator } from './validators'
import useTranslation from '../../hooks/useTranslation'
import type { Validator, ValidatorWithCustomValidators } from '../../types'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'

export type OrganizationNumberValidator = ValidatorWithCustomValidators<
  string,
  {
    organizationNumberValidator: Validator<string>
  }
>
export type FieldOrganizationNumberProps = Omit<
  StringFieldProps,
  'onBlurValidator'
> & {
  /**
   * Using this prop you can disable the default validation.
   */
  validate?: boolean
  /**
   * Shows the number without spaces between the digit groups, e.g. `123456789` instead of `123 456 789`.
   */
  omitMask?: boolean
  /**
   * Custom validator function that is triggered when the user leaves a field (e.g., blurring a text input or closing a dropdown). The function can be either asynchronous or synchronous. The first parameter is the value, and the second parameter returns an object containing { errorMessages, connectWithPath, validators }. Defaults to organization number validation, using `organizationNumberValidator`. Can be disabled using `false`.
   */
  onBlurValidator?: OrganizationNumberValidator | false
}

function OrganizationNumber(props: FieldOrganizationNumberProps) {
  const translations = useTranslation().OrganizationNumber
  const { errorOrgNo, errorOrgNoLength, errorRequired, label } =
    translations

  const errorMessages = useMemo(
    () => ({
      'Field.errorRequired': errorRequired,
      'Field.errorPattern': errorOrgNo,
      ...props.errorMessages,
    }),
    [errorRequired, errorOrgNo, props.errorMessages]
  )

  const organizationNumberValidator = useCallback(
    (value: string) =>
      norwegianOrgNumberValidator(value, {
        errorOrgNo,
        errorOrgNoLength,
      }),
    [errorOrgNo, errorOrgNoLength]
  )

  const {
    validate = true,
    omitMask,
    onChangeValidator,
    onBlurValidator = organizationNumberValidator,
    label: labelProp,
    width,
  } = props

  const mask = useMemo(
    () =>
      omitMask
        ? [/\d/, /\d/, /\d/, /\d/, /\d/, /\d/, /\d/, /\d/, /\d/]
        : [/\d/, /\d/, /\d/, ' ', /\d/, /\d/, /\d/, ' ', /\d/, /\d/, /\d/],
    [omitMask]
  )

  const onBlurValidatorToUse =
    onBlurValidator === false ? undefined : onBlurValidator

  const StringFieldProps: StringFieldProps = {
    ...props,
    className: clsx(
      'dnb-forms-field-organization-number',
      props.className
    ),
    label: labelProp ?? label,
    errorMessages,
    mask,
    allowOverflow: true,
    width: width ?? 'medium',
    inputMode: 'numeric',
    onChangeValidator: validate ? onChangeValidator : undefined,
    onBlurValidator: validate ? onBlurValidatorToUse : undefined,
    exportValidators: { organizationNumberValidator },
  }

  return <StringField {...StringFieldProps} />
}

withComponentMarkers(OrganizationNumber, {
  _supportsSpacingProps: true,
})

export default OrganizationNumber
