/**
 * InputMasked Test
 *
 */

import { act, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import { loadScss, wait } from '../../../core/test-utils/testSetup'
import { render, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InputMaskedProps } from '../InputMasked'
import InputMasked from '../InputMasked'
import Provider from '../../../shared/Provider'
import * as helpers from '../../../shared/helpers'
import type { NotAny } from '../../../shared/types'

const props: InputMaskedProps = {
  id: 'input-masked',
}

describe('InputMasked component', () => {
  it('should have spellCheck disabled', () => {
    render(<InputMasked {...props} value="1234" currencyMask="kr" />)

    expect(
      document.querySelector('input').getAttribute('spellcheck')
    ).toBe('false')
  })

  it('sets aria-invalid when status is an error', () => {
    render(<InputMasked {...props} numberMask status="status" />)

    expect(document.querySelector('input')).toHaveAttribute(
      'aria-invalid',
      'true'
    )
  })

  it('should format "numberMask" accordingly the defined properties', () => {
    render(
      <InputMasked
        value="1234.56"
        numberMask={{
          prefix: 'NOK ',
          suffix: ',- kr',
        }}
      />
    )

    expect(document.querySelector('input').value).toBe('NOK 1 234,- kr')
  })

  it('should reject typing beyond MAX_SAFE_INTEGER when "numberMask" has prefix and suffix', async () => {
    render(
      <InputMasked
        numberMask={{
          prefix: 'NOK ',
          suffix: ',- kr',
        }}
      />
    )

    const input = document.querySelector('input')
    await userEvent.type(input, '9007199254740992')

    expect(input.value).toBe('NOK 900 719 925 474 099,- kr')
  })

  it('should reject typing beyond MAX_SAFE_INTEGER when "numberMask" has a suffix and dot as thousands separator', async () => {
    render(
      <InputMasked
        numberMask={{
          thousandsSeparatorSymbol: '.',
          suffix: ',- kr',
        }}
      />
    )

    const input = document.querySelector('input')
    await userEvent.type(input, '9007199254740992')

    expect(input.value).toBe('900.719.925.474.099,- kr')
  })

  it('should support inline styling', () => {
    render(<InputMasked value="1234.56" style={{ color: 'red' }} />)

    expect(document.querySelector('input').getAttribute('style')).toBe(
      'color: red;'
    )
  })

  it('gets valid ref element', () => {
    let ref: RefObject<HTMLInputElement>

    function MockComponent() {
      ref = useRef(null)
      return <InputMasked {...props} ref={ref} />
    }

    render(<MockComponent />)

    // ref should be the DOM element, not a class instance
    const input = document.querySelector('input')
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
    expect(ref.current).toBe(input)
    expect(ref.current.id).toBe(props.id)
    expect(ref.current.tagName).toBe('INPUT')
  })

  it('gets valid element when ref is function', () => {
    const refFn = vi.fn()

    render(<InputMasked {...props} ref={refFn} />)

    // ref callback receives the DOM element
    expect(refFn).toHaveBeenCalledTimes(1)
    const input = document.querySelector('input')
    expect(refFn).toHaveBeenCalledWith(input)
    expect(input.tagName).toBe('INPUT')
  })

  it('supports overwriteMode prop', () => {
    render(
      <InputMasked
        mask={[/\d/, /\d/]}
        value="12"
        overwriteMode="replace"
      />
    )

    expect(document.querySelector('input')).toBeInTheDocument()
  })

  it('event "onChange" gets emitted with correct value #1', async () => {
    const initValue = 'NOK 1234,5 kr'
    const newValue = 'NOK 123456789,0 kr'

    const onChange = vi.fn()

    render(
      <InputMasked
        value={initValue}
        numberMask={{
          prefix: 'NOK ',
          suffix: ' kr',
          allowDecimal: true,
        }}
        onChange={onChange}
      />
    )

    expect(document.querySelector('input').value).toBe('NOK 1 234,5 kr')

    fireEvent.change(document.querySelector('input'), {
      target: { value: newValue },
    })

    expect(document.querySelector('input').value).toBe(
      'NOK 123 456 789,0 kr'
    )

    expect(
      onChange.mock.calls[onChange.mock.calls.length - 1][0].value
    ).toBe('NOK 123 456 789,0 kr')
    expect(
      onChange.mock.calls[onChange.mock.calls.length - 1][0].numberValue
    ).toBe(123456789)
  })

  it('event "onChange" gets emitted with correct value #2', async () => {
    const newValue = 'NOK 123456789,678 kr'

    const onChange = vi.fn()

    render(
      <InputMasked
        value="12345.678"
        numberMask={{ allowDecimal: true }}
        onChange={onChange}
      />
    )

    expect(document.querySelector('input').value).toBe('12 345,67')

    fireEvent.change(document.querySelector('input'), {
      target: { value: newValue },
    })

    expect(document.querySelector('input').value).toBe('123 456 789,67')

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(
      onChange.mock.calls[onChange.mock.calls.length - 1][0].value
    ).toBe('123 456 789,67')
    expect(
      onChange.mock.calls[onChange.mock.calls.length - 1][0].numberValue
    ).toBe(123456789.67)
  })

  it('event "onChange" gets emitted with correct value #3', async () => {
    const newValue = 'NOK 123456789,678 kr'

    const onChange = vi.fn()

    render(
      <InputMasked
        value="12345.678"
        numberMask={{
          thousandsSeparatorSymbol: ' ',
          decimalSymbol: ',',
          allowDecimal: true,
        }}
        onChange={onChange}
      />
    )

    expect(document.querySelector('input').value).toBe('12 345,67')

    fireEvent.change(document.querySelector('input'), {
      target: { value: newValue },
    })

    expect(document.querySelector('input').value).toBe('123 456 789,67')

    expect(
      onChange.mock.calls[onChange.mock.calls.length - 1][0].value
    ).toBe('123 456 789,67')
    expect(
      onChange.mock.calls[onChange.mock.calls.length - 1][0].numberValue
    ).toBe(123456789.67)
  })

  it('should allow leading zero when removing first letter', () => {
    const onChange = vi.fn()

    const prefix = 'NOK '
    const suffix = ' kr'

    const EditValue = () => {
      const [value, setValue] = useState(10000.01)

      return (
        <InputMasked
          {...props}
          value={value}
          numberMask={{
            prefix,
            suffix,
            allowDecimal: true,
          }}
          onChange={(...params) => {
            const { numberValue } = params[0]
            setValue(numberValue)
            onChange(...params)
          }}
        />
      )
    }

    render(<EditValue />)

    expect(document.querySelector('input').value).toBe('NOK 10 000,01 kr')

    fireEvent.change(document.querySelector('input'), {
      target: { value: prefix + '0012,01' + suffix },
    })

    expect(onChange.mock.calls[0][0].value).toBe('NOK 0 012,01 kr')
    expect(onChange.mock.calls[0][0].numberValue).toBe(12.01)
    expect(document.querySelector('input').value).toBe('NOK 0 012,01 kr')
  })

  it('should handle minus values', () => {
    const onChange = vi.fn()

    const EditValue = () => {
      const [value, setValue] = useState(-0.1)

      return (
        <InputMasked
          {...props}
          value={value}
          numberMask={{
            allowDecimal: true,
          }}
          onChange={(...params) => {
            const { numberValue } = params[0]
            setValue(numberValue)
            onChange(...params)
          }}
        />
      )
    }

    render(<EditValue />)

    expect(document.querySelector('input').value).toBe('-0,1')

    fireEvent.change(document.querySelector('input'), {
      target: { value: '-' },
    })

    expect(onChange.mock.calls[0][0].numberValue).toBe(-0)
    expect(document.querySelector('input').value).toBe('-')

    fireEvent.change(document.querySelector('input'), {
      target: { value: '-0' },
    })

    expect(onChange.mock.calls[0][0].numberValue).toBe(-0)
    expect(document.querySelector('input').value).toBe('-0')
  })

  it('should update value when initial value was an empty string', () => {
    const { rerender } = render(<InputMasked value="" numberMask />)

    expect(document.querySelector('input').value).toBe('')

    rerender(<InputMasked value={1234} numberMask />)

    expect(document.querySelector('input').value).toBe('1 234')
  })

  it('should update value when value has leading zero', () => {
    const { rerender } = render(
      <InputMasked
        value={0.1}
        numberMask={{
          allowDecimal: true,
        }}
      />
    )

    expect(document.querySelector('input').value).toBe('0,1')

    rerender(
      <InputMasked
        value={1234}
        numberMask={{
          allowDecimal: true,
        }}
      />
    )

    expect(document.querySelector('input').value).toBe('1 234')
  })

  it('should accept custom mask only', () => {
    const onKeyDown = vi.fn()
    const preventDefault = vi.fn()
    const newValue = '010203 12345'

    const { rerender } = render(
      <InputMasked
        value="11020312345"
        onKeyDown={onKeyDown}
        mask={[
          /[0-9]/,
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
        ]}
      />
    )

    expect(document.querySelector('input').value).toBe('110203 12345')

    fireEvent.keyDown(document.querySelector('input'), {
      key: '0',
      target: {
        value: newValue,
        selectionStart: 0, // set it to be a leading zero
      },
      preventDefault,
    })

    expect(preventDefault).toHaveBeenCalledTimes(0)
    expect(onKeyDown).toHaveBeenCalledTimes(1)
    expect(onKeyDown.mock.calls[0][0].value).toBe('010203 12345')

    rerender(
      <InputMasked
        value="11020312345"
        onKeyDown={onKeyDown}
        mask={[
          /[0-9]/,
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
        ]}
        maskOptions={{ disallowLeadingZeroes: true }}
      />
    )

    fireEvent.keyDown(document.querySelector('input'), {
      key: '0',
      target: {
        value: newValue,
        selectionStart: 0, // set it to be a leading zero
      },
      preventDefault,
    })

    expect(onKeyDown).toHaveBeenCalledTimes(2)
  })

  it('should accept provider props with custom mask', () => {
    render(
      <Provider value={{ InputMasked: { value: '00020300000' } }}>
        <InputMasked
          value="11020312345"
          mask={[
            /[0-9]/,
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
          ]}
        />
      </Provider>
    )

    expect(document.querySelector('input').value).toBe('110203 12345')
  })

  it('should ignore mask types from provider, when custom mask is used', () => {
    render(
      <Provider
        value={{
          InputMasked: {
            asNumber: true,
            asCurrency: true,
            asPercent: true,
            numberMask: {},
            currencyMask: {},
          },
        }}
      >
        <InputMasked value="123" mask={[/\d/, ' ', /\d/, ' ', /\d/]} />
      </Provider>
    )

    expect(document.querySelector('input').value).toBe('1 2 3')
  })

  it('should stop accepting characters once the mask is filled by default', async () => {
    render(<InputMasked mask={[/\d/, /\d/, /\d/, '-', /\d/, /\d/]} />)

    const input = document.querySelector('input')

    await userEvent.type(input, '123456789')

    expect(input).toHaveValue('123-45')

    act(() => {
      input.blur()
    })
    fireEvent.blur(input)
  })

  it('should allow overflow characters when "allowOverflow" is set', async () => {
    render(
      <InputMasked
        allowOverflow
        mask={[/\d/, /\d/, /\d/, '-', /\d/, /\d/]}
      />
    )

    const input = document.querySelector('input')

    await userEvent.type(input, '123456789')

    expect(input).toHaveValue('123-456789')

    act(() => {
      input.blur()
    })
    fireEvent.blur(input)
  })

  it('should allow overflow characters when the mask contains literal spaces', async () => {
    render(
      <InputMasked
        allowOverflow
        mask={[
          /\d/,
          /\d/,
          /\d/,
          ' ',
          /\d/,
          /\d/,
          /\d/,
          ' ',
          /\d/,
          /\d/,
          /\d/,
        ]}
      />
    )

    const input = document.querySelector('input')

    await userEvent.type(input, '1234567890')

    expect(input).toHaveValue('123 456 7890')
  })

  it('should reject non-matching characters in overflow', async () => {
    render(
      <InputMasked
        allowOverflow
        mask={[/\d/, /\d/, /\d/, '-', /\d/, /\d/]}
      />
    )

    const input = document.querySelector('input')

    await userEvent.type(input, '12345abc678')

    expect(input).toHaveValue('123-45678')
  })

  it('should keep overflow characters when the value prop contains more digits than the mask', async () => {
    const mask = [
      /\d/,
      /\d/,
      /\d/,
      ' ',
      /\d/,
      /\d/,
      /\d/,
      ' ',
      /\d/,
      /\d/,
      /\d/,
    ]

    const { rerender } = render(
      <InputMasked allowOverflow mask={mask} value="123456789" />
    )

    expect(document.querySelector('input')).toHaveValue('123 456 789')

    rerender(<InputMasked allowOverflow mask={mask} value="1234567890" />)

    expect(document.querySelector('input')).toHaveValue('123 456 7890')
  })

  it('should show placeholder with both value null and undefined', () => {
    const { rerender } = render(
      <InputMasked placeholder="AA" value={undefined} />
    )

    expect(
      document.querySelector('.dnb-input__placeholder').textContent
    ).toBe('AA')

    rerender(<InputMasked placeholder="BB" value={null} />)

    expect(
      document.querySelector('.dnb-input__placeholder').textContent
    ).toBe('BB')

    rerender(<InputMasked placeholder="CC" value="" />)

    expect(
      document.querySelector('.dnb-input__placeholder').textContent
    ).toBe('CC')

    rerender(<InputMasked placeholder="CC" value="new-value" />)

    expect(
      document.querySelector('.dnb-input__placeholder')
    ).not.toBeInTheDocument()
  })

  it('should set caret position before suffix', async () => {
    render(
      <InputMasked
        showMask
        numberMask={{
          suffix: ' kr',
          allowDecimal: true,
        }}
      />
    )

    {
      const input = document.querySelector('input') as HTMLInputElement
      const spy = vi.spyOn(input, 'setSelectionRange')

      // Place caret inside the suffix to trigger correction
      const value1 = '1 234,5 kr'
      input.value = value1
      const suffixStart1 = value1.indexOf(' kr')

      act(() => {
        input.focus()
      })
      fireEvent.focus(input, {
        target: {
          value: value1,
          selectionStart: suffixStart1 + 1, // inside suffix
          selectionEnd: suffixStart1 + 1,
        },
      })

      // Allow caret correction to run
      await wait(16)

      expect(spy).toHaveBeenCalled()
      expect(spy).toHaveBeenLastCalledWith(suffixStart1, suffixStart1)

      // With prefix and suffix
      render(
        <InputMasked
          showMask
          numberMask={{
            prefix: 'Prefix ',
            suffix: ' kr',
            allowDecimal: true,
          }}
        />
      )
    }

    {
      const input = document.querySelector('input') as HTMLInputElement
      const spy = vi.spyOn(input, 'setSelectionRange')
      const value2 = 'Prefix 1 234,5 kr'
      input.value = value2
      const suffixStart2 = value2.indexOf(' kr')

      act(() => {
        input.focus()
      })
      fireEvent.focus(input, {
        target: {
          value: value2,
          selectionStart: suffixStart2 + 1,
          selectionEnd: suffixStart2 + 1,
        },
      })

      await wait(16)

      expect(spy).toHaveBeenCalled()
      expect(spy).toHaveBeenLastCalledWith(suffixStart2, suffixStart2)
    }
  })

  it('should move caret position on delete key', () => {
    render(
      <InputMasked
        value={123456}
        showMask
        numberMask={{
          suffix: ' kr',
          prefix: 'NOK ',
          allowDecimal: true,
        }}
      />
    )

    const setSelectionRange = vi.fn()
    const preventDefault = vi.fn()

    const simulate = ({ name, value, selectionPosition, key }) => {
      fireEvent[name](document.querySelector('input'), {
        target: {
          value,
          selectionStart: selectionPosition,
          selectionEnd: selectionPosition,
          setSelectionRange,
        },
        preventDefault,
        key,
      })
    }

    const element = document.querySelector('input')

    expect(element.value).toBe('NOK 123 456 kr')

    const selectionPosition = 7
    const value = element.value

    // test "delete" key
    simulate({
      name: 'keyDown',
      value,
      selectionPosition,
      key: 'Delete',
    })
    expect(setSelectionRange).toHaveBeenCalledTimes(1)
    expect(setSelectionRange).toHaveBeenCalledWith(
      selectionPosition + 1,
      selectionPosition + 1
    )
  })

  it('should set correct integerLimit during typing', () => {
    const onChange = vi.fn()
    const MockComponent = () => {
      const [controlledValue, setControlledValue] = useState(123456)

      const handleChange = (props) => {
        setControlledValue(props.numberValue)
        onChange(props)
      }

      return (
        <InputMasked
          value={controlledValue}
          numberMask={{ integerLimit: 4 }}
          onChange={handleChange}
        />
      )
    }

    render(<MockComponent />)

    const element = document.querySelector('input')

    expect(element.value).toBe('1 234')

    fireEvent.change(element, { target: { value: '123' } })

    expect(element.value).toBe('123')

    fireEvent.change(element, { target: { value: '12 345' } })

    expect(element.value).toBe('1 234')
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('should delete value and skip over separator tokens when pressing backspace', async () => {
    const { rerender } = render(
      <InputMasked
        value="1234567"
        mask={[/\d/, /\d/, /\d/, /\d/, ' ', /\d/, /\d/, /\d/]}
      />
    )

    const input = document.querySelector('input')

    await userEvent.click(input)
    await userEvent.keyboard('{ArrowLeft>2}')

    expect(input.selectionStart).toBe(6)
    expect(input.selectionEnd).toBe(6)

    await userEvent.keyboard('{Backspace}')
    expect(input.selectionStart).toBe(4)
    expect(input.selectionEnd).toBe(4)

    rerender(
      <InputMasked
        value="1234567"
        mask={[/\d/, /\d/, /\d/, /\d/, '-', /\d/, /\d/, /\d/]}
      />
    )

    await userEvent.click(input)
    await userEvent.keyboard('{ArrowLeft>2}')

    expect(input.selectionStart).toBe(6)
    expect(input.selectionEnd).toBe(6)

    await userEvent.keyboard('{Backspace}')
    expect(input.selectionStart).toBe(4)
    expect(input.selectionEnd).toBe(4)

    rerender(
      <InputMasked
        value="1234567"
        mask={[/\d/, /\d/, /\d/, /\d/, '.', /\d/, /\d/, /\d/]}
      />
    )

    await userEvent.click(input)
    await userEvent.keyboard('{ArrowLeft>2}')

    expect(input.selectionStart).toBe(6)
    expect(input.selectionEnd).toBe(6)

    await userEvent.keyboard('{Backspace}')
    expect(input.selectionStart).toBe(4)
    expect(input.selectionEnd).toBe(4)

    rerender(
      <InputMasked
        value="1234567"
        mask={[/\d/, /\d/, /\d/, /\d/, ',', /\d/, /\d/, /\d/]}
      />
    )

    await userEvent.click(input)
    await userEvent.keyboard('{ArrowLeft>2}')

    expect(input.selectionStart).toBe(6)
    expect(input.selectionEnd).toBe(6)

    await userEvent.keyboard('{Backspace}')
    expect(input.selectionStart).toBe(4)
    expect(input.selectionEnd).toBe(4)
  })

  describe('disallowLeadingZeroes', () => {
    it('should prevent leading zero', () => {
      const newValue = 'NOK 1 234,56 kr'

      const onKeyDown = vi.fn()
      const preventDefault = vi.fn()

      const { rerender } = render(
        <InputMasked
          {...props}
          value={1234.56}
          numberMask={{
            prefix: 'NOK ',
            suffix: ',- kr',
            allowDecimal: true,
          }}
          onKeyDown={onKeyDown}
        />
      )

      expect(document.querySelector('input').value).toBe(
        'NOK 1 234,56,- kr'
      )

      fireEvent.keyDown(document.querySelector('input'), {
        key: '0',
        target: {
          value: newValue,
          selectionStart: 5, // can be wherever, but not 4
        },
        preventDefault,
      })
      expect(preventDefault).toHaveBeenCalledTimes(0)
      expect(onKeyDown).toHaveBeenCalledTimes(1)
      expect(onKeyDown.mock.calls[0][0].value).toBe('NOK 1 234,56 kr')
      expect(onKeyDown.mock.calls[0][0].numberValue).toBe(1234.56)

      fireEvent.keyDown(document.querySelector('input'), {
        key: '0',
        target: {
          value: newValue,
          selectionStart: 4, // set it to be a leading zero
        },
        preventDefault,
      })
      expect(preventDefault).toHaveBeenCalledTimes(0)
      expect(onKeyDown).toHaveBeenCalledTimes(2)

      rerender(
        <InputMasked
          {...props}
          value={1234.56}
          numberMask={{
            disallowLeadingZeroes: true,
          }}
          onKeyDown={onKeyDown}
        />
      )

      fireEvent.keyDown(document.querySelector('input'), {
        key: '0',
        target: {
          value: newValue,
          selectionStart: 4, // set it to be a leading zero
        },
        preventDefault,
      })
      expect(onKeyDown.mock.calls[1][0].value).toBe('NOK 1 234,56 kr')
      expect(onKeyDown.mock.calls[1][0].numberValue).toBe(1234.56)

      rerender(
        <InputMasked
          {...props}
          value={1234.56}
          numberMask={{
            disallowLeadingZeroes: false,
            allowDecimal: false,
          }}
          onKeyDown={onKeyDown}
        />
      )

      fireEvent.keyDown(document.querySelector('input'), {
        key: ',',
        target: {
          value: '',
          selectionStart: 0, // set it to be a leading zero
        },
        preventDefault,
      })
      expect(onKeyDown).toHaveBeenCalledTimes(4)
    })

    it('should allow 0 as value', async () => {
      const onChange = vi.fn()

      render(
        <InputMasked
          {...props}
          numberMask={{
            allowDecimal: true,
            disallowLeadingZeroes: true,
          }}
          onChange={onChange}
        />
      )

      const input = document.querySelector('input')

      await userEvent.type(input, '0')

      expect(input).toHaveValue('0')
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ numberValue: 0, value: '0' })
      )

      await userEvent.keyboard('10')

      expect(input).toHaveValue('10')
      expect(onChange).toHaveBeenCalledTimes(3)
      expect(onChange).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ numberValue: 1, value: '1' })
      )
      expect(onChange).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({ numberValue: 10, value: '10' })
      )

      await userEvent.keyboard('{Backspace>4}')

      expect(input).toHaveValue('')
      expect(onChange).toHaveBeenCalledTimes(5)
      expect(onChange).toHaveBeenNthCalledWith(
        4,
        expect.objectContaining({ numberValue: 1, value: '1' })
      )
      expect(onChange).toHaveBeenNthCalledWith(
        5,
        expect.objectContaining({ numberValue: 0, value: '' })
      )

      await userEvent.keyboard('0.1')

      expect(input).toHaveValue('0,1')
      expect(onChange).toHaveBeenCalledTimes(7)
      expect(onChange).toHaveBeenNthCalledWith(
        6,
        expect.objectContaining({ numberValue: 0, value: '0' })
      )
      expect(onChange).toHaveBeenNthCalledWith(
        7,
        expect.objectContaining({ numberValue: 0.1, value: '0,1' })
      )
    })

    it('should allow 0 as value when the input is blurred', async () => {
      const onChange = vi.fn()

      render(
        <InputMasked
          {...props}
          numberMask={{
            disallowLeadingZeroes: true,
          }}
          onChange={onChange}
        />
      )

      const input = document.querySelector('input')

      await userEvent.type(input, '0')

      expect(input).toHaveValue('0')

      fireEvent.blur(input)

      expect(input).toHaveValue('0')
    })

    it('should remove leading zero when the input is blurred', async () => {
      const onChange = vi.fn()

      render(
        <InputMasked
          {...props}
          numberMask={{
            disallowLeadingZeroes: true,
          }}
          onChange={onChange}
        />
      )

      const input = document.querySelector('input')

      await userEvent.type(input, '100123')

      expect(input).toHaveValue('100 123')

      await userEvent.keyboard('[ArrowLeft>6]{Backspace}')

      expect(input).toHaveValue('00 123')

      fireEvent.blur(input)

      expect(input).toHaveValue('123')
    })

    it('should remove leading zero with minus when the input is blurred', async () => {
      const onChange = vi.fn()
      const onBlur = vi.fn()

      render(
        <InputMasked
          {...props}
          numberMask={{
            disallowLeadingZeroes: true,
          }}
          onChange={onChange}
          onBlur={onBlur}
        />
      )

      const input = document.querySelector('input')

      await userEvent.type(input, '-100123')

      expect(input).toHaveValue('-100 123')

      await userEvent.keyboard('[ArrowLeft>6]{Backspace}')

      expect(input).toHaveValue('-00 123')

      fireEvent.blur(input)

      expect(input).toHaveValue('-123')
      expect(onChange).toHaveBeenCalledTimes(8)
      expect(onChange).toHaveBeenNthCalledWith(
        8,
        expect.objectContaining({ numberValue: -123, value: '-00 123' })
      )
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ numberValue: -123, value: '-123' })
      )
    })

    it('should not remove leading zeroes when deleting front number', async () => {
      const onChange = vi.fn()

      render(
        <InputMasked
          {...props}
          numberMask={{
            allowDecimal: true,
            disallowLeadingZeroes: true,
          }}
          onChange={onChange}
        />
      )

      const input = document.querySelector('input')

      await userEvent.type(input, '1000')

      expect(input).toHaveValue('1 000')
      expect(onChange).toHaveBeenCalledTimes(4)
      expect(onChange).toHaveBeenNthCalledWith(
        4,
        expect.objectContaining({ numberValue: 1000, value: '1 000' })
      )

      await userEvent.keyboard('[ArrowLeft>4]{Backspace}')

      expect(input).toHaveValue('000')
      expect(onChange).toHaveBeenCalledTimes(5)
      expect(onChange).toHaveBeenNthCalledWith(
        5,
        expect.objectContaining({ numberValue: 0, value: '000' })
      )

      await userEvent.keyboard('[ArrowRight>2]1')
      expect(input).toHaveValue('10')
      expect(onChange).toHaveBeenCalledTimes(6)
      expect(onChange).toHaveBeenNthCalledWith(
        6,
        expect.objectContaining({ numberValue: 10, value: '10' })
      )
    })

    it('should not set leading zero when entering decimal separator', () => {
      const onKeyDown = vi.fn()
      const preventDefault = vi.fn()

      const { rerender } = render(
        <InputMasked
          numberMask={{
            suffix: ' kr',
            allowDecimal: true,
          }}
          onKeyDown={onKeyDown}
        />
      )

      const key = ','
      fireEvent.keyDown(document.querySelector('input'), {
        key,
        target: {
          value: '',
        },
        preventDefault,
      })
      expect(preventDefault).toHaveBeenCalledTimes(0)
      expect(onKeyDown).toHaveBeenCalledTimes(1)

      rerender(
        <InputMasked
          numberMask={{
            disallowLeadingZeroes: true,
          }}
          onKeyDown={onKeyDown}
        />
      )

      fireEvent.keyDown(document.querySelector('input'), {
        key: '0',
        target: {
          value: '0 kr',
        },
        preventDefault,
      })

      expect(onKeyDown).toHaveBeenCalledTimes(2)
      expect(onKeyDown.mock.calls[1][0].value).toBe('0 kr')
    })
  })
})

