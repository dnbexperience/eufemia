import { useCallback, useMemo } from 'react'
import type { FieldStringProps as StringFieldProps } from '../String'
import StringField from '../String'
import { validateDnr, validateFnr, validateDnrAndFnr } from './validators'
import type { Validator, ValidatorWithCustomValidators } from '../../types'
import { FormError } from '../../utils'
import useTranslation from '../../hooks/useTranslation'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'

export type NationalIdentityNumberValidator =
  ValidatorWithCustomValidators<
    string,
    {
      dnrValidator: Validator<string>
      fnrValidator: Validator<string>
      dnrAndFnrValidator: Validator<string>
    }
  >

export type FieldNationalIdentityNumberProps = Omit<
  StringFieldProps,
  'onBlurValidator'
> & {
  /**
   * Shows the number without the space between the digit groups, e.g. `12345678901` instead of `123456 78901`.
   */
  omitMask?: boolean
  /**
   * Using this prop you can disable the default validation.
   */
  validate?: boolean
  /**
   * Custom validator function that is triggered when the user leaves a field (e.g., blurring a text input or closing a dropdown). The function can be either asynchronous or synchronous. The first parameter is the value, and the second parameter returns an object containing { errorMessages, connectWithPath, validators }. Defaults to validation of the identification number (national identity numbers and D numbers), using `dnrAndFnrValidator`. Can be disabled using `false`.
   */
  onBlurValidator?: NationalIdentityNumberValidator | false
}

function NationalIdentityNumber(props: FieldNationalIdentityNumberProps) {
  const translations = useTranslation().NationalIdentityNumber
  const {
    label,
    errorRequired,
    errorFnr,
    errorFnrLength,
    errorDnr,
    errorDnrLength,
  } = translations
  const errorMessages = useMemo(
    () => ({
      'Field.errorRequired': errorRequired,
      'Field.errorPattern': errorFnr,
      ...props.errorMessages,
    }),
    [errorRequired, errorFnr, props.errorMessages]
  )

  const fnrValidator = useCallback(
    (value: string) => validateFnr(value, { errorFnr, errorFnrLength }),
    [errorFnr, errorFnrLength]
  )

  const dnrValidator = useCallback(
    (value: string) => validateDnr(value, { errorDnr, errorDnrLength }),
    [errorDnr, errorDnrLength]
  )

  const dnrAndFnrValidator = useCallback(
    (value: string) =>
      validateDnrAndFnr(value, {
        errorFnr,
        errorFnrLength,
        errorDnr,
        errorDnrLength,
      }),
    [errorFnr, errorFnrLength, errorDnr, errorDnrLength]
  )

  const {
    validate = true,
    omitMask,
    onChangeValidator,
    onBlurValidator = dnrAndFnrValidator,
    width,
    label: labelProp,
  } = props

  const mask = useMemo(
    () =>
      omitMask
        ? Array(11).fill(/\d/)
        : [
            /\d/,
            /\d/,
            /\d/,
            /\d/,
            /\d/,
            /\d/,
            ' ',
            /\d/,
            /\d/,
            /\d/,
            /\d/,
            /\d/,
          ],
    [omitMask]
  )

  const onBlurValidatorToUse =
    onBlurValidator === false ? undefined : onBlurValidator

  const StringFieldProps: StringFieldProps = {
    ...props,
    label: labelProp ?? label,
    errorMessages,
    mask,
    allowOverflow: true,
    width: width ?? 'medium',
    inputMode: 'numeric',
    onChangeValidator: validate ? onChangeValidator : undefined,
    onBlurValidator: validate ? onBlurValidatorToUse : undefined,
    exportValidators: {
      dnrValidator,
      fnrValidator,
      dnrAndFnrValidator,
    },
  }

  return <StringField {...StringFieldProps} />
}

export function getAgeByBirthDate(
  birthDate: Date,
  today = new Date()
): number {
  const age = today.getFullYear() - birthDate.getFullYear()
  const month = today.getMonth() - birthDate.getMonth()
  const day = today.getDate() - birthDate.getDate()

  if (month < 0 || (month === 0 && day < 0)) {
    return age - 1
  }

  return age
}

export function getBirthDateByFnrOrDnr(value: string) {
  if (value === undefined) {
    return undefined // stop here
  }

  const yearPart = value.substring(4, 6)
  const year = Number.parseInt(yearPart, 10)
  const individualDigit = Number.parseInt(value.substring(6, 7), 10)

  // Skatteetaten's ranges for the individual number (digits 7–9), see
  // § 2-2-1 and § 2-2-2 in Folkeregisterhåndboken:
  // https://www.skatteetaten.no/rettskilder/type/handboker/folkeregisterhandboken/gjeldende/kapittel2-registreringspliktige-personer-identifikasjonsnummer/ID-2-2.001/ID-2-2.006/
  // Only its first digit is needed: 000–499 → 1900s, 900–999 with year
  // 40–99 → 1900s, 500–749 with year 54–99 → 1800s, and otherwise 2000s.
  // D-numbers (§ 2-2-2) use 000–499 before 2000 and 500–999 after, which
  // gives the same century for every D-number issued so far.
  // Numbers issued from 2032 no longer indicate the century:
  // https://skatteetaten.github.io/folkeregisteret-api-dokumentasjon/nytt-fodselsnummer-fra-2032/
  const century =
    individualDigit < 5 || (individualDigit === 9 && year >= 40)
      ? 1900
      : individualDigit < 8 && year >= 54
        ? 1800
        : 2000

  const month = Number.parseInt(value.substring(2, 4), 10)

  const differentiatorValue =
    value.length > 0
      ? Number.parseInt(value.substring(0, 1), 10)
      : undefined
  const isDnr = differentiatorValue && differentiatorValue > 3

  // D-numbers add 40 to the day: https://lovdata.no/forskrift/1995-02-14-125
  const day = isDnr
    ? Number.parseInt(value.substring(0, 2), 10) - 40
    : Number.parseInt(value.substring(0, 2), 10)

  return new Date(century + year, month - 1, day)
}

export function createMinimumAgeValidator(
  age: number,
  getToday: () => Date = () => new Date()
) {
  return (value: string) => {
    if (typeof value !== 'string') {
      return undefined // stop here
    }

    const identificationNumberIs7DigitsOrMore = value?.length >= 7

    if (!identificationNumberIs7DigitsOrMore) {
      return new FormError(
        'NationalIdentityNumber.errorMinimumAgeValidatorLength'
      )
    }

    if (identificationNumberIs7DigitsOrMore) {
      const date = getBirthDateByFnrOrDnr(value)
      if (getAgeByBirthDate(date, getToday()) >= age) {
        return undefined // stop here
      }
    }

    return new FormError(
      'NationalIdentityNumber.errorMinimumAgeValidator',
      { messageValues: { age: String(age) } }
    )
  }
}

export function createMinimumAgeVerifier(
  age: number,
  getToday?: () => Date
) {
  const validator = createMinimumAgeValidator(age, getToday)
  return (value: string) => {
    if (value?.length >= 7) {
      return !(validator(value) instanceof Error)
    }

    return false
  }
}

withComponentMarkers(NationalIdentityNumber, {
  _supportsSpacingProps: true,
})

export default NationalIdentityNumber
