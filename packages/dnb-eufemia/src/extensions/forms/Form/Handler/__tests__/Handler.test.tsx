/* eslint-disable vitest/expect-expect */
/* eslint-disable @typescript-eslint/ban-ts-comment */
import { StrictMode, useEffect, useState } from 'react'
import type { RefObject } from 'react'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { flushSync } from 'react-dom'
import userEvent from '@testing-library/user-event'
import {
  spyOnEufemiaWarn,
  wait,
} from '../../../../../core/test-utils/testSetup'
import type {
  JSONSchema,
  JSONSchemaType,
  OnChange,
  OnSubmit,
} from '../../..'
import { Form, Field, Iterate, makeAjvInstance } from '../../..'
import type { FieldStringProps as StringFieldProps } from '../../../Field/String'
import type { ContextProps } from '../../../../../shared/Context'
import nbNO from '../../../constants/locales/nb-NO'
import enGB from '../../../constants/locales/en-GB'

const nb = nbNO['nb-NO']
const en = enGB['en-GB']

describe('Form.Handler', () => {
  afterEach(() => {
    // A failed test must not leave stored data behind for the next test to load
    window.sessionStorage.removeItem('test-data')
  })

  it('warns when JSON Schema is provided without ajvInstance', async () => {
    const log = spyOnEufemiaWarn()

    const schema: JSONSchema = {
      type: 'object',
      properties: {
        foo: { type: 'string' },
      },
    }

    render(
      <Form.Handler schema={schema}>
        <Field.String path="/foo" />
      </Form.Handler>
    )

    await waitFor(() =>
      expect(log).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringContaining('JSON Schema but no ajvInstance')
      )
    )

    log.mockRestore()
  })
  it('should support types given to the Form.Handler', () => {
    let value = null

    type MyDataContext = {
      firstName?: string
    }

    render(
      <Form.Handler<MyDataContext>
        onSubmit={(data) => {
          value = data.firstName
        }}
      >
        <Field.String path="/firstName" value="Value" />
      </Form.Handler>
    )

    fireEvent.submit(document.querySelector('form'))
    expect(value).toBe('Value')
  })

  it('should support types given to the data prop', () => {
    let value = null

    type MyDataContext = {
      firstName?: string
    }
    const data: MyDataContext = {
      firstName: 'Value',
    }

    render(
      <Form.Handler
        data={data}
        onSubmit={(data) => {
          value = data.firstName
        }}
      >
        <Field.String path="/firstName" />
      </Form.Handler>
    )

    fireEvent.submit(document.querySelector('form'))
    expect(value).toBe('Value')
  })

  it('should call "onSubmit"', () => {
    const onSubmit: OnSubmit = vi.fn()

    render(
      <Form.Handler
        data={{ foo: 'data-context-value' }}
        onSubmit={onSubmit}
      >
        <Field.String path="/foo" value="Value" />
        <Form.SubmitButton>Submit</Form.SubmitButton>
      </Form.Handler>
    )

    const inputElement = document.querySelector('input')
    const buttonElement = document.querySelector('button')

    fireEvent.submit(inputElement)

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith(
      { foo: 'Value' },
      expect.anything()
    )

    fireEvent.change(inputElement, { target: { value: 'New Value' } })
    fireEvent.click(buttonElement)

    expect(onSubmit).toHaveBeenCalledTimes(2)
    expect(onSubmit).toHaveBeenCalledWith(
      { foo: 'New Value' },
      expect.anything()
    )
  })

  it('should call "onSubmit" from Provider at the same time', () => {
    const onSubmit: OnSubmit = vi.fn()

    render(
      <Form.Handler
        data={{ foo: 'data-context-value' }}
        onSubmit={onSubmit}
      >
        <Field.String path="/foo" value="Value" />
        <Form.SubmitButton>Submit</Form.SubmitButton>
      </Form.Handler>
    )

    const inputElement = document.querySelector('input')
    const buttonElement = document.querySelector('button')

    fireEvent.submit(inputElement)

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith(
      { foo: 'Value' },
      expect.anything()
    )

    fireEvent.click(buttonElement)

    expect(onSubmit).toHaveBeenCalledTimes(2)
    expect(onSubmit).toHaveBeenCalledWith(
      { foo: 'Value' },
      expect.anything()
    )
  })

  it('should transform the initial and external "data" with "transformIn"', () => {
    const onSubmit = vi.fn()

    const transformIn = ({ path, value }) => {
      if (path === '/foo' && value === 'foo') {
        return 'transformed'
      }
      return value
    }

    const { rerender } = render(
      <Form.Handler
        data={{ foo: 'foo', bar: '' }}
        onSubmit={onSubmit}
        transformIn={transformIn}
      >
        <Field.String path="/foo" />
        <Field.String path="/bar" />
      </Form.Handler>
    )

    const [foo, bar] = Array.from(document.querySelectorAll('input'))
    expect(foo).toHaveValue('transformed')

    fireEvent.submit(document.querySelector('form'))
    expect(onSubmit).toHaveBeenLastCalledWith(
      { foo: 'transformed', bar: '' },
      expect.anything()
    )

    fireEvent.change(bar, { target: { value: 'bar' } })
    fireEvent.submit(document.querySelector('form'))
    expect(onSubmit).toHaveBeenLastCalledWith(
      { foo: 'transformed', bar: 'bar' },
      expect.anything()
    )

    rerender(
      <Form.Handler
        data={{ foo: 'foo', bar: 'baz' }}
        onSubmit={onSubmit}
        transformIn={transformIn}
      >
        <Field.String path="/foo" />
        <Field.String path="/bar" />
      </Form.Handler>
    )

    expect(foo).toHaveValue('transformed')
    expect(bar).toHaveValue('baz')

    fireEvent.submit(document.querySelector('form'))
    expect(onSubmit).toHaveBeenLastCalledWith(
      { foo: 'transformed', bar: 'baz' },
      expect.anything()
    )
  })

  it('should transform the new "data" and not the previous data with "transformIn"', () => {
    const onSubmit = vi.fn()

    const transformIn = ({ value }) => {
      if (typeof value === 'string') {
        return value.toUpperCase()
      }

      return value ?? 'fallback'
    }

    const { rerender } = render(
      <Form.Handler onSubmit={onSubmit} transformIn={transformIn}>
        <Field.String path="/foo" />
      </Form.Handler>
    )

    rerender(
      <Form.Handler
        data={{ foo: 'foo', bar: 'bar', settings: { name: 'name' } }}
        onSubmit={onSubmit}
        transformIn={transformIn}
      >
        <Field.String path="/foo" />
      </Form.Handler>
    )

    expect(document.querySelector('input')).toHaveValue('FOO')

    fireEvent.submit(document.querySelector('form'))
    expect(onSubmit).toHaveBeenLastCalledWith(
      {
        foo: 'FOO',
        bar: 'BAR',
        settings: { name: 'NAME' },
      },
      expect.anything()
    )

    rerender(
      <Form.Handler
        data={{ foo: 'baz' }}
        onSubmit={onSubmit}
        transformIn={transformIn}
      >
        <Field.String path="/foo" />
      </Form.Handler>
    )

    expect(document.querySelector('input')).toHaveValue('BAZ')

    fireEvent.submit(document.querySelector('form'))
    expect(onSubmit).toHaveBeenLastCalledWith(
      { foo: 'BAZ' },
      expect.anything()
    )
  })

  it('should transform "defaultData" with "transformIn"', () => {
    const onSubmit = vi.fn()

    render(
      <StrictMode>
        <Form.Handler
          defaultData={{ foo: 'foo' }}
          onSubmit={onSubmit}
          transformIn={({ value }) => {
            return value === 'foo' ? 'transformed' : value
          }}
        >
          <Field.String path="/foo" />
        </Form.Handler>
      </StrictMode>
    )

    expect(document.querySelector('input')).toHaveValue('transformed')

    fireEvent.submit(document.querySelector('form'))
    expect(onSubmit).toHaveBeenLastCalledWith(
      { foo: 'transformed' },
      expect.anything()
    )
  })

  it('should not give "transformIn" the object and array paths of the initial data, like on changes', () => {
    const onSubmit = vi.fn()
    const transformIn = vi.fn(({ path, value }) => {
      return path === '/name' ? value : value.trim()
    })

    render(
      <Form.Handler
        defaultData={{
          name: 'Name',
          address: { street: ' Street ' },
          list: [' item '],
        }}
        onSubmit={onSubmit}
        transformIn={transformIn}
      >
        <Field.String path="/name" />
      </Form.Handler>
    )

    expect(transformIn.mock.calls.map(([{ path }]) => path)).toEqual([
      '/name',
      '/address/street',
      '/list/0',
    ])

    fireEvent.submit(document.querySelector('form'))
    expect(onSubmit).toHaveBeenLastCalledWith(
      { name: 'Name', address: { street: 'Street' }, list: ['item'] },
      expect.anything()
    )
  })

  it('should give "transformIn" the array of a mounted field when the "data" property changes, like on changes', () => {
    const transformIn = vi.fn(({ value }) => value)
    const paths = () => transformIn.mock.calls.map(([{ path }]) => path)
    const options = [
      { value: 'a', title: 'A' },
      { value: 'b', title: 'B' },
    ]

    const { rerender } = render(
      <Form.Handler data={{ items: ['a'] }} transformIn={transformIn}>
        <Field.MultiSelection
          path="/items"
          variant="inline"
          data={options}
        />
      </Form.Handler>
    )

    expect(paths()).toEqual(['/items/0'])

    transformIn.mockClear()
    rerender(
      <Form.Handler data={{ items: ['b'] }} transformIn={transformIn}>
        <Field.MultiSelection
          path="/items"
          variant="inline"
          data={options}
        />
      </Form.Handler>
    )

    expect(paths()).toEqual(['/items', '/items/0'])
  })

  it.each([
    ['the same data', (data: { name: string }) => data],
    ['a copy of the data', (data: { name: string }) => ({ ...data })],
  ])(
    'should skip transformIn when onChange passes %s back',
    (_, passBack) => {
      const onSubmit = vi.fn()
      const onChange = vi.fn()

      function ControlledForm() {
        const [data, setData] = useState({ name: '' })

        return (
          <Form.Handler
            data={data}
            onChange={(nextData) => {
              onChange(nextData)
              setData(passBack(nextData))
            }}
            onSubmit={onSubmit}
            transformIn={({ value }) => `${value}!`}
          >
            <Field.String path="/name" />
          </Form.Handler>
        )
      }

      render(<ControlledForm />)

      const input = document.querySelector('input')
      fireEvent.change(input, { target: { value: 'Name' } })
      expect(onChange).toHaveBeenCalledWith({ name: 'Name!' })
      expect(input).toHaveValue('Name!')

      fireEvent.submit(document.querySelector('form'))
      expect(onSubmit).toHaveBeenLastCalledWith(
        { name: 'Name!' },
        expect.anything()
      )
    }
  )

  it('should give "transformIn" the new "data" after a "data" property change', () => {
    const transformIn = ({ path, value, data }) => {
      if (path === '/full') {
        return `${data.first}-${data.last}`
      }
      return value
    }

    const { rerender } = render(
      <Form.Handler
        data={{ first: 'a', last: 'b', full: '' }}
        transformIn={transformIn}
      >
        <Field.String path="/full" />
      </Form.Handler>
    )

    expect(document.querySelector('input')).toHaveValue('a-b')

    rerender(
      <Form.Handler
        data={{ first: 'c', last: 'd', full: '' }}
        transformIn={transformIn}
      >
        <Field.String path="/full" />
      </Form.Handler>
    )

    expect(document.querySelector('input')).toHaveValue('c-d')
  })

  it('should call preventDefault', () => {
    const onSubmit: OnSubmit = vi.fn()

    render(
      <Form.Handler
        data={{ foo: 'data-context-value' }}
        onSubmit={onSubmit}
      >
        <Field.String path="/foo" value="Value" />
        <Form.SubmitButton>Submit</Form.SubmitButton>
      </Form.Handler>
    )

    const formElement = document.querySelector('form')
    const submitEvent = new Event('submit', {
      bubbles: true,
      cancelable: true,
    })

    fireEvent(formElement, submitEvent)

    expect(submitEvent.defaultPrevented).toBe(true)
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('should allow native submit when preventDefaultOnSubmit is false', () => {
    const onSubmit: OnSubmit = vi.fn()

    render(
      <Form.Handler
        action="/login"
        method="post"
        data={{ foo: 'data-context-value' }}
        onSubmit={onSubmit}
        preventDefaultOnSubmit={false}
      >
        <Field.String path="/foo" value="Value" />
        <Form.SubmitButton>Submit</Form.SubmitButton>
      </Form.Handler>
    )

    const formElement = document.querySelector('form')
    const submitEvent = new Event('submit', {
      bubbles: true,
      cancelable: true,
    })

    fireEvent(formElement, submitEvent)

    expect(submitEvent.defaultPrevented).toBe(false)
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('should default to form element', () => {
    render(
      <Form.Handler data={{ foo: 'data-context-value' }}>
        <Form.SubmitButton>Submit</Form.SubmitButton>
      </Form.Handler>
    )

    const formElement = document.querySelector('.dnb-forms-form')

    expect(formElement.tagName).toBe('FORM')
  })

  it('should set custom "className"', () => {
    render(
      <Form.Handler
        data={{ foo: 'data-context-value' }}
        className="custom-class"
      >
        <Form.SubmitButton>Submit</Form.SubmitButton>
      </Form.Handler>
    )

    const formElement = document.querySelector('form')

    expect(formElement).toHaveClass(
      'dnb-space dnb-forms-form custom-class',
      { exact: true }
    )
  })

  it('should handle spacing prop', () => {
    render(
      <Form.Handler data={{ foo: 'data-context-value' }} top="large">
        <Form.SubmitButton>Submit</Form.SubmitButton>
      </Form.Handler>
    )

    const formElement = document.querySelector('form')

    expect(formElement.classList).toContain('dnb-space__top--large')
  })

  it('should forward custom HTML props', () => {
    render(
      <Form.Handler
        data={{ foo: 'data-context-value' }}
        aria-label="Aria Label"
      >
        <Form.SubmitButton>Submit</Form.SubmitButton>
      </Form.Handler>
    )

    const formElement = document.querySelector('form')
    const attributes = Array.from(formElement.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['class', 'aria-label'])
    expect(formElement.getAttribute('aria-label')).toBe('Aria Label')
  })

  describe('autocomplete', () => {
    it('should set autocomplete="on" when autoComplete is true', () => {
      const { rerender } = render(
        <Form.Handler autoComplete>
          <Field.String path="/firstName" />
        </Form.Handler>
      )
      expect(
        document.querySelector('input').getAttribute('autocomplete')
      ).toBe('on')
      expect(document.querySelector('input').getAttribute('name')).toBe(
        'firstName'
      )

      rerender(
        <Form.Handler autoComplete>
          <Field.String path="/firstName" autoComplete="family-name" />
        </Form.Handler>
      )
      expect(
        document.querySelector('input').getAttribute('autocomplete')
      ).toBe('family-name')
      expect(document.querySelector('input').getAttribute('name')).toBe(
        'firstName'
      )
    })

    it('should set autocomplete="off" when autoComplete is false', () => {
      const { rerender } = render(
        <Form.Handler autoComplete={false}>
          <Field.String path="/firstName" />
        </Form.Handler>
      )
      expect(
        document.querySelector('input').getAttribute('autocomplete')
      ).toBe('off')
      expect(document.querySelector('input').getAttribute('name')).toBe(
        'firstName'
      )

      rerender(
        <Form.Handler autoComplete={false}>
          <Field.String path="/firstName" autoComplete="family-name" />
        </Form.Handler>
      )
      expect(
        document.querySelector('input').getAttribute('autocomplete')
      ).toBe('family-name')
      expect(document.querySelector('input').getAttribute('name')).toBe(
        'firstName'
      )
    })
  })

  it('should call HTMLFormElement.reset on "resetForm" call', () => {
    const onSubmit: OnSubmit = vi.fn((data, { resetForm }) => {
      resetForm()
    })
    const onChange = vi.fn()
    const reset = vi.fn()

    const MockComponent = (props: StringFieldProps) => {
      return <Field.String {...props} />
    }

    render(
      <Form.Handler
        data={{ other: 'data', foo: 'existing' }}
        onSubmit={onSubmit}
        onChange={onChange}
      >
        <MockComponent path="/foo" />
        <Form.SubmitButton>Submit</Form.SubmitButton>
      </Form.Handler>
    )

    const formElement = document.querySelector('form')
    const inputElement = document.querySelector('input')
    const submitElement = document.querySelector('button')

    vi.spyOn(formElement, 'reset').mockImplementationOnce(reset)

    fireEvent.click(submitElement)

    expect(inputElement.value).toBe('existing')
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenLastCalledWith(
      { other: 'data', foo: 'existing' },
      expect.anything()
    )

    fireEvent.change(inputElement, { target: { value: 'New Value' } })
    fireEvent.click(submitElement)

    expect(onSubmit).toHaveBeenCalledTimes(2)
    expect(onSubmit).toHaveBeenLastCalledWith(
      { other: 'data', foo: 'New Value' },
      expect.anything()
    )
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith(
      {
        other: 'data',
        foo: 'New Value',
      },
      expect.anything()
    )
    expect(reset).toHaveBeenCalledTimes(1)
    expect(inputElement.value).toBe('New Value')
  })

  it('should empty whole data set "clearData" call', () => {
    const onSubmit: OnSubmit = vi.fn((data, { clearData }) => {
      clearData()
    })
    const onChange = vi.fn()

    const MockComponent = (props: StringFieldProps) => {
      return <Field.String {...props} />
    }

    render(
      <Form.Handler
        data={{ other: 'data', foo: 'existing' }}
        onSubmit={onSubmit}
        onChange={onChange}
      >
        <MockComponent path="/foo" />
        <Form.SubmitButton>Submit</Form.SubmitButton>
      </Form.Handler>
    )

    const inputElement = document.querySelector('input')
    const submitElement = document.querySelector('button')

    fireEvent.click(submitElement)

    expect(inputElement.value).toBe('')
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenLastCalledWith(
      { other: 'data', foo: 'existing' },
      expect.anything()
    )

    fireEvent.click(submitElement)

    expect(onSubmit).toHaveBeenCalledTimes(2)
    expect(onSubmit).toHaveBeenLastCalledWith({}, expect.anything())

    fireEvent.change(inputElement, { target: { value: 'unset me' } })

    expect(inputElement.value).toBe('unset me')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith(
      { foo: 'unset me' },
      expect.anything()
    )

    fireEvent.click(submitElement)

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledTimes(3)
    expect(onSubmit).toHaveBeenLastCalledWith(
      { foo: 'unset me' },
      expect.anything()
    )
  })

  it('should use "emptyData" on "clearData" call', () => {
    const onSubmit: OnSubmit = vi.fn((data, { clearData }) => {
      clearData()
    })

    render(
      <Form.Handler
        defaultData={{ foo: 'existing' }}
        emptyData={{ foo: 'empty' }}
        onSubmit={onSubmit}
      >
        <Field.String path="/foo" />
        <Form.SubmitButton>Submit</Form.SubmitButton>
      </Form.Handler>
    )

    expect(document.querySelector('form')).not.toHaveAttribute('emptydata')

    fireEvent.click(document.querySelector('button'))

    expect(document.querySelector('input').value).toBe('empty')
  })

  it('should store data to session storage when sessionStorageId is provided, but only after changes', async () => {
    const setItem = vi.spyOn(
      Object.getPrototypeOf(window.sessionStorage),
      'setItem'
    )

    render(
      <Form.Handler
        defaultData={{ foo: 'original' }}
        sessionStorageId="test-data"
      >
        <Field.String path="/foo" />
      </Form.Handler>
    )

    expect(setItem).not.toHaveBeenLastCalledWith(
      'test-data',
      JSON.stringify({
        foo: 'original123',
      })
    )

    const inputElement = document.querySelector('input')
    await userEvent.type(inputElement, '123')

    expect(setItem).toHaveBeenCalledWith(
      'test-data',
      JSON.stringify({
        foo: 'original1',
      })
    )
    expect(setItem).toHaveBeenCalledWith(
      'test-data',
      JSON.stringify({
        foo: 'original12',
      })
    )
    expect(setItem).toHaveBeenCalledWith(
      'test-data',
      JSON.stringify({
        foo: 'original123',
      })
    )

    setItem.mockRestore()
    window.sessionStorage.removeItem('test-data')
  })

  it('should not store password values in session storage', async () => {
    render(
      <Form.Handler sessionStorageId="test-data">
        <Field.String path="/username" />
        <Field.Password path="/password" />
        <Field.Password
          path="/user/newPassword"
          autoComplete="new-password"
        />
        <Field.String path="/otp" autoComplete="one-time-code" />
      </Form.Handler>
    )

    const [username, password, newPassword, otp] = Array.from(
      document.querySelectorAll('input')
    )
    await userEvent.type(username, 'ola')
    await userEvent.type(password, 'secret')
    await userEvent.type(newPassword, 'new-secret')
    await userEvent.type(otp, '123456')

    // Revealing the password changes the input type to "text"
    fireEvent.click(
      document.querySelector('.dnb-forms-field-password button')
    )
    await userEvent.type(password, '!')

    await waitFor(() => {
      expect(
        JSON.parse(window.sessionStorage.getItem('test-data'))
      ).toEqual({ username: 'ola', user: {} })
    })

    window.sessionStorage.removeItem('test-data')
  })

  it('should not store card numbers or security codes in session storage', async () => {
    render(
      <Form.Handler sessionStorageId="test-data">
        <Field.String path="/name" autoComplete="cc-name" />
        <Field.String path="/cardNumber" autoComplete="cc-number" />
        <Field.String path="/securityCode" autoComplete="billing cc-csc" />
        <Field.String
          path="/cardNumberUpper"
          // Upper case checks that the match ignores case.
          autoComplete={'CC-NUMBER' as 'cc-number'}
        />
      </Form.Handler>
    )

    const [name, cardNumber, securityCode, cardNumberUpper] = Array.from(
      document.querySelectorAll('input')
    )
    await userEvent.type(name, 'Ola')
    await userEvent.type(cardNumber, '4111111111111111')
    await userEvent.type(securityCode, '123')
    await userEvent.type(cardNumberUpper, '5555')

    await waitFor(() => {
      expect(
        JSON.parse(window.sessionStorage.getItem('test-data'))
      ).toEqual({ name: 'Ola' })
    })

    window.sessionStorage.removeItem('test-data')
  })

  it('should not store password values inside Iterate.Array or Form.Section', async () => {
    render(
      <Form.Handler
        sessionStorageId="test-data"
        defaultData={{ users: [{ name: 'ola' }] }}
      >
        <Iterate.Array path="/users">
          <Field.String itemPath="/name" />
          <Field.Password itemPath="/password" />
        </Iterate.Array>
        <Form.Section path="/account">
          <Field.Password path="/password" />
        </Form.Section>
      </Form.Handler>
    )

    const [, itemPassword, sectionPassword] = Array.from(
      document.querySelectorAll('input')
    )
    await userEvent.type(itemPassword, 'item-secret')
    await userEvent.type(sectionPassword, 'section-secret')

    await waitFor(() => {
      expect(
        JSON.parse(window.sessionStorage.getItem('test-data'))
      ).toEqual({ users: [{ name: 'ola' }], account: {} })
    })

    window.sessionStorage.removeItem('test-data')
  })

  it('should redact every primitive credential without shifting array items', async () => {
    render(
      <Form.Handler
        sessionStorageId="test-data"
        defaultData={{ passwords: ['first', 'second'], name: 'Ola' }}
      >
        <Iterate.Array path="/passwords">
          <Field.Password itemPath="/" />
        </Iterate.Array>
        <Field.String path="/name" />
      </Form.Handler>
    )

    await userEvent.type(document.querySelector('input'), '!')

    await waitFor(() => {
      expect(
        JSON.parse(window.sessionStorage.getItem('test-data'))
      ).toEqual({
        passwords: [null, null],
        name: 'Ola',
      })
    })
    expect(document.querySelectorAll('input')[1]).toHaveValue('second')
    window.sessionStorage.removeItem('test-data')
  })

  it('should not store a revealed password or a password type', async () => {
    render(
      <Form.Handler sessionStorageId="test-data">
        <Field.Password path="/password" autoComplete="off" />
        <Field.String path="/pin" type="password" />
        <Field.String path="/name" />
      </Form.Handler>
    )

    const [password, pin, name] = Array.from(
      document.querySelectorAll('input')
    )
    await userEvent.type(password, 'secret')
    await userEvent.type(pin, '1234')

    // Revealing the password changes the input type to "text"
    fireEvent.click(
      document.querySelector('.dnb-forms-field-password button')
    )
    expect(password).toHaveAttribute('type', 'text')
    await userEvent.type(name, 'Ola')

    await waitFor(() => {
      expect(
        JSON.parse(window.sessionStorage.getItem('test-data'))
      ).toEqual({ name: 'Ola' })
    })

    window.sessionStorage.removeItem('test-data')
  })

  it('should keep password values in the submitted data', async () => {
    const onSubmit = vi.fn()
    render(
      <Form.Handler sessionStorageId="test-data" onSubmit={onSubmit}>
        <Field.Password path="/password" />
        <Field.String path="/name" />
      </Form.Handler>
    )

    const [password, name] = Array.from(document.querySelectorAll('input'))
    await userEvent.type(password, 'secret')
    await userEvent.type(name, 'Ola')

    await waitFor(() => {
      expect(
        JSON.parse(window.sessionStorage.getItem('test-data'))
      ).toEqual({ name: 'Ola' })
    })

    fireEvent.submit(document.querySelector('form'))

    // Removing the password from the stored copy must not remove it from the form data
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1)
    })
    expect(onSubmit.mock.calls[0][0]).toEqual({
      password: 'secret',
      name: 'Ola',
    })

    window.sessionStorage.removeItem('test-data')
  })

  it('should not store password values committed from Form.Isolation', async () => {
    render(
      <Form.Handler id="isolation-passwords" sessionStorageId="test-data">
        <Field.String path="/name" />
        <Form.Isolation>
          <Field.Password path="/password" />
          <Form.Isolation.CommitButton />
        </Form.Isolation>
        <Form.Isolation path="/account">
          <Field.Password path="/password" />
          <Form.Isolation.CommitButton />
        </Form.Isolation>
      </Form.Handler>
    )

    const [name, password, accountPassword] = Array.from(
      document.querySelectorAll('input')
    )
    const [commit, accountCommit] = Array.from(
      document.querySelectorAll('.dnb-forms-isolate__commit-button')
    )
    await userEvent.type(password, 'secret')
    await userEvent.click(commit)
    await userEvent.type(accountPassword, 'account-secret')
    await userEvent.click(accountCommit)
    await userEvent.type(name, 'Ola')

    expect(Form.getData('isolation-passwords').data).toEqual({
      name: 'Ola',
      password: 'secret',
      account: { password: 'account-secret' },
    })
    await waitFor(() => {
      expect(
        JSON.parse(window.sessionStorage.getItem('test-data'))
      ).toEqual({ name: 'Ola', account: {} })
    })

    window.sessionStorage.removeItem('test-data')
  })

  it('should not store password values pushed from Iterate.PushContainer', async () => {
    render(
      <Form.Handler sessionStorageId="test-data">
        <Iterate.Array path="/users">
          <Field.String itemPath="/username" />
        </Iterate.Array>
        <Iterate.PushContainer path="/users">
          <Field.String itemPath="/username" />
          <Field.Password itemPath="/password" />
        </Iterate.PushContainer>
      </Form.Handler>
    )

    const pushUser = async (username: string, password: string) => {
      // The push container renders after the list items
      const [usernameInput, passwordInput] = Array.from(
        document.querySelectorAll('input')
      ).slice(-2)
      await userEvent.type(usernameInput, username)
      await userEvent.type(passwordInput, password)
      await userEvent.click(
        document.querySelector('.dnb-forms-iterate__done-button')
      )
    }
    await pushUser('ola', 'first-secret')
    await pushUser('kari', 'second-secret')

    await waitFor(() => {
      expect(
        JSON.parse(window.sessionStorage.getItem('test-data'))
      ).toEqual({ users: [{ username: 'ola' }, { username: 'kari' }] })
    })

    window.sessionStorage.removeItem('test-data')
  })

  it('should reset sessionStorage on "resetForm" call', async () => {
    const setItem = vi.spyOn(
      Object.getPrototypeOf(window.sessionStorage),
      'setItem'
    )
    const onSubmit: OnSubmit = vi.fn((data, { resetForm }) => {
      resetForm()
    })

    render(
      <Form.Handler
        defaultData={{ foo: 'original' }}
        sessionStorageId="test-data"
        onSubmit={onSubmit}
      >
        <Field.String path="/foo" />
        <Form.SubmitButton />
      </Form.Handler>
    )

    const inputElement = document.querySelector('input')
    await userEvent.type(inputElement, '123')

    expect(setItem).toHaveBeenLastCalledWith(
      'test-data',
      JSON.stringify({
        foo: 'original123',
      })
    )
    expect(window.sessionStorage.getItem('test-data')).toEqual(
      JSON.stringify({
        foo: 'original123',
      })
    )

    const buttonElement = document.querySelector('button')
    fireEvent.click(buttonElement)

    expect(window.sessionStorage.getItem('test-data')).toBe(null)

    setItem.mockRestore()
  })

  it('should show errors if form is invalid on submit', () => {
    const onSubmit: OnSubmit = vi.fn()

    render(
      <Form.Handler onSubmit={onSubmit}>
        <Field.String value="" required />
      </Form.Handler>
    )

    const formElement = document.querySelector('form')
    fireEvent.submit(formElement)

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.queryByRole('alert')).toBeInTheDocument()
  })

  it('should include values from fields in data, without any change', () => {
    const onSubmit: OnSubmit = vi.fn()

    render(
      <Form.Handler data={{ foo: 'bar' }} onSubmit={onSubmit}>
        <Field.String path="/other" value="include this" />
        <Form.SubmitButton />
      </Form.Handler>,
      { wrapper: StrictMode }
    )

    const buttonElement = document.querySelector('button')
    fireEvent.click(buttonElement)

    expect(onSubmit).toHaveBeenCalledWith(
      { foo: 'bar', other: 'include this' },
      expect.anything()
    )
  })

  it('should show error message given in onSubmit', async () => {
    const onSubmit: OnSubmit = vi.fn(() => {
      throw new Error('Form error')
    })

    render(
      <Form.Handler onSubmit={onSubmit} aria-labelledby="custom-id">
        <Form.SubmitButton />
      </Form.Handler>
    )

    const buttonElement = document.querySelector('button')
    fireEvent.click(buttonElement)

    await waitFor(() => {
      expect(screen.queryByRole('alert')).toHaveTextContent('Form error')
    })
  })

  it('should have error message that is connected with aria-labelledby', async () => {
    const onSubmit: OnSubmit = vi.fn(() => {
      throw new Error('Form error')
    })

    render(
      <Form.Handler onSubmit={onSubmit} aria-labelledby="custom-id">
        <Form.SubmitButton />
      </Form.Handler>
    )

    const buttonElement = document.querySelector('button')
    await userEvent.click(buttonElement)

    const form = screen.getByRole('form')
    const id = screen.queryByRole('alert').getAttribute('id')

    expect(id).toEqual(expect.stringMatching(/id-.*-form-status/))
    expect(form).toHaveAttribute(
      'aria-labelledby',
      expect.stringMatching(/custom-id/)
    )
    expect(form).toHaveAttribute('aria-labelledby')
    expect(screen.queryByRole('alert')).toHaveTextContent('Form error')
  })

  describe('async submit', () => {
    let log: import('vitest').MockInstance
    beforeEach(() => {
      log = spyOnEufemiaWarn()
    })
    afterEach(() => {
      log.mockRestore()
    })

    it.each([false, true])(
      'should not submit rejected data after unmounting before the retry (async validator: %s)',
      async (asyncValidator) => {
        const onSubmit = vi.fn(async () => undefined)
        const onSubmitComplete = vi.fn()
        const error = new Error('Phone number must be 8 digits')
        const onBlurValidator = vi.fn(
          asyncValidator ? async () => error : () => error
        )
        const onSubmitRequest = vi.fn()

        function Example() {
          const [editing, setEditing] = useState(true)

          return editing ? (
            <Form.Handler
              defaultData={{ phone: '12345', name: 'Updated name' }}
              onSubmit={onSubmit}
              onSubmitComplete={onSubmitComplete}
              onSubmitRequest={({ getErrors }) => {
                onSubmitRequest(getErrors())
                requestAnimationFrame(() => {
                  flushSync(() => setEditing(false))
                })
              }}
            >
              <Field.String
                path="/phone"
                onBlurValidator={onBlurValidator}
              />
              <Field.String path="/name" />
              <Form.SubmitButton />
            </Form.Handler>
          ) : null
        }

        render(
          <StrictMode>
            <Example />
          </StrictMode>
        )

        expect(onBlurValidator).not.toHaveBeenCalled()
        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(onSubmitRequest).toHaveBeenCalledWith([
            expect.objectContaining({ path: '/phone', error }),
          ])
          expect(document.querySelector('form')).toBeNull()
        })

        await act(async () => {
          await new Promise(requestAnimationFrame)
          await new Promise(requestAnimationFrame)
        })

        expect(onBlurValidator).toHaveBeenCalledTimes(1)
        expect(onSubmit).not.toHaveBeenCalled()
        expect(onSubmitComplete).not.toHaveBeenCalled()
      }
    )

    it.each([undefined, new Error('Invalid phone number')])(
      'should not submit after unmounting while validation is running (result: %s)',
      async (result) => {
        let resolveValidator: () => void
        const onSubmit = vi.fn(async () => undefined)
        const onBlurValidator = vi.fn(async () => {
          await new Promise<void>((resolve) => {
            resolveValidator = resolve
          })
          return result
        })
        const { unmount } = render(
          <Form.Handler
            defaultData={{ phone: '12345678' }}
            onSubmit={onSubmit}
          >
            <Field.String
              path="/phone"
              onBlurValidator={onBlurValidator}
            />
            <Form.SubmitButton />
          </Form.Handler>
        )

        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(onBlurValidator).toHaveBeenCalledTimes(1)
        })
        unmount()

        await act(async () => {
          resolveValidator()
          await new Promise(requestAnimationFrame)
        })

        expect(onSubmit).not.toHaveBeenCalled()
      }
    )

    it('should allow submitting from a child effect on mount', async () => {
      const onSubmit = vi.fn()

      function SubmitOnMount() {
        const { submit } = Form.useSubmit()

        useEffect(() => {
          submit()
          // eslint-disable-next-line react-hooks/exhaustive-deps -- Submit only on mount.
        }, [])

        return null
      }

      render(
        <Form.Handler onSubmit={onSubmit}>
          <SubmitOnMount />
        </Form.Handler>
      )

      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    })

    it('should disable form elements during submit indicator when formStatus is pending', async () => {
      const onSubmit = async () => null

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Field.String value="Value" />
          <Form.SubmitButton />
        </Form.Handler>
      )

      const buttonElement = document.querySelector('button')
      const inputElement = document.querySelector('input')

      fireEvent.click(buttonElement)

      expect(buttonElement).toBeDisabled()
      expect(inputElement).toBeDisabled()

      await waitFor(() => {
        expect(buttonElement).not.toBeDisabled()
        expect(inputElement).not.toBeDisabled()
      })
    })

    it('should not disable form elements during an async validator handling', async () => {
      const onSubmit = async () => null
      const asyncValidator = async () => {
        return null
      }

      const { rerender } = render(
        <Form.Handler onSubmit={onSubmit}>
          <Field.String value="Value" onBlurValidator={asyncValidator} />
          <Form.SubmitButton />
        </Form.Handler>
      )

      const buttonElement = document.querySelector('button')
      const inputElement = document.querySelector('input')

      await userEvent.type(inputElement, '1')
      fireEvent.blur(inputElement)

      expect(inputElement).toBeDisabled()
      expect(buttonElement).not.toBeDisabled()

      rerender(
        <Form.Handler onSubmit={onSubmit}>
          <Field.String value="Value" onChangeValidator={asyncValidator} />
          <Form.SubmitButton />
        </Form.Handler>
      )

      await userEvent.type(inputElement, '2')

      expect(inputElement).not.toBeDisabled()
      expect(buttonElement).not.toBeDisabled()
    })

    it('should set focus on previously activeElement when submit is completed', async () => {
      const onSubmit = async () => null

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Field.String />
        </Form.Handler>
      )

      const inputElement = document.querySelector('input')

      await userEvent.type(inputElement, 'something')
      const activeElement = document.activeElement

      fireEvent.submit(document.querySelector('form'))

      expect(inputElement).toBeDisabled()

      // Ensure we lose focus
      inputElement.removeAttribute('disabled')
      act(() => {
        inputElement.blur()
      })

      await waitFor(() => {
        expect(activeElement).toBe(inputElement)
        expect(activeElement).toBe(document.activeElement)
      })
    })

    it('should abort async submit when onSubmit returns error', async () => {
      const onSubmit: OnSubmit = vi.fn(async () => {
        await wait(1)

        return new Error('Error message')
      })

      render(
        <Form.Handler
          onSubmit={onSubmit}
          minimumAsyncBehaviorTime={30000} // with a high wait time, we ensure the Error will abort it
        >
          <Form.SubmitButton />
        </Form.Handler>
      )

      const buttonElement = document.querySelector('button')

      fireEvent.click(buttonElement)

      expect(onSubmit).toHaveBeenCalledTimes(1)

      expect(
        document.querySelector(
          '.dnb-forms-submit-indicator--state-pending'
        )
      ).toBeTruthy()

      await waitFor(() => {
        expect(screen.queryByRole('alert')).toBeInTheDocument()
      })

      expect(screen.queryByRole('alert')).toHaveTextContent(
        'Error message'
      )

      expect(
        document.querySelector(
          '.dnb-forms-submit-indicator--state-pending'
        )
      ).toBeNull()
    })

    it('should call onSubmit and onSubmitComplete on async submit call', async () => {
      const onSubmit: OnSubmit = vi.fn()
      const onSubmitComplete = vi.fn()

      render(
        <Form.Handler
          onSubmit={onSubmit}
          onSubmitComplete={onSubmitComplete}
        >
          <Field.String value="bar" path="/foo" />
          <Form.SubmitButton />
        </Form.Handler>
      )

      const buttonElement = document.querySelector('button')

      fireEvent.click(buttonElement)

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenCalledWith(
          { foo: 'bar' },
          {
            clearData: expect.any(Function),
            resetForm: expect.any(Function),
            filterData: expect.any(Function),
            transformData: expect.any(Function),
            reduceToVisibleFields: expect.any(Function),
          }
        )

        expect(onSubmitComplete).toHaveBeenCalledTimes(1)
        expect(onSubmitComplete).toHaveBeenCalledWith(
          { foo: 'bar' },
          undefined
        )
      })
    })

    it('should handle onSubmit return with "info" and handle pending status', async () => {
      const onSubmit: OnSubmit = vi.fn().mockImplementation(async () => {
        await wait(500) // ensure we never finish onSubmit before the timeout

        return {
          info: 'Redirecting to a new location',
          status: 'pending',
        }
      })

      render(
        <Form.Handler
          onSubmit={onSubmit}
          minimumAsyncBehaviorTime={30000} // with a high wait time, we ensure the Error will abort it
          asyncSubmitTimeout={20}
        >
          <Form.SubmitButton />
        </Form.Handler>
      )

      const buttonElement = document.querySelector('button')

      fireEvent.click(buttonElement)

      expect(
        document.querySelector(
          '.dnb-forms-submit-indicator--state-pending'
        )
      ).toBeTruthy()

      await waitFor(() => {
        expect(document.querySelector('.dnb-form-status')).toBeNull()
      })

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('Redirecting to a new location')
      })

      await waitFor(() => {
        expect(
          document.querySelector(
            '.dnb-forms-submit-indicator--state-pending'
          )
        ).toBeNull()
      })

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
      })

      fireEvent.click(buttonElement)

      expect(
        document.querySelector(
          '.dnb-forms-submit-indicator--state-pending'
        )
      ).toBeTruthy()

      await waitFor(() => {
        expect(document.querySelector('.dnb-form-status')).toBeNull()
      })

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('Redirecting to a new location')
      })

      await waitFor(() => {
        expect(
          document.querySelector(
            '.dnb-forms-submit-indicator--state-pending'
          )
        ).toBeNull()
      })

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(2)
      })
    })

    it('should call onSubmit and onSubmitComplete with async onChangeValidator', async () => {
      const onSubmit: OnSubmit = vi.fn()
      const onSubmitComplete = vi.fn()

      const asyncValidator = async () => {
        return null
      }

      render(
        <Form.Handler
          onSubmit={onSubmit}
          onSubmitComplete={onSubmitComplete}
        >
          <Field.String
            value="bar"
            path="/foo"
            onChangeValidator={asyncValidator}
          />
          <Form.SubmitButton />
        </Form.Handler>
      )

      const buttonElement = document.querySelector('button')

      fireEvent.click(buttonElement)

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenCalledWith(
          { foo: 'bar' },
          {
            clearData: expect.any(Function),
            resetForm: expect.any(Function),
            filterData: expect.any(Function),
            transformData: expect.any(Function),
            reduceToVisibleFields: expect.any(Function),
          }
        )

        expect(onSubmitComplete).toHaveBeenCalledTimes(1)
        expect(onSubmitComplete).toHaveBeenCalledWith(
          { foo: 'bar' },
          undefined
        )
      })
    })

    it('should not call async onChangeValidator when field is not mounted anymore', async () => {
      const onSubmit: OnSubmit = vi.fn()
      const asyncValidator = vi.fn(async () => {
        return null
      })

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Field.String
            value="bar"
            path="/foo"
            onChangeValidator={asyncValidator}
          />
          <Form.SubmitButton />
        </Form.Handler>
      )

      const buttonElement = document.querySelector('button')
      fireEvent.click(buttonElement)

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenCalledWith(
          { foo: 'bar' },
          {
            clearData: expect.any(Function),
            resetForm: expect.any(Function),
            filterData: expect.any(Function),
            transformData: expect.any(Function),
            reduceToVisibleFields: expect.any(Function),
          }
        )
      })

      expect(asyncValidator).toHaveBeenCalledTimes(1)
      expect(asyncValidator).toHaveBeenCalledWith(
        'bar',
        expect.objectContaining({
          errorMessages: expect.objectContaining({
            'Field.errorRequired': expect.any(String),
            'Field.errorPattern': expect.any(String),
            'StringField.errorMinLength': expect.any(String),
            'StringField.errorMaxLength': expect.any(String),
            'NumberField.errorMinimum': expect.any(String),
            'NumberField.errorMaximum': expect.any(String),
            'NumberField.errorExclusiveMinimum': expect.any(String),
            'NumberField.errorExclusiveMaximum': expect.any(String),
            'NumberField.errorMultipleOf': expect.any(String),
          }),
        })
      )
    })

    it('should stay disabled until an async onSubmit is done when an async validator finishes first', async () => {
      let resolveSubmit: () => void
      const onSubmit = vi.fn(async () => {
        await new Promise<void>((resolve) => {
          resolveSubmit = resolve
        })
      })
      const asyncValidator = async () => {
        await wait(10)
        return undefined
      }

      render(
        <Form.Handler onSubmit={onSubmit} minimumAsyncBehaviorTime={10}>
          <Field.String
            value="bar"
            path="/foo"
            onChangeValidator={asyncValidator}
          />
          <Form.SubmitButton />
        </Form.Handler>
      )

      const buttonElement = document.querySelector('button')
      fireEvent.click(buttonElement)

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
      })
      await wait(100)

      expect(buttonElement).toBeDisabled()
      expect(
        document.querySelector(
          '.dnb-forms-submit-indicator--state-pending'
        )
      ).toBeInTheDocument()

      resolveSubmit()

      await waitFor(() => {
        expect(buttonElement).not.toBeDisabled()
      })
    })

    it('should accept custom minimumAsyncBehaviorTime value', async () => {
      const onSubmit = async () => null

      render(
        <Form.Handler onSubmit={onSubmit} minimumAsyncBehaviorTime={4}>
          <Form.SubmitButton />
        </Form.Handler>
      )

      const buttonElement = document.querySelector('button')

      fireEvent.click(buttonElement)

      expect(buttonElement).toBeDisabled()

      await act(() => wait(4))

      expect(buttonElement).toBeDisabled()

      await waitFor(() => {
        expect(buttonElement).not.toBeDisabled()
      })
    })
  })

  describe('SubmitIndicator', () => {
    it('should show SubmitIndicator when formStatus is pending', async () => {
      const onSubmit = async () => null

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Form.SubmitButton />
        </Form.Handler>
      )

      const buttonElement = document.querySelector('button')
      fireEvent.click(buttonElement)

      expect(
        document.querySelector(
          '.dnb-forms-submit-indicator--state-pending'
        )
      ).toBeTruthy()

      await waitFor(() => {
        expect(
          document.querySelector(
            '.dnb-forms-submit-indicator--state-pending'
          )
        ).toBeNull()
      })
    })

    it('should show SubmitIndicator when onSubmit is async', async () => {
      const onSubmit = async () => null

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Form.SubmitButton />
        </Form.Handler>
      )

      const buttonElement = document.querySelector('button')
      fireEvent.click(buttonElement)

      expect(
        document.querySelector(
          '.dnb-forms-submit-indicator--state-pending'
        )
      ).toBeTruthy()

      await waitFor(() => {
        expect(
          document.querySelector(
            '.dnb-forms-submit-indicator--state-pending'
          )
        ).toBeNull()
      })
    })
  })

  it('onSubmit should return the data including the type', () => {
    let result = null

    render(
      <Form.Handler
        defaultData={{ firstName: 'Nora' }}
        onSubmit={(data) => {
          // @ts-expect-error
          result = data.firstName2

          // Use the correct value
          result = data.firstName
        }}
      >
        <Form.SubmitButton />
      </Form.Handler>
    )

    fireEvent.submit(document.querySelector('form'))

    expect(result).toBe('Nora')
  })

  it('should not interfere disabled state of elements using "formElement"', () => {
    render(
      <Form.Handler>
        <Field.Selection variant="radio" disabled>
          <Field.Option />
        </Field.Selection>
      </Form.Handler>
    )

    expect(document.querySelector('input')).toBeDisabled()
  })

  it('should support locale prop', () => {
    const { rerender } = render(
      <Form.Handler locale="en-GB">
        <Field.Name.First />
      </Form.Handler>
    )

    expect(document.querySelector('.dnb-form-label')).toHaveTextContent(
      en.FirstName.label
    )

    rerender(
      <Form.Handler locale="nb-NO">
        <Field.Name.First />
      </Form.Handler>
    )

    expect(document.querySelector('.dnb-form-label')).toHaveTextContent(
      nb.FirstName.label
    )
  })

  it('should support translations prop', () => {
    const translations = {
      'nb-NO': { PhoneNumber: { numberLabel: 'Egendefinert' } },
      'en-GB': { PhoneNumber: { numberLabel: 'Custom' } },
    }
    const { rerender } = render(
      <Form.Handler locale="en-GB" translations={translations}>
        <Field.PhoneNumber />
      </Form.Handler>
    )

    const [countryCode, phoneNumber] = Array.from(
      document.querySelectorAll('.dnb-form-label')
    )

    expect(countryCode).toHaveTextContent(en.PhoneNumber.countryCodeLabel)
    expect(phoneNumber).toHaveTextContent(
      translations['en-GB'].PhoneNumber.numberLabel
    )

    rerender(
      <Form.Handler locale="nb-NO" translations={translations}>
        <Field.PhoneNumber />
      </Form.Handler>
    )

    expect(countryCode).toHaveTextContent(nb.PhoneNumber.countryCodeLabel)
    expect(phoneNumber).toHaveTextContent(
      translations['nb-NO'].PhoneNumber.numberLabel
    )
  })

  describe('schema types', () => {
    let log: import('vitest').MockInstance
    beforeEach(() => {
      log = vi.spyOn(global.console, 'error').mockImplementation(() => {})
    })
    afterEach(() => {
      log.mockRestore()
    })

    it('should accept schema without type', () => {
      const schema = {
        type: 'object',
        properties: {
          foo: {
            title: 'Foo',
          },
        },
        required: ['foo'],
      }

      render(
        <Form.Handler schema={schema} ajvInstance={makeAjvInstance()}>
          content
        </Form.Handler>
      )
      expect(document.body).toHaveTextContent('content')
    })

    it('should accept schema with as const', () => {
      const schema = {
        type: 'object',
        properties: {
          foo: {
            title: 'Foo',
          },
        },
        required: ['foo'],
      } as const

      render(
        <Form.Handler schema={schema} ajvInstance={makeAjvInstance()}>
          content
        </Form.Handler>
      )
      expect(document.body).toHaveTextContent('content')
    })

    it('should accept schema with JSONSchema', () => {
      const schema: JSONSchema = {
        type: 'object',
        properties: {
          foo: {
            title: 'Foo',
          },
        },
        required: ['foo'],

        // @ts-expect-error
        invalid: 'something',
      }

      expect(() => {
        render(
          <Form.Handler schema={schema} ajvInstance={makeAjvInstance()}>
            content
          </Form.Handler>
        )
      }).toThrow('strict mode: unknown keyword: "invalid"')
    })

    it('should accept schema without required', () => {
      const schema: JSONSchema = {
        type: 'object',
        properties: {
          foo: {
            title: 'Foo',
          },
        },
      }

      render(
        <Form.Handler schema={schema} ajvInstance={makeAjvInstance()}>
          content
        </Form.Handler>
      )
      expect(document.body).toHaveTextContent('content')
    })

    it('should have error when type is invalid', () => {
      const schema: JSONSchema = {
        type: 'object',
        properties: {
          foo: {
            // @ts-expect-error
            type: 'invalid',
            title: 'Foo',
          },
        },
      }

      expect(() => {
        render(
          <Form.Handler schema={schema} ajvInstance={makeAjvInstance()}>
            content
          </Form.Handler>
        )
      }).toThrow('type must be JSONType or JSONType[]: invalid')
    })

    it('should support JSONSchemaType', () => {
      type DataType = {
        foo: string
      }

      // strictNullChecks must be true in tsconfig to use JSONSchemaType
      // @ts-expect-error
      const schema: JSONSchemaType<DataType> = {
        type: 'object',
        properties: {
          foo: {
            title: 'Foo',
          },
        },
      }

      render(
        <Form.Handler schema={schema} ajvInstance={makeAjvInstance()}>
          content
        </Form.Handler>
      )
      expect(document.body).toHaveTextContent('content')
    })
  })

  describe('decoupleForm', () => {
    it('should contain one form element', () => {
      render(
        <Form.Handler decoupleForm>
          <Form.Element>content</Form.Element>
        </Form.Handler>
      )

      const formElements = document.querySelectorAll('form')
      expect(formElements).toHaveLength(1)
    })

    it('should call onSubmit when form is submitted', () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler decoupleForm onSubmit={onSubmit}>
          <Form.Element>content</Form.Element>
        </Form.Handler>
      )

      fireEvent.submit(document.querySelector('form'))

      expect(onSubmit).toHaveBeenCalledTimes(1)
    })

    it('should spread rest props to form element', () => {
      render(
        <Form.Handler decoupleForm aria-label="Aria Label">
          <Form.Element>content</Form.Element>
        </Form.Handler>
      )

      expect(document.querySelector('form')).toHaveAttribute(
        'aria-label',
        'Aria Label'
      )
    })

    it('should overwrite rest props from handler', () => {
      render(
        <Form.Handler decoupleForm aria-label="Aria Label">
          <Form.Element aria-label="Overwrite">content</Form.Element>
        </Form.Handler>
      )

      expect(document.querySelector('form')).toHaveAttribute(
        'aria-label',
        'Overwrite'
      )
    })

    it('should render form element inside wrapper', () => {
      render(
        <Form.Handler decoupleForm>
          <div className="wrapper">
            <Form.Element>content</Form.Element>
          </div>
        </Form.Handler>
      )

      const formElements = document.querySelectorAll('.wrapper > form')
      expect(formElements).toHaveLength(1)
    })

    it('should warn when no form element is found', () => {
      const log = vi
        .spyOn(global.console, 'log')
        .mockImplementation(() => {})

      render(<Form.Handler decoupleForm>content</Form.Handler>)

      expect(log).toHaveBeenCalledTimes(1)
      expect(log).toHaveBeenCalledWith(
        expect.any(String),
        'Please include a Form.Element when using decoupleForm!'
      )

      log.mockRestore()
    })
  })
})