describe('InputMasked component with currencyMask', () => {
  it('should accept only a string', () => {
    render(<InputMasked {...props} value="1234" currencyMask="NOK" />)

    expect(document.querySelector('input').value).toBe('1 234 NOK')
  })

  it('should accept the currency inside an object property', () => {
    render(
      <InputMasked
        {...props}
        value="1234"
        currencyMask={{
          currency: 'NOK',
        }}
      />
    )

    expect(document.querySelector('input').value).toBe('1 234 NOK')
  })

  it('should not show mask if placeholder is set', () => {
    const placeholderText = 'Placeholder-text'

    render(
      <InputMasked placeholder={placeholderText} currencyMask="NOK" />
    )

    const elem = document.querySelector('.dnb-input')
    const inputElem = elem.querySelector('input')
    const placeholderElem = elem.querySelector('.dnb-input__placeholder')

    expect(inputElem.value).toBe('')
    expect(inputElem.getAttribute('aria-placeholder')).toBe(
      placeholderText
    )
    expect(placeholderElem.textContent).toBe(placeholderText)

    expect(placeholderElem.getAttribute('role')).toBe('presentation')
    expect(placeholderElem.getAttribute('aria-hidden')).toBe('true')

    fireEvent.change(inputElem, { target: { value: '20,02' } })

    expect(inputElem.value).toBe('20,02 NOK')
    expect(inputElem.getAttribute('aria-placeholder')).toBe(
      placeholderText
    )

    expect(
      document.querySelector('.dnb-input__placeholder')
    ).not.toBeInTheDocument()
  })

  it('should change data-input-state based on focus state', () => {
    render(<InputMasked />)

    const elem = document.querySelector('.dnb-input')
    const inputElem = elem.querySelector('input')

    expect(elem.getAttribute('data-input-state')).toBe('virgin')

    fireEvent.focus(inputElem)

    expect(elem.getAttribute('data-input-state')).toBe('focus')

    fireEvent.blur(inputElem)

    expect(elem.getAttribute('data-input-state')).toBe('initial')
  })

  it('should handle zero after decimal', () => {
    const Input = () => {
      const [value, setValue] = useState('20.0')
      return (
        <InputMasked
          value={value}
          currencyMask
          onChange={({ value }) => {
            setValue(value)
          }}
        />
      )
    }
    render(<Input />)

    expect(document.querySelector('input').value).toBe('20,0 kr')

    fireEvent.change(document.querySelector('input'), {
      target: { value: '20,02' },
    })

    expect(document.querySelector('input').value).toBe('20,02 kr')

    fireEvent.change(document.querySelector('input'), {
      target: { value: '20,0' },
    })

    expect(document.querySelector('input').value).toBe('20,0 kr')
  })

  it('can change value to be empty', () => {
    const BasicMask = () => {
      const [floatVal, setState] = useState(123)

      return (
        <InputMasked
          {...props}
          value={floatVal}
          currencyMask="NOK"
          onChange={({ numberValue }) => {
            setState(numberValue)
          }}
        />
      )
    }

    render(<BasicMask />)

    expect(document.querySelector('input').value).toBe('123 NOK')

    fireEvent.change(document.querySelector('input'), {
      target: { value: '1234' },
    })

    expect(document.querySelector('input').value).toBe('1 234 NOK')

    fireEvent.change(document.querySelector('input'), {
      target: { value: '' },
    })

    fireEvent.keyDown(document.querySelector('input'), {
      key: 'Backspace',
    })

    expect(document.querySelector('input').value).toBe('')
  })

  it('should set correct integerLimit', () => {
    render(
      <InputMasked
        value={12345678.912345}
        currencyMask={{ integerLimit: 4 }}
      />
    )

    expect(document.querySelector('input').value).toBe('1 234,91 kr')
  })
})

