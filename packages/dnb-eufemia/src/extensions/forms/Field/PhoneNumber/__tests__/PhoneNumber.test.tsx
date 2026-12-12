import { act, useEffect, useState } from 'react'
import { isCI } from 'repo-utils'
import { axeComponent } from '../../../../../core/test-utils/testSetup'
import { fireEvent, render, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SharedProvider from '../../../../../shared/Provider'
import type { JSONSchema } from '../../..'
import { Field, Form, DataContext } from '../../..'
import { makeAjvInstance } from '../../../ajv'
import locales from '../../../constants/locales'
import DrawerListProvider from '../../../../../fragments/drawer-list/DrawerListProvider'
import type { AdditionalArgs } from '../PhoneNumber'
import type { ComponentMarkers } from '../../../../../shared/helpers/withComponentMarkers'

const nbNO = locales['nb-NO']
const enGB = locales['en-GB']

describe('Field.PhoneNumber', { retry: isCI ? 5 : 0 }, () => {
  it('should keep the country code label above the field inside a horizontal formElement Provider', () => {
    render(
      <SharedProvider formElement={{ labelDirection: 'horizontal' }}>
        <Field.PhoneNumber />
      </SharedProvider>
    )

    const countryCode = document.querySelector(
      '.dnb-forms-field-phone-number__country-code'
    )

    expect(countryCode).not.toHaveClass('dnb-autocomplete--horizontal')
    expect(countryCode).toHaveClass('dnb-autocomplete--vertical')
  })

  it('should default to 47', () => {
    render(<Field.PhoneNumber />)

    const codeElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )

    fireEvent.mouseDown(codeElement)

    const selectedItemElement = document.querySelector(
      '.dnb-drawer-list__option.dnb-drawer-list__option--selected'
    )

    expect(selectedItemElement).toBeInTheDocument()
    expect(selectedItemElement.textContent).toContain('Norge+47')
  })

  it('should use nb-NO by default', () => {
    render(<Field.PhoneNumber />)

    const codeElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )

    fireEvent.mouseDown(codeElement)

    const selectedItemElement = document.querySelector(
      '.dnb-drawer-list__option.dnb-drawer-list__option--selected'
    )

    expect(selectedItemElement.textContent).toBe('Norge+47')
  })

  it('should support size', () => {
    render(<Field.PhoneNumber size="large" />)

    const autocompleteElement: HTMLInputElement = document.querySelector(
      '.dnb-autocomplete'
    )
    expect(autocompleteElement.classList).toContain(
      'dnb-autocomplete--large'
    )

    const fieldPhoneNumberElement: HTMLInputElement =
      document.querySelector('.dnb-forms-field-phone-number')
    expect(fieldPhoneNumberElement.classList).toContain(
      'dnb-forms-field-block--label-height-large'
    )

    const fieldPhoneNumberNumberElement: HTMLInputElement =
      document.querySelector('.dnb-forms-field-phone-number__number')
    expect(fieldPhoneNumberNumberElement.classList).toContain(
      'dnb-forms-field-block--label-height-large'
    )
  })

  it('should support disabled prop', () => {
    const { rerender } = render(
      <Field.PhoneNumber label="Disabled label" disabled />
    )

    const labelElement = () => document.querySelector('label')

    expect(labelElement()).toHaveAttribute('disabled')

    rerender(<Field.PhoneNumber label="Disabled label" />)

    expect(labelElement()).not.toHaveAttribute('disabled')
  })

  it('should set correct class when labelSrOnly is true on FieldBlock', () => {
    render(<Field.PhoneNumber label="Phone Number Field" labelSrOnly />)

    const fieldBlock = document.querySelector(
      '.dnb-forms-field-phone-number'
    ) as HTMLElement
    const legend = fieldBlock.querySelector('legend')
    expect(legend).toBeInTheDocument()
    expect(legend).toHaveClass('dnb-sr-only')
    expect(legend).not.toHaveClass('dnb-form-label--interactive')

    // Individual field labels should not have sr-only class
    const countryCodeField = document.querySelector(
      '.dnb-forms-field-phone-number__country-code'
    )
    const countryCodeLabel = countryCodeField.querySelector('label')
    expect(countryCodeLabel).not.toHaveClass('dnb-sr-only')

    const numberField = document.querySelector(
      '.dnb-forms-field-phone-number__number'
    )
    const numberFieldLabel = numberField.querySelector('label')
    expect(numberFieldLabel).not.toHaveClass('dnb-sr-only')
  })

  it('should not have label on FieldBlock by default', () => {
    render(<Field.PhoneNumber />)

    const fieldBlock = document.querySelector(
      '.dnb-forms-field-phone-number'
    ) as HTMLElement
    // CompositionField always renders as fieldset when asFieldset is true
    expect(fieldBlock.tagName).toBe('FIELDSET')
    // But when label is undefined, there should be no legend
    const legend = fieldBlock.querySelector('legend')
    expect(legend).not.toBeInTheDocument()
  })

  it('should forward label prop to FieldBlock', () => {
    render(<Field.PhoneNumber label="Custom Phone Number" />)

    const fieldBlock = document.querySelector(
      '.dnb-forms-field-phone-number'
    ) as HTMLElement
    // When label is provided, it should render as fieldset with legend
    expect(fieldBlock.tagName).toBe('FIELDSET')
    const legend = fieldBlock.querySelector('legend')
    expect(legend).toBeInTheDocument()
    expect(legend).toHaveTextContent('Custom Phone Number')
  })

  it('should use numberLabel for number field with defaultLabel as default', () => {
    render(<Field.PhoneNumber />)

    const numberField = document.querySelector(
      '.dnb-forms-field-phone-number__number'
    )
    const numberFieldLabel = numberField.querySelector('label')
    expect(numberFieldLabel).toHaveTextContent(
      nbNO.PhoneNumber.numberLabel
    )
  })

  it('should use custom numberLabel for number field', () => {
    render(<Field.PhoneNumber numberLabel="Phone Number Input" />)

    const numberField = document.querySelector(
      '.dnb-forms-field-phone-number__number'
    )
    const numberFieldLabel = numberField.querySelector('label')
    expect(numberFieldLabel).toHaveTextContent('Phone Number Input')
  })

  it('should hide number label with sr-only when numberLabel is false', () => {
    render(<Field.PhoneNumber numberLabel={false} />)

    const numberField = document.querySelector(
      '.dnb-forms-field-phone-number__number'
    )
    const numberFieldLabel = numberField.querySelector('label')
    expect(numberFieldLabel).toBeInTheDocument()
    expect(numberFieldLabel).toHaveClass('dnb-sr-only')
    expect(numberFieldLabel).toHaveTextContent(
      nbNO.PhoneNumber.numberLabel
    )
  })

  it('should hide country code label with sr-only when countryCodeLabel is false', () => {
    render(<Field.PhoneNumber countryCodeLabel={false} />)

    const countryCodeField = document.querySelector(
      '.dnb-forms-field-phone-number__country-code'
    )
    const countryCodeLabel = countryCodeField.querySelector('label')
    expect(countryCodeLabel).toBeInTheDocument()
    expect(countryCodeLabel).toHaveClass('dnb-sr-only')
    expect(countryCodeLabel).toHaveTextContent(
      nbNO.PhoneNumber.countryCodeLabel
    )
  })

  it('should use label on FieldBlock and numberLabel on number field independently', () => {
    render(
      <Field.PhoneNumber
        label="Phone Number Field"
        numberLabel="Number Input"
      />
    )

    const fieldBlock = document.querySelector(
      '.dnb-forms-field-phone-number'
    ) as HTMLElement
    // When label is provided, it should render as fieldset with legend
    expect(fieldBlock.tagName).toBe('FIELDSET')
    const legend = fieldBlock.querySelector('legend')
    expect(legend).toBeInTheDocument()
    expect(legend).toHaveTextContent('Phone Number Field')

    const numberField = document.querySelector(
      '.dnb-forms-field-phone-number__number'
    )
    const numberFieldLabel = numberField.querySelector('label')
    expect(numberFieldLabel).toHaveTextContent('Number Input')
  })

  it('should support ReactNode for numberLabel', () => {
    render(
      <Field.PhoneNumber
        numberLabel={
          <span>
            Phone <strong>Number</strong>
          </span>
        }
      />
    )

    const numberField = document.querySelector(
      '.dnb-forms-field-phone-number__number'
    )
    const numberFieldLabel = numberField.querySelector('label')
    expect(numberFieldLabel).toHaveTextContent('Phone Number')
    expect(numberFieldLabel.querySelector('strong')).toHaveTextContent(
      'Number'
    )
  })

  it('should forward labelDescription prop to FieldBlock', () => {
    render(
      <Field.PhoneNumber
        label="Phone Number Field"
        labelDescription="This is a label description"
      />
    )

    const fieldBlock = document.querySelector(
      '.dnb-forms-field-phone-number'
    ) as HTMLElement
    const legend = fieldBlock.querySelector('legend')
    expect(legend).toBeInTheDocument()
    expect(legend).toHaveTextContent('Phone Number Field')

    const labelDescription = fieldBlock.querySelector(
      '.dnb-forms-field-block__label__description'
    )
    expect(labelDescription).toBeInTheDocument()
    expect(labelDescription).toHaveTextContent(
      'This is a label description'
    )
  })

  it('should support labelDescription with numberLabel and countryCodeLabel set to false', () => {
    render(
      <Field.PhoneNumber
        label="Phone Number Field"
        labelDescription="Additional label description that will stretch all the way down here"
        numberLabel={false}
        countryCodeLabel={false}
      />
    )

    const fieldBlock = document.querySelector(
      '.dnb-forms-field-phone-number'
    ) as HTMLElement
    const legend = fieldBlock.querySelector('legend')
    expect(legend).toBeInTheDocument()
    expect(legend).toHaveTextContent('Phone Number Field')

    const labelDescription = fieldBlock.querySelector(
      '.dnb-forms-field-block__label__description'
    )
    expect(labelDescription).toBeInTheDocument()
    expect(labelDescription).toHaveTextContent(
      'Additional label description that will stretch all the way down here'
    )

    // Verify individual field labels are hidden with sr-only (not removed)
    const countryCodeField = document.querySelector(
      '.dnb-forms-field-phone-number__country-code'
    )
    const countryCodeLabel = countryCodeField.querySelector('label')
    expect(countryCodeLabel).toBeInTheDocument()
    expect(countryCodeLabel).toHaveClass('dnb-sr-only')

    const numberField = document.querySelector(
      '.dnb-forms-field-phone-number__number'
    )
    const numberFieldLabel = numberField.querySelector('label')
    expect(numberFieldLabel).toBeInTheDocument()
    expect(numberFieldLabel).toHaveClass('dnb-sr-only')
  })

  it('should forward labelSrOnly prop to FieldBlock', () => {
    render(<Field.PhoneNumber label="Phone Number Field" labelSrOnly />)

    const fieldBlock = document.querySelector(
      '.dnb-forms-field-phone-number'
    ) as HTMLElement
    const legend = fieldBlock.querySelector('legend')
    expect(legend).toBeInTheDocument()
    expect(legend).toHaveClass('dnb-sr-only')
    expect(legend).toHaveTextContent('Phone Number Field')
  })

  it('should add (optional) text to the number label if required={false}', () => {
    render(
      <Form.Handler required>
        <Field.PhoneNumber required={false} />
      </Form.Handler>
    )

    const codeElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code'
    ) as HTMLInputElement
    const numberElement = document.querySelector(
      '.dnb-forms-field-phone-number__number'
    ) as HTMLInputElement

    expect(codeElement.querySelector('label')).not.toHaveTextContent(
      `${nbNO.Field.optionalLabelSuffix}`
    )
    expect(numberElement.querySelector('label')).toHaveTextContent(
      `${nbNO.PhoneNumber.numberLabel} ${nbNO.Field.optionalLabelSuffix}`
    )

    // Use "textContent" to check against non-breaking space
    expect(numberElement.querySelector('label').textContent).toBe(
      `${nbNO.PhoneNumber.numberLabel}${' '}${
        nbNO.Field.optionalLabelSuffix
      }`
    )
  })

  it('should format with spaces when +47 is given', () => {
    const { rerender } = render(<Field.PhoneNumber value="99999999" />)

    const codeElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    ) as HTMLInputElement
    const numberElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    ) as HTMLInputElement

    expect(codeElement.value).toBe('NO (+47)')
    expect(numberElement.value).toBe('99 99 99 99')

    rerender(<Field.PhoneNumber value="+41999999999" />)

    expect(codeElement.value).toBe('CH (+41)')
    expect(numberElement.value).toBe('999999999')
  })

  it('should allow typing beyond the mask length', async () => {
    render(<Field.PhoneNumber />)

    const numberElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    ) as HTMLInputElement

    await userEvent.type(numberElement, '1234567890')

    expect(numberElement.value).toBe('12 34 56 7890')
  })

  it('should not have a default placeholder', () => {
    render(<Field.PhoneNumber />)

    expect(
      document.querySelector('.dnb-input__placeholder')
    ).not.toBeInTheDocument()
  })

  it('should show validation error when Norwegian number exceeds 8 digits', async () => {
    render(<Field.PhoneNumber />)

    const numberElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    ) as HTMLInputElement

    await userEvent.type(numberElement, '123456789')
    fireEvent.blur(numberElement)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
      expect(document.querySelector('.dnb-form-status').textContent).toBe(
        nbNO.PhoneNumber.errorLengthNorwegianPhoneNumbers
      )
    })
  })

  it('should not show validation error when Norwegian number is exactly 8 digits', async () => {
    render(<Field.PhoneNumber />)

    const numberElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    ) as HTMLInputElement

    await userEvent.type(numberElement, '12345678')
    fireEvent.blur(numberElement)

    await expect(() => {
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
    }).toNeverResolve()
  })

  it('should not show length validation error for non-Norwegian country codes', async () => {
    render(<Field.PhoneNumber value="+46" />)

    const numberElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    ) as HTMLInputElement

    await userEvent.type(numberElement, '123456789012')
    fireEvent.blur(numberElement)

    await expect(() => {
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
    }).toNeverResolve()
  })

  it('should not show length validation error when a custom numberMask is provided', async () => {
    render(<Field.PhoneNumber numberMask={Array(12).fill(/\d/)} />)

    const numberElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    ) as HTMLInputElement

    await userEvent.type(numberElement, '123456789012')
    fireEvent.blur(numberElement)

    await expect(() => {
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
    }).toNeverResolve()
  })

  it('should prevent submitting a Norwegian number longer than 8 digits', async () => {
    const onSubmit = vi.fn()

    render(
      <Form.Handler onSubmit={onSubmit}>
        <Field.PhoneNumber path="/phone" required />
      </Form.Handler>
    )

    const numberElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    ) as HTMLInputElement

    await userEvent.type(numberElement, '123456789')
    fireEvent.submit(document.querySelector('form'))

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
      expect(document.querySelector('.dnb-form-status').textContent).toBe(
        nbNO.PhoneNumber.errorLengthNorwegianPhoneNumbers
      )
    })

    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('should show length validation error when switching country code to Norway with a long number', async () => {
    render(<Field.PhoneNumber value="+46987654321231" />)

    const codeElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    ) as HTMLInputElement
    const phoneElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    ) as HTMLInputElement

    expect(codeElement.value).toEqual('SE (+46)')
    expect(phoneElement.value).toEqual('987654321231')

    await userEvent.clear(codeElement)
    await userEvent.type(codeElement, 'Norge')
    fireEvent.click(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
    )

    expect(phoneElement.value).toEqual('98 76 54 321231')

    fireEvent.blur(phoneElement)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
      expect(document.querySelector('.dnb-form-status').textContent).toBe(
        nbNO.PhoneNumber.errorLengthNorwegianPhoneNumbers
      )
    })
  })

  it('should allow overriding the length validation via onBlurValidator', async () => {
    const customMessage = 'Custom length error'

    render(
      <Field.PhoneNumber onBlurValidator={() => Error(customMessage)} />
    )

    const numberElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    ) as HTMLInputElement

    await userEvent.type(numberElement, '123456789')
    fireEvent.blur(numberElement)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
      expect(document.querySelector('.dnb-form-status').textContent).toBe(
        customMessage
      )
    })
  })

  it('should disable the built-in length validation when onBlurValidator is false', async () => {
    render(<Field.PhoneNumber onBlurValidator={false} />)

    const numberElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    ) as HTMLInputElement

    await userEvent.type(numberElement, '123456789')
    fireEvent.blur(numberElement)

    await expect(() => {
      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()
    }).toNeverResolve()
  })

  it('should return correct value onFocus and onBlur event', async () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    render(<Field.PhoneNumber onFocus={onFocus} onBlur={onBlur} />)

    const phoneElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )

    fireEvent.focus(phoneElement)
    expect(onFocus).toHaveBeenLastCalledWith(
      undefined,
      expect.objectContaining({
        countryCode: '+47',
        phoneNumber: undefined,
        iso: 'NO',
      })
    )

    fireEvent.blur(phoneElement)
    expect(onBlur).toHaveBeenLastCalledWith(
      undefined,
      expect.objectContaining({
        countryCode: '+47',
        phoneNumber: undefined,
        iso: 'NO',
      })
    )

    await userEvent.type(phoneElement, '99999999')

    fireEvent.focus(phoneElement)
    expect(onFocus).toHaveBeenLastCalledWith(
      '+4799999999',
      expect.objectContaining({
        countryCode: '+47',
        phoneNumber: '99999999',
        iso: 'NO',
      })
    )

    fireEvent.blur(phoneElement)
    expect(onBlur).toHaveBeenLastCalledWith(
      '+4799999999',
      expect.objectContaining({
        countryCode: '+47',
        phoneNumber: '99999999',
        iso: 'NO',
      })
    )
  })

  it('should keep the full phone number when changing country code to Norway', async () => {
    const onNumberChange = vi.fn()

    render(
      <Field.PhoneNumber
        value="+46987654321231"
        onNumberChange={onNumberChange}
      />
    )

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )
    const phoneElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )

    expect(codeElement.value).toEqual('SE (+46)')
    expect(phoneElement.value).toEqual('987654321231')

    await userEvent.clear(codeElement)
    await userEvent.type(codeElement, 'Norge')
    fireEvent.click(
      document.querySelectorAll('li.dnb-drawer-list__option')[0]
    )

    const items = document.querySelectorAll('li.dnb-drawer-list__option')
    const item = Array.from(items).find((element) => {
      return element.className.includes('selected')
    })

    expect(item.textContent).toBe('Norge+47')
    expect(phoneElement.value).toEqual('98 76 54 321231')
    expect(onNumberChange).not.toHaveBeenCalled()
  })

  it('should have selected correct item', async () => {
    render(<Field.PhoneNumber />)

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )

    expect(codeElement.value).toEqual('NO (+47)')

    await userEvent.type(codeElement, ' ')

    await waitFor(() => {
      const items = document.querySelectorAll('li.dnb-drawer-list__option')
      const item = Array.from(items).find((element) => {
        return element.className.includes('selected')
      })
      expect(item?.textContent).toBe('Norge+47')
    })
  })

  it('should update internal state from outside', () => {
    const onChange = vi.fn()
    const onFocus = vi.fn()
    const onCountryCodeChange = vi.fn()

    const MockPhoneNumber = () => {
      const [state, update] = useState('+471')
      useEffect(() => {
        update('+412')
      }, [])

      return (
        <Field.PhoneNumber
          value={state}
          onFocus={(value) => onFocus(value)}
          onCountryCodeChange={onCountryCodeChange}
          onChange={(value) => {
            update(value)
            onChange(value)
          }}
          noAnimation
        />
      )
    }

    render(<MockPhoneNumber />)

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )
    const phoneElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )
    const firstItemElement = () =>
      document.querySelectorAll('li.dnb-drawer-list__option')[0]

    expect(codeElement.value).toEqual('CH (+41)')
    expect(phoneElement.value).toEqual('2')

    // Change PhoneNumber
    fireEvent.change(phoneElement, { target: { value: '234' } })
    fireEvent.focus(phoneElement)

    expect(onChange).toHaveBeenNthCalledWith(1, '+41234')
    expect(onFocus).toHaveBeenNthCalledWith(1, '+41234')
    expect(codeElement.value).toEqual('CH (+41)')
    expect(phoneElement.value).toEqual('234')

    // Change CountryCode
    fireEvent.focus(codeElement)
    fireEvent.keyDown(codeElement, {
      key: 'Enter',
    })
    fireEvent.change(codeElement, { target: { value: '+47' } })
    fireEvent.click(firstItemElement())

    expect(onChange).toHaveBeenNthCalledWith(2, '+47234')
    expect(onFocus).toHaveBeenNthCalledWith(2, '+41234')
    expect(onCountryCodeChange).toHaveBeenCalledWith('+47')
    expect(codeElement.value).toEqual('NO (+47)')
    expect(phoneElement.value).toEqual('23 4')

    fireEvent.focus(phoneElement)
    expect(onFocus).toHaveBeenNthCalledWith(3, '+47234')

    // Empty PhoneNumber – expect empty value
    fireEvent.change(phoneElement, { target: { value: '' } })
    fireEvent.focus(phoneElement)

    expect(onChange).toHaveBeenNthCalledWith(3, undefined)
    expect(onFocus).toHaveBeenNthCalledWith(4, undefined)
    expect(codeElement.value).toEqual('NO (+47)')
    expect(phoneElement.value).toEqual('')
  })

  it('should display specified countries on dropdown click, after user has entered a phonenumber', async () => {
    const { rerender } = render(
      <Field.PhoneNumber countries="Scandinavia" />
    )

    const [ccInput, phoneInput] = Array.from(
      document.querySelectorAll('input')
    )
    const countries = () =>
      document.querySelectorAll('li:not([aria-hidden])')

    await userEvent.type(phoneInput, '123')
    fireEvent.keyDown(ccInput, {
      key: 'Enter',
    })

    const scandinavia = countries()

    expect(scandinavia).toHaveLength(3)
    expect(scandinavia[0]).toHaveTextContent('Danmark+45')
    expect(scandinavia[1]).toHaveTextContent('Norge+47')
    expect(scandinavia[2]).toHaveTextContent('Sverige+46')

    rerender(<Field.PhoneNumber countries="Nordic" />)

    const nordic = countries()

    await userEvent.clear(phoneInput)
    await userEvent.type(phoneInput, '123')
    fireEvent.keyDown(ccInput, {
      key: 'Enter',
    })

    expect(nordic).toHaveLength(7)
    expect(nordic[0]).toHaveTextContent('Danmark+45')
    expect(nordic[1]).toHaveTextContent('Finland+358')
    expect(nordic[2]).toHaveTextContent('Færøyene+298')
    expect(nordic[3]).toHaveTextContent('Grønland+299')
    expect(nordic[4]).toHaveTextContent('Island+354')
    expect(nordic[5]).toHaveTextContent('Norge+47')
    expect(nordic[6]).toHaveTextContent('Sverige+46')

    rerender(<Field.PhoneNumber countries="Europe" />)

    const europe = countries()

    await userEvent.clear(phoneInput)
    await userEvent.type(phoneInput, '123')
    fireEvent.keyDown(ccInput, {
      key: 'Enter',
    })

    expect(europe).toHaveLength(52)
  })

  describe('onCountryCodeChange', () => {
    it('should return correct value', async () => {
      const onCountryCodeChange = vi.fn()

      render(
        <Field.PhoneNumber
          onCountryCodeChange={onCountryCodeChange}
          noAnimation
        />
      )

      const codeElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      )

      await userEvent.clear(codeElement)
      await userEvent.type(codeElement, 'Sverige')
      fireEvent.click(
        document.querySelectorAll('li.dnb-drawer-list__option')[0]
      )

      await waitFor(() => {
        expect(onCountryCodeChange).toHaveBeenCalledTimes(1)
        expect(onCountryCodeChange).toHaveBeenLastCalledWith('+46')
      })
    })
  })

  describe('onNumberChange', () => {
    it('should return correct value', async () => {
      const onNumberChange = vi.fn()

      render(
        <Field.PhoneNumber onNumberChange={onNumberChange} noAnimation />
      )

      const phoneElement: HTMLInputElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      )

      await userEvent.type(phoneElement, '9')

      await waitFor(() => {
        expect(onNumberChange).toHaveBeenCalledTimes(1)
        expect(onNumberChange).toHaveBeenLastCalledWith('9')
      })
    })
  })

  describe('onChange', () => {
    it('should return correct value onChange event', async () => {
      const onChange = vi.fn()

      render(<Field.PhoneNumber onChange={onChange} noAnimation />)

      const phoneElement: HTMLInputElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      )
      const codeElement: HTMLInputElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      )
      const firstItemElement = () =>
        document.querySelectorAll('li.dnb-drawer-list__option')[0]

      await userEvent.type(phoneElement, '99999999')

      expect(onChange).toHaveBeenLastCalledWith(
        '+4799999999',
        expect.objectContaining({
          countryCode: '+47',
          phoneNumber: '99999999',
          iso: 'NO',
        })
      )
      expect(codeElement.value).toEqual('NO (+47)')
      expect(phoneElement.value).toEqual('99 99 99 99')

      // open
      fireEvent.focus(codeElement)
      fireEvent.keyDown(codeElement, {
        key: 'Enter',
      })

      expect(
        document.querySelector('li.dnb-drawer-list__option--selected')
          .textContent
      ).toBe('Norge+47')

      await userEvent.type(codeElement, '{Backspace}')

      expect(firstItemElement().textContent).toBe('Norge+47')
      expect(codeElement.value).toEqual('')
      expect(phoneElement.value).toEqual('99 99 99 99')

      fireEvent.change(codeElement, { target: { value: '+41' } })
      fireEvent.click(firstItemElement())

      expect(onChange).toHaveBeenLastCalledWith(
        '+4199999999',
        expect.objectContaining({
          countryCode: '+41',
          phoneNumber: '99999999',
          iso: 'CH',
        })
      )
      expect(codeElement.value).toEqual('CH (+41)')
      expect(phoneElement.value).toEqual('99999999')

      await userEvent.type(phoneElement, '{Backspace>12}')

      expect(onChange).toHaveBeenLastCalledWith(
        undefined,
        expect.objectContaining({
          countryCode: '+41',
          phoneNumber: undefined,
          iso: 'CH',
        })
      )
      expect(codeElement.value).toEqual('CH (+41)')
      expect(phoneElement.value).toEqual('')
    })

    it('should return correct value onChange event in data context', async () => {
      const onChange = vi.fn()

      render(
        <Form.Handler onChange={onChange}>
          <Field.PhoneNumber path="/phone" />
        </Form.Handler>
      )

      const phoneElement = document.querySelector(
        '.dnb-forms-field-phone-number__number .dnb-input__input'
      )

      await userEvent.type(phoneElement, '9999')

      expect(onChange).toHaveBeenCalledTimes(4)
      expect(onChange).toHaveBeenLastCalledWith(
        { phone: '+479999' },
        expect.anything()
      )
    })

    it('should support transformIn', async () => {
      type PhoneNumberDataShape = {
        countryCode: string
        phoneNumber: string
        countryCodePrefix: string
      }

      const transformIn = vi.fn((external: unknown) => {
        const {
          countryCode: iso,
          phoneNumber,
          countryCodePrefix: countryCode,
        } = (external || {}) as PhoneNumberDataShape
        return {
          countryCode,
          phoneNumber,
          iso,
        } satisfies AdditionalArgs
      })

      render(
        <Form.Handler
          defaultData={{
            myField: {
              countryCode: 'GB',
              phoneNumber: '9999',
              countryCodePrefix: '+44',
            },
          }}
        >
          <Field.PhoneNumber path="/myField" transformIn={transformIn} />
        </Form.Handler>
      )

      expect(transformIn).toHaveBeenCalledTimes(1)
      expect(transformIn).toHaveBeenLastCalledWith({
        countryCode: 'GB',
        phoneNumber: '9999',
        countryCodePrefix: '+44',
      })

      const phoneElement = document.querySelector(
        '.dnb-forms-field-phone-number__number .dnb-input__input'
      )
      const codeElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      )

      expect(phoneElement).toHaveValue('9999')
      expect(codeElement).toHaveValue('GB (+44)')

      expect(transformIn).toHaveBeenCalledTimes(1)
      expect(transformIn).toHaveBeenLastCalledWith({
        countryCode: 'GB',
        countryCodePrefix: '+44',
        phoneNumber: '9999',
      })
    })

    it('should set active item to selected country when opening dropdown with transformIn', () => {
      type PhoneNumberDataShape = {
        countryCode: string
        phoneNumber: string
        countryCodePrefix: string
      }

      const transformIn = (external: unknown) => {
        const {
          countryCode: iso,
          phoneNumber,
          countryCodePrefix: countryCode,
        } = (external || {}) as PhoneNumberDataShape
        return {
          countryCode,
          phoneNumber,
          iso,
        } satisfies AdditionalArgs
      }

      const transformOut = (
        _internal: unknown,
        additionalArgs?: unknown
      ) => {
        const args = additionalArgs as AdditionalArgs | undefined
        return {
          countryCode: args?.iso,
          phoneNumber: args?.phoneNumber,
          countryCodePrefix: args?.countryCode,
        }
      }

      render(
        <Form.Handler
          defaultData={{
            myField: {
              countryCode: 'GB',
              phoneNumber: '9123457',
              countryCodePrefix: '+44',
            },
          }}
        >
          <Field.PhoneNumber
            path="/myField"
            transformIn={transformIn}
            transformOut={transformOut}
            noAnimation
          />
        </Form.Handler>
      )

      const codeElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      )

      expect(codeElement).toHaveValue('GB (+44)')

      // Simulate a real click: mouseDown opens the drawer,
      // focus triggers handleCountryCodeFocus which calls updateData.
      // Both must be batched to reproduce the stale selectedItem issue.
      act(() => {
        fireEvent.mouseDown(codeElement)
        fireEvent.focus(codeElement)
      })

      // The dropdown should be open with all countries listed
      const items = document.querySelectorAll('li.dnb-drawer-list__option')
      expect(items.length).toBeGreaterThan(1)

      // The selected item should be GB (+44)
      const selectedItem = document.querySelector(
        'li.dnb-drawer-list__option--selected'
      )
      expect(selectedItem.textContent).toContain('+44')

      // The active/focused item should also be the selected country,
      // not the first item in the list
      const focusedItem = document.querySelector(
        'li.dnb-drawer-list__option--focus'
      )
      expect(focusedItem.textContent).toContain('+44')
    })

    it('should support transformOut', async () => {
      const onChange = vi.fn()

      type PhoneNumberDataShape = {
        countryCode: string
        phoneNumber: string
        countryCodePrefix: string
      }

      const transformOut = vi.fn((internal, additionalArgs = {}) => {
        const {
          countryCode: countryCodePrefix,
          phoneNumber,
          iso: countryCode,
        } = additionalArgs as AdditionalArgs

        return {
          countryCode,
          phoneNumber,
          countryCodePrefix,
        } satisfies PhoneNumberDataShape
      })

      const transformIn = vi.fn((external: unknown) => {
        const {
          countryCode: iso,
          phoneNumber,
          countryCodePrefix: countryCode,
        } = (external || {}) as PhoneNumberDataShape
        return {
          countryCode,
          phoneNumber,
          iso,
        } satisfies AdditionalArgs
      })

      render(
        <Form.Handler onChange={onChange}>
          <Field.PhoneNumber
            path="/myField"
            transformOut={transformOut}
            transformIn={transformIn}
          />
        </Form.Handler>
      )

      const phoneElement = document.querySelector(
        '.dnb-forms-field-phone-number__number .dnb-input__input'
      )

      await userEvent.type(phoneElement, '9999')

      expect(onChange).toHaveBeenCalledTimes(4)
      expect(onChange).toHaveBeenLastCalledWith(
        {
          myField: {
            countryCode: 'NO',
            phoneNumber: '9999',
            countryCodePrefix: '+47',
          },
        },
        expect.anything()
      )
      expect(transformOut).toHaveBeenCalledTimes(10)
      expect(transformOut).toHaveBeenLastCalledWith('+479999', {
        countryCode: '+47',
        phoneNumber: '9999',
        iso: 'NO',
      })
      expect(transformIn).toHaveBeenCalledTimes(8)
      expect(transformIn).toHaveBeenLastCalledWith({
        countryCode: 'NO',
        countryCodePrefix: '+47',
        phoneNumber: '9999',
      })

      await userEvent.clear(phoneElement)

      expect(onChange).toHaveBeenCalledTimes(5)
      expect(onChange).toHaveBeenLastCalledWith(
        {
          myField: {
            countryCode: 'NO',
            countryCodePrefix: '+47',
            phoneNumber: undefined,
          },
        },
        expect.anything()
      )
      expect(transformOut).toHaveBeenCalledTimes(12)
      expect(transformOut).toHaveBeenLastCalledWith(undefined, {
        countryCode: '+47',
        phoneNumber: undefined,
        iso: 'NO',
      })
      expect(transformIn).toHaveBeenCalledTimes(10)
      expect(transformIn).toHaveBeenLastCalledWith({
        countryCode: 'NO',
        countryCodePrefix: '+47',
        phoneNumber: undefined,
      })
    })

    it('should return phoneNumber in additional args', async () => {
      const onChange = vi.fn()

      render(<Field.PhoneNumber onChange={onChange} noAnimation />)

      const phoneElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      )
      await userEvent.type(phoneElement, '123')

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(3)
      })

      expect(onChange).toHaveBeenLastCalledWith(
        '+47123',
        expect.objectContaining({
          phoneNumber: '123',
        })
      )
    })

    it('should return countryCode in additional args', async () => {
      const onChange = vi.fn()

      render(<Field.PhoneNumber onChange={onChange} noAnimation />)

      const phoneElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      )
      await userEvent.type(phoneElement, '123')

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(3)
      })

      expect(onChange).toHaveBeenLastCalledWith(
        '+47123',
        expect.objectContaining({
          countryCode: '+47',
        })
      )

      const codeElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      )

      await userEvent.clear(codeElement)
      await userEvent.type(codeElement, 'Sverige')
      fireEvent.click(
        document.querySelectorAll('li.dnb-drawer-list__option')[0]
      )

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(4)
      })

      expect(onChange).toHaveBeenLastCalledWith(
        '+46123',
        expect.objectContaining({
          countryCode: '+46',
        })
      )
    })

    it('should return iso in additional args', async () => {
      const onChange = vi.fn()

      render(<Field.PhoneNumber onChange={onChange} noAnimation />)

      const phoneElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      )
      await userEvent.type(phoneElement, '123')

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(3)
      })

      expect(onChange).toHaveBeenLastCalledWith(
        '+47123',
        expect.objectContaining({
          iso: 'NO',
        })
      )

      const codeElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      )

      await userEvent.clear(codeElement)
      await userEvent.type(codeElement, 'Sverige')
      fireEvent.click(
        document.querySelectorAll('li.dnb-drawer-list__option')[0]
      )

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(4)
      })

      expect(onChange).toHaveBeenLastCalledWith(
        '+46123',
        expect.objectContaining({
          iso: 'SE',
        })
      )
    })
  })

  it('should handle events correctly with initial value', async () => {
    const onChange = vi.fn()
    const onCountryCodeChange = vi.fn()

    render(
      <Field.PhoneNumber
        onChange={onChange}
        onCountryCodeChange={onCountryCodeChange}
        value="+4712"
      />
    )

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )
    const phoneElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )
    const firstItemElement = () =>
      document.querySelectorAll('li.dnb-drawer-list__option')[0]

    fireEvent.change(phoneElement, { target: { value: '1' } })

    expect(onChange).toHaveBeenLastCalledWith(
      '+471',
      expect.objectContaining({
        countryCode: '+47',
        phoneNumber: '1',
      })
    )

    fireEvent.change(phoneElement, { target: { value: '' } })

    expect(onChange).toHaveBeenLastCalledWith(
      undefined,
      expect.objectContaining({
        countryCode: '+47',
        phoneNumber: undefined,
      })
    )
    expect(codeElement.value).toEqual('NO (+47)')
    expect(phoneElement.value).toEqual('')

    fireEvent.focus(codeElement)
    fireEvent.keyDown(codeElement, {
      key: 'Enter',
    })
    fireEvent.change(codeElement, { target: { value: '+41' } })
    fireEvent.click(firstItemElement())

    expect(onChange).toHaveBeenCalledTimes(3)

    expect(onCountryCodeChange).toHaveBeenLastCalledWith('+41')
    expect(codeElement.value).toEqual('CH (+41)')
    expect(phoneElement.value).toEqual('')

    await userEvent.type(phoneElement, '456')

    expect(onChange).toHaveBeenLastCalledWith(
      '+41456',
      expect.objectContaining({
        countryCode: '+41',
        phoneNumber: '456',
      })
    )
    expect(codeElement.value).toEqual('CH (+41)')
    expect(phoneElement.value).toEqual('456')
  })

  it('should handle events correctly', async () => {
    const formHandlerOnChange = vi.fn()
    const onChange = vi.fn()
    const onCountryCodeChange = vi.fn()

    render(
      <Form.Handler onChange={formHandlerOnChange}>
        <Field.PhoneNumber
          path="/myField"
          onChange={onChange}
          onCountryCodeChange={onCountryCodeChange}
          noAnimation
        />
      </Form.Handler>
    )

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )
    const phoneElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )
    const firstItemElement = () =>
      document.querySelectorAll('li.dnb-drawer-list__option')[0]

    fireEvent.focus(codeElement)
    fireEvent.keyDown(codeElement, {
      key: 'Enter',
    })
    fireEvent.change(codeElement, { target: { value: '+41' } })
    fireEvent.click(firstItemElement())

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(formHandlerOnChange).toHaveBeenCalledTimes(1)

    expect(onCountryCodeChange).toHaveBeenLastCalledWith('+41')
    expect(codeElement.value).toEqual('CH (+41)')
    expect(phoneElement.value).toEqual('')

    await userEvent.type(phoneElement, '456')

    expect(onChange).toHaveBeenLastCalledWith(
      '+41456',
      expect.objectContaining({
        countryCode: '+41',
        phoneNumber: '456',
      })
    )
    expect(formHandlerOnChange).toHaveBeenLastCalledWith(
      {
        myField: '+41456',
      },
      expect.anything()
    )
    expect(codeElement.value).toEqual('CH (+41)')
    expect(phoneElement.value).toEqual('456')

    await userEvent.keyboard('{Backspace>3}')

    expect(onChange).toHaveBeenLastCalledWith(
      undefined,
      expect.objectContaining({
        countryCode: '+41',
        phoneNumber: undefined,
      })
    )
    expect(formHandlerOnChange).toHaveBeenLastCalledWith(
      {
        myField: undefined,
      },
      expect.anything()
    )
    expect(codeElement.value).toEqual('CH (+41)')
    expect(phoneElement.value).toEqual('')
  })

  it('should support spacing props', () => {
    render(<Field.PhoneNumber top="2rem" />)

    const element = document.querySelector('.dnb-forms-field-phone-number')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['class', 'id'])
    expect(element).toHaveClass(
      'dnb-space dnb-space__top--large dnb-forms-field-block dnb-forms-field-phone-number dnb-forms-field-block__composition dnb-forms-field-block__composition--horizontal dnb-forms-field-block--width-stretch dnb-forms-field-block--content-width-stretch',
      { exact: true }
    )
  })

  it('should select whole country code input value on click', async () => {
    render(<Field.PhoneNumber />)

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )

    await userEvent.click(codeElement)

    await waitFor(() => {
      expect(codeElement.selectionStart).toBe(0)
      expect(codeElement.selectionEnd).toBe(8)
    })
  })

  it('should support country code autofill', async () => {
    const onChange = vi.fn()

    render(<Field.PhoneNumber onChange={onChange} />)

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )
    const phoneElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )

    fireEvent.change(phoneElement, {
      target: { value: '999', nativeEvent: undefined },
    })
    fireEvent.change(codeElement, {
      target: { value: '41', nativeEvent: undefined },
    })

    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenNthCalledWith(
      1,
      '+47999',
      expect.objectContaining({
        countryCode: '+47',
        phoneNumber: '999',
      })
    )
    expect(onChange).toHaveBeenNthCalledWith(
      2,
      '+41999',
      expect.objectContaining({
        countryCode: '+41',
        phoneNumber: '999',
      })
    )

    // Because of requestAnimationFrame
    await waitFor(() => {
      expect(codeElement.value).toBe('CH (+41)')
    })
  })

  it('should support autofill with spaceless E.164 country code', async () => {
    const onChange = vi.fn()

    render(<Field.PhoneNumber onChange={onChange} />)

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )
    const phoneElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )

    // Simulate browser autofilling the phone number field first
    fireEvent.change(phoneElement, {
      target: { value: '999', nativeEvent: undefined },
    })

    // Then simulate autofilling the country code field with a spaceless
    // E.164 value — some browsers may provide the full number here
    fireEvent.change(codeElement, {
      target: { value: '+4199999999', nativeEvent: undefined },
    })

    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenNthCalledWith(
      2,
      '+41999',
      expect.objectContaining({
        countryCode: '+41',
        phoneNumber: '999',
      })
    )

    // Because of requestAnimationFrame
    await waitFor(() => {
      expect(codeElement.value).toBe('CH (+41)')
    })
  })

  it('should require one number', async () => {
    render(<Field.PhoneNumber required />)

    const phoneElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )

    await userEvent.type(phoneElement, '1{Backspace}')
    fireEvent.blur(phoneElement)

    expect(document.querySelector('[role="alert"]')).toBeInTheDocument()

    await userEvent.type(phoneElement, '1')
    fireEvent.blur(phoneElement)

    expect(
      document.querySelector('[role="alert"]')
    ).not.toBeInTheDocument()
  })

  it('should require a number, even if country code is given', async () => {
    render(<Field.PhoneNumber required value="+41" validateInitially />)

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )
    const phoneElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )

    expect(codeElement.value).toEqual('CH (+41)')
    expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
      nbNO.PhoneNumber.errorRequired
    )

    await userEvent.type(phoneElement, '1')
    fireEvent.blur(phoneElement)

    expect(
      document.querySelector('.dnb-form-status')
    ).not.toBeInTheDocument()
  })

  it('should render given country code, even if no number is given', async () => {
    render(<Field.PhoneNumber value="+41" />)

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )
    const phoneElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )

    expect(codeElement).toHaveValue('CH (+41)')
    expect(phoneElement).toHaveValue('')

    await userEvent.click(codeElement)

    await waitFor(() => {
      expect(
        document.querySelector('li.dnb-drawer-list__option--selected')
          .textContent
      ).toBe('Sveits+41')
    })
  })

  it('should render given country code from data context, even if no number is given', async () => {
    render(
      <Form.Handler
        data={{
          phoneNumber: '+41',
        }}
      >
        <Field.PhoneNumber path="/phoneNumber" />
      </Form.Handler>
    )

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )
    const phoneElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )

    expect(codeElement).toHaveValue('CH (+41)')
    expect(phoneElement).toHaveValue('')

    await userEvent.click(codeElement)

    await waitFor(() => {
      expect(
        document.querySelector('li.dnb-drawer-list__option--selected')
          .textContent
      ).toBe('Sveits+41')
    })
  })

  it('should handle simple "pattern" property', async () => {
    render(
      <SharedProvider locale="en-GB">
        <Field.PhoneNumber pattern="^\+47[49]+" />
      </SharedProvider>
    )

    const numberElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )

    await userEvent.type(numberElement, '34')
    fireEvent.blur(numberElement)

    expect(document.querySelector('[role="alert"]')).toBeInTheDocument()
    expect(document.querySelector('[role="alert"]').textContent).toContain(
      enGB.PhoneNumber.errorRequired
    )

    await userEvent.type(numberElement, '{Backspace>8}89')
    fireEvent.blur(numberElement)

    expect(document.querySelector('[role="alert"]')).toBeInTheDocument()

    await userEvent.type(numberElement, '{Backspace>8}43')
    fireEvent.blur(numberElement)

    expect(numberElement.value).toBe('43')

    expect(
      document.querySelector('[role="alert"]')
    ).not.toBeInTheDocument()

    await userEvent.type(numberElement, '{Backspace>8}98')
    fireEvent.blur(numberElement)

    expect(
      document.querySelector('[role="alert"]')
    ).not.toBeInTheDocument()
  })

  it('should handle "pattern" property with country code', () => {
    const props = {
      validateInitially: true,
      pattern: '((?=\\+47)^\\+47[49]\\d{7}$)|((?!\\+47)^\\+\\d{2}\\d{6})',
    }
    const { rerender } = render(
      <Field.PhoneNumber value="+4799999999" {...props} />
    )

    expect(
      document.querySelector('[role="alert"]')
    ).not.toBeInTheDocument()

    rerender(<Field.PhoneNumber value="+479999" {...props} />)

    expect(document.querySelector('[role="alert"]')).toBeInTheDocument()

    rerender(<Field.PhoneNumber value="+41999999" {...props} />)

    expect(
      document.querySelector('[role="alert"]')
    ).not.toBeInTheDocument()

    rerender(<Field.PhoneNumber value="+419999" {...props} />)

    expect(document.querySelector('[role="alert"]')).toBeInTheDocument()
  })

  it('should handle "onChangeValidator" property with country code', async () => {
    const onChangeValidator = vi.fn(() => {
      return new Error('some error')
    })

    render(
      <SharedProvider locale="en-GB">
        <Field.PhoneNumber
          onChangeValidator={onChangeValidator}
          validateInitially
          value="+419999"
        />
      </SharedProvider>
    )

    expect(onChangeValidator).toHaveBeenCalledTimes(1)
    expect(onChangeValidator).toHaveBeenCalledWith(
      '+419999',
      expect.objectContaining({
        errorMessages: expect.objectContaining({
          'Field.errorRequired': enGB.PhoneNumber.errorRequired,
          'Field.errorPattern': enGB.PhoneNumber.errorRequired,
        }),
      })
    )

    await waitFor(() => {
      expect(document.querySelector('[role="alert"]')).toBeInTheDocument()
      expect(
        document.querySelector('[role="alert"]').textContent
      ).toContain('some error')
    })
  })

  it('should filter countries list with given filterCountries', async () => {
    render(
      <Field.PhoneNumber
        filterCountries={({ regions }) => regions?.includes('Scandinavia')}
      />
    )

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )

    // open
    fireEvent.focus(codeElement)
    fireEvent.keyDown(codeElement, {
      key: 'Enter',
    })

    await waitFor(() => {
      const liElements = document.querySelectorAll('li:not([aria-hidden])')
      expect(liElements).toHaveLength(3)
      expect(liElements[0].textContent).toBe('Norge+47')
      expect(liElements[1].textContent).toBe('Sverige+46')
      expect(liElements[2].textContent).toBe('Danmark+45')
    })

    expect(
      document.querySelector('li.dnb-drawer-list__option--selected')
        .textContent
    ).toBe('Norge+47')
  })

  it('should by default sort prioritized countries on top', async () => {
    render(<Field.PhoneNumber />)

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )

    // open
    fireEvent.focus(codeElement)
    fireEvent.keyDown(codeElement, {
      key: 'Enter',
    })

    await waitFor(() => {
      const liElements = document.querySelectorAll('li:not([aria-hidden])')
      expect(liElements.length).toBeGreaterThan(200)
      expect(liElements[0].textContent).toContain('Norge')
      expect(liElements[1].textContent).toContain('Sverige')
      expect(liElements[2].textContent).toContain('Danmark')
      expect(liElements[3].textContent).toContain('Finland')
      expect(liElements[4].textContent).toContain('Afghanistan')
    })
  })

  it('should show only Scandinavian countries', async () => {
    render(<Field.PhoneNumber countries="Scandinavia" />)

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )

    // open
    fireEvent.focus(codeElement)
    fireEvent.keyDown(codeElement, {
      key: 'Enter',
    })

    await waitFor(() => {
      const liElements = document.querySelectorAll('li:not([aria-hidden])')
      expect(liElements).toHaveLength(3)
      expect(liElements[0].textContent).toBe('Danmark+45')
      expect(liElements[1].textContent).toBe('Norge+47')
      expect(liElements[2].textContent).toBe('Sverige+46')
    })

    expect(
      document.querySelector('li.dnb-drawer-list__option--selected')
        .textContent
    ).toBe('Norge+47')
  })

  it('should show only Scandinavian countries and filterCountries at the same time', async () => {
    render(
      <Field.PhoneNumber
        countries="Scandinavia"
        filterCountries={({ iso }) => iso !== 'DK'}
      />
    )

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )

    // open
    fireEvent.focus(codeElement)
    fireEvent.keyDown(codeElement, {
      key: 'Enter',
    })

    await waitFor(() => {
      const liElements = document.querySelectorAll('li:not([aria-hidden])')
      expect(liElements).toHaveLength(2)
      expect(liElements[0].textContent).toBe('Norge+47')
      expect(liElements[1].textContent).toBe('Sverige+46')
    })

    expect(
      document.querySelector('li.dnb-drawer-list__option--selected')
        .textContent
    ).toBe('Norge+47')
  })

  it('should sort prioritized countries on top', async () => {
    render(<Field.PhoneNumber countries="Prioritized" />)

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )

    // open
    fireEvent.focus(codeElement)
    fireEvent.keyDown(codeElement, {
      key: 'Enter',
    })

    await waitFor(() => {
      const liElements = document.querySelectorAll('li:not([aria-hidden])')
      expect(liElements.length).toBeGreaterThan(200)
      expect(liElements[0].textContent).toContain('Norge')
      expect(liElements[1].textContent).toContain('Sverige')
      expect(liElements[2].textContent).toContain('Danmark')
      expect(liElements[3].textContent).toContain('Finland')
      expect(liElements[4].textContent).toContain('Afghanistan')
    })
  })

  it('should omit country code implementation with omitCountryCodeField', async () => {
    const onChange = vi.fn()

    const { rerender } = render(
      <Field.PhoneNumber omitCountryCodeField onChange={onChange} />
    )

    const numberElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    ) as HTMLInputElement

    expect(
      document.querySelector('.dnb-forms-field-phone-number__country-code')
    ).not.toBeInTheDocument()

    await userEvent.type(numberElement, '123')

    await waitFor(() => {
      expect(numberElement.value).toBe('12 3')
    })
    expect(onChange).toHaveBeenLastCalledWith(
      '123',
      expect.objectContaining({
        phoneNumber: '123',
      })
    )

    rerender(
      <Field.PhoneNumber
        omitCountryCodeField
        value="+4799999999"
        onChange={onChange}
      />
    )

    expect(numberElement.value).toBe('99 99 99 99')

    await userEvent.type(numberElement, '{Backspace>8}8888')

    await waitFor(() => {
      expect(numberElement.value).toBe('88 88')
    })
    expect(onChange).toHaveBeenLastCalledWith(
      '8888',
      expect.objectContaining({
        phoneNumber: '8888',
      })
    )

    await userEvent.type(numberElement, '{Backspace>2}4')

    await waitFor(() => {
      expect(numberElement.value).toBe('88 4')
    })
    expect(onChange).toHaveBeenLastCalledWith(
      '884',
      expect.objectContaining({
        phoneNumber: '884',
      })
    )
    expect(
      Object.hasOwn(onChange.mock.calls[17][1], 'countryCode')
    ).toBeFalsy()
  })

  it('should not show error when value is empty string', () => {
    render(<Field.PhoneNumber value="" validateInitially />)

    expect(
      document.querySelector('.dnb-form-status')
    ).not.toBeInTheDocument()
  })

  it('should not show error when value is undefined', () => {
    render(<Field.PhoneNumber value={undefined} validateInitially />)

    expect(
      document.querySelector('.dnb-form-status')
    ).not.toBeInTheDocument()
  })

  it('should not show error when value partial', () => {
    render(<Field.PhoneNumber value="+41" validateInitially />)

    expect(
      document.querySelector('.dnb-form-status')
    ).not.toBeInTheDocument()
  })

  it('should validate when required', () => {
    render(
      <Form.Handler>
        <Field.PhoneNumber required />
        <Form.SubmitButton />
      </Form.Handler>
    )

    const buttonElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-submit-button'
    )

    expect(
      document.querySelector('.dnb-form-status')
    ).not.toBeInTheDocument()

    fireEvent.click(buttonElement)

    expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
    expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
      nbNO.PhoneNumber.errorRequired
    )
  })

  it('should validate schema', async () => {
    const schema: JSONSchema = {
      type: 'string',
      pattern: '^\\+47[49]+',
    }

    render(
      <DataContext.Provider ajvInstance={makeAjvInstance()}>
        <Field.PhoneNumber schema={schema} />
      </DataContext.Provider>
    )

    const numberElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    ) as HTMLInputElement

    await userEvent.type(numberElement, '123')
    fireEvent.blur(numberElement)

    expect(numberElement.value).toBe('12 3')
    expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
    expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
      nbNO.PhoneNumber.errorRequired
    )

    await userEvent.type(numberElement, '{Backspace>8}456')
    fireEvent.blur(numberElement)

    expect(numberElement.value).toBe('45 6')
    expect(
      document.querySelector('.dnb-form-status')
    ).not.toBeInTheDocument()
  })

  it('should not validate initially when required and country code is provided as a value', () => {
    render(<Field.PhoneNumber required value="+47" />)

    expect(
      document.querySelector('.dnb-form-status')
    ).not.toBeInTheDocument()
  })

  it('should execute validateInitially if required', () => {
    const { rerender } = render(
      <Field.PhoneNumber required validateInitially />
    )

    expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
    expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
      nbNO.PhoneNumber.errorRequired
    )

    rerender(<Field.PhoneNumber validateInitially />)

    expect(
      document.querySelector('.dnb-form-status')
    ).not.toBeInTheDocument()
  })

  it('phone number input should have tel input mode', () => {
    render(<Field.PhoneNumber />)

    const phoneNumberInput = document.querySelector(
      '.dnb-forms-field-phone-number__number .dnb-input__input'
    )

    expect(phoneNumberInput).toHaveAttribute('inputmode', 'tel')
  })

  it('should render value from context', () => {
    render(
      <Form.Handler data={{ phoneNumber: '9999' }}>
        <Field.PhoneNumber path="/phoneNumber" />
      </Form.Handler>
    )

    const phoneNumberInput = document.querySelector(
      '.dnb-forms-field-phone-number__number .dnb-input__input'
    )

    expect(phoneNumberInput).toHaveValue('99 99')
  })

  describe('locale', () => {
    it('should change locale', async () => {
      const { rerender } = render(
        <SharedProvider>
          <Field.PhoneNumber />
        </SharedProvider>
      )

      const codeElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      )

      fireEvent.mouseDown(codeElement)

      const selectedItemElement = () =>
        document.querySelector(
          '.dnb-drawer-list__option.dnb-drawer-list__option--selected'
        )

      await waitFor(() => {
        expect(selectedItemElement().textContent).toBe('Norge+47')
      })

      rerender(
        <SharedProvider locale="en-GB">
          <Field.PhoneNumber />
        </SharedProvider>
      )

      fireEvent.mouseDown(codeElement)

      await waitFor(() => {
        expect(selectedItemElement().textContent).toBe('Norway+47')
      })

      rerender(
        <SharedProvider locale="nb-NO">
          <Field.PhoneNumber />
        </SharedProvider>
      )

      fireEvent.mouseDown(codeElement)

      await waitFor(() => {
        expect(selectedItemElement().textContent).toBe('Norge+47')
      })
    })

    it('should show search results based on locale', async () => {
      const { rerender } = render(
        <SharedProvider>
          <Field.PhoneNumber />
        </SharedProvider>
      )

      const codeElement: HTMLInputElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      )

      const currentOptions = () =>
        Array.from(
          document.querySelectorAll(
            '.dnb-drawer-list__options .dnb-drawer-list__option__inner'
          )
        ).map((option: Element) => option.textContent)

      await userEvent.click(codeElement)

      await userEvent.clear(codeElement)
      await userEvent.type(codeElement, 'Chi')

      await waitFor(() => {
        expect(currentOptions()).toContain('Chile+56')
        expect(currentOptions()).not.toContain('Kina+86')
      })

      rerender(
        <SharedProvider locale="en-GB">
          <Field.PhoneNumber />
        </SharedProvider>
      )

      await userEvent.clear(codeElement)
      await userEvent.type(codeElement, 'Chi')

      await waitFor(() => {
        expect(currentOptions()).toContain('Chile+56')
        expect(currentOptions()).toContain('China+86')
      })

      rerender(
        <SharedProvider locale="nb-NO">
          <Field.PhoneNumber />
        </SharedProvider>
      )

      await userEvent.clear(codeElement)
      await userEvent.type(codeElement, 'Chi')

      await waitFor(() => {
        expect(currentOptions()).toContain('Chile+56')
        expect(currentOptions()).not.toContain('Kina+86')
      })
    })
  })

  it('should store "displayValue" in data context', async () => {
    let dataContext = null

    render(
      <Form.Handler>
        <Field.PhoneNumber path="/myValue" defaultValue="9999" />
        <DataContext.Consumer>
          {(context) => {
            dataContext = context
            return null
          }}
        </DataContext.Consumer>
      </Form.Handler>
    )

    const input = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )
    const countryCode = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )

    expect(dataContext.fieldDisplayValueRef.current).toEqual({
      '/myValue': {
        type: 'field',
        value: '+47 99 99',
      },
    })

    const event = userEvent.setup({ delay: 10 })
    await event.click(input)
    await event.keyboard('{ArrowRight>7}8888')

    expect(input).toHaveValue('99 99 88 88')
    expect(dataContext.fieldDisplayValueRef.current).toEqual({
      '/myValue': {
        type: 'field',
        value: '+47 99 99 88 88',
      },
    })

    await event.keyboard('{Backspace>12}')

    expect(input).toHaveValue('')
    expect(dataContext.fieldDisplayValueRef.current).toEqual({
      '/myValue': {
        type: 'field',
        value: undefined,
      },
    })

    await event.keyboard('123')

    expect(input).toHaveValue('12 3')
    expect(dataContext.fieldDisplayValueRef.current).toEqual({
      '/myValue': {
        type: 'field',
        value: '+47 12 3',
      },
    })

    // Open like user would do, but without a delay
    DrawerListProvider['blurDelay'] = 0
    await event.type(countryCode, '{Backspace>12}45')
    await event.keyboard('{Enter}')
    DrawerListProvider['blurDelay'] = 201

    await waitFor(() => {
      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/myValue': {
          type: 'field',
          value: '+47 12 3',
        },
      })
    })
  })

  describe('ARIA', () => {
    it('should validate with ARIA rules', async () => {
      const result = render(
        <Field.PhoneNumber required validateInitially />
      )

      expect(await axeComponent(result)).toHaveNoViolations()
    })

    it('should have aria-required', () => {
      render(<Field.PhoneNumber required />)

      const input = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      )
      expect(input).toHaveAttribute('aria-required', 'true')
    })

    it('should have aria-invalid', () => {
      render(<Field.PhoneNumber required validateInitially />)

      const input = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      )
      expect(input).toHaveAttribute('aria-invalid', 'true')
    })
  })

  it('should have constant of _supportsSpacingProps=undefined', () => {
    expect(
      (Field.PhoneNumber as ComponentMarkers)._supportsSpacingProps
    ).toBe(undefined)
  })

  describe('auto-detection of country code', () => {
    it('should not display space-separated values', () => {
      render(<Field.PhoneNumber value="+47 12345678" />)

      const codeElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      ) as HTMLInputElement
      const numberElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      ) as HTMLInputElement

      expect(codeElement.value).toBe('NO (+47)')
      expect(numberElement.value).toBe('')
    })

    it('should auto-detect country code from spaceless +47 value', () => {
      render(<Field.PhoneNumber value="+4712345678" />)

      const codeElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      ) as HTMLInputElement
      const numberElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      ) as HTMLInputElement

      expect(codeElement.value).toBe('NO (+47)')
      expect(numberElement.value).toBe('12 34 56 78')
    })

    it('should auto-detect country code from spaceless +46 value', () => {
      render(<Field.PhoneNumber value="+46701234567" />)

      const codeElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      ) as HTMLInputElement
      const numberElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      ) as HTMLInputElement

      expect(codeElement.value).toBe('SE (+46)')
      expect(numberElement.value).toBe('701234567')
    })

    it('should auto-detect country code from 00-prefixed value', () => {
      render(<Field.PhoneNumber value="004712345678" />)

      const codeElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      ) as HTMLInputElement
      const numberElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      ) as HTMLInputElement

      expect(codeElement.value).toBe('NO (+47)')
      expect(numberElement.value).toBe('12 34 56 78')
    })

    it('should not misinterpret short 00-prefixed values like 007', () => {
      render(<Field.PhoneNumber value="007" />)

      const numberElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      ) as HTMLInputElement

      expect(numberElement.value).toBe('00 7')
    })

    it('should emit E.164 value without space on change', async () => {
      const onChange = vi.fn()

      render(<Field.PhoneNumber value="+4712345678" onChange={onChange} />)

      const numberElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      ) as HTMLInputElement

      await userEvent.type(numberElement, '{Backspace}9')

      expect(onChange).toHaveBeenLastCalledWith(
        '+4712345679',
        expect.objectContaining({
          countryCode: '+47',
          phoneNumber: '12345679',
        })
      )
    })

    it('should round-trip a 00-prefixed value correctly', async () => {
      const onChange = vi.fn()

      render(
        <Field.PhoneNumber value="004712345678" onChange={onChange} />
      )

      const codeElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      ) as HTMLInputElement
      const numberElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      ) as HTMLInputElement

      expect(codeElement.value).toBe('NO (+47)')
      expect(numberElement.value).toBe('12 34 56 78')

      await userEvent.type(numberElement, '{Backspace}9')

      expect(onChange).toHaveBeenLastCalledWith(
        '+4712345679',
        expect.objectContaining({
          countryCode: '+47',
          phoneNumber: '12345679',
        })
      )
    })

    it('should handle dashed CDC codes like +1-684', () => {
      render(<Field.PhoneNumber value="+16841234567" />)

      const codeElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      ) as HTMLInputElement
      const numberElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      ) as HTMLInputElement

      expect(codeElement.value).toBe('AS (+1-684)')
      expect(numberElement.value).toBe('1234567')
    })

    it('should provide correct iso in additionalArgs for dashed CDC codes', async () => {
      const onChange = vi.fn()

      render(
        <Field.PhoneNumber value="+16841234567" onChange={onChange} />
      )

      const codeElement = document.querySelector(
        '.dnb-forms-field-phone-number__country-code input'
      ) as HTMLInputElement

      expect(codeElement.value).toBe('AS (+1-684)')

      const numberElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      ) as HTMLInputElement

      await userEvent.type(numberElement, '{Backspace}9')

      expect(onChange).toHaveBeenLastCalledWith(
        '+16841234569',
        expect.objectContaining({
          countryCode: '+1-684',
          phoneNumber: '1234569',
          iso: 'AS',
        })
      )
    })

    it('should provide correct iso in additionalArgs for spaceless dashed CDC on initial render', async () => {
      const onChange = vi.fn()

      render(
        <Field.PhoneNumber value="+16841234567" onChange={onChange} />
      )

      const numberElement = document.querySelector(
        '.dnb-forms-field-phone-number__number input'
      ) as HTMLInputElement

      await userEvent.type(numberElement, '8')

      expect(onChange).toHaveBeenLastCalledWith(
        expect.any(String),
        expect.objectContaining({
          iso: 'AS',
        })
      )
    })
  })

  it('should not leak dashed country code digits into the number field when selecting a country like American Samoa', async () => {
    const onChange = vi.fn()

    render(
      <Field.PhoneNumber
        onChange={onChange}
        onCountryCodeChange={vi.fn()}
        noAnimation
      />
    )

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )
    const phoneElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )
    const firstItemElement = () =>
      document.querySelectorAll('li.dnb-drawer-list__option')[0]

    expect(codeElement.value).toBe('NO (+47)')
    expect(phoneElement.value).toBe('')

    // Select American Samoa (+1-684) from the dropdown
    fireEvent.focus(codeElement)
    fireEvent.keyDown(codeElement, { key: 'Enter' })
    fireEvent.change(codeElement, { target: { value: '+1-684' } })
    fireEvent.click(firstItemElement())

    // The number field should remain empty — "684" must not leak in
    expect(codeElement.value).toBe('AS (+1-684)')
    expect(phoneElement.value).toBe('')

    // Type a phone number and verify the full value
    await userEvent.type(phoneElement, '1234567')

    expect(onChange).toHaveBeenLastCalledWith(
      '+16841234567',
      expect.objectContaining({
        countryCode: '+1-684',
        phoneNumber: '1234567',
        iso: 'AS',
      })
    )

    // Clear the number field — it should be possible to fully empty it
    fireEvent.change(phoneElement, { target: { value: '' } })

    expect(phoneElement.value).toBe('')
  })

  it('should not leak dashed country code digits into the number field when switching from another country', async () => {
    const onChange = vi.fn()

    render(
      <Field.PhoneNumber value="+411234" onChange={onChange} noAnimation />
    )

    const codeElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )
    const phoneElement: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__number input'
    )
    const firstItemElement = () =>
      document.querySelectorAll('li.dnb-drawer-list__option')[0]

    expect(codeElement.value).toBe('CH (+41)')
    expect(phoneElement.value).toBe('1234')

    // Switch to American Samoa (+1-684)
    fireEvent.focus(codeElement)
    fireEvent.keyDown(codeElement, { key: 'Enter' })
    fireEvent.change(codeElement, { target: { value: '+1-684' } })
    fireEvent.click(firstItemElement())

    // The number field should keep the original phone number — "684" must not be prepended
    expect(codeElement.value).toBe('AS (+1-684)')
    expect(phoneElement.value).toBe('1234')

    expect(onChange).toHaveBeenLastCalledWith(
      '+16841234',
      expect.objectContaining({
        countryCode: '+1-684',
        phoneNumber: '1234',
        iso: 'AS',
      })
    )
  })

  it('should not change country code on blur when value has non-default country code', async () => {
    const onChange = vi.fn()

    render(
      <Form.Handler onChange={onChange}>
        <Field.PhoneNumber path="/phone" value="+4612345678" noAnimation />
      </Form.Handler>
    )

    const ccInput: HTMLInputElement = document.querySelector(
      '.dnb-forms-field-phone-number__country-code input'
    )

    // Initial state: should show Sweden's country code (+46)
    expect(ccInput.value).toContain('+46')

    // Click on the country code input to focus
    await userEvent.click(ccInput)

    // Click outside to blur
    await userEvent.click(document.body)

    // Country code should still contain +46 (Sweden), not +47 (Norway)
    expect(ccInput.value).toContain('+46')

    // onChange should NOT have been called since we didn't change anything
    expect(onChange).not.toHaveBeenCalled()
  })
})
