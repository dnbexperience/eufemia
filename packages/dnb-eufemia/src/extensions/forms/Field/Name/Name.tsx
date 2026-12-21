import { useCallback, useMemo } from 'react'
import type { FieldStringProps as StringFieldProps } from '../String'
import StringField from '../String'
import useTranslation from '../../hooks/useTranslation'
import type { Validator, ValidatorWithCustomValidators } from '../../types'
import { FormError } from '../../utils'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'

export type NameValidator = ValidatorWithCustomValidators<
  string,
  {
    nameValidator: Validator<string>
  }
>

export type CompanyNameValidator = ValidatorWithCustomValidators<
  string,
  {
    companyValidator: Validator<string>
  }
>

export type FieldNameProps = Omit<StringFieldProps, 'onBlurValidator'> & {
  /**
   * Custom validator function that is triggered when the user leaves a field (e.g., blurring a text input). The function can be either asynchronous or synchronous. The first parameter is the value, and the second parameter returns an object containing { errorMessages, connectWithPath, validators }. Defaults to name validation, using `nameValidator`. For `Field.Name.Company` it uses `companyValidator`. The built-in validator always runs first, and your function only runs when it passes. Can be disabled using `false`.
   */
  onBlurValidator?: NameValidator | false
}

export type FieldNameCompanyProps = Omit<
  StringFieldProps,
  'onBlurValidator'
> & {
  // TODO: In v13, narrow this to `CompanyNameValidator | false`
  /**
   * Custom validator function that is triggered when the user leaves a field (e.g., blurring a text input). The function can be either asynchronous or synchronous. The first parameter is the value, and the second parameter returns an object containing { errorMessages, connectWithPath, validators }. Defaults to name validation, using `nameValidator`. For `Field.Name.Company` it uses `companyValidator`. The built-in validator always runs first, and your function only runs when it passes. Can be disabled using `false`.
   */
  onBlurValidator?:
    | ValidatorWithCustomValidators<
        string,
        {
          companyValidator: Validator<string>

          /**
           * @deprecated Not provided by `Field.Name.Company`, use `companyValidator` instead. Only typed so validators typed as `NameValidator` still compile. This will be removed in v13.
           */
          nameValidator: Validator<string>
        }
      >
    | false
}

// Pattern for first and last names: must start with a letter, and each letter may be followed by
// combining marks (e.g. "e" + U+0301). A single apostrophe (' or ’), space or hyphen may separate
// two letters, so "O'Connor" and "Anne-Marie" are valid, but "O''Connor" and "Anne- Marie" are not.
// Digits, dots and trailing separators (e.g. ending with '-') are not allowed.
export const namePattern = "^\\p{L}\\p{M}*(?:['’\\p{Zs}-]?\\p{L}\\p{M}*)*$"

// Pattern for company names: must start and end with a letter or number.
// Disallow consecutive hyphens/spaces or dots. Allow letters, numbers, punctuation marks, spaces, and dots in between.
export const companyPattern =
  '^(?!.*[-\\s]{2})(?!.*[\\.]{2})[\\p{L}\\p{N}]([\\p{L}\\p{N}\\p{P}\\p{Zs}.]*[\\p{L}\\p{N}])?$'

function Name(props: FieldNameProps) {
  const translations = useTranslation().Name
  const {
    onBlurValidator: onBlurValidatorProp,
    minLength: minLengthProp = 1,
    ...otherProps
  } = props

  const nameValidator = useCallback((value: string) => {
    if (value !== undefined) {
      if (value === '') {
        return undefined // Allow empty values (required validation handles this)
      }
      if (!new RegExp(namePattern, 'u').test(value)) {
        return new FormError('Field.errorPattern')
      }
    }

    return undefined
  }, [])

  const onBlurValidator = useMemo(() => {
    if (onBlurValidatorProp === false) {
      return undefined
    }

    if (typeof onBlurValidatorProp === 'function') {
      // Prioritize the internal validator first; only then run the external one
      return (value: string, args) => {
        const coreResult = nameValidator(value)
        if (coreResult instanceof Error) {
          return coreResult
        }
        return onBlurValidatorProp(value, args)
      }
    }

    return nameValidator
  }, [onBlurValidatorProp, nameValidator])

  const StringFieldProps: StringFieldProps = {
    label: translations.label,
    trim: true,
    autoComplete: 'name',
    minLength: minLengthProp,
    ...otherProps,
    // Only use onBlurValidator (not onChangeValidator) to allow trim to happen first
    onBlurValidator,
    exportValidators: { nameValidator },
  }

  return <StringField {...StringFieldProps} />
}
withComponentMarkers(Name, { _supportsSpacingProps: true })

Name.First = function FirstName(props: FieldNameProps) {
  const translations = useTranslation().FirstName
  const errorMessages = useMemo(() => {
    return {
      'Field.errorRequired': translations.errorRequired,
      'Field.errorPattern': translations.errorPattern,
      ...props.errorMessages,
    }
  }, [
    props.errorMessages,
    translations.errorPattern,
    translations.errorRequired,
  ])

  const nameProps: FieldNameProps = {
    label: translations.label,
    autoComplete: 'given-name',
    ...props,
    errorMessages,
  }

  return <Name {...nameProps} />
}
Name.First['_supportsSpacingProps'] = true

Name.Last = function LastName(props: FieldNameProps) {
  const translations = useTranslation().LastName
  const errorMessages = useMemo(() => {
    return {
      'Field.errorRequired': translations.errorRequired,
      'Field.errorPattern': translations.errorPattern,
      ...props.errorMessages,
    }
  }, [
    props.errorMessages,
    translations.errorPattern,
    translations.errorRequired,
  ])

  const nameProps: FieldNameProps = {
    label: translations.label,
    autoComplete: 'family-name',
    ...props,
    errorMessages,
  }

  return <Name {...nameProps} />
}
Name.Last['_supportsSpacingProps'] = true

Name.Company = function CompanyName(props: FieldNameCompanyProps) {
  const translations = useTranslation().CompanyName
  const {
    onBlurValidator: onBlurValidatorProp,
    minLength: minLengthProp = 3,
    ...otherProps
  } = props

  const errorMessages = useMemo(() => {
    return {
      'Field.errorRequired': translations.errorRequired,
      ...props.errorMessages,
    }
  }, [props.errorMessages, translations.errorRequired])

  const companyValidator = useCallback((value: string) => {
    if (value !== undefined) {
      if (value === '') {
        return undefined // Allow empty values (required validation handles this)
      }
      if (!new RegExp(companyPattern, 'u').test(value)) {
        return new FormError('Field.errorPattern')
      }
    }

    return undefined
  }, [])

  const onBlurValidator = useMemo(() => {
    if (onBlurValidatorProp === false) {
      return undefined
    }

    if (typeof onBlurValidatorProp === 'function') {
      // Prioritize the internal validator first; only then run the external one
      return (value: string, args) => {
        const coreResult = companyValidator(value)
        if (coreResult instanceof Error) {
          return coreResult
        }
        return onBlurValidatorProp(value, args)
      }
    }

    return companyValidator
  }, [onBlurValidatorProp, companyValidator])

  const StringFieldProps: StringFieldProps = {
    label: translations.label,
    autoComplete: 'organization',
    minLength: minLengthProp,
    ...otherProps,
    errorMessages,
    // Only use onBlurValidator (not onChangeValidator) to allow trim to happen first
    onBlurValidator,
    exportValidators: { companyValidator },
  }

  return <StringField {...StringFieldProps} />
}
Name.Company['_supportsSpacingProps'] = true

export default Name