describe('InputMasked component asPercent', () => {
  it('should create a "numberMask" with a % suffix', () => {
    const { rerender } = render(
      <InputMasked value="12345.678" asPercent />
    )

    expect(document.querySelector('input').value).toBe('12 345 %')

    rerender(<InputMasked value="12345.123" asPercent />)

    expect(document.querySelector('input').value).toBe('12 345 %')
  })

  it('should merge "numberMask" properties', () => {
    render(
      <InputMasked
        value="12345.678"
        asPercent
        numberMask={{ decimalLimit: 1 }}
      />
    )

    expect(document.querySelector('input').value).toBe('12 345,6 %')
  })

  it('should react to locale change', () => {
    const { rerender } = render(
      <InputMasked
        asPercent
        numberMask={{ allowDecimal: true, decimalLimit: 3 }}
        value="12345.678"
        locale="en-GB"
      />
    )

    expect(document.querySelector('input').value).toBe('12,345.678%')

    rerender(
      <InputMasked
        asPercent
        numberMask={{ allowDecimal: true, decimalLimit: 3 }}
        value="12345.678"
        locale="nb-NO"
      />
    )

    expect(document.querySelector('input').value).toBe('12 345,678 %')
  })
})

describe('InputMasked component without any properties', () => {
  it('defaults to number mask', () => {
    const newValue = '1'

    render(<InputMasked />)

    expect(document.querySelector('input').value).toBe('')

    fireEvent.change(document.querySelector('input'), {
      target: { value: newValue },
    })

    expect(document.querySelector('input').value).toBe(newValue)
  })
})

