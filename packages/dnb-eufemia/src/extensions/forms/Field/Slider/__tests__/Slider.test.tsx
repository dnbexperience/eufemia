import { StrictMode } from 'react'
import { fireEvent, render } from '@testing-library/react'
import { DataContext, Field, Form, Iterate } from '../../..'
import userEvent from '@testing-library/user-event'
import { axeComponent } from '../../../../../core/test-utils/testSetup'
import { Provider } from '../../../../../shared'
import {
  resetMouseSimulation,
  simulateMouseMove,
} from '../../../../../components/slider/__tests__/simulateSlider'

import nbNO from '../../../constants/locales/nb-NO'

const nb = nbNO['nb-NO']

describe('Field.Slider', () => {
  it('should set a custom className', () => {
    render(<Field.Slider label="Label" className="custom-class" />)

    expect(document.querySelector('.dnb-forms-field-block')).toHaveClass(
      'custom-class'
    )
  })

  it('should set a className given to Field.Provider', () => {
    render(
      <Field.Provider className="provider-class">
        <Field.Slider label="Label" />
      </Field.Provider>
    )

    expect(document.querySelector('.dnb-forms-field-block')).toHaveClass(
      'provider-class'
    )
  })

  it('should show error when required and value is empty', () => {
    render(
      <Form.Handler>
        <Field.Slider required />
      </Form.Handler>
    )

    fireEvent.submit(document.querySelector('form'))

    expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
      nb.Field.errorRequired
    )
  })

  it('should call both onChange handlers when htmlAttributes has one', () => {
    const fieldOnChange = vi.fn()
    const attributeOnChange = vi.fn()

    render(
      <Field.Slider
        value={10}
        onChange={fieldOnChange}
        htmlAttributes={{ onChange: attributeOnChange }}
      />
    )

    fireEvent.click(document.querySelector('.dnb-slider__button--add'))

    expect(attributeOnChange).toHaveBeenCalledTimes(1)
    expect(fieldOnChange).toHaveBeenCalledTimes(1)
    expect(fieldOnChange).toHaveBeenCalledWith(11, expect.anything())
  })

  it.each([
    ['call', {}, 1],
    ['not call', { readOnly: true }, 0],
  ])('should %s onFocus and onBlur for a drag', (_, fieldProps, times) => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()

    render(
      <Field.Slider
        value={70}
        onFocus={onFocus}
        onBlur={onBlur}
        {...fieldProps}
      />
    )

    simulateMouseMove({ pageX: 80, width: 100, height: 10 })
    resetMouseSimulation()

    expect(onFocus).toHaveBeenCalledTimes(times)
    expect(onBlur).toHaveBeenCalledTimes(times)
  })

  describe('single thumb', () => {
    it('with "value"', () => {
      const value = 70

      render(<Field.Slider value={value} />)

      expect(parseFloat(getButtonHelper().value)).toBe(value)

      simulateMouseMove({ pageX: 80, width: 100, height: 10 })

      expect(parseFloat(getButtonHelper().value)).toBe(value + 10)
    })

    it('with "defaultValue"', () => {
      const value = 70

      render(
        <Form.Handler>
          <Field.Slider defaultValue={value} />
        </Form.Handler>
      )

      fireEvent.submit(document.querySelector('form'))

      expect(parseFloat(getButtonHelper().value)).toBe(value)
    })

    it('with "path"', () => {
      render(
        <Form.Handler data={{ myValue: 30 }}>
          <Field.Number path="/myValue" />
          <Field.Slider path="/myValue" />
        </Form.Handler>
      )

      const input = document.querySelector('.dnb-input input')

      expect(input).toHaveValue('30')

      simulateMouseMove({ pageX: 80, width: 100, height: 10 })

      expect(input).toHaveValue('80')
    })

    it('should use min and max value from path', () => {
      render(
        <Form.Handler
          data={{ myValue: 400, minValue: 100, maxValue: 1000 }}
        >
          <Field.Number path="/myValue" />
          <Field.Slider path="/myValue" min="/minValue" max="/maxValue" />
        </Form.Handler>
      )

      const input = document.querySelector('.dnb-input input')

      expect(input).toHaveValue('400')

      simulateMouseMove({ pageX: 80, width: 100, height: 10 })

      expect(input).toHaveValue('820')
    })

    it('should store "displayValue" in data context', async () => {
      let dataContext = null

      render(
        <Form.Handler
          data={{ myValue: 400, minValue: 100, maxValue: 1000 }}
        >
          <Field.Slider
            path="/myValue"
            min="/minValue"
            max="/maxValue"
            numberFormat={{ currency: 'EUR' }}
          />
          <DataContext.Consumer>
            {(context) => {
              dataContext = context
              return null
            }}
          </DataContext.Consumer>
        </Form.Handler>
      )

      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/myValue': {
          type: 'field',
          value: '400,00 €',
        },
      })

      await userEvent.keyboard('{Tab>3}')
      await userEvent.type(document.activeElement, '{ArrowRight}')

      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/myValue': {
          type: 'field',
          value: '401,00 €',
        },
      })
    })

    it.each([
      ['nb-NO', undefined, '400,00 kr'],
      ['en-GB', undefined, 'NOK\u00A0400.00'],
      ['sv-SE', undefined, '400,00\u00A0NOK'],
      ['en-GB', 'nb-NO', '400,00 kr'],
    ])(
      'should store "displayValue" with the Provider locale %s and numberFormat locale %s',
      (providerLocale, numberFormatLocale, expected) => {
        let dataContext = null

        render(
          <Provider locale={providerLocale}>
            <Form.Handler data={{ myValue: 400 }}>
              <Field.Slider
                path="/myValue"
                max={1000}
                numberFormat={{
                  currency: true,
                  decimals: 2,
                  locale: numberFormatLocale,
                }}
              />
              <DataContext.Consumer>
                {(context) => {
                  dataContext = context
                  return null
                }}
              </DataContext.Consumer>
            </Form.Handler>
          </Provider>
        )

        expect(dataContext.fieldDisplayValueRef.current).toEqual({
          '/myValue': {
            type: 'field',
            value: expected,
          },
        })
      }
    )

    it('should provide "displayValue" to "transformData" when inside iterate and StrictMode', async () => {
      let transformedData = undefined
      const onSubmit = vi.fn((data, { transformData }) => {
        transformedData = transformData(data, ({ displayValue }) => {
          return displayValue
        })
      })

      render(
        <StrictMode>
          <Form.Handler
            defaultData={{ myArray: [{ myValue: 400 }, { myValue: 600 }] }}
            onSubmit={onSubmit}
          >
            <Iterate.Array path="/myArray">
              <Field.Slider
                itemPath="/myValue"
                min={100}
                max={1000}
                numberFormat={{ currency: 'EUR' }}
              />
            </Iterate.Array>
          </Form.Handler>
        </StrictMode>
      )

      fireEvent.submit(document.querySelector('form'))

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(transformedData).toEqual({
        myArray: [{ myValue: '400,00 €' }, { myValue: '600,00 €' }],
      })

      await userEvent.keyboard('{Tab>3}')
      await userEvent.type(document.activeElement, '{ArrowRight}')

      fireEvent.submit(document.querySelector('form'))

      expect(onSubmit).toHaveBeenCalledTimes(2)
      expect(transformedData).toEqual({
        myArray: [{ myValue: '401,00 €' }, { myValue: '600,00 €' }],
      })
    })

    it('should use step value from path', () => {
      render(
        <Form.Handler
          data={{ myValue: 400, minValue: 100, maxValue: 1000, step: 10 }}
        >
          <Field.Number path="/myValue" />
          <Field.Slider
            path="/myValue"
            min="/minValue"
            max="/maxValue"
            step="/step"
          />
        </Form.Handler>
      )

      const input = document.querySelector('.dnb-input input')

      expect(input).toHaveValue('400')

      const addElem = document.querySelector('.dnb-slider__button--add')
      fireEvent.click(addElem)

      expect(input).toHaveValue('410')
    })

    it('should support transformers', async () => {
      const onChange = vi.fn()
      const value = 70

      const transformOut = vi.fn((internal) => {
        return { value: internal }
      })

      const transformIn = vi.fn((external) => {
        if (external) {
          const { value } = external
          return value
        }
      })

      render(
        <Form.Handler
          onChange={onChange}
          defaultData={{
            myField: {
              value,
            },
          }}
        >
          <Field.Slider
            path="/myField"
            transformOut={transformOut}
            transformIn={transformIn}
          />
        </Form.Handler>
      )

      expect(parseFloat(getButtonHelper().value)).toBe(value)

      simulateMouseMove({ pageX: 80, width: 100, height: 10 })

      expect(parseFloat(getButtonHelper().value)).toBe(value + 10)

      // Check that transformOut was called with the correct values
      expect(transformOut).toHaveBeenLastCalledWith(value + 10, {
        value: value + 10,
      })

      // Check that onChange was called with the transformed data
      expect(onChange).toHaveBeenLastCalledWith(
        {
          myField: {
            value: value + 10,
          },
        },
        expect.anything()
      )
    })
  })

  describe('multi thumb', () => {
    it('with "value"', () => {
      const onChange = vi.fn()
      const value = [30, 40]

      render(<Field.Slider value={value} onChange={onChange} />)

      const [firstThumb, secondThumb] = Array.from(
        document.querySelectorAll('.dnb-slider__button-helper')
      )

      fireEvent.focus(firstThumb)
      simulateMouseMove({ pageX: 80, width: 100, height: 10 })

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenLastCalledWith(
        [40, 80],
        expect.anything()
      )

      resetMouseSimulation()

      fireEvent.focus(secondThumb)
      simulateMouseMove({ pageX: 20, width: 100, height: 10 })

      expect(onChange).toHaveBeenCalledTimes(2)
      expect(onChange).toHaveBeenLastCalledWith(
        [20, 40],
        expect.anything()
      )
    })

    it('with "paths"', () => {
      render(
        <Form.Handler data={{ first: 30, second: 50 }}>
          <Field.Number path="/first" />
          <Field.Number path="/second" />
          <Field.Slider paths={['/first', '/second']} />
        </Form.Handler>
      )

      const [firstThumb, secondThumb] = Array.from(
        document.querySelectorAll('.dnb-slider__button-helper')
      )
      const [firstInput, secondInput] = Array.from(
        document.querySelectorAll('.dnb-input input')
      )

      fireEvent.focus(firstThumb)
      simulateMouseMove({ pageX: 80, width: 100, height: 10 })

      expect(firstInput).toHaveValue('80')
      expect(secondInput).toHaveValue('50')

      resetMouseSimulation()

      fireEvent.focus(secondThumb)
      simulateMouseMove({ pageX: 20, width: 100, height: 10 })

      expect(firstInput).toHaveValue('50')
      expect(secondInput).toHaveValue('20')
    })

    it('should react on "paths" value change', async () => {
      render(
        <Form.Handler data={{ first: 30, second: 50 }}>
          <Field.Number path="/first" />
          <Field.Number path="/second" />
          <Field.Slider paths={['/first', '/second']} />
        </Form.Handler>
      )

      const [firstThumb, secondThumb] = Array.from(
        document.querySelectorAll('.dnb-slider__thumb')
      )
      const [firstInput, secondInput] = Array.from(
        document.querySelectorAll('.dnb-input input')
      )

      await userEvent.type(firstInput, '{Backspace>8}80')

      expect(firstThumb).toHaveStyle('left: 80%')
      expect(secondThumb).toHaveStyle('left: 50%')

      await userEvent.type(secondInput, '{Backspace>2}20')

      expect(firstThumb).toHaveStyle('left: 80%')
      expect(secondThumb).toHaveStyle('left: 20%')
    })
  })

  describe('ARIA', () => {
    it('should validate with ARIA rules', async () => {
      const result = render(
        <Form.Handler
          defaultData={{
            myValue: 50,
          }}
        >
          <Field.Slider label="Slider" path="/myValue" />
        </Form.Handler>
      )

      expect(await axeComponent(result)).toHaveNoViolations()
    })

    it('should set aria-invalid, aria-required and aria-describedby on the range input', () => {
      render(<Field.Slider label="Slider" required validateInitially />)

      const input = getButtonHelper()
      const status = document.querySelector('.dnb-form-status')

      expect(input).toHaveAttribute('aria-invalid', 'true')
      expect(input).toHaveAttribute('aria-required', 'true')
      expect(input.getAttribute('aria-describedby')).toContain(status.id)
    })

    it('should give every thumb the label as accessible name', () => {
      render(
        <Form.Handler defaultData={{ first: 10, second: 20 }}>
          <Field.Slider label="Slider" paths={['/first', '/second']} />
        </Form.Handler>
      )

      const label = document.querySelector('.dnb-forms-field-block__label')
      const [first, second] = Array.from(
        document.querySelectorAll('input[type="range"]')
      )

      expect(first.getAttribute('aria-labelledby')).toBe(label.id)
      expect(second.getAttribute('aria-labelledby')).toBe(label.id)
    })

    it('should keep the label as accessible name when thumbTitle is set', () => {
      const { getByRole } = render(
        <Field.Slider label="Slider" thumbTitle="Thumb" value={50} />
      )

      expect(getByRole('slider', { name: 'Slider' })).toBe(
        getButtonHelper()
      )
    })

    it('should use thumbTitle as accessible name when there is no label', () => {
      const { getByRole } = render(
        <Field.Slider thumbTitle="Thumb" value={50} />
      )

      expect(getByRole('slider', { name: 'Thumb' })).toBe(
        getButtonHelper()
      )
    })
  })

  it('should call onKeyDown given in htmlAttributes', () => {
    const onKeyDown = vi.fn()

    render(<Field.Slider htmlAttributes={{ onKeyDown }} />)

    fireEvent.keyDown(getButtonHelper(), { key: 'ArrowUp' })

    expect(onKeyDown).toHaveBeenCalledTimes(1)
  })
})

const getButtonHelper = (): HTMLInputElement => {
  return document.querySelector('.dnb-slider__button-helper')
}