describe('Form.Handler TypeScript type validation', () => {
  describe('for the OnSubmit type', () => {
    it('should correctly support a named type', () => {
      type MyInterface = {
        foo: string
      }

      const submitHandler: OnSubmit<MyInterface> = (data) => {
        data.foo satisfies string
      }

      render(<Form.Handler onSubmit={submitHandler}>...</Form.Handler>)
    })

    it('should correctly support an array type', () => {
      type MyInterface = Array<string>

      const submitHandler: OnSubmit<MyInterface> = (data) => {
        data satisfies Array<string>
      }

      render(<Form.Handler onSubmit={submitHandler}>...</Form.Handler>)
    })

    it('should throw a type error when interface is used', () => {
      type MyInterface = {
        foo: string
      }

      const submitHandler: OnSubmit<MyInterface> = (data) => {
        data.foo satisfies string
      }

      render(<Form.Handler onSubmit={submitHandler}>...</Form.Handler>)
    })
  })

  describe('for the OnChange type', () => {
    type MyInterface = {
      foo: string
    }

    const changeHandler: OnChange = (data, { filterData }) => {
      filterData({ '/foo': false }, data)
    }

    it('should accept an untyped handler with a typed Form.Handler', () => {
      render(
        <Form.Handler<MyInterface> onChange={changeHandler}>
          ...
        </Form.Handler>
      )
    })

    it('should accept an untyped handler together with a typed onSubmit', () => {
      const submitHandler: OnSubmit<MyInterface> = (data) => {
        data.foo satisfies string
      }

      render(
        <Form.Handler onChange={changeHandler} onSubmit={submitHandler}>
          ...
        </Form.Handler>
      )
    })

    it('should type the filterData result with the given data type', () => {
      render(
        <Form.Handler<MyInterface>
          onChange={(data, { filterData }) => {
            filterData({}, data) satisfies Partial<MyInterface>
          }}
        >
          ...
        </Form.Handler>
      )
    })
  })

  describe('for direct type annotation', () => {
    it('should correctly support a named type', () => {
      type MyInterface = {
        foo: string
      }

      render(
        <Form.Handler<MyInterface>
          onSubmit={(data) => {
            data.foo satisfies string
          }}
        >
          ...
        </Form.Handler>
      )
    })

    it('should correctly support an array type', () => {
      type MyInterface = Array<string>

      render(
        <Form.Handler<MyInterface>
          onSubmit={(data) => {
            data satisfies Array<string>
          }}
        >
          ...
        </Form.Handler>
      )
    })

    it('should throw a type error when interface is used', () => {
      type MyInterface = {
        foo: string
      }

      render(
        <Form.Handler<MyInterface>
          onSubmit={(data) => {
            data.foo satisfies string
          }}
        >
          ...
        </Form.Handler>
      )
    })
  })

  it('should support ref prop', () => {
    const formRef: RefObject<HTMLFormElement | null> = {
      current: null,
    }

    render(<Form.Handler ref={formRef}>...</Form.Handler>)

    expect(formRef.current).toBeDefined()
    expect(formRef.current.tagName).toBe('FORM')
  })

  describe('translationsLoader', () => {
    it('should load translations asynchronously', async () => {
      const loader = vi.fn().mockResolvedValue({
        'nb-NO': { PhoneNumber: { numberLabel: 'Async etikett' } },
      })

      render(
        <Form.Handler translationsLoader={loader}>
          <Field.PhoneNumber />
        </Form.Handler>
      )

      expect(loader).toHaveBeenCalledWith('nb-NO')

      await waitFor(() => {
        const labels = Array.from(
          document.querySelectorAll('.dnb-form-label')
        )
        expect(labels[1]).toHaveTextContent('Async etikett')
      })
    })

    it('should make loaded translations available via Form.useTranslation', async () => {
      const loader = vi.fn().mockResolvedValue({
        'nb-NO': { myCustomKey: 'Async verdi' },
      }) as unknown as ContextProps['translationsLoader'] &
        import('vitest').Mock

      const DisplayCustomKey = () => {
        const t = Form.useTranslation()
        return (
          <span>
            {(t as unknown as Record<string, string>).myCustomKey}
          </span>
        )
      }

      const { container } = render(
        <Form.Handler translationsLoader={loader}>
          <DisplayCustomKey />
        </Form.Handler>
      )

      await waitFor(() => {
        expect(container.querySelector('span').textContent).toBe(
          'Async verdi'
        )
      })
    })

    it('should reload when locale changes', async () => {
      const loader = vi.fn((locale) => {
        if (locale === 'en-GB') {
          return Promise.resolve({
            'en-GB': { PhoneNumber: { numberLabel: 'Async label' } },
          })
        }
        return Promise.resolve({
          'nb-NO': { PhoneNumber: { numberLabel: 'Async etikett' } },
        })
      })

      const { rerender } = render(
        <Form.Handler translationsLoader={loader}>
          <Field.PhoneNumber />
        </Form.Handler>
      )

      await waitFor(() => {
        const labels = Array.from(
          document.querySelectorAll('.dnb-form-label')
        )
        expect(labels[1]).toHaveTextContent('Async etikett')
      })

      rerender(
        <Form.Handler locale="en-GB" translationsLoader={loader}>
          <Field.PhoneNumber />
        </Form.Handler>
      )

      await waitFor(() => {
        const labels = Array.from(
          document.querySelectorAll('.dnb-form-label')
        )
        expect(labels[1]).toHaveTextContent('Async label')
      })
    })

    it('should work alongside static translations prop', async () => {
      const staticTranslations = {
        'nb-NO': {
          PhoneNumber: { countryCodeLabel: 'Statisk landskode' },
        },
      }

      const loader = vi.fn().mockResolvedValue({
        'nb-NO': { PhoneNumber: { numberLabel: 'Async nummer' } },
      })

      render(
        <Form.Handler
          translations={staticTranslations}
          translationsLoader={loader}
        >
          <Field.PhoneNumber />
        </Form.Handler>
      )

      await waitFor(() => {
        const labels = Array.from(
          document.querySelectorAll('.dnb-form-label')
        )
        expect(labels[0]).toHaveTextContent('Statisk landskode')
        expect(labels[1]).toHaveTextContent('Async nummer')
      })
    })
  })
})