describe('InputMasked component asNumber', () => {
  it('should create a "numberMask" accordingly the defined properties', () => {
    const { rerender } = render(<InputMasked value="12345.678" asNumber />)

    expect(document.querySelector('input').value).toBe('12 345')

    rerender(<InputMasked value="12345.123" asNumber />)

    expect(document.querySelector('input').value).toBe('12 345')
  })

  it('should merge "numberMask" properties', () => {
    render(
      <InputMasked
        value="12345.678"
        asNumber
        numberMask={{ decimalLimit: 1 }}
      />
    )

    expect(document.querySelector('input').value).toBe('12 345,6')
  })

  it('will not overwrite decimalSymbol when undefined was given', () => {
    const { rerender } = render(
      <InputMasked
        value={12345.678}
        asNumber
        numberMask={{
          thousandsSeparatorSymbol: '|',
          decimalSymbol: ':',
          allowDecimal: true,
        }}
      />
    )

    expect(document.querySelector('input').value).toBe('12|345:67')

    rerender(
      <InputMasked
        value={12345.678}
        asNumber
        numberMask={{
          thousandsSeparatorSymbol: undefined,
          decimalSymbol: undefined,
          allowDecimal: true,
        }}
      />
    )

    expect(document.querySelector('input').value).toBe('12 345,67')
  })

  it('should merge "maskOptions" properties', () => {
    render(
      <InputMasked
        value="12345.678"
        asNumber
        maskOptions={{ decimalLimit: 1 }}
      />
    )

    expect(document.querySelector('input').value).toBe('12 345,6')
  })

  it('event "onChange" gets emitted with correct value', async () => {
    const newValue = 'NOK 123456789,678 kr'

    const onChange = vi.fn()

    render(
      <InputMasked
        value="12345.678"
        asNumber
        maskOptions={{ decimalLimit: 1 }}
        onChange={onChange}
      />
    )

    expect(document.querySelector('input').value).toBe('12 345,6')

    fireEvent.change(document.querySelector('input'), {
      target: { value: newValue },
    })

    expect(document.querySelector('input').value).toBe('123 456 789,6')

    expect(
      onChange.mock.calls[onChange.mock.calls.length - 1][0].value
    ).toBe('123 456 789,6')
    expect(
      onChange.mock.calls[onChange.mock.calls.length - 1][0].numberValue
    ).toBe(123456789.6)
  })

  it('should append a comma when entering a dot', () => {
    render(<InputMasked asNumber maskOptions={{ allowDecimal: true }} />)

    const setSelectionRange = vi.fn()

    const elem = document.querySelector('input')

    const pressDotAndUseItAsComma = ({ value }) => {
      const key = '.'
      fireEvent.keyDown(document.querySelector('input'), {
        key,
        target: {
          value,
          selectionStart: 6,
          setSelectionRange,
        },
      })
    }

    pressDotAndUseItAsComma({ value: '12 345' })

    expect(elem.value).toBe('12 345,')

    // try a second time from the same cursor position
    pressDotAndUseItAsComma({ value: '12 345,' })

    expect(elem.value).toBe('12 345,')
    expect(setSelectionRange).toHaveBeenCalledTimes(1)
    expect(setSelectionRange).toHaveBeenCalledWith(7, 7)
  })

  it('should prevent a comma when decimalLimit=0', () => {
    render(<InputMasked asNumber maskOptions={{ decimalLimit: 0 }} />)

    const preventDefault = vi.fn()
    const event = { preventDefault }

    const newValue = '12 345'

    fireEvent.change(document.querySelector('input'), {
      target: { value: newValue },
      ...event,
    })

    const pressDotAndUseItAsComma = () => {
      const key = ','
      fireEvent.keyDown(document.querySelector('input'), {
        key,
        ...event,
      })
    }

    pressDotAndUseItAsComma()
    pressDotAndUseItAsComma() // try a second time

    expect(document.querySelector('input').value).toBe('12 345')
  })

  it('should prevent a comma by default', () => {
    render(<InputMasked asNumber />)

    const preventDefault = vi.fn()
    const event = { preventDefault }

    const newValue = '12 345'
    fireEvent.change(document.querySelector('input'), {
      target: { value: newValue },
    })

    const pressDotAndUseItAsComma = () => {
      const key = ','
      fireEvent.keyDown(document.querySelector('input'), {
        key,
        ...event,
      })
    }

    pressDotAndUseItAsComma()
    pressDotAndUseItAsComma() // try a second time

    expect(document.querySelector('input').value).toBe('12 345')
  })

  it('should treat dot + 3 digits as thousands in nb-NO locale', () => {
    const onChange = vi.fn()

    render(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true }}
        onChange={onChange}
      />
    )

    const input = document.querySelector('input')

    // "20.500" → dot + 3 digits = thousands → 20500
    fireEvent.change(input, { target: { value: '20.500' } })
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ numberValue: 20500 })
    )
  })

  it('should treat dot + 2 digits as decimal in nb-NO locale', () => {
    const onChange = vi.fn()

    render(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true }}
        onChange={onChange}
      />
    )

    const input = document.querySelector('input')

    // "20.50" → dot + 2 digits = decimal → 20.5
    fireEvent.change(input, { target: { value: '20.50' } })
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ numberValue: 20.5 })
    )
  })

  it('should treat dot + 1 digit as decimal in nb-NO locale', () => {
    const onChange = vi.fn()

    render(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true }}
        onChange={onChange}
      />
    )

    const input = document.querySelector('input')

    // "20.5" → dot + 1 digit = decimal → 20.5
    fireEvent.change(input, { target: { value: '20.5' } })
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ numberValue: 20.5 })
    )
  })

  it('should treat multiple dots + 3 digits as thousands in nb-NO locale', () => {
    const onChange = vi.fn()

    render(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true }}
        onChange={onChange}
      />
    )

    const input = document.querySelector('input')

    // "1.234.567" → each dot + 3 digits = thousands → 1234567
    fireEvent.change(input, { target: { value: '1.234.567' } })
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ numberValue: 1234567 })
    )
  })

  it('should treat single comma + 3 digits as decimal when pasting in nb-NO locale', async () => {
    const onChange = vi.fn()

    render(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true }}
        onChange={onChange}
      />
    )

    const input = document.querySelector('input')

    // "25,000" → single comma group = decimal in nb-NO → 25
    await userEvent.click(input)
    await userEvent.paste('25,000')
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ numberValue: 25 })
    )
  })

  it('should treat multiple comma groups as thousands when pasting in nb-NO locale', async () => {
    const onChange = vi.fn()

    render(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true }}
        onChange={onChange}
      />
    )

    const input = document.querySelector('input')

    // "1,234,567" → multiple comma groups = thousands → 1234567
    await userEvent.click(input)
    await userEvent.paste('1,234,567')
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ numberValue: 1234567 })
    )
  })

  it('should treat comma + 1 digit as decimal when pasting in nb-NO locale', async () => {
    const onChange = vi.fn()

    render(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true }}
        onChange={onChange}
      />
    )

    const input = document.querySelector('input')

    // "25,5" → comma + 1 digit = decimal → 25.5
    await userEvent.click(input)
    await userEvent.paste('25,5')
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ numberValue: 25.5 })
    )
  })

  it('should disambiguate mixed dot+comma (US format) when pasting in nb-NO locale', async () => {
    const onChange = vi.fn()

    render(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true }}
        onChange={onChange}
      />
    )

    const input = document.querySelector('input')

    // "1,234.56" → both separators, dot is last = decimal → 1234.56
    await userEvent.click(input)
    await userEvent.paste('1,234.56')
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ numberValue: 1234.56 })
    )
  })

  it('should disambiguate mixed dot+comma (EU format) when pasting in nb-NO locale', async () => {
    const onChange = vi.fn()

    render(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true }}
        onChange={onChange}
      />
    )

    const input = document.querySelector('input')

    // "1.234,56" → both separators, comma is last = decimal → 1234.56
    await userEvent.click(input)
    await userEvent.paste('1.234,56')
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ numberValue: 1234.56 })
    )
  })

  it('should disambiguate mixed format with multiple thousands groups when pasting', async () => {
    const onChange = vi.fn()

    render(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true }}
        onChange={onChange}
      />
    )

    const input = document.querySelector('input')

    // "1,234,567.89" → dot last = decimal → 1234567.89
    await userEvent.click(input)
    await userEvent.paste('1,234,567.89')
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ numberValue: 1234567.89 })
    )
  })

  it('should treat dot after leading zero as decimal in nb-NO locale', () => {
    const onChange = vi.fn()

    render(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true }}
        onChange={onChange}
      />
    )

    const input = document.querySelector('input')

    // "0.500" → leading zero = always decimal → 0.5
    fireEvent.change(input, { target: { value: '0.500' } })
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ numberValue: 0.5 })
    )
  })

  it('should treat dot after negative leading zero as decimal in nb-NO locale', () => {
    const onChange = vi.fn()

    render(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true, allowNegative: true }}
        onChange={onChange}
      />
    )

    const input = document.querySelector('input')

    // "-0.500" → leading zero = always decimal → -0.5
    fireEvent.change(input, { target: { value: '-0.500' } })
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ numberValue: -0.5 })
    )
  })

  it('should treat dot as decimal separator in en-GB locale', () => {
    const onChange = vi.fn()

    render(
      <Provider locale="en-GB">
        <InputMasked
          asNumber
          maskOptions={{ allowDecimal: true }}
          onChange={onChange}
        />
      </Provider>
    )

    const input = document.querySelector('input')

    // In en-GB, dot is the native decimal separator — no disambiguation needed
    fireEvent.change(input, { target: { value: '20.5' } })
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ numberValue: 20.5 })
    )
  })

  it('should disambiguate dot in programmatic value prop (validation path)', () => {
    // When value is set as a string prop, correctNumberValue converts
    // dots to locale decimal (comma in nb-NO) before Maskito. However
    // the validation preprocessor still runs and would catch any dots
    // that survive. This test verifies the value prop path produces
    // correct results end-to-end.
    const { rerender } = render(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true, decimalLimit: 3 }}
        value=""
      />
    )

    const input = document.querySelector('input')

    // "12345.678" → correctNumberValue converts to "12345,678"
    // → Maskito formats as "12 345,678"
    rerender(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true, decimalLimit: 3 }}
        value="12345.678"
      />
    )
    expect(input).toHaveValue('12 345,678')

    // "0.5" → correctNumberValue converts to "0,5" → stays "0,5"
    rerender(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true }}
        value="0.5"
      />
    )
    expect(input).toHaveValue('0,5')
  })

  it('should handle comma paste in en-GB locale (comma is thousands, not pseudo-decimal)', async () => {
    const onChange = vi.fn()

    render(
      <Provider locale="en-GB">
        <InputMasked
          asNumber
          maskOptions={{ allowDecimal: true }}
          onChange={onChange}
        />
      </Provider>
    )

    const input = document.querySelector('input')

    // In en-GB, comma is the native thousands separator.
    // Pasting "1,5" should treat comma as thousands → 15, not as decimal 1.5
    await userEvent.click(input)
    await userEvent.paste('1,5')
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ numberValue: 15 })
    )
  })

  it('should react to locale change', () => {
    const { rerender } = render(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true, decimalLimit: 3 }}
        value="12345.678"
        locale="en-GB"
      />
    )

    expect(document.querySelector('input').value).toBe('12,345.678')

    rerender(
      <InputMasked
        asNumber
        maskOptions={{ allowDecimal: true, decimalLimit: 3 }}
        value="12345.678"
        locale="nb-NO"
      />
    )

    expect(document.querySelector('input').value).toBe('12 345,678')
  })

  it('should inherit locale from provider', () => {
    const { rerender } = render(
      <Provider locale="en-GB">
        <InputMasked
          asNumber
          maskOptions={{ decimalLimit: 3 }}
          value="12345.678"
        />
      </Provider>
    )

    expect(document.querySelector('input').value).toBe('12,345.678')

    // Change the provider locale
    rerender(
      <Provider locale="nb-NO">
        <InputMasked
          asNumber
          maskOptions={{ decimalLimit: 3 }}
          value="12345.678"
        />
      </Provider>
    )

    expect(document.querySelector('input').value).toBe('12 345,678')
  })

  it('should set correct integerLimit', () => {
    const { rerender } = render(
      <InputMasked
        value={12345678.912345}
        asNumber
        numberMask={{ integerLimit: 4, decimalLimit: 4 }}
        locale="en-GB"
      />
    )

    expect(document.querySelector('input').value).toBe('1,234.9123')

    rerender(
      <InputMasked
        value={12345678.912345}
        asNumber
        numberMask={{ integerLimit: 4, decimalLimit: 4 }}
        locale="nb-NO"
      />
    )

    expect(document.querySelector('input').value).toBe('1 234,9123')
  })
})

