import { useCallback, useContext, useMemo } from 'react'
import { clsx } from 'clsx'
import type { FieldBlockProps } from '../../FieldBlock'
import DataContext from '../../DataContext/Context'
import type { FieldStringProps as StringFieldProps } from '../String'
import StringField from '../String'
import CompositionField from '../Composition'
import type {
  CountryCode,
  Validator,
  ValidatorWithCustomValidators,
} from '../../types'
import useTranslation from '../../hooks/useTranslation'
import useDataValue from '../../hooks/useDataValue'
import { isPath } from '../../utils/json-pointer'
import { COUNTRY as defaultCountry } from '../../../../shared/defaults'
import type { SpacingProps } from '../../../../shared/types'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'
import { postalCodeValidator as validatePostalCode } from './validators'

export type PostalCodeAndCityValidator = ValidatorWithCustomValidators<
  string,
  {
    postalCodeValidator: Validator<string>
  }
>

export type FieldPostalCodeAndCityProps = Pick<
  FieldBlockProps,
  | 'error'
  | 'warning'
  | 'info'
  | 'width'
  | 'className'
  | 'help'
  | keyof SpacingProps
> & {
  /**
   * Properties for the [Field.String](/web/forms/base-fields/String/) component for postal code.
   */
  postalCode?: Omit<StringFieldProps, 'onBlurValidator'> & {
    onBlurValidator?: PostalCodeAndCityValidator | false
  }
  /**
   * Properties for the [Field.String](/web/forms/base-fields/String/) component for city.
   */
  city?: StringFieldProps
} & {
  /**
   * Defines which country the postal code and city is for, based on the [ISO 3166-1 alpha-2 code](https://en.wikipedia.org/wiki/ISO_3166-1_alpha-2) e.g. `NO`, `DE` etc. `NO`, `DK` and `CH` get a four-digit postal code mask and validation, and only `NO` limits the city to Norwegian letters, spaces and hyphens. Any other value, or a path that has no value, removes these rules. You can also use the value of another field to define the countryCode, by using a path value e.g. `/myCountryCodePath`. Defaults to the `countryCode` of `Form.Handler`, or `NO`.
   */
  countryCode?: CountryCode
} & Pick<StringFieldProps, 'size'>

// Countries that use a four-digit postal code (0000-9999).
const fourDigitPatternCountries: CountryCode[] = [
  defaultCountry,
  'DK',
  'CH',
]

function PostalCodeAndCity(props: FieldPostalCodeAndCityProps) {
  const translations = useTranslation()
  const countryCodeFromProvider = useContext(DataContext)?.countryCode

  const {
    postalCode = {},
    city = {},
    help,
    width = 'large',
    countryCode = countryCodeFromProvider ?? defaultCountry,
    size,
    className,
    ...compositionFieldProps
  } = props

  const countryCodePath = isPath(countryCode) ? countryCode : undefined
  const { value: countryCodePathValue, getSourceValue } =
    useDataValue(countryCodePath)
  const countryCodeValue = countryCodePath
    ? countryCodePathValue
    : getSourceValue(countryCode)

  const handleCityDefaults = useCallback(
    (city: StringFieldProps) => {
      const props: StringFieldProps = {}

      switch (countryCodeValue) {
        case defaultCountry: {
          props.pattern = '^[A-Za-zÆØÅæøå -]+$'
          break
        }
      }

      return { ...props, ...city }
    },
    [countryCodeValue]
  )

  const {
    pattern: cityPattern,
    className: cityClassName,
    label: cityLabel,
    width: cityWidth,
    errorMessages: cityErrorMessages,
    ...cityProps
  } = handleCityDefaults(city)

  const usesFourDigitPattern =
    fourDigitPatternCountries.includes(countryCodeValue)

  const postalCodeValidator = useCallback<Validator<string>>(
    (value) => {
      if (!usesFourDigitPattern) {
        return undefined
      }

      return validatePostalCode(value)
    },
    [usesFourDigitPattern]
  )

  const onBlurValidator = postalCode.onBlurValidator ?? postalCodeValidator
  const onBlurValidatorToUse =
    onBlurValidator === false ? undefined : onBlurValidator

  const handlePostalCodeDefaults = useCallback(
    (
      postalCode: NonNullable<FieldPostalCodeAndCityProps['postalCode']>
    ) => {
      const props: StringFieldProps = {}

      if (usesFourDigitPattern) {
        props.mask = [/\d/, /\d/, /\d/, /\d/]
        props.pattern = '^[0-9]{4}$'
      } else {
        props.width = '8rem'
      }

      return { ...props, ...postalCode }
    },
    [usesFourDigitPattern]
  )

  const {
    mask: postalCodeMask,
    pattern: postalCodePattern,
    placeholder: postalCodePlaceHolder,
    className: postalCodeClassName,
    label: postalCodeLabel,
    width: postalCodeWidth,
    errorMessages: postalCodeErrorMessages,
    ...postalCodeProps
  } = handlePostalCodeDefaults(postalCode)

  return (
    <CompositionField
      className={clsx('dnb-forms-field-postal-code-and-city', className)}
      {...compositionFieldProps}
      width={width}
    >
      <StringField
        size={size}
        className={clsx(
          'dnb-forms-field-postal-code-and-city__postal-code',
          postalCodeClassName
        )}
        label={postalCodeLabel ?? translations.PostalCode.label}
        mask={postalCodeMask}
        allowOverflow
        pattern={postalCodePattern}
        placeholder={postalCodePlaceHolder}
        errorMessages={useMemo(
          () => ({
            'Field.errorRequired': translations.PostalCode.errorRequired,
            'Field.errorPattern': translations.PostalCode.errorPattern,
            ...postalCodeErrorMessages,
          }),
          [
            postalCodeErrorMessages,
            translations.PostalCode.errorPattern,
            translations.PostalCode.errorRequired,
          ]
        )}
        width={postalCodeWidth ?? false}
        inputClassName="dnb-forms-field-postal-code-and-city__postal-code-input"
        inputMode="numeric"
        autoComplete="postal-code"
        data-country-code={countryCode}
        {...postalCodeProps}
        exportValidators={{ postalCodeValidator }}
        onBlurValidator={onBlurValidatorToUse}
      />

      <StringField
        help={help}
        size={size}
        className={clsx(
          'dnb-forms-field-postal-code-and-city__city',
          cityClassName
        )}
        label={cityLabel ?? translations.City.label}
        errorMessages={useMemo(
          () => ({
            'Field.errorRequired': translations.City.errorRequired,
            'Field.errorPattern': translations.City.errorPattern,
            ...cityErrorMessages,
          }),
          [
            cityErrorMessages,
            translations.City.errorPattern,
            translations.City.errorRequired,
          ]
        )}
        pattern={cityPattern}
        trim
        width={cityWidth ?? 'stretch'}
        inputClassName="dnb-forms-field-postal-code-and-city__city-input"
        autoComplete="address-level2"
        {...cityProps}
      />
    </CompositionField>
  )
}

withComponentMarkers(PostalCodeAndCity, {
  _supportsSpacingProps: undefined,
})

export default PostalCodeAndCity
