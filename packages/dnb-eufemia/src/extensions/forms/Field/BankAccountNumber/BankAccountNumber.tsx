import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { clsx } from 'clsx'
import type { FieldStringProps as StringFieldProps } from '../String'
import StringField from '../String'

import useTranslation from '../../hooks/useTranslation'
import type { Validator, ValidatorWithCustomValidators } from '../../types'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'
import type { BankAccountType } from '../../../../components/number-format/utils/formatBankAccountNumber'
import { norwegianBbanValidator } from './validators'
import { getMask, getInputMode, getWidth, hasVariableMask } from './masks'

export type { BankAccountType } from '../../../../components/number-format/utils/formatBankAccountNumber'

export type BankAccountNumberValidator = ValidatorWithCustomValidators<
  string,
  {
    bankAccountNumberValidator: Validator<string>
  }
>

export type FieldBankAccountNumberProps = Omit<
  StringFieldProps,
  'onBlurValidator'
> & {
  /**
   * Using this prop you can disable the default validation.
   */
  validate?: boolean
  /**
   * Shows the number without spaces or dashes between the digit groups, e.g. `12345678901` instead of `1234 56 78901`.
   */
  omitMask?: boolean
  /**
   * Custom validator function that is triggered when the user leaves a field (e.g., blurring a text input or closing a dropdown). The function can be either asynchronous or synchronous. The first parameter is the value, and the second parameter returns an object containing { errorMessages, connectWithPath, validators }. Defaults to bank account number validation, using `bankAccountNumberValidator`. Can be disabled using `false`.
   */
  onBlurValidator?: BankAccountNumberValidator | false

  /**
   * The type of bank account number, used for input mask, label, and formatting. Can be `norwegianBban`, `swedishBban`, `swedishBankgiro`, `swedishPlusgiro`, or `iban`. Validation is currently only supported for `norwegianBban`. Defaults to `norwegianBban`.
   */
  bankAccountType?: BankAccountType
}

function BankAccountNumber(props: FieldBankAccountNumberProps) {
  const translations = useTranslation().BankAccountNumber

  const {
    validate = true,
    omitMask = false,
    bankAccountType = 'norwegianBban',
    onChangeValidator,
    onBlurValidator: onBlurValidatorProp,
    label: labelProp,
    width,
    value,
    defaultValue,
    onChange: onChangeProp,
    onBlur: onBlurProp,
    ...restProps
  } = props

  const valueRef = useRef(value ?? defaultValue)
  const [maskValue, setMaskValue] = useState(value ?? defaultValue)

  useEffect(() => {
    valueRef.current = value ?? defaultValue
  }, [value, defaultValue])

  useEffect(() => {
    if (value !== undefined && hasVariableMask(bankAccountType)) {
      setMaskValue(value)
    }
  }, [value, bankAccountType])

  // Strip formatting characters while preserving letters for IBAN.
  const cleanValue = useCallback(
    (val: string) => {
      if (!val) {
        return val
      }
      if (bankAccountType === 'iban') {
        return val.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
      }
      return val.replace(/[^0-9]/g, '')
    },
    [bankAccountType]
  )

  // InputMasked's cleanedValue uses cleanNumber which strips non-numeric
  // characters (including letters). For IBAN values this removes the
  // country code prefix. We provide our own fromInput that cleans the
  // display value instead, preserving letters for IBAN.
  const fromInput = useCallback(
    (event: { value: string; cleanedValue?: string }) => {
      if (event?.value === '') {
        return restProps.emptyValue
      }
      return cleanValue(event?.value)
    },
    [cleanValue, restProps.emptyValue]
  )

  const handleChange = useCallback(
    (newValue: string) => {
      valueRef.current = newValue
      onChangeProp?.(newValue)
    },
    [onChangeProp]
  )

  const handleBlur = useCallback(
    (...args: Parameters<NonNullable<StringFieldProps['onBlur']>>) => {
      if (hasVariableMask(bankAccountType)) {
        setMaskValue(valueRef.current)
      }
      onBlurProp?.(...args)
    },
    [bankAccountType, onBlurProp]
  )

  const label = useMemo(() => {
    if (labelProp !== undefined) {
      return labelProp
    }

    switch (bankAccountType) {
      case 'swedishBban':
        return translations.labelSwedishBban
      case 'swedishBankgiro':
        return translations.labelSwedishBankgiro
      case 'swedishPlusgiro':
        return translations.labelSwedishPlusgiro
      case 'iban':
        return translations.labelIban
      default:
        return translations.label
    }
  }, [labelProp, bankAccountType, translations])

  const errorMessages = useMemo(() => {
    return {
      'Field.errorRequired': translations.errorRequired,
      'Field.errorPattern': translations.errorBankAccountNumber,
      ...props.errorMessages,
    }
  }, [
    translations.errorRequired,
    translations.errorBankAccountNumber,
    props.errorMessages,
  ])

  const bankAccountNumberValidator = useCallback(
    (value: string) => {
      if (bankAccountType !== 'norwegianBban') {
        return undefined
      }

      return norwegianBbanValidator(value, {
        errorBankAccountNumber: translations.errorBankAccountNumber,
        errorBankAccountNumberLength:
          translations.errorBankAccountNumberLength,
      })
    },
    [bankAccountType, translations]
  )

  const onBlurValidator = onBlurValidatorProp ?? bankAccountNumberValidator

  const mask = useMemo(
    () => getMask(bankAccountType, omitMask, maskValue),
    [bankAccountType, omitMask, maskValue]
  )

  const onBlurValidatorToUse =
    onBlurValidator === false ? undefined : onBlurValidator

  const stringFieldProps: StringFieldProps = {
    ...restProps,
    className: clsx(
      'dnb-forms-field-bank-account-number',
      restProps.className
    ),
    label,
    errorMessages,
    mask,
    allowOverflow: true,
    value,
    defaultValue,
    fromInput,
    onChange: handleChange,
    onBlur: handleBlur,
    width: width ?? getWidth(bankAccountType),
    inputMode: getInputMode(bankAccountType),
    onChangeValidator: validate ? onChangeValidator : undefined,
    onBlurValidator: validate ? onBlurValidatorToUse : undefined,
    exportValidators: { bankAccountNumberValidator },
  }

  return <StringField {...stringFieldProps} />
}

withComponentMarkers(BankAccountNumber, {
  _supportsSpacingProps: true,
})

export default BankAccountNumber