describe('InputMasked component asCurrency', () => {
  it('should create a "currencyMask" accordingly the defined properties', () => {
    render(<InputMasked value="12345.678" asCurrency />)

    expect(document.querySelector('input').value).toBe('12 345,67 kr')
  })

  it('uses the currency from the Provider', () => {
    render(
      <Provider currency="USD">
        <InputMasked value="12345.678" asCurrency />
      </Provider>
    )

    expect(document.querySelector('input').value).toBe('12 345,67 $')
  })

  it('uses its own currency over the Provider currency', () => {
    render(
      <Provider currency="USD">
        <InputMasked value="12345.678" asCurrency="EUR" />
      </Provider>
    )

    expect(document.querySelector('input').value).toBe('12 345,67 €')
  })

  it('should merge "currencyMask" properties', () => {
    render(
      <InputMasked
        value="12345.678"
        asCurrency
        currencyMask={{ decimalLimit: 1 }}
      />
    )

    expect(document.querySelector('input').value).toBe('12 345,6 kr')
  })

  it('should render "kr" when showMask is true and no value is given', () => {
    render(<InputMasked showMask asCurrency />)

    expect(document.querySelector('input')).toHaveValue(' kr')
  })

  it('should render "NOK" when showMask is true and currencyMask="NOK"', () => {
    render(<InputMasked showMask currencyMask="NOK" />)

    expect(document.querySelector('input')).toHaveValue(' NOK')
  })

  it('should merge "maskOptions" properties', () => {
    render(
      <InputMasked
        value="12345.678"
        asCurrency
        maskOptions={{ decimalLimit: 1 }}
      />
    )

    expect(document.querySelector('input').value).toBe('12 345,6 kr')
  })

  it('should omit decimals when allowDecimal=false', () => {
    render(
      <InputMasked
        value="12345.678"
        asCurrency
        maskOptions={{ allowDecimal: false }}
      />
    )

    expect(document.querySelector('input').value).toBe('12 345 kr')
  })

  it('should set correct integerLimit', () => {
    const { rerender } = render(
      <InputMasked
        value={12345678.9124}
        asCurrency
        currencyMask={{ integerLimit: 4, decimalLimit: 3 }}
        locale="en-GB"
      />
    )

    expect(document.querySelector('input').value).toBe('1,234.912 NOK')

    rerender(
      <InputMasked
        value={12345678.9124}
        asCurrency
        currencyMask={{ integerLimit: 4, decimalLimit: 3 }}
        locale="nb-NO"
      />
    )

    expect(document.querySelector('input').value).toBe('1 234,912 kr')
  })

  it('should set correct integerLimit during typing', () => {
    const onChange = vi.fn()
    const MockComponent = () => {
      const [controlledValue, setControlledValue] = useState(123456.1234)

      const handleChange = (props) => {
        setControlledValue(props.numberValue)
        onChange(props)
      }

      return (
        <InputMasked
          value={controlledValue}
          asCurrency
          currencyMask={{ integerLimit: 4, decimalLimit: 3 }}
          onChange={handleChange}
        />
      )
    }

    render(<MockComponent />)

    const element = document.querySelector('input')

    expect(element.value).toBe('1 234,123 kr')

    fireEvent.change(element, { target: { value: '123,123' } })

    expect(element.value).toBe('123,123 kr')

    fireEvent.change(element, { target: { value: '1 234,123' } })

    expect(element.value).toBe('1 234,123 kr')
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('event "onChange" gets emitted with correct value', async () => {
    const newValue = 'NOK 123456789,678 kr'

    const onChange = vi.fn()

    const { rerender } = render(
      <InputMasked value="12345.678" asCurrency onChange={onChange} />
    )

    expect(document.querySelector('input').value).toBe('12 345,67 kr')

    fireEvent.change(document.querySelector('input'), {
      target: { value: newValue },
    })

    expect(document.querySelector('input').value).toBe('123 456 789,67 kr')

    expect(
      onChange.mock.calls[onChange.mock.calls.length - 1][0].value
    ).toBe('123 456 789,67 kr')
    expect(
      onChange.mock.calls[onChange.mock.calls.length - 1][0].numberValue
    ).toBe(123456789.67)

    rerender(
      <InputMasked
        value="12345.678"
        asCurrency
        onChange={onChange}
        maskOptions={{ decimalLimit: 1 }}
      />
    )

    fireEvent.change(document.querySelector('input'), {
      target: { value: newValue },
    })

    expect(document.querySelector('input').value).toBe('123 456 789,6 kr')

    expect(
      onChange.mock.calls[onChange.mock.calls.length - 1][0].value
    ).toBe('123 456 789,6 kr')
    expect(
      onChange.mock.calls[onChange.mock.calls.length - 1][0].numberValue
    ).toBe(123456789.6)
  })

  it('event "onChange" gets emitted with correct value with en locale', async () => {
    const onChange = vi.fn()

    render(
      <InputMasked
        locale="en"
        value="12345.678"
        asCurrency
        onChange={onChange}
      />
    )

    expect(document.querySelector('input').value).toBe('12,345.67 NOK')

    // Provide a raw numeric value; mask handles locale-specific formatting
    const newValue = '123456789.678'
    fireEvent.change(document.querySelector('input'), {
      target: { value: newValue },
    })

    expect(document.querySelector('input').value).toBe(
      '123,456,789.67 NOK'
    )

    expect(
      onChange.mock.calls[onChange.mock.calls.length - 1][0].value
    ).toBe('123,456,789.67 NOK')
    expect(
      onChange.mock.calls[onChange.mock.calls.length - 1][0].numberValue
    ).toBe(123456789.67)
  })

  it('should use given currency', () => {
    render(<InputMasked value="12345.678" asCurrency="USD" />)

    expect(document.querySelector('input').value).toBe('12 345,67 $')
  })

  it('should have correct decimals', () => {
    const { rerender } = render(
      <InputMasked value="12345.6" asCurrency="NOK" />
    )

    expect(document.querySelector('input').value).toBe('12 345,6 kr')

    rerender(<InputMasked value={12345.7} asCurrency="NOK" />)

    expect(document.querySelector('input').value).toBe('12 345,7 kr')

    rerender(<InputMasked value={12345.01} asCurrency="NOK" />)

    expect(document.querySelector('input').value).toBe('12 345,01 kr')

    rerender(<InputMasked value="12345.016" asCurrency="NOK" />)

    expect(document.querySelector('input').value).toBe('12 345,01 kr')

    rerender(
      <InputMasked value="12345.016" asCurrency="NOK" numberFormat={{}} />
    )

    expect(document.querySelector('input').value).toBe('12 345,02 kr')
  })

  it('should keep the caret after the last entered digit when typing large currency values', async () => {
    const user = userEvent.setup({
      delay: 50,
    })

    render(<InputMasked asCurrency />)

    const input = document.querySelector('input')

    await user.click(input)
    await user.keyboard('1234567')

    expect(input).toHaveValue('1 234 567 kr')
    expect(input.selectionStart).toBe(9)
    expect(input.selectionEnd).toBe(9)

    await user.keyboard('8')

    expect(input).toHaveValue('12 345 678 kr')
    expect(input.selectionStart).toBe(10)
    expect(input.selectionEnd).toBe(10)
  })

  it('should not append a comma when entering a dot', () => {
    render(<InputMasked asCurrency />)

    const preventDefault = vi.fn()
    const event = { preventDefault }

    const newValue = '12 345,67 kr'
    fireEvent.change(document.querySelector('input'), {
      target: { value: newValue },
    })

    const pressDotAndUseItAsComma = () => {
      const key = ','
      fireEvent.keyDown(document.querySelector('input'), {
        key,
        ...event,
      })
    }

    pressDotAndUseItAsComma() // try a first time, without success
    pressDotAndUseItAsComma() // try a second time, without success

    expect(document.querySelector('input').value).toBe('12 345,67 kr')
  })

  it('should prevent a comma when decimalLimit=0', () => {
    render(<InputMasked asCurrency currencyMask={{ decimalLimit: 0 }} />)

    const preventDefault = vi.fn()
    const event = { preventDefault }

    const newValue = '12 345'

    fireEvent.change(document.querySelector('input'), {
      target: { value: newValue },
      ...event,
    })

    const pressDotAndUseItAsComma = () => {
      const key = ','
      fireEvent.keyDown(document.querySelector('input'), {
        key,
        ...event,
      })
    }

    pressDotAndUseItAsComma()
    pressDotAndUseItAsComma() // try a second time

    expect(document.querySelector('input').value).toBe('12 345 kr')
  })

  it('should inherit currencyMask from provider', () => {
    const { rerender } = render(
      <Provider
        locale="en-GB"
        InputMasked={{
          currencyMask: {
            decimalLimit: 1,
          },
        }}
      >
        <InputMasked asCurrency value="12345.678" />
      </Provider>
    )

    expect(document.querySelector('input').value).toBe('12,345.6 NOK')

    rerender(
      <Provider
        locale="en-GB"
        InputMasked={{
          currencyMask: {
            decimalLimit: 2,
          },
          numberFormat: {},
        }}
      >
        <InputMasked asCurrency value="12345.678" />
      </Provider>
    )

    expect(document.querySelector('input').value).toBe('12,345.68 NOK')
  })

  it('should react to locale change', () => {
    const { rerender } = render(
      <InputMasked asCurrency value="12345.678" locale="en-GB" />
    )

    expect(document.querySelector('input').value).toBe('12,345.67 NOK')

    rerender(<InputMasked asCurrency value="12345.678" locale="nb-NO" />)

    expect(document.querySelector('input').value).toBe('12 345,67 kr')
  })

  it('should inherit locale from provider', () => {
    const { rerender } = render(
      <Provider locale="en-GB">
        <InputMasked asCurrency value="12345.678" />
      </Provider>
    )

    expect(document.querySelector('input').value).toBe('12,345.67 NOK')

    // Change the provider locale
    rerender(
      <Provider locale="nb-NO">
        <InputMasked asCurrency value="12345.678" />
      </Provider>
    )

    expect(document.querySelector('input').value).toBe('12 345,67 kr')
  })

  it('should handle decimal values less than 1', () => {
    const MockComponent = () => {
      const [value, setState] = useState(1.5)

      return (
        <>
          <InputMasked
            value={value}
            numberMask={{
              disallowLeadingZeroes: true,
              allowNegative: false,
              allowDecimal: true,
            }}
          />

          <button
            onClick={() => {
              setState(value - 0.4)
            }}
          />
        </>
      )
    }

    render(<MockComponent />)

    const element = document.querySelector('input')
    const button = document.querySelector('button')

    expect(element.value).toBe('1,5')

    fireEvent.click(button) // 1,1
    fireEvent.click(button) // 0,7
    fireEvent.click(button) // 0,3

    expect(element.value).toBe('0,30')
  })

  it('should handle "integerLimit" with minus and less or more integers than set as a limit', () => {
    const MockComponent = () => {
      const [value, setState] = useState(-500.555)

      return (
        <>
          <InputMasked
            value={value}
            numberMask={{
              integerLimit: 4,
              decimalLimit: 2,
              allowDecimal: true,
            }}
          />

          <button
            onClick={() => {
              setState(value * 10)
            }}
          />
        </>
      )
    }

    render(<MockComponent />)

    const element = document.querySelector('input')
    const button = document.querySelector('button')

    expect(element.value).toBe('-500,55')

    fireEvent.click(button)

    expect(element.value).toBe('-5 005,55')

    fireEvent.click(button)

    expect(element.value).toBe('-5 005,5')

    fireEvent.click(button)

    expect(element.value).toBe('-5 005')
  })

  it('should handle negative (minus) value updates', () => {
    const MockComponent = () => {
      const [value, setState] = useState(-1.5)

      return (
        <>
          <InputMasked
            value={value}
            asNumber
            numberMask={{
              allowDecimal: true,
            }}
          />

          <button
            onClick={() => {
              setState(value + 1)
            }}
          />
        </>
      )
    }

    render(<MockComponent />)

    const element = document.querySelector('input')
    const button = document.querySelector('button')

    expect(element.value).toBe('-1,5')

    fireEvent.click(button)

    expect(element.value).toBe('-0,5')

    fireEvent.click(button)

    expect(element.value).toBe('0,5')
  })

  it('should change both value and locale', () => {
    const { rerender } = render(
      <InputMasked locale="en-GB" asCurrency value="12345.678" />
    )

    expect(document.querySelector('input').value).toBe('12,345.67 NOK')

    // Change the provider locale
    rerender(<InputMasked locale="nb-NO" asCurrency value="12345.678" />)

    expect(document.querySelector('input').value).toBe('12 345,67 kr')

    rerender(<InputMasked locale="nb-NO" asCurrency value="12345.123" />)

    expect(document.querySelector('input').value).toBe('12 345,12 kr')
  })

  it('should support spacing props', () => {
    render(<InputMasked top="2rem" />)

    const element = document.querySelector('.dnb-input')

    expect(element).toHaveClass(
      'dnb-input dnb-input__border--tokens dnb-form-component dnb-input-masked dnb-input--text dnb-input--vertical dnb-space__top--large',
      { exact: true }
    )
  })

  it('should inherit formElement vertical label', () => {
    render(
      <Provider formElement={{ labelDirection: 'vertical' }}>
        <InputMasked label="Label" />
      </Provider>
    )

    const element = document.querySelector('.dnb-input')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual([
      'class',
      'data-input-state',
      'data-has-content',
    ])
    expect(element).toHaveClass(
      'dnb-input dnb-input__border--tokens dnb-form-component dnb-input-masked dnb-input--text dnb-input--vertical',
      { exact: true }
    )
  })
})

describe('InputMasked with custom mask', () => {
  it('should set correct cursor position on focus', async () => {
    render(
      <InputMasked value={12} mask={[/\d/, /\d/, '–', '–', /\d/, /\d/]} />
    )

    const element = document.querySelector('input')

    await userEvent.tab()

    expect(element).toHaveFocus()
    expect(element.selectionStart).toBe(0)
    expect(element.selectionEnd).toBe(2)
    expect(element).toHaveSelection('12')

    await userEvent.keyboard('12')

    expect(element).toHaveValue('12')
    expect(element.selectionStart).toBe(2)
    expect(element.selectionEnd).toBe(2)
    expect(element).toHaveSelection('')

    await userEvent.keyboard('34')

    expect(element).toHaveValue('12––34')
    expect(element.selectionStart).toBe(6)
    expect(element.selectionEnd).toBe(6)
    expect(element).toHaveSelection('')
  })

  it('should set target.runCorrectCaretPosition on focus event', () => {
    render(
      <InputMasked value={12} mask={[/\d/, /\d/, '–', '–', /\d/, /\d/]} />
    )

    const input = document.querySelector('input')

    expect(typeof input['runCorrectCaretPosition']).toBe('undefined')

    fireEvent.focus(input)

    expect(typeof input['runCorrectCaretPosition']).toBe('function')
  })

  it('should set correct cursor position when navigating using keyboard', async () => {
    render(<InputMasked value="1" mask={[/\d/, ' ', /\d/]} />)

    const input = document.querySelector('input')

    expect(document.body).toHaveFocus()

    await userEvent.tab()

    expect(input).toHaveFocus()
    expect(input).toHaveValue('1')
    expect(input.selectionStart).toBe(0)
    expect(input.selectionEnd).toBe(1)
    expect(input).toHaveSelection('1')

    await userEvent.keyboard('{ArrowRight}2') // Remove selection

    expect(input).toHaveValue('1 2')
    expect(input.selectionStart).toBe(3)
    expect(input.selectionEnd).toBe(3)
    expect(input).toHaveSelection('')
  })

  // placeholderChar is no longer supported with Maskito; legacy behavior removed

  it('should handle leading zeros gracefully', async () => {
    const onChange = vi.fn()

    render(
      <InputMasked
        mask={[/\d/, ' ', /\d/, ' ', /\d/, ',', /\d/, /\d/]}
        onChange={onChange}
      />
    )

    const input = document.querySelector('input')

    {
      await userEvent.type(input, '123,56')
      const last = onChange.mock.calls.length - 1
      expect(onChange.mock.calls[last][0].value).toBe('1 2 3,56')
      expect(onChange.mock.calls[last][0].cleanedValue).toBe('123.56')
      expect(onChange.mock.calls[last][0].numberValue).toBe(123.56)
    }

    {
      await userEvent.type(
        input,
        '{backspace}{backspace}{backspace}{backspace}'
      )
      const last = onChange.mock.calls.length - 1
      expect(onChange.mock.calls[last][0].value).toBe('1')
      expect(onChange.mock.calls[last][0].cleanedValue).toBe('1')
      expect(onChange.mock.calls[last][0].numberValue).toBe(1)
    }

    {
      await userEvent.type(
        input,
        '{backspace}{backspace}{backspace}{backspace}{backspace}'
      )
      const last = onChange.mock.calls.length - 1
      expect(onChange.mock.calls[last][0].value).toBe('')
      expect(onChange.mock.calls[last][0].cleanedValue).toBe('')
      expect(onChange.mock.calls[last][0].numberValue).toBe(0)
    }

    {
      await userEvent.type(input, '0')
      const last = onChange.mock.calls.length - 1
      expect(onChange.mock.calls[last][0].value).toBe('0')
      expect(onChange.mock.calls[last][0].cleanedValue).toBe('0')
      expect(onChange.mock.calls[last][0].numberValue).toBe(0)
    }

    {
      await userEvent.clear(input)
      await userEvent.type(input, '00000')
      const last = onChange.mock.calls.length - 1
      expect(onChange.mock.calls[last][0].value).toBe('0 0 0,00')
      expect(onChange.mock.calls[last][0].cleanedValue).toBe('000.00')
      expect(onChange.mock.calls[last][0].numberValue).toBe(0)
    }

    {
      await userEvent.clear(input)
      await userEvent.type(input, '000')
      const last = onChange.mock.calls.length - 1
      expect(onChange.mock.calls[last][0].value).toBe('0 0 0')
      expect(onChange.mock.calls[last][0].cleanedValue).toBe('000')
      expect(onChange.mock.calls[last][0].numberValue).toBe(0)
    }

    {
      await userEvent.clear(input)
      await userEvent.type(input, '045,67')
      const last = onChange.mock.calls.length - 1
      expect(onChange.mock.calls[last][0].value).toBe('0 4 5,67')
      expect(onChange.mock.calls[last][0].cleanedValue).toBe('045.67')
      expect(onChange.mock.calls[last][0].numberValue).toBe(45.67)
    }

    {
      await userEvent.clear(input)
      await userEvent.type(input, 'abc')
      const last = onChange.mock.calls.length - 1
      expect(onChange.mock.calls[last][0].value).toBe('')
      expect(onChange.mock.calls[last][0].cleanedValue).toBe('')
      expect(onChange.mock.calls[last][0].numberValue).toBe(0)
    }

    expect(onChange).toHaveBeenCalledTimes(30)

    await userEvent.clear(input)
  })
})

describe('inputmode', () => {
  it('should be undefined with no props', () => {
    render(<InputMasked />)

    expect(
      document.querySelector('input').hasAttribute('inputmode')
    ).toBeFalsy()
  })

  it('should be numeric with a numberMask', () => {
    const onKeyDown = vi.fn()

    render(<InputMasked {...props} numberMask onKeyDown={onKeyDown} />)

    expect(document.querySelector('input')).toHaveAttribute(
      'inputmode',
      'numeric'
    )
  })

  it('should be decimal with a currencyMask', () => {
    const onKeyDown = vi.fn()

    render(<InputMasked {...props} currencyMask onKeyDown={onKeyDown} />)

    expect(document.querySelector('input')).toHaveAttribute(
      'inputmode',
      'decimal'
    )
  })

  it('should be numeric with asPercent', () => {
    const onKeyDown = vi.fn()

    render(<InputMasked {...props} asPercent onKeyDown={onKeyDown} />)

    expect(document.querySelector('input')).toHaveAttribute(
      'inputmode',
      'numeric'
    )
  })

  it('should use numeric with no decimal and no negative/minus', () => {
    const onKeyDown = vi.fn()

    render(
      <InputMasked
        numberMask
        onKeyDown={onKeyDown}
        maskOptions={{ allowNegative: false }}
      />
    )

    expect(document.querySelector('input')).toHaveAttribute(
      'inputmode',
      'numeric'
    )
  })

  it('should use decimal with allowDecimal and no allowNegative', () => {
    const onKeyDown = vi.fn()

    render(
      <InputMasked
        numberMask
        onKeyDown={onKeyDown}
        maskOptions={{ allowDecimal: true, allowNegative: false }}
      />
    )

    expect(document.querySelector('input')).toHaveAttribute(
      'inputmode',
      'decimal'
    )
  })

  it('should use decimal with allowDecimal and allowNegative', () => {
    const onKeyDown = vi.fn()

    render(
      <InputMasked
        numberMask
        onKeyDown={onKeyDown}
        maskOptions={{ allowDecimal: true, allowNegative: true }}
      />
    )

    expect(document.querySelector('input')).toHaveAttribute(
      'inputmode',
      'decimal'
    )
  })

  it('should set custom inputMode', () => {
    const onKeyDown = vi.fn()

    render(
      <InputMasked
        numberMask
        onKeyDown={onKeyDown}
        maskOptions={{ allowDecimal: true, allowNegative: true }}
        inputMode="tel"
      />
    )

    expect(document.querySelector('input')).toHaveAttribute(
      'inputmode',
      'tel'
    )
  })

  it('on iOS should remove "inputmode" from server-rendered markup after hydration', () => {
    const element = <InputMasked value={1234.5} numberMask />

    // The server is never iOS
    const html = renderToString(element)
    expect(html).toContain('inputMode="numeric"')

    Object.defineProperty(helpers, 'IS_IOS', {
      value: true,
    })

    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)

    const log = vi.spyOn(console, 'error')
    const recoverableErrors = []
    let root: ReturnType<typeof hydrateRoot>
    act(() => {
      root = hydrateRoot(container, element, {
        onRecoverableError: (error) => recoverableErrors.push(error),
      })
    })

    expect(recoverableErrors).toEqual([])
    expect(log).not.toHaveBeenCalled()
    expect(container.querySelector('input')).not.toHaveAttribute(
      'inputmode'
    )

    act(() => root.unmount())
    container.remove()
    log.mockRestore()
    Object.defineProperty(helpers, 'IS_IOS', {
      value: false,
    })
  })

  it('on iOS should remove "inputmode" when allowNegative is set', () => {
    Object.defineProperty(helpers, 'IS_IOS', {
      value: true,
    })

    const onKeyDown = vi.fn()
    const preventDefault = vi.fn()

    render(
      <InputMasked
        value={1234.5}
        numberMask
        onKeyDown={onKeyDown}
        maskOptions={{ allowNegative: true }}
      />
    )

    expect(document.querySelector('input')).not.toHaveAttribute(
      'inputmode'
    )
    expect(document.querySelector('input').getAttribute('type')).toBe(
      'text'
    )

    Object.defineProperty(helpers, 'IS_IOS', {
      value: false,
    })

    fireEvent.keyDown(document.querySelector('input'), {
      key: 'Unidentified',
      target: {
        value: '1234.5',
      },
      preventDefault,
    })

    expect(onKeyDown).toHaveBeenCalledTimes(1)
    expect(preventDefault).toHaveBeenCalledTimes(0)
    expect(document.querySelector('input').value).toBe('1234.5')
  })

  it('should set type of number on focus when device is iOS (InputModeNumber)', async () => {
    Object.defineProperty(helpers, 'IS_IOS', {
      value: true,
    })

    render(<InputMasked value={1234.5} currencyMask />)

    const inputElement = document.querySelector('input')

    expect(inputElement.selectionStart).toBe(10)
    expect(inputElement.selectionEnd).toBe(10)

    fireEvent.mouseEnter(inputElement)

    expect(inputElement).toHaveAttribute('type', 'number')
    expect(inputElement).toHaveAttribute('placeholder', '1 234,5 kr')
    expect(inputElement.value).toBe('')
    expect(inputElement.selectionStart).toBe(null)
    expect(inputElement.selectionEnd).toBe(null)

    await waitFor(() => {
      expect(inputElement).toHaveAttribute('type', 'text')
      expect(inputElement.value).toBe('1 234,5 kr')
    })

    expect(inputElement).toHaveAttribute('type', 'text')
    expect(inputElement).toHaveAttribute('placeholder', '')
    expect(inputElement.value).toBe('1 234,5 kr')
    expect(inputElement.selectionStart).toBe(10)
    expect(inputElement.selectionEnd).toBe(10)

    await userEvent.type(inputElement, '{Backspace>7}')
    fireEvent.blur(inputElement)

    fireEvent.mouseEnter(inputElement)

    expect(inputElement).toHaveAttribute('type', 'number')

    await waitFor(() => {
      expect(inputElement).toHaveAttribute('type', 'text')
      expect(inputElement.value).toBe('')
    })

    Object.defineProperty(helpers, 'IS_IOS', {
      value: false,
    })
  })

  it('should set type of number on label press when device is iOS (InputModeNumber)', async () => {
    Object.defineProperty(helpers, 'IS_IOS', {
      value: true,
    })

    render(<InputMasked label="Label" value={1234.5} currencyMask />)

    const inputElement = document.querySelector('input')
    const labelElement = document.querySelector('label')

    fireEvent.mouseDown(labelElement)

    expect(inputElement).toHaveAttribute('type', 'number')

    await waitFor(() => {
      expect(inputElement).toHaveAttribute('type', 'text')
    })

    expect(inputElement).toHaveAttribute('type', 'text')

    await userEvent.type(inputElement, '{Backspace>7}')
    fireEvent.blur(inputElement)

    fireEvent.mouseDown(labelElement)

    expect(inputElement).toHaveAttribute('type', 'number')

    await waitFor(() => {
      expect(inputElement).toHaveAttribute('type', 'text')
    })

    Object.defineProperty(helpers, 'IS_IOS', {
      value: false,
    })
  })

  it('should not set type of number on iOS, when inputMode is given (InputModeNumber)', async () => {
    Object.defineProperty(helpers, 'IS_IOS', {
      value: true,
    })

    render(<InputMasked value={1234.5} currencyMask inputMode="numeric" />)

    const inputElement = document.querySelector('input')

    expect(inputElement.selectionStart).toBe(10)
    expect(inputElement.selectionEnd).toBe(10)

    fireEvent.mouseEnter(inputElement)

    expect(inputElement).toHaveAttribute('inputmode', 'numeric')
    expect(inputElement).toHaveAttribute('type', 'text')

    await waitFor(() => {
      expect(inputElement).toHaveAttribute('type', 'text')
    })

    Object.defineProperty(helpers, 'IS_IOS', {
      value: false,
    })
  })

  it('should not set type of number on focus when device is not iOS', () => {
    render(<InputMasked value={1234.5} currencyMask />)

    const inputElement = document.querySelector('input')

    fireEvent.mouseEnter(inputElement)

    expect(inputElement).toHaveAttribute('type', 'text')
  })
})

describe('controlled', () => {
  it('should correctly update with new value from outside', async () => {
    const MockComponent = (props) => {
      const [value, setValue] = useState('')
      return (
        <>
          <input
            type="text"
            value={value}
            onChange={(e) => setValue(e.currentTarget.value)}
          />
          <InputMasked
            asNumber
            value={value}
            numberMask={{ decimalLimit: 2 }}
            {...props}
          />
        </>
      )
    }

    const { rerender } = render(<MockComponent locale="en-GB" />)

    const [nativeInput, inputMasked] = Array.from(
      document.querySelectorAll('input')
    )

    expect(inputMasked).toHaveValue('')

    await userEvent.type(nativeInput, '1.00')

    expect(nativeInput).toHaveValue('1.00')
    expect(inputMasked).toHaveValue('1.00')

    rerender(<MockComponent locale="nb-NO" />)

    await userEvent.type(nativeInput, '{Backspace>4}1.00')
    expect(nativeInput).toHaveValue('1.00')
    expect(inputMasked).toHaveValue('1,00')

    await userEvent.type(nativeInput, '{Backspace>4}1,00')
    expect(nativeInput).toHaveValue('1,00')
    expect(inputMasked).toHaveValue('1,00')
  })
})

describe('InputMasked scss', () => {
  it('should match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })
})

describe('InputMasked Maskito integration', () => {
  it('should not throw when an input event arrives without a preceding beforeinput event', () => {
    // https://github.com/taiga-family/maskito/issues/2903
    render(<InputMasked value="1234" numberMask />)

    const input = document.querySelector('input')
    const listenerErrors: Array<unknown> = []
    // jsdom reports listener exceptions as window errors instead of rethrowing
    const onError = (event: ErrorEvent) => {
      listenerErrors.push(event.error)
    }
    window.addEventListener('error', onError)

    fireEvent.keyDown(input, { key: 'Unidentified' })
    input.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        inputType: 'deleteContentBackward',
      })
    )

    window.removeEventListener('error', onError)

    expect(listenerErrors).toEqual([])
  })
})

describe('types', () => {
  it('should have correct types for onChange', () => {
    render(
      <InputMasked
        onChange={(event) => {
          const { value, cleanedValue, numberValue } = event

          // Verify that the type is not any
          value satisfies NotAny<typeof value>
          cleanedValue satisfies NotAny<typeof cleanedValue>
          numberValue satisfies NotAny<typeof numberValue>

          expect(typeof (value satisfies string)).toBe('string')
          expect(typeof (cleanedValue satisfies string | number)).toBe(
            'string'
          )
          expect(typeof (numberValue satisfies number)).toBe('number')
        }}
      />
    )

    fireEvent.change(document.querySelector('input'), {
      target: { value: '12345.67' },
    })
  })
})
