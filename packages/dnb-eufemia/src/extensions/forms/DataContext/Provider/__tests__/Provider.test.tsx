import {
  Profiler,
  StrictMode,
  useCallback,
  useContext,
  useEffect,
  useReducer,
} from 'react'
import type { ReactElement, RefObject } from 'react'
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import {
  spyOnEufemiaWarn,
  wait,
} from '../../../../../core/test-utils/testSetup'
import { simulateAnimationEnd } from '../../../../../components/height-animation/__tests__/HeightAnimationUtils'
import { Button, GlobalStatus } from '../../../../../components'
import SharedProvider from '../../../../../shared/Provider'
import { makeUniqueId } from '../../../../../shared/component-helper'
import { debounceAsync } from '../../../../../shared/helpers/debounce'
import type {
  JSONSchema,
  OnChange,
  DataValueWriteProps,
  OnSubmit,
  OnSubmitRequest,
} from '../../../'
import {
  Form,
  DataContext,
  Field,
  Ajv,
  Iterate,
  Wizard,
  Value,
  makeAjvInstance,
  withValidatorOptions,
  z,
} from '../../../'
import { isCI } from 'repo-utils'
import { useFieldProps } from '../../../hooks'
import type { FieldStringProps as StringFieldProps } from '../../../Field/String'
import type {
  ContextState,
  FilterData,
  DataPathHandler,
} from '../../Context'

import nbNO from '../../../constants/locales/nb-NO'
const nb = nbNO['nb-NO']

type OnChangeValue = DataValueWriteProps<
  string,
  undefined | string
>['onChange']

function TestField(props: StringFieldProps) {
  return <Field.String {...props} validateInitially validateContinuously />
}

describe('DataContext.Provider', { retry: isCI ? 5 : 0 }, () => {
  let identifier: string

  beforeEach(() => {
    identifier = makeUniqueId()
  })

  it('should throw error when nested', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const renderComponent = () => {
      render(
        <DataContext.Provider>
          <DataContext.Provider>
            <Field.String path="/foo" />
          </DataContext.Provider>
        </DataContext.Provider>
      )
    }

    expect(renderComponent).toThrow(
      'DataContext (Form.Handler) cannot be nested'
    )

    log.mockRestore()
  })

  describe('props', () => {
    it('should provide value from defaultData but ignore changes', () => {
      const { rerender } = render(
        <DataContext.Provider defaultData={{ foo: 'original' }}>
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      const input = document.querySelector('input')

      expect(input).toHaveValue('original')

      rerender(
        <DataContext.Provider defaultData={{ foo: 'changed' }}>
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      expect(input).toHaveValue('original')
    })

    it('should set undefined value on first render', async () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Field.String path="/foo" />
        </Form.Handler>
      )

      const input = document.querySelector('input')

      expect(input).toHaveValue('')

      fireEvent.submit(document.querySelector('form'))

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenLastCalledWith(
        { foo: undefined },
        expect.anything()
      )
      expect(onSubmit.mock.calls[0][0].foo).toBeUndefined()
      expect(Object.keys(onSubmit.mock.calls[0][0])).toHaveLength(1)

      await userEvent.type(input, 'value')

      expect(input).toHaveValue('value')

      fireEvent.submit(document.querySelector('form'))

      expect(onSubmit).toHaveBeenCalledTimes(2)
      expect(onSubmit).toHaveBeenLastCalledWith(
        { foo: 'value' },
        expect.anything()
      )
      expect(Object.keys(onSubmit.mock.calls[1][0])).toHaveLength(1)
    })

    it('should provide value from data and update based on changes', () => {
      const { rerender } = render(
        <DataContext.Provider data={{ foo: 'original' }}>
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      const input = document.querySelector('input')

      expect(input).toHaveValue('original')

      rerender(
        <DataContext.Provider data={{ foo: 'changed' }}>
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      expect(input).toHaveValue('changed')
    })

    it('should handle path change', () => {
      const { rerender } = render(
        <DataContext.Provider data={{ foo: 'original' }}>
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      const input = document.querySelector('input')

      expect(input).toHaveValue('original')

      rerender(
        <DataContext.Provider data={{ fooBar: 'changed' }}>
          <Field.String path="/fooBar" />
        </DataContext.Provider>
      )

      expect(input).toHaveValue('changed')
    })

    it('should call "onChange" on internal value change', () => {
      const onChange = vi.fn()

      const { rerender } = render(
        <DataContext.Provider
          data={{ foo: 'original' }}
          onChange={onChange}
        >
          <Field.String path="/foo" value="Value" />
        </DataContext.Provider>
      )

      const element = document.querySelector('input')

      fireEvent.change(element, {
        target: { value: 'New Value' },
      })

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith(
        { foo: 'New Value' },
        expect.anything()
      )

      rerender(
        <DataContext.Provider
          data={{ fooBar: 'changed-value' }}
          onChange={onChange}
        >
          <Field.String path="/fooBar" value="Rerendered Value" />
        </DataContext.Provider>
      )

      fireEvent.change(element, {
        target: { value: 'Second Value' },
      })

      expect(onChange).toHaveBeenCalledTimes(2)
      expect(onChange).toHaveBeenLastCalledWith(
        { fooBar: 'Second Value' },
        expect.anything()
      )
    })

    it('should update data context with initially given "value"', () => {
      const onChange = vi.fn()
      const onSubmit: OnSubmit = vi.fn()

      render(
        <DataContext.Provider
          data={{ other: 'original' }}
          onChange={onChange}
          onSubmit={onSubmit}
        >
          <Field.String path="/foo" value="include this" />
          <Form.SubmitButton />
        </DataContext.Provider>,
        { wrapper: StrictMode }
      )

      const element = document.querySelector('input')
      const button = document.querySelector('button')

      fireEvent.click(button)

      expect(onChange).toHaveBeenCalledTimes(0)
      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenCalledWith(
        { foo: 'include this', other: 'original' },
        expect.anything()
      )

      fireEvent.change(element, {
        target: { value: 'New Value' },
      })

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith(
        {
          foo: 'New Value',
          other: 'original',
        },
        expect.anything()
      )
    })

    it('should work without any data provided, using an empty object as default when pointing to an object subkey', () => {
      const onChange = vi.fn()

      render(
        <DataContext.Provider onChange={onChange}>
          <Field.String path="/foo" value="Value" />
        </DataContext.Provider>
      )

      const element = document.querySelector('input')

      fireEvent.change(element, {
        target: { value: 'New Value' },
      })

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith(
        { foo: 'New Value' },
        expect.anything()
      )
    })

    it('should work without any data provided, using an empty array as default when pointing to an array index subkey', () => {
      const onChange = vi.fn()

      render(
        <DataContext.Provider onChange={onChange}>
          <Field.String path="/0/foo" value="Value" />
        </DataContext.Provider>
      )

      const element = document.querySelector('input')

      fireEvent.change(element, {
        target: { value: 'New Value' },
      })

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith(
        [{ foo: 'New Value' }],
        expect.anything()
      )
    })

    it('should call async "onPathChange" on path change', () => {
      const onPathChange = vi.fn(async () => null)

      const { rerender } = render(
        <DataContext.Provider
          data={{ foo: 'original' }}
          onPathChange={onPathChange}
        >
          <Field.String path="/foo" value="Value" required />
        </DataContext.Provider>
      )

      const element = document.querySelector('input')

      fireEvent.change(element, {
        target: { value: 'New Value' },
      })

      expect(onPathChange).toHaveBeenCalledTimes(1)
      expect(onPathChange).toHaveBeenLastCalledWith('/foo', 'New Value')

      rerender(
        <DataContext.Provider
          data={{ fooBar: 'changed' }}
          onPathChange={onPathChange}
        >
          <Field.String path="/fooBar" value="Rerendered Value" />
        </DataContext.Provider>
      )

      fireEvent.change(element, {
        target: { value: 'Second Value' },
      })

      expect(onPathChange).toHaveBeenCalledTimes(2)
      expect(onPathChange).toHaveBeenLastCalledWith(
        '/fooBar',
        'Second Value'
      )

      fireEvent.change(element, {
        target: { value: '' },
      })

      expect(onPathChange).toHaveBeenCalledTimes(3)
      expect(onPathChange).toHaveBeenLastCalledWith('/fooBar', undefined)
    })

    describe('onChange', () => {
      it('should call "onChange" validated when async and unvalidated when sync', async () => {
        const log = vi.spyOn(console, 'log').mockImplementation(() => {})

        const onChangeSync = vi.fn(() => null)
        const onChangeAsync = vi.fn(async () => null)

        const { rerender } = render(
          <DataContext.Provider onChange={onChangeAsync}>
            <Field.String path="/foo" required minLength={3} />
          </DataContext.Provider>
        )

        const element = document.querySelector('input')

        await userEvent.type(element, '1')
        expect(onChangeAsync).toHaveBeenCalledTimes(0)

        await userEvent.type(element, '2')
        expect(onChangeAsync).toHaveBeenCalledTimes(0)

        await userEvent.type(element, '3')
        expect(onChangeAsync).toHaveBeenCalledTimes(1)

        await userEvent.type(element, '{Backspace>3}')

        rerender(
          <DataContext.Provider onChange={onChangeSync}>
            <Field.String path="/foo" required minLength={3} />
          </DataContext.Provider>
        )

        await userEvent.type(element, '1')
        expect(onChangeSync).toHaveBeenCalledTimes(1)
        expect(onChangeSync).toHaveBeenLastCalledWith(
          { foo: '1' },
          expect.anything()
        )

        log.mockRestore()
      })

      it('should isolate the data from defaultData on the first change and keep references of unchanged values after that', () => {
        const onChange = vi.fn()
        const defaultData = {
          foo: 'foo',
          nested: { bar: 'bar', other: { baz: 'baz' } },
          list: [{ item: 'item' }],
        }

        render(
          <DataContext.Provider
            defaultData={defaultData}
            onChange={onChange}
          >
            <Field.String path="/nested/bar" />
          </DataContext.Provider>
        )

        const input = document.querySelector('input')
        fireEvent.change(input, { target: { value: 'changed' } })

        const [first] = onChange.mock.calls[0]
        expect(first).toEqual({
          foo: 'foo',
          nested: { bar: 'changed', other: { baz: 'baz' } },
          list: [{ item: 'item' }],
        })
        expect(first.nested.other).not.toBe(defaultData.nested.other)
        expect(first.list).not.toBe(defaultData.list)
        expect(defaultData).toEqual({
          foo: 'foo',
          nested: { bar: 'bar', other: { baz: 'baz' } },
          list: [{ item: 'item' }],
        })

        fireEvent.change(input, { target: { value: 'changed again' } })

        const [second] = onChange.mock.calls[1]
        expect(second.nested.bar).toBe('changed again')
        expect(second).not.toBe(first)
        expect(second.nested).not.toBe(first.nested)
        expect(second.nested.other).toBe(first.nested.other)
        expect(second.list).toBe(first.list)
        expect(first.nested.bar).toBe('changed')
      })

      it('should not mutate the given data when it contains values that cannot be cloned', () => {
        const onChange = vi.fn()
        const fn = () => null
        class Item {
          foo = 'foo'
        }
        const item = new Item()
        const defaultData = {
          nested: { foo: 'foo', fn },
          other: { bar: 'bar' },
          item,
        }

        render(
          <DataContext.Provider
            defaultData={defaultData}
            onChange={onChange}
          >
            <Field.String path="/nested/foo" />
            <Field.String path="/item/foo" />
          </DataContext.Provider>
        )

        const [first, second] = Array.from(
          document.querySelectorAll('input')
        )
        fireEvent.change(first, { target: { value: 'changed' } })
        fireEvent.change(second, { target: { value: 'changed' } })

        const [data] = onChange.mock.calls[1]
        expect(data).toEqual({
          nested: { foo: 'changed', fn },
          other: { bar: 'bar' },
          item: { foo: 'changed' },
        })
        expect(data.other).not.toBe(defaultData.other)
        expect(defaultData).toEqual({
          nested: { foo: 'foo', fn },
          other: { bar: 'bar' },
          item,
        })
        expect(item.foo).toBe('foo')
      })

      describe('isolation from the given defaultData', () => {
        const makeDefaultData = () => ({
          a: '',
          nested: { x: 1 },
          user: { name: 'name', password: 'secret' },
          other: { foo: 'foo' },
        })

        it('should not mutate defaultData when onChange mutates the data', () => {
          const defaultData = makeDefaultData()

          render(
            <Form.Handler
              defaultData={defaultData}
              onChange={(data) => {
                data.nested.x = 2
              }}
            >
              <Field.String path="/a" />
            </Form.Handler>
          )

          fireEvent.change(document.querySelector('input'), {
            target: { value: 'A' },
          })

          expect(defaultData.nested.x).toBe(1)
        })

        it('should not affect another form sharing the same defaultData', () => {
          const defaultData = makeDefaultData()

          render(
            <>
              <Form.Handler
                defaultData={defaultData}
                onChange={(data) => {
                  data.nested.x = 2
                }}
              >
                <Field.String path="/a" />
              </Form.Handler>
              <Form.Handler defaultData={defaultData}>
                <Field.Number path="/nested/x" />
              </Form.Handler>
            </>
          )

          const [first, second] = Array.from(
            document.querySelectorAll('input')
          )
          fireEvent.change(first, { target: { value: 'A' } })

          expect(defaultData.nested.x).toBe(1)
          expect(second).toHaveValue('1')
        })

        it('should not mutate defaultData when onSubmit mutates the data after an unrelated change', () => {
          const defaultData = makeDefaultData()

          render(
            <Form.Handler
              defaultData={defaultData}
              onSubmit={(data) => {
                delete data.user.password
              }}
            >
              <Field.String path="/a" />
            </Form.Handler>
          )

          fireEvent.change(document.querySelector('input'), {
            target: { value: 'A' },
          })
          fireEvent.submit(document.querySelector('form'))

          expect(defaultData.user).toEqual({
            name: 'name',
            password: 'secret',
          })
        })

        it('should return data from Form.getData that is isolated from defaultData after a change', () => {
          const id = makeUniqueId()
          const defaultData = makeDefaultData()

          render(
            <Form.Handler id={id} defaultData={defaultData}>
              <Field.String path="/a" />
            </Form.Handler>
          )

          fireEvent.change(document.querySelector('input'), {
            target: { value: 'A' },
          })

          const { data } = Form.getData<typeof defaultData>(id)
          expect(data.a).toBe('A')
          expect(data.other).toEqual(defaultData.other)
          expect(data.other).not.toBe(defaultData.other)
        })
      })
    })

    describe('filterData', () => {
      it('should filter data based on the given filterData paths', () => {
        const fooHandler: DataPathHandler = vi.fn(({ props }) => {
          if (props.disabled === true) {
            return false
          }

          return undefined
        })
        const barHandler: DataPathHandler = vi.fn(({ props }) => {
          if (props.disabled === true) {
            return false
          }

          return undefined
        })

        const filterDataPaths: FilterData = {
          '/foo': fooHandler,
          '/bar': barHandler,
        }

        let filteredData = undefined
        const onSubmit: OnSubmit = vi.fn((data, { filterData }) => {
          filteredData = filterData(filterDataPaths)
        })

        const { rerender } = render(
          <DataContext.Provider onSubmit={onSubmit}>
            <Field.String path="/foo" value="Include this value" />
            <Field.String path="/bar" value="bar" />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const submitButton = document.querySelector('button')

        fireEvent.click(submitButton)

        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenCalledWith(
          { bar: 'bar', foo: 'Include this value' },
          expect.anything()
        )
        expect(filteredData).toEqual({
          bar: 'bar',
          foo: 'Include this value',
        })

        expect(fooHandler).toHaveBeenCalledTimes(1)
        expect(barHandler).toHaveBeenCalledTimes(1)

        expect(fooHandler).toHaveBeenLastCalledWith({
          path: '/foo',
          value: 'Include this value',
          displayValue: 'Include this value',
          label: undefined,
          props: expect.objectContaining({}),
          data: { bar: 'bar', foo: 'Include this value' },
          error: undefined,
        })
        expect(barHandler).toHaveBeenLastCalledWith({
          path: '/bar',
          value: 'bar',
          displayValue: 'bar',
          props: expect.objectContaining({}),
          data: { bar: 'bar', foo: 'Include this value' },
          error: undefined,
        })

        rerender(
          <DataContext.Provider onSubmit={onSubmit}>
            <Field.String path="/foo" value="Skip this value" disabled />
            <Field.String path="/bar" value="bar value" />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        expect(filteredData).toEqual({
          bar: 'bar',
          foo: 'Include this value',
        })

        fireEvent.click(submitButton)

        expect(onSubmit).toHaveBeenCalledTimes(2)
        expect(onSubmit).toHaveBeenLastCalledWith(
          { bar: 'bar value', foo: 'Skip this value' },
          expect.anything()
        )
        expect(filteredData).toEqual({
          bar: 'bar value',
        })

        expect(fooHandler).toHaveBeenCalledTimes(2)
        expect(barHandler).toHaveBeenCalledTimes(2)

        expect(fooHandler).toHaveBeenLastCalledWith({
          path: '/foo',
          value: 'Skip this value',
          displayValue: 'Skip this value',
          label: undefined,
          props: expect.objectContaining({}),
          data: { bar: 'bar value', foo: 'Skip this value' },
          error: undefined,
        })
        expect(barHandler).toHaveBeenLastCalledWith({
          path: '/bar',
          value: 'bar value',
          displayValue: 'bar value',
          label: undefined,
          props: expect.objectContaining({}),
          data: { bar: 'bar value', foo: 'Skip this value' },
          error: undefined,
        })

        expect(filteredData).toEqual({ bar: 'bar value' })
      })

      it('should filter data based on the given filterData method', () => {
        const filterDataHandler: FilterData = vi.fn(({ props }) => {
          if (props.disabled === true) {
            return false
          }

          return undefined
        })

        let filteredData = undefined
        const onSubmit = vi.fn((data, { filterData }) => {
          return (filteredData = filterData(filterDataHandler))
        })

        const { rerender } = render(
          <DataContext.Provider onSubmit={onSubmit}>
            <Field.String path="/foo" value="Include this value" />
            <Field.String path="/bar" value="bar" />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const submitButton = document.querySelector('button')

        fireEvent.click(submitButton)

        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenCalledWith(
          { bar: 'bar', foo: 'Include this value' },
          expect.anything()
        )
        expect(filteredData).toEqual({
          bar: 'bar',
          foo: 'Include this value',
        })

        expect(filterDataHandler).toHaveBeenCalledTimes(2)
        expect(filterDataHandler).toHaveBeenNthCalledWith(1, {
          path: '/foo',
          value: 'Include this value',
          displayValue: 'Include this value',
          label: undefined,
          data: {
            bar: 'bar',
            foo: 'Include this value',
          },
          props: expect.objectContaining({
            value: 'Include this value',
          }),
          error: undefined,
        })
        expect(filterDataHandler).toHaveBeenNthCalledWith(2, {
          path: '/bar',
          value: 'bar',
          displayValue: 'bar',
          label: undefined,
          data: {
            bar: 'bar',
            foo: 'Include this value',
          },
          props: expect.objectContaining({
            value: 'bar',
          }),
          error: undefined,
        })

        rerender(
          <DataContext.Provider onSubmit={onSubmit}>
            <Field.String path="/foo" value="Skip this value" disabled />
            <Field.String path="/bar" value="bar value" />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        expect(filteredData).toEqual({
          bar: 'bar',
          foo: 'Include this value',
        })

        fireEvent.click(submitButton)

        expect(onSubmit).toHaveBeenCalledTimes(2)
        expect(onSubmit).toHaveBeenLastCalledWith(
          { bar: 'bar value', foo: 'Skip this value' },
          expect.anything()
        )
        expect(filteredData).toEqual({
          bar: 'bar value',
        })

        expect(filterDataHandler).toHaveBeenCalledTimes(4)
        expect(filterDataHandler).toHaveBeenNthCalledWith(3, {
          path: '/foo',
          value: 'Skip this value',
          displayValue: 'Skip this value',
          label: undefined,
          data: {
            bar: 'bar value',
            foo: 'Skip this value',
          },
          props: expect.objectContaining({
            value: 'Skip this value',
          }),
          error: undefined,
        })
        expect(filterDataHandler).toHaveBeenNthCalledWith(4, {
          path: '/bar',
          value: 'bar value',
          displayValue: 'bar value',
          label: undefined,
          data: {
            bar: 'bar value',
            foo: 'Skip this value',
          },
          props: expect.objectContaining({
            value: 'bar value',
          }),
          error: undefined,
        })

        expect(filteredData).toEqual({ bar: 'bar value' })
      })

      it('should filter all paths starting with _', () => {
        const filterDataHandler: FilterData = vi.fn(({ path }) => {
          if (/\/_/.test(path)) {
            return false
          }

          return undefined
        })

        let filteredData = undefined
        const onSubmit = vi.fn((data, { filterData }) => {
          return (filteredData = filterData(filterDataHandler))
        })

        render(
          <DataContext.Provider
            onSubmit={onSubmit}
            defaultData={{
              nested: {
                _baz: 'Exclude this value',
                baz: 'Include this value',
              },
              _nested: {
                baz: 'Exclude this value',
              },
            }}
          >
            <Field.String path="/foo" value="Include this value" />
            <Field.String path="/_bar" value="Exclude this value" />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        fireEvent.click(document.querySelector('button'))

        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenLastCalledWith(
          {
            foo: 'Include this value',
            _bar: 'Exclude this value',
            _nested: {
              baz: 'Exclude this value',
            },
            nested: {
              _baz: 'Exclude this value',
              baz: 'Include this value',
            },
          },
          expect.anything()
        )
        expect(filteredData).toEqual({
          foo: 'Include this value',
          _nested: {},
          nested: {
            baz: 'Include this value',
          },
        })

        const data = {
          _bar: 'Exclude this value',
          _nested: {
            baz: 'Exclude this value',
          },
          foo: 'Include this value',
          nested: {
            _baz: 'Exclude this value',
            baz: 'Include this value',
          },
        }

        expect(filterDataHandler).toHaveBeenCalledTimes(5)
        expect(filterDataHandler).toHaveBeenNthCalledWith(1, {
          path: '/foo',
          value: 'Include this value',
          displayValue: 'Include this value',
          label: undefined,
          data,
          props: expect.objectContaining({
            value: 'Include this value',
          }),
          error: undefined,
        })
        expect(filterDataHandler).toHaveBeenNthCalledWith(2, {
          path: '/_bar',
          value: 'Exclude this value',
          displayValue: 'Exclude this value',
          label: undefined,
          data,
          props: expect.objectContaining({
            value: 'Exclude this value',
          }),
          error: undefined,
        })
        expect(filterDataHandler).toHaveBeenNthCalledWith(3, {
          path: '/nested/_baz',
          value: 'Exclude this value',
          displayValue: undefined,
          label: undefined,
          data,
          props: {},
          error: undefined,
        })
        expect(filterDataHandler).toHaveBeenNthCalledWith(4, {
          path: '/nested/baz',
          value: 'Include this value',
          displayValue: undefined,
          label: undefined,
          data,
          props: {},
          error: undefined,
        })
        expect(filterDataHandler).toHaveBeenNthCalledWith(5, {
          path: '/_nested/baz',
          value: 'Exclude this value',
          displayValue: undefined,
          label: undefined,
          data,
          props: {},
          error: undefined,
        })
      })

      it('should filter every path of the given data, not only the paths of the form data', () => {
        let filteredData = undefined
        const onSubmit = vi.fn((data, { filterData }) => {
          filteredData = filterData(
            ({ path }) => (path === '/extra' ? false : undefined),
            { foo: 'foo', extra: 'Exclude this value' }
          )
        })

        render(
          <DataContext.Provider onSubmit={onSubmit} data={{ foo: 'foo' }}>
            <Field.String path="/foo" />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        fireEvent.click(document.querySelector('button'))

        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(filteredData).toEqual({ foo: 'foo' })
      })

      it('onChange should return filterData', async () => {
        const filterDataHandler: FilterData = vi.fn(({ value }) => {
          if (value === 'remove me') {
            return false
          }

          return undefined
        })

        let filteredData = undefined
        const onChange: OnChange = vi.fn((data, { filterData }) => {
          filteredData = filterData(filterDataHandler)
        })

        render(
          <DataContext.Provider onChange={onChange}>
            <Field.String path="/myField" />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const input = document.querySelector('input')

        await userEvent.type(input, 'remove m')
        expect(onChange).toHaveBeenCalledTimes(8)
        expect(onChange).toHaveBeenLastCalledWith(
          { myField: 'remove m' },
          expect.anything()
        )
        expect(filteredData).toMatchObject({ myField: 'remove m' })

        await userEvent.type(input, 'e')
        expect(onChange).toHaveBeenCalledTimes(9)
        expect(onChange).toHaveBeenLastCalledWith(
          { myField: 'remove me' },
          expect.anything()
        )
        expect(filteredData).toMatchObject({})
      })

      it('should add and remove fieldProps properly', async () => {
        let filteredData = undefined
        const onSubmit: OnSubmit = vi.fn((data, { filterData }) => {
          filteredData = filterData(filterDataHandler)
        })

        const filterDataHandler = ({ props }) => {
          return !props['data-exclude-field']
        }

        const MockForm = () => {
          return (
            <Form.Handler onSubmit={onSubmit}>
              <Field.Boolean
                label="Toggle"
                variant="button"
                path="/isVisible"
                data-exclude-field
              />
              <Form.Visibility
                pathTrue="/isVisible"
                keepInDOM
                fieldPropsWhenHidden={{ 'data-exclude-field': true }}
              >
                <Field.Selection
                  label="Choose"
                  variant="radio"
                  path="/mySelection"
                  value="less"
                >
                  <Field.Option value="less" title="Less" />
                  <Field.Option value="more" title="More" />
                </Field.Selection>

                <Form.Visibility
                  visibleWhen={{ path: '/mySelection', hasValue: 'more' }}
                  keepInDOM
                  fieldPropsWhenHidden={{ 'data-exclude-field': true }}
                >
                  <Field.String
                    label="My String"
                    path="/myString"
                    value="foo"
                  />
                </Form.Visibility>
              </Form.Visibility>
            </Form.Handler>
          )
        }

        render(<MockForm />)

        fireEvent.submit(document.querySelector('form'))
        expect(onSubmit).toHaveBeenLastCalledWith(
          {
            isVisible: undefined,
            mySelection: 'less',
            myString: 'foo',
          },
          expect.anything()
        )
        expect(filteredData).toMatchObject({})

        await userEvent.click(screen.getByText('Toggle'))

        fireEvent.submit(document.querySelector('form'))
        expect(onSubmit).toHaveBeenLastCalledWith(
          { isVisible: true, mySelection: 'less', myString: 'foo' },
          expect.anything()
        )
        expect(filteredData).toMatchObject({ mySelection: 'less' })

        await userEvent.click(screen.getByText('More'))

        fireEvent.submit(document.querySelector('form'))
        expect(onSubmit).toHaveBeenLastCalledWith(
          { isVisible: true, mySelection: 'more', myString: 'foo' },
          expect.anything()
        )
        expect(filteredData).toMatchObject({
          mySelection: 'more',
          myString: 'foo',
        })

        await userEvent.click(screen.getByText('Less'))

        fireEvent.submit(document.querySelector('form'))
        expect(onSubmit).toHaveBeenLastCalledWith(
          { isVisible: true, mySelection: 'less', myString: 'foo' },
          expect.anything()
        )
        expect(filteredData).toMatchObject({ mySelection: 'less' })

        await userEvent.click(screen.getByText('Toggle'))

        fireEvent.submit(document.querySelector('form'))
        expect(onSubmit).toHaveBeenLastCalledWith(
          { isVisible: false, mySelection: 'less', myString: 'foo' },
          expect.anything()
        )
        expect(filteredData).toMatchObject({})
      })
    })
  })

  describe('async submit', () => {
    let log: import('vitest').MockInstance
    beforeEach(() => {
      log = spyOnEufemiaWarn()
    })
    afterEach(() => {
      log.mockRestore()
    })

    const UseContext = ({
      result,
    }: {
      result: RefObject<ContextState | null>
    }) => {
      result.current = useContext(DataContext.Context)
      return null
    }

    it('should emit onSubmitComplete with data state object and return value when submit is completed', async () => {
      const onSubmit = async () => {
        return { status: 'pending' } as const
      }
      const onSubmitComplete = vi.fn(async () => null)

      render(
        <DataContext.Provider
          onSubmit={onSubmit}
          onSubmitComplete={onSubmitComplete}
        >
          <Field.String path="/foo" value="Value" />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const inputElement = document.querySelector('input')
      const submitButton = document.querySelector('button')

      await userEvent.type(inputElement, ' changed')
      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(onSubmitComplete).toHaveBeenCalledTimes(1)
        expect(onSubmitComplete).toHaveBeenCalledWith(
          { foo: 'Value changed' },
          { status: 'pending' }
        )
      })
    })

    it('should keep form in pending state when onSubmitComplete returns status of pending', async () => {
      const onSubmit = async () => {
        return { info: 'Info message' } as const
      }
      const onSubmitComplete = vi.fn(async () => {
        return { status: 'pending' } as const
      })

      render(
        <DataContext.Provider
          onSubmit={onSubmit}
          onSubmitComplete={onSubmitComplete}
        >
          <Field.String path="/foo" />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const submitButton = document.querySelector('button')
      const indicator = submitButton.querySelector(
        '.dnb-forms-submit-indicator'
      )

      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(submitButton).toBeDisabled()
        expect(indicator).toHaveClass(
          'dnb-forms-submit-indicator--state-pending'
        )
      })

      await waitFor(() => {
        expect(submitButton).toBeDisabled()
        expect(onSubmitComplete).toHaveBeenCalledTimes(1)
        expect(onSubmitComplete).toHaveBeenCalledWith(
          { foo: undefined },
          { info: 'Info message' }
        )
      })

      await waitFor(() => {
        expect(submitButton).toBeDisabled()
        expect(indicator).toHaveClass(
          'dnb-forms-submit-indicator--state-pending'
        )
      })
    })

    it('should not emit onSubmitComplete when onSubmit returns an error', async () => {
      const onSubmitComplete = vi.fn()

      const { rerender } = render(
        <Form.Handler
          onSubmit={() => ({ error: new Error('Error message') })}
          onSubmitComplete={onSubmitComplete}
        >
          <Form.SubmitButton />
        </Form.Handler>
      )

      const submitButton = document.querySelector('button')

      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('Error message')
      })
      expect(onSubmitComplete).toHaveBeenCalledTimes(0)

      rerender(
        <Form.Handler
          onSubmit={async () => new Error('Async error message')}
          onSubmitComplete={onSubmitComplete}
        >
          <Form.SubmitButton />
        </Form.Handler>
      )

      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('Async error message')
      })
      expect(onSubmitComplete).toHaveBeenCalledTimes(0)
    })

    it('should abort async submit onSubmit using asyncSubmitTimeout', async () => {
      const onSubmit: OnSubmit = vi.fn().mockImplementation(async () => {
        await wait(30) // ensure we never finish onSubmit before the timeout
      })

      render(
        <DataContext.Provider
          onSubmit={onSubmit}
          minimumAsyncBehaviorTime={30000} // with a high wait time, we ensure the Error will abort it
          asyncSubmitTimeout={1}
        >
          <Form.SubmitButton />
        </DataContext.Provider>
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

      expect(onSubmit).toHaveBeenCalledTimes(1)
    })

    it('should clear abort state timeout on unmount', async () => {
      const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout')
      const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout')
      const onSubmit: OnSubmit = vi.fn().mockImplementation(async () => {
        throw new Error('Submit failed')
      })

      try {
        const { unmount } = render(
          <DataContext.Provider
            onSubmit={onSubmit}
            minimumAsyncBehaviorTime={9876}
          >
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        fireEvent.click(document.querySelector('button'))

        await waitFor(() => {
          expect(
            document.querySelector(
              '.dnb-forms-submit-indicator--state-abort'
            )
          ).toBeInTheDocument()
        })

        const abortResetTimer = setTimeoutSpy.mock.results.find(
          (_, index) => setTimeoutSpy.mock.calls[index][1] === 9876
        )?.value

        expect(abortResetTimer).toBeDefined()

        clearTimeoutSpy.mockClear()

        unmount()

        expect(clearTimeoutSpy).toHaveBeenCalledWith(abortResetTimer)
      } finally {
        setTimeoutSpy.mockRestore()
        clearTimeoutSpy.mockRestore()
      }
    })

    describe('should evaluate long onChangeValidator and onBlurValidator before continue with async onSubmit', () => {
      let eventsStart = []
      let eventsEnd = []

      const onSubmit = async () => {
        eventsStart.push('onSubmit')

        await wait(1)

        eventsEnd.push('onSubmit')
      }

      const onChangeForm: OnChange<{ myField: string }> = async () => {
        eventsStart.push('onChangeForm')

        await wait(2)

        eventsEnd.push('onChangeForm')
      }

      const onChangeField: OnChangeValue = async () => {
        eventsStart.push('onChangeField')

        await wait(3)

        eventsEnd.push('onChangeField')
      }

      const onChangeValidator = async () => {
        eventsStart.push('onChangeValidator')

        await wait(10)

        eventsEnd.push('onChangeValidator')
      }

      const onBlurValidator = async () => {
        eventsStart.push('onBlurValidator')

        await wait(20)

        eventsEnd.push('onBlurValidator')
      }

      it('during type', async () => {
        render(
          <DataContext.Provider
            onSubmit={onSubmit}
            onChange={onChangeForm}
          >
            <Field.String
              value="vali"
              path="/myField"
              onChangeValidator={onChangeValidator}
              onBlurValidator={onBlurValidator}
              onChange={onChangeField}
            />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const input = document.querySelector('input')

        eventsStart = []
        eventsEnd = []

        await userEvent.type(input, 'd')

        await waitFor(() => {
          expect(eventsStart).toEqual([
            'onChangeValidator',
            'onChangeForm',
            'onChangeField',
          ])
        })

        await waitFor(() => {
          expect(eventsEnd).toEqual([
            'onChangeValidator',
            'onChangeForm',
            'onChangeField',
          ])
        })
      })

      it('during submit', async () => {
        render(
          <DataContext.Provider
            onSubmit={onSubmit}
            onChange={onChangeForm}
          >
            <Field.String
              value="vali"
              path="/myField"
              onChangeValidator={onChangeValidator}
              onBlurValidator={onBlurValidator}
              onChange={onChangeField}
            />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const button = document.querySelector('button')

        eventsStart = []
        eventsEnd = []

        await userEvent.click(button)

        await waitFor(() => {
          expect(eventsStart).toEqual([
            'onChangeValidator',
            'onBlurValidator',
            'onSubmit',
          ])
          expect(eventsEnd).toEqual([
            'onChangeValidator',
            'onBlurValidator',
            'onSubmit',
          ])
        })
      })

      it(`should not rerun onBlurValidator during submit when runOnSubmit is 'never'`, async () => {
        const onSubmit = vi.fn()
        const onBlurValidator = vi.fn()

        render(
          <DataContext.Provider onSubmit={onSubmit}>
            <Field.String
              path="/myField"
              onBlurValidator={withValidatorOptions(onBlurValidator, {
                runOnSubmit: 'never',
              })}
            />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const input = document.querySelector('input')
        const button = document.querySelector('button')

        fireEvent.change(input, {
          target: { value: '123' },
        })
        fireEvent.blur(input)

        expect(onBlurValidator).toHaveBeenCalledTimes(1)

        await userEvent.click(button)

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })
        expect(onBlurValidator).toHaveBeenCalledTimes(1)
      })

      it(`should not rerun onChangeValidator during submit when runOnSubmit is 'never'`, async () => {
        const onSubmit = vi.fn()
        const onChangeValidator = vi.fn()

        render(
          <DataContext.Provider onSubmit={onSubmit}>
            <Field.String
              path="/myField"
              onChangeValidator={withValidatorOptions(onChangeValidator, {
                runOnSubmit: 'never',
              })}
            />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const input = document.querySelector('input')
        const button = document.querySelector('button')

        fireEvent.change(input, {
          target: { value: '123' },
        })

        await waitFor(() => {
          expect(onChangeValidator).toHaveBeenCalledTimes(1)
        })

        await userEvent.click(button)

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })
        expect(onChangeValidator).toHaveBeenCalledTimes(1)
      })

      it(`should still run remaining validators during submit when one runOnSubmit is 'never'`, async () => {
        const onSubmit = vi.fn()
        const onChangeValidator = vi.fn()
        const onBlurValidator = vi.fn()

        render(
          <DataContext.Provider onSubmit={onSubmit}>
            <Field.String
              value="valid"
              path="/myField"
              onChangeValidator={onChangeValidator}
              onBlurValidator={withValidatorOptions(onBlurValidator, {
                runOnSubmit: 'never',
              })}
            />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const button = document.querySelector('button')

        await userEvent.click(button)

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })
        expect(onChangeValidator).toHaveBeenCalledTimes(1)
        expect(onBlurValidator).toHaveBeenCalledTimes(0)
      })

      it(`should skip custom validators during submit when runOnSubmit is 'never'`, async () => {
        const onSubmit = vi.fn()
        const onChangeValidator = vi.fn()
        const onBlurValidator = vi.fn()

        render(
          <DataContext.Provider onSubmit={onSubmit}>
            <Field.String
              value="valid"
              path="/myField"
              onChangeValidator={withValidatorOptions(onChangeValidator, {
                runOnSubmit: 'never',
              })}
              onBlurValidator={withValidatorOptions(onBlurValidator, {
                runOnSubmit: 'never',
              })}
            />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const button = document.querySelector('button')

        await userEvent.click(button)

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })
        expect(onChangeValidator).toHaveBeenCalledTimes(0)
        expect(onBlurValidator).toHaveBeenCalledTimes(0)
      })

      it('should rerun onBlurValidator during submit only when changed', async () => {
        const onSubmit = vi.fn()
        const onBlurValidator = vi.fn()

        render(
          <DataContext.Provider onSubmit={onSubmit}>
            <Field.String
              path="/myField"
              onBlurValidator={withValidatorOptions(onBlurValidator, {
                runOnSubmit: 'when-changed',
              })}
            />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const input = document.querySelector('input')
        const button = document.querySelector('button')

        fireEvent.change(input, {
          target: { value: '123' },
        })
        fireEvent.blur(input)

        expect(onBlurValidator).toHaveBeenCalledTimes(1)

        await userEvent.click(button)

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })
        expect(onBlurValidator).toHaveBeenCalledTimes(1)

        fireEvent.change(input, {
          target: { value: '456' },
        })

        await userEvent.click(button)

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(2)
        })
        expect(onBlurValidator).toHaveBeenCalledTimes(2)
      })

      it('should rerun onChangeValidator during submit only when changed', async () => {
        const onSubmit = vi.fn()
        const onChangeValidator = vi.fn()

        render(
          <DataContext.Provider onSubmit={onSubmit}>
            <Field.String
              value="valid"
              path="/myField"
              onChangeValidator={withValidatorOptions(onChangeValidator, {
                runOnSubmit: 'when-changed',
              })}
            />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const input = document.querySelector('input')
        const button = document.querySelector('button')

        await userEvent.click(button)

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })
        expect(onChangeValidator).toHaveBeenCalledTimes(1)

        await userEvent.click(button)

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(2)
        })
        expect(onChangeValidator).toHaveBeenCalledTimes(1)

        fireEvent.change(input, {
          target: { value: 'changed' },
        })

        await waitFor(() => {
          expect(onChangeValidator).toHaveBeenCalledTimes(2)
        })

        await userEvent.click(button)

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(3)
        })
        expect(onChangeValidator).toHaveBeenCalledTimes(2)
      })
    })

    it('should evaluate sync validation, such as required, before continue with async validation', async () => {
      const onSubmit: OnSubmit = vi.fn(async () => {
        await wait(10)
        return { info: 'Info message' } as const
      })
      const onChangeValidator = vi.fn(async (value) => {
        await wait(10)
        if (value === 'onChangeValidator-error') {
          return new Error('onChangeValidator-error')
        }

        return undefined
      })
      const onBlurValidator = vi.fn(async (value) => {
        await wait(10)
        if (value === 'onBlurValidator-error') {
          return new Error('onBlurValidator-error')
        }

        return undefined
      })

      render(
        <DataContext.Provider onSubmit={onSubmit}>
          <Field.String
            path="/foo"
            onChangeValidator={onChangeValidator}
            onBlurValidator={onBlurValidator}
            required
          />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const submitButton = document.querySelector('button')
      const input = document.querySelector('input')
      const indicator = submitButton.querySelector(
        '.dnb-forms-submit-indicator'
      )

      await userEvent.click(submitButton)

      await waitFor(() => {
        expect(submitButton).not.toBeDisabled()
        expect(indicator).not.toHaveClass(
          'dnb-forms-submit-indicator--state-pending'
        )
        const status = document.querySelector(
          '.dnb-forms-field-block .dnb-form-status'
        )
        expect(status).toHaveTextContent(nb.Field.errorRequired)
      })

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(0)
        expect(onBlurValidator).toHaveBeenCalledTimes(0)
        expect(onChangeValidator).toHaveBeenCalledTimes(0)
      })

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(input, {
        target: { value: 'onChangeValidator-error' },
      })

      await waitFor(() => {
        expect(submitButton).not.toBeDisabled()
        expect(indicator).not.toHaveClass(
          'dnb-forms-submit-indicator--state-pending'
        )
        const status = document.querySelector(
          '.dnb-forms-field-block .dnb-form-status'
        )
        expect(status).toHaveTextContent('onChangeValidator-error')
      })

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(0)
        expect(onBlurValidator).toHaveBeenCalledTimes(0)
        expect(onChangeValidator).toHaveBeenCalledTimes(1)
      })

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(input, {
        target: { value: 'onBlurValidator-error' },
      })

      await waitFor(() => {
        expect(submitButton).not.toBeDisabled()
        expect(indicator).not.toHaveClass(
          'dnb-forms-submit-indicator--state-pending'
        )
        const status = document.querySelector(
          '.dnb-forms-field-block .dnb-form-status'
        )
        expect(status).toBeNull()
      })

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(0)
        expect(onBlurValidator).toHaveBeenCalledTimes(0)
        expect(onChangeValidator).toHaveBeenCalledTimes(2)
      })

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(input, {
        target: { value: '' },
      })

      fireEvent.blur(input)

      expect(input).toHaveValue('')

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(0)
        expect(onBlurValidator).toHaveBeenCalledTimes(1)
        expect(onChangeValidator).toHaveBeenCalledTimes(2)
      })

      await userEvent.click(submitButton)

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(0)
        expect(onBlurValidator).toHaveBeenCalledTimes(1)
        expect(onChangeValidator).toHaveBeenCalledTimes(2)
      })

      await waitFor(() => {
        const status = document.querySelector(
          '.dnb-forms-field-block .dnb-form-status'
        )
        expect(status).toHaveTextContent(nb.Field.errorRequired)
      })

      // Set the full value so async validation cannot interrupt typing.
      fireEvent.change(input, { target: { value: 'something' } })

      expect(input).toHaveValue('something')

      await waitFor(() => {
        expect(submitButton).not.toBeDisabled()
        expect(indicator).not.toHaveClass(
          'dnb-forms-submit-indicator--state-pending'
        )
        const status = document.querySelector(
          '.dnb-forms-field-block .dnb-form-status'
        )
        expect(status).toBeNull()
      })

      await userEvent.click(submitButton)

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onBlurValidator.mock.calls.length).toBeGreaterThanOrEqual(2)
        expect(onChangeValidator).toHaveBeenLastCalledWith(
          'something',
          expect.any(Object)
        )
      })
    })

    it('should set "formState" to "pending" when "onChangeValidator" is async', async () => {
      const result: RefObject<ContextState | null> = {
        current: null,
      }
      const onChangeValidator = async () => {
        return new Error('My error')
      }

      const { rerender } = render(
        <DataContext.Provider>
          <UseContext result={result} />
          <Field.String onChangeValidator={onChangeValidator} />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const submitButton = document.querySelector('button')

      expect(result.current.formState).toBeUndefined()

      fireEvent.click(submitButton)

      expect(result.current.formState).toBe('pending')

      await waitFor(() => {
        expect(result.current.formState).toBeUndefined()
      })

      const syncOnChangeValidator = () => {
        return new Error('My error')
      }

      rerender(
        <DataContext.Provider>
          <UseContext result={result} />
          <Field.String onChangeValidator={syncOnChangeValidator} />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      expect(result.current.formState).toBeUndefined()

      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(result.current.formState).toBeUndefined()
      })
    })

    it('should set "formState" to "pending" when "onBlurValidator" is async', async () => {
      const result: RefObject<ContextState | null> = {
        current: null,
      }
      const onBlurValidator = async () => {
        return new Error('My error')
      }

      const { rerender } = render(
        <DataContext.Provider>
          <UseContext result={result} />
          <Field.String onBlurValidator={onBlurValidator} />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const submitButton = document.querySelector('button')

      expect(result.current.formState).toBeUndefined()

      fireEvent.click(submitButton)

      expect(result.current.formState).toBe('pending')

      await waitFor(() => {
        expect(result.current.formState).toBeUndefined()
      })

      const syncValidator = () => {
        return new Error('My error')
      }

      rerender(
        <DataContext.Provider>
          <UseContext result={result} />
          <Field.String onBlurValidator={syncValidator} />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      expect(result.current.formState).toBeUndefined()

      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(result.current.formState).toBeUndefined()
      })
    })

    it('should set "formState" to "pending" when "onSubmit" is async', async () => {
      const result: RefObject<ContextState | null> = {
        current: null,
      }
      const onSubmit = async () => null

      render(
        <DataContext.Provider onSubmit={onSubmit}>
          <UseContext result={result} />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const submitButton = document.querySelector('button')

      expect(result.current.formState).toBeUndefined()

      fireEvent.click(submitButton)

      expect(result.current.formState).toBe('pending')

      await waitFor(() => {
        expect(result.current.formState).toBeUndefined()
      })
    })

    it('should force fields disabled while async onSubmit is pending', async () => {
      let resolveSubmit!: () => void
      const onSubmit = vi.fn(
        async () =>
          await new Promise<void>((resolve) => {
            resolveSubmit = resolve
          })
      )

      render(
        <DataContext.Provider onSubmit={onSubmit}>
          <Form.Section containerMode="edit">
            <Form.Section.EditContainer>
              <Field.String path="/name" disabled={false} />
            </Form.Section.EditContainer>

            <Form.Section.ViewContainer>
              content
            </Form.Section.ViewContainer>
          </Form.Section>
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const input = document.querySelector('input')
      fireEvent.click(document.querySelector('.dnb-forms-submit-button'))

      await waitFor(() => {
        expect(input).toBeDisabled()
      })
      await userEvent.type(input, 'Grace')
      expect(input).toHaveValue('')

      resolveSubmit()

      await waitFor(() => {
        expect(input).not.toBeDisabled()
      })
    })

    it('should show submit indicator during submit when "onSubmit" is used', async () => {
      const result: RefObject<ContextState | null> = {
        current: null,
      }
      const onSubmit = async () => null

      render(
        <DataContext.Provider onSubmit={onSubmit}>
          <UseContext result={result} />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const submitButton = document.querySelector('button')

      expect(result.current.formState).toBeUndefined()

      fireEvent.click(submitButton)

      expect(result.current.formState).toBe('pending')

      await waitFor(() => {
        expect(result.current.formState).toBeUndefined()
      })
    })

    it('the user should be able to set the form in pending mode while an async validation is on going', async () => {
      const onSubmit: OnSubmit = vi
        .fn()
        .mockImplementation(async () => null)

      const onChangeValidator = debounceAsync(async (value) => {
        await wait(400)
        if (value === 'invalid') {
          return Error('My error')
        }

        return undefined
      }, 10)

      render(
        <DataContext.Provider
          onSubmit={onSubmit}
          // Shorter than the async validation below, so the submit indicator
          // is aborted quickly, but long enough for the field to show its
          // pending state, because the timeout also limits how long a field
          // waits for its async validation
          asyncSubmitTimeout={300}
        >
          <Field.String
            label="Label"
            path="/foo"
            onChangeValidator={onChangeValidator}
            required
          />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const buttonElement = document.querySelector('button')
      const inputElement = document.querySelector('input')
      const pendingField = () =>
        document.querySelector(
          '.dnb-forms-field-block .dnb-forms-submit-indicator--state-pending'
        )

      // 1. start the async validation
      await userEvent.type(inputElement, 'invali')

      expect(document.querySelector('.dnb-form-status')).toBeNull()

      await waitFor(() => {
        expect(pendingField()).toBeTruthy()
      })

      await waitFor(() => {
        expect(document.querySelector('.dnb-form-status')).toBeNull()
      })

      await waitFor(() => {
        expect(buttonElement).not.toBeDisabled()
      })

      // 2. start the async submit
      fireEvent.click(buttonElement)

      await waitFor(() => {
        expect(buttonElement).toBeDisabled()
        expect(
          buttonElement.querySelector(
            '.dnb-forms-submit-indicator--state-pending'
          )
        ).toBeTruthy()
      })

      await waitFor(() => {
        expect(document.querySelector('.dnb-form-status')).toBeNull()
      })

      // The submit disables the fields, so wait for it to be aborted before
      // changing the value again
      await waitFor(() => {
        expect(inputElement).not.toBeDisabled()
      })

      await userEvent.type(inputElement, 'd')

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('My error')
      })

      await waitFor(() => {
        expect(buttonElement).not.toBeDisabled()
      })

      await userEvent.type(inputElement, '{Backspace>10}')
      await userEvent.click(buttonElement)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent(nb.Field.errorRequired)
      })

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(0)
      })

      await userEvent.type(inputElement, 'valid')

      await waitFor(() => {
        expect(document.querySelector('.dnb-form-status')).toBeNull()
      })

      await userEvent.click(buttonElement)

      await waitFor(() => {
        expect(document.querySelector('.dnb-form-status')).toBeNull()
      })
    })

    it('should emit onChange only when onChangeValidator is evaluated successfully', async () => {
      const onChangeContext = vi.fn().mockImplementation(async () => {
        await wait(10)
      })
      const onChangeField = vi.fn().mockImplementation(async () => {
        await wait(10)
      })

      const onChangeValidator = vi
        .fn()
        .mockImplementation(async (value) => {
          /**
           * It seems that this test on CI fails during way slower performance.
           * The higher timeout is to ensure the typed value will be handle by the async revalidation, even the value was valid when continue typing.
           *
           * The slower the performance, the higher the timeout needs to be.
           */
          await wait(60)
          if (value !== 'valid') {
            return Error(`value: ${value}`)
          }

          return undefined
        })

      render(
        <DataContext.Provider onChange={onChangeContext}>
          <Field.String
            label="Label"
            path="/foo"
            onChangeValidator={onChangeValidator}
            onChange={onChangeField}
            required
          />
        </DataContext.Provider>
      )

      const inputElement = document.querySelector('input')
      const pendingField = () =>
        document.querySelector(
          '.dnb-forms-field-block .dnb-forms-submit-indicator--state-pending'
        )

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(inputElement, {
        target: { value: '1' },
      })

      await waitFor(() => {
        expect(document.querySelector('.dnb-form-status')).toBeNull()
        expect(pendingField()).toBeTruthy()
      })

      await userEvent.type(inputElement, '{Backspace}')
      fireEvent.blur(inputElement)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent(nb.Field.errorRequired)
      })

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(inputElement, {
        target: { value: '2' },
      })

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('value: 2')
      })

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(inputElement, {
        target: { value: 'valid' },
      })

      await waitFor(() => {
        expect(document.querySelector('.dnb-form-status')).toBeNull()
      })

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(inputElement, {
        target: { value: '' },
      })

      expect(onChangeContext).toHaveBeenCalledTimes(0)
      expect(onChangeField).toHaveBeenCalledTimes(0)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent(nb.Field.errorRequired)
      })

      await userEvent.type(inputElement, 'valid')

      await waitFor(() => {
        expect(onChangeContext).toHaveBeenCalledTimes(1)
        expect(onChangeContext).toHaveBeenLastCalledWith(
          { foo: 'valid' },
          expect.anything()
        )
      })
      await waitFor(() => {
        expect(onChangeField).toHaveBeenCalled()
        expect(onChangeField).toHaveBeenLastCalledWith(
          'valid',
          expect.anything()
        )
      })
    })
  })

  describe('async change', () => {
    it('should not disable form elements on changes', async () => {
      const onChange: OnChange = async () => null

      render(
        <DataContext.Provider onChange={onChange}>
          <Field.String label="My label" path="/myField" />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const button = document.querySelector('button')
      const input = document.querySelector('input')

      await userEvent.click(button)
      await userEvent.type(input, '123')

      expect(button).not.toBeDisabled()
      expect(input).not.toBeDisabled()
    })

    it('should show indicator on label while pending', async () => {
      const onChange: OnChange = async () => {
        return null
      }

      render(
        <DataContext.Provider onChange={onChange}>
          <Field.String label="My label" path="/myField" />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const input = document.querySelector('input')
      const indicator = document.querySelector(
        '.dnb-forms-submit-indicator'
      )

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(input, {
        target: { value: '123' },
      })

      expect(indicator).toHaveClass(
        'dnb-forms-submit-indicator--state-pending'
      )

      await waitFor(() => {
        expect(indicator).toHaveClass(
          'dnb-forms-submit-indicator--state-complete'
        )
      })
    })

    it('should show success indicator on label when success returned', async () => {
      const onChange: OnChange = async () => {
        return { success: 'saved' } as const
      }

      render(
        <DataContext.Provider onChange={onChange}>
          <Field.String label="My label" path="/myField" />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const input = document.querySelector('input')
      const indicator = document.querySelector(
        '.dnb-forms-submit-indicator'
      )

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(input, {
        target: { value: '123' },
      })

      expect(indicator).toHaveClass(
        'dnb-forms-submit-indicator--state-pending'
      )

      await waitFor(() => {
        expect(indicator).toHaveClass(
          'dnb-forms-submit-indicator--state-success'
        )
      })
    })

    it('should fulfill first the form event before the field event', async () => {
      const events = []

      const onChangeForm: OnChange = async () => {
        events.push('onChangeForm')
      }
      const onChangeField: OnChangeValue = async () => {
        events.push('onChangeField')
      }

      render(
        <DataContext.Provider onChange={onChangeForm}>
          <Field.String
            label="My label"
            path="/myField"
            onChange={onChangeField}
          />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const input = document.querySelector('input')

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(input, {
        target: { value: '123' },
      })

      await waitFor(() => {
        expect(events).toEqual(['onChangeForm', 'onChangeField'])
      })
    })

    it('should show error on the field from the event return when complete', async () => {
      const onChangeForm: OnChange<{ myField: string }> = async ({
        myField,
      }) => {
        if (myField === 'onChangeForm-error') {
          return Error('onChangeForm-error')
        }

        return undefined
      }
      const onChangeField: OnChangeValue = async (value) => {
        if (value === 'onChangeField-error') {
          return Error('onChangeField-error')
        }

        return undefined
      }

      render(
        <DataContext.Provider onChange={onChangeForm}>
          <Field.String
            label="My label"
            path="/myField"
            onChange={onChangeField}
          />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const input = document.querySelector('input')

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(input, {
        target: { value: 'onChangeForm-error' },
      })

      await waitFor(() => {
        const status = document.querySelector(
          '.dnb-forms-field-block [role="alert"]'
        )
        expect(status).toHaveTextContent('onChangeForm-error')
      })

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(input, {
        target: { value: 'onChangeField-error' },
      })

      await waitFor(() => {
        const status = document.querySelector(
          '.dnb-forms-field-block [role="alert"]'
        )
        expect(status).toHaveTextContent('onChangeField-error')
      })
    })

    it('should show status message on the field from the event return when complete', async () => {
      const onChangeForm: OnChange<{ myField: string }> = async ({
        myField,
      }) => {
        if (myField === 'onChangeForm-info') {
          return { info: 'onChangeForm-info' }
        }

        return undefined
      }
      const onChangeField: OnChangeValue = async (value) => {
        if (value === 'onChangeField-warning') {
          return { warning: 'onChangeField-warning' }
        }

        return undefined
      }

      render(
        <DataContext.Provider onChange={onChangeForm}>
          <Field.String
            label="My label"
            path="/myField"
            onChange={onChangeField}
          />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const input = document.querySelector('input')

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(input, {
        target: { value: 'onChangeForm-info' },
      })

      await waitFor(() => {
        const status = document.querySelector(
          '.dnb-forms-field-block .dnb-form-status'
        )
        expect(status).toHaveTextContent('onChangeForm-info')
        expect(status).toHaveClass('dnb-form-status--information')
      })

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(input, {
        target: { value: 'onChangeField-warning' },
      })

      await waitFor(() => {
        const status = document.querySelector(
          '.dnb-forms-field-block .dnb-form-status'
        )
        expect(status).toHaveTextContent('onChangeField-warning')
        expect(status).toHaveClass('dnb-form-status--warning')
      })
    })

    it('should show all status messages on the field from the event return when complete', async () => {
      const onChangeForm: OnChange<{ myField: string }> = async ({
        myField,
      }) => {
        return {
          info: 'onChangeForm-info',
          error:
            myField === 'onChangeForm-error' &&
            Error('onChangeForm-error'),
        }
      }
      const onChangeField: OnChangeValue = async (value) => {
        return {
          warning: 'onChangeField-warning',
          error:
            value === 'onChangeField-error' &&
            Error('onChangeField-error'),
        }
      }

      render(
        <DataContext.Provider onChange={onChangeForm}>
          <Field.String
            label="My label"
            path="/myField"
            onChange={onChangeField}
          />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const input = document.querySelector('input')

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(input, {
        target: { value: 'onChangeForm-error' },
      })

      await waitFor(() => {
        const statusMessages = document
          .querySelector('.dnb-forms-field-block')
          .querySelectorAll('.dnb-form-status')
        expect(statusMessages).toHaveLength(2)
        expect(statusMessages[0]).toHaveTextContent('onChangeForm-error')
        expect(statusMessages[1]).toHaveTextContent('onChangeForm-info')
      })

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(input, {
        target: { value: 'onChangeField-error' },
      })

      await waitFor(() => {
        const statusMessages = document
          .querySelector('.dnb-forms-field-block')
          .querySelectorAll('.dnb-form-status')
        expect(statusMessages).toHaveLength(3)
        expect(statusMessages[0]).toHaveTextContent('onChangeField-error')
        expect(statusMessages[1]).toHaveTextContent(
          'onChangeField-warning'
        )
        expect(statusMessages[2]).toHaveTextContent('onChangeForm-info')
      })
    })

    it('should fulfill async onChangeValidator before the form and field event', async () => {
      const onChangeForm: OnChange<{ myField: string }> = async ({
        myField,
      }) => {
        return {
          info: 'onChangeForm-info',
          error:
            myField === 'onChangeForm-error' &&
            Error('onChangeForm-error'),
        }
      }
      const onChangeField: OnChangeValue = async (value) => {
        return {
          warning: 'onChangeField-warning',
          error:
            value === 'onChangeField-error' &&
            Error('onChangeField-error'),
        }
      }
      const onChangeValidator = debounceAsync(async (value) => {
        if (value === 'invalid') {
          return Error('My error')
        }

        return undefined
      })

      render(
        <DataContext.Provider onChange={onChangeForm}>
          <Field.String
            label="My label"
            path="/myField"
            onChange={onChangeField}
            onChangeValidator={onChangeValidator}
          />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const input = document.querySelector('input')

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(input, {
        target: { value: 'invalid' },
      })

      await waitFor(() => {
        const statusMessages = document
          .querySelector('.dnb-forms-field-block')
          .querySelectorAll('.dnb-form-status')
        expect(statusMessages).toHaveLength(1)
        expect(statusMessages[0]).toHaveTextContent('My error')
      })

      // Use fireEvent over userEvent, because of its sync nature
      fireEvent.change(input, {
        target: { value: 'valid' },
      })

      await waitFor(() => {
        const statusMessages = document
          .querySelector('.dnb-forms-field-block')
          .querySelectorAll('.dnb-form-status')
        expect(statusMessages).toHaveLength(2)
        expect(statusMessages[0]).toHaveTextContent(
          'onChangeField-warning'
        )
        expect(statusMessages[1]).toHaveTextContent('onChangeForm-info')
      })
    })

    it('should show indicator during all async operations', async () => {
      const events = []

      const onChangeValidator = debounceAsync(async () => {
        await wait(101)
        events.push('onChangeValidator')
      })
      const onChangeForm: OnChange = async () => {
        await wait(102)
        events.push('onChangeForm')
      }
      const onChangeField: OnChangeValue = async () => {
        await wait(103)
        events.push('onChangeField')
      }

      render(
        <DataContext.Provider onChange={onChangeForm}>
          <Field.String
            label="My label"
            path="/myField"
            onChange={onChangeField}
            onChangeValidator={onChangeValidator}
          />
        </DataContext.Provider>
      )

      const input = document.querySelector('input')
      const indicator = document.querySelector(
        '.dnb-forms-submit-indicator'
      )

      await userEvent.type(input, '123')

      await waitFor(() => {
        expect(events).toEqual(['onChangeValidator'])
        expect(indicator).toHaveClass(
          'dnb-forms-submit-indicator--state-pending'
        )
      })

      await waitFor(() => {
        expect(events).toEqual(['onChangeValidator', 'onChangeForm'])
        expect(indicator).toHaveClass(
          'dnb-forms-submit-indicator--state-pending'
        )
      })

      await waitFor(() => {
        expect(events).toEqual([
          'onChangeValidator',
          'onChangeForm',
          'onChangeField',
        ])
        expect(indicator).toHaveClass(
          'dnb-forms-submit-indicator--state-complete'
        )
      })
    })
  })

  it('should scroll on top when "scrollTopOnSubmit" is true', async () => {
    const onSubmit: OnSubmit = vi.fn()
    const scrollTo = vi.fn()

    vi.spyOn(window, 'scrollTo').mockImplementation(scrollTo)

    const { rerender } = render(
      <DataContext.Provider
        data={{ foo: 'original' }}
        onSubmit={onSubmit}
        scrollTopOnSubmit
      >
        <Field.String path="/foo" value="Value" />
        <Form.SubmitButton />
      </DataContext.Provider>
    )

    const inputElement = document.querySelector('input')
    const submitButton = document.querySelector('button')

    fireEvent.change(inputElement, {
      target: { value: 'New Value' },
    })
    fireEvent.click(submitButton)

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith(
      { foo: 'New Value' },
      expect.anything()
    )
    await waitFor(() => {
      expect(scrollTo).toHaveBeenCalledTimes(1)
    })

    rerender(
      <DataContext.Provider
        data={{ fooBar: 'changed' }}
        onSubmit={onSubmit}
        scrollTopOnSubmit
      >
        <Field.String path="/fooBar" value="Rerendered Value" />
        <Form.SubmitButton />
      </DataContext.Provider>
    )

    fireEvent.change(inputElement, {
      target: { value: 'Second Value' },
    })
    fireEvent.click(submitButton)

    expect(onSubmit).toHaveBeenCalledTimes(2)
    expect(onSubmit).toHaveBeenLastCalledWith(
      { fooBar: 'Second Value' },
      expect.anything()
    )
    await waitFor(() => {
      expect(scrollTo).toHaveBeenCalledTimes(2)
      expect(scrollTo).toHaveBeenLastCalledWith({
        behavior: 'smooth',
        top: 0,
      })
    })
  })

  describe('session storage', () => {
    it('should store data to session storage when sessionStorageId is provided, but only after changes', async () => {
      const setItem = vi.spyOn(
        Object.getPrototypeOf(window.sessionStorage),
        'setItem'
      )

      render(
        <DataContext.Provider
          defaultData={{ foo: 'original' }}
          sessionStorageId="test-data"
        >
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      await waitFor(() => {
        expect(setItem).not.toHaveBeenCalledWith(
          'test-data',
          JSON.stringify({
            foo: 'original123',
          })
        )
      })

      const inputElement = document.querySelector('input')
      await userEvent.type(inputElement, '123')

      await waitFor(() => {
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
      })

      setItem.mockRestore()
    })

    it('should set initial data to data from session storage when sessionStorageId is provided', () => {
      window.sessionStorage.setItem(
        'sourcedata',
        JSON.stringify({
          lorem: 'Ipsum',
        })
      )

      render(
        <DataContext.Provider sessionStorageId="sourcedata">
          <Field.String path="/lorem" />
        </DataContext.Provider>
      )

      expect(screen.getByDisplayValue('Ipsum')).toBeInTheDocument()
    })

    it('should hydrate server-rendered markup and restore session storage data afterwards', () => {
      const sessionStorageId = 'hydrate-session-data'
      const element = (
        <DataContext.Provider
          id="hydrate-session-data"
          defaultData={{ foo: 'default' }}
          sessionStorageId={sessionStorageId}
        >
          <Field.String path="/foo" />
          <Value.String path="/foo" />
        </DataContext.Provider>
      )

      // The server has no access to the session storage of the browser
      const html = renderToString(element)
      window.sessionStorage.setItem(
        sessionStorageId,
        JSON.stringify({ foo: 'restored' })
      )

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
      expect(container.querySelector('input')).toHaveValue('restored')
      expect(
        container.querySelector('.dnb-forms-value-block__content')
      ).toHaveTextContent('restored')
      expect(Form.getData('hydrate-session-data').data).toEqual({
        foo: 'restored',
      })

      act(() => root.unmount())
      container.remove()
      log.mockRestore()
      window.sessionStorage.removeItem(sessionStorageId)
    })

    describe('hydration of server-rendered markup with an id', () => {
      const renderOnServer = (element: ReactElement) => {
        const originalDocument = globalThis.document
        try {
          delete globalThis.document
          return renderToString(element)
        } finally {
          globalThis.document = originalDocument
        }
      }

      const hydrate = (element: ReactElement) => {
        const html = renderOnServer(element)

        const container = document.createElement('div')
        container.innerHTML = html
        document.body.appendChild(container)

        const recoverableErrors = []
        let root: ReturnType<typeof hydrateRoot>
        act(() => {
          root = hydrateRoot(container, element, {
            onRecoverableError: (error) => recoverableErrors.push(error),
          })
        })

        return {
          html,
          container,
          recoverableErrors,
          cleanup: () => {
            act(() => root.unmount())
            container.remove()
          },
        }
      }

      it('should hydrate data rendered inside Form.Handler', () => {
        const element = (
          <Form.Handler id="hydrate-scoped-data" data={{ foo: 'bar' }}>
            <Field.String path="/foo" />
            <Value.String path="/foo" />
          </Form.Handler>
        )

        const { html, container, recoverableErrors, cleanup } =
          hydrate(element)

        expect(html).toContain('>bar<')
        expect(recoverableErrors).toEqual([])
        expect(container.querySelector('input')).toHaveValue('bar')

        cleanup()
      })

      it('should hydrate data from Form.useData in a parent inside a Provider', () => {
        const MyForm = () => {
          const { data } = Form.useData('hydrate-parent-data', {
            foo: 'bar',
          })

          return (
            <Form.Handler id="hydrate-parent-data">
              <Value.String path="/foo" label={`label-${data.foo}`} />
            </Form.Handler>
          )
        }

        const element = (
          <SharedProvider>
            <MyForm />
          </SharedProvider>
        )

        const { html, recoverableErrors, cleanup } = hydrate(element)

        expect(html).toContain('label-bar')
        expect(html).toContain('>bar<')
        expect(recoverableErrors).toEqual([])

        cleanup()
      })
    })

    it('should not re-render after hydration when sessionStorageId is not given', () => {
      let renderCount = 0
      const RenderCounter = () => {
        useContext(DataContext.Context)
        renderCount++
        return null
      }

      const element = (
        <DataContext.Provider defaultData={{ foo: 'default' }}>
          <Field.String path="/foo" />
          <RenderCounter />
        </DataContext.Provider>
      )

      const html = renderToString(element)
      renderCount = 0

      const container = document.createElement('div')
      container.innerHTML = html
      document.body.appendChild(container)

      let root: ReturnType<typeof hydrateRoot>
      act(() => {
        root = hydrateRoot(container, element)
      })

      expect(renderCount).toBe(1)

      act(() => root.unmount())
      container.remove()
    })

    it('should throw when both data and sessionStorageId is provided', () => {
      const log = vi
        .spyOn(global.console, 'error')
        .mockImplementation(() => {})

      expect(() => {
        render(
          <DataContext.Provider
            data={{ foo: 'original' }}
            sessionStorageId="test-data"
          >
            <Field.String path="/foo" />
          </DataContext.Provider>
        )
      }).toThrow(
        'Use "defaultData" instead of "data" when using sessionStorageId'
      )

      log.mockRestore()
    })

    it('should clear corrupted session storage data and use defaultData', () => {
      const sessionStorageId = 'corrupted-data'
      const defaultData = { foo: 'default-value' }

      // Set corrupted JSON in session storage
      window.sessionStorage.setItem(sessionStorageId, '{invalid json')

      // Spy on removeItem to verify it's called
      const removeItemSpy = vi.spyOn(
        Object.getPrototypeOf(window.sessionStorage),
        'removeItem'
      )

      render(
        <DataContext.Provider
          defaultData={defaultData}
          sessionStorageId={sessionStorageId}
        >
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      // Should clear the corrupted data
      expect(removeItemSpy).toHaveBeenCalledWith(sessionStorageId)

      // Should use defaultData instead
      expect(document.querySelector('input')).toHaveValue('default-value')

      removeItemSpy.mockRestore()
    })

    it('should use defaultData when the browser blocks session storage', async () => {
      const sessionStorageGetter = vi
        .spyOn(window, 'sessionStorage', 'get')
        .mockImplementation(() => {
          throw new DOMException(
            'The operation is insecure.',
            'SecurityError'
          )
        })

      render(
        <DataContext.Provider
          defaultData={{ foo: 'default' }}
          sessionStorageId="blocked-session-storage"
        >
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      const input = document.querySelector('input')
      expect(input).toHaveValue('default')

      await userEvent.type(input, '1')
      await wait(10) // Let the debounced session storage write run

      expect(input).toHaveValue('default1')

      sessionStorageGetter.mockRestore()
    })

    it('should remove the stored data after a successful submit', async () => {
      const sessionStorageId = 'flush-on-submit'
      const onSubmit = vi.fn()

      render(
        <Form.Handler
          sessionStorageId={sessionStorageId}
          onSubmit={onSubmit}
        >
          <Field.String path="/foo" />
        </Form.Handler>
      )

      await userEvent.type(document.querySelector('input'), 'secret')
      await wait(10)

      expect(window.sessionStorage.getItem(sessionStorageId)).toBe(
        JSON.stringify({ foo: 'secret' })
      )

      // Submit while a debounced write is still pending
      fireEvent.change(document.querySelector('input'), {
        target: { value: 'secret2' },
      })
      fireEvent.submit(document.querySelector('form'))

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
      })
      await wait(10)

      expect(window.sessionStorage.getItem(sessionStorageId)).toBeNull()
    })

    it.each([
      ['returns', () => new Error('Failed')],
      [
        'throws',
        () => {
          throw new Error('Failed')
        },
      ],
    ])(
      'should keep the stored data when submit %s an error',
      async (_label, onSubmit) => {
        const sessionStorageId = 'keep-on-submit-error'

        render(
          <Form.Handler
            sessionStorageId={sessionStorageId}
            onSubmit={onSubmit}
          >
            <Field.String path="/foo" />
          </Form.Handler>
        )

        await userEvent.type(document.querySelector('input'), 'value')
        await waitFor(() => {
          expect(window.sessionStorage.getItem(sessionStorageId)).toBe(
            JSON.stringify({ foo: 'value' })
          )
        })

        fireEvent.submit(document.querySelector('form'))
        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status')
          ).toHaveTextContent('Failed')
        })

        expect(window.sessionStorage.getItem(sessionStorageId)).toBe(
          JSON.stringify({ foo: 'value' })
        )

        window.sessionStorage.removeItem(sessionStorageId)
      }
    )

    it('should keep the stored data when a Wizard goes to the next step', async () => {
      const sessionStorageId = 'keep-on-wizard-step'
      const onSubmit = vi.fn()

      render(
        <Form.Handler
          sessionStorageId={sessionStorageId}
          onSubmit={onSubmit}
        >
          <Wizard.Container>
            <Wizard.Step title="Step 1">
              <Field.String path="/foo" />
              <Wizard.Buttons />
            </Wizard.Step>
            <Wizard.Step title="Step 2">
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      await userEvent.type(document.querySelector('input'), 'value')
      await waitFor(() => {
        expect(window.sessionStorage.getItem(sessionStorageId)).toBe(
          JSON.stringify({ foo: 'value' })
        )
      })

      fireEvent.submit(document.querySelector('form'))
      await waitFor(() => {
        expect(document.querySelector('.dnb-forms-step')).toHaveAttribute(
          'aria-label',
          'Step 2'
        )
      })

      expect(onSubmit).not.toHaveBeenCalled()
      expect(window.sessionStorage.getItem(sessionStorageId)).toBe(
        JSON.stringify({ foo: 'value' })
      )

      window.sessionStorage.removeItem(sessionStorageId)
    })
  })

  describe('error handling', () => {
    it('should show and hide error messages as expected', async () => {
      render(
        <DataContext.Provider>
          <Field.String
            label="Field 1"
            path="/foo"
            errorMessages={{
              'Field.errorRequired': 'Required string',
            }}
            required
          />
          <Field.String
            label="Field 2"
            value="abc"
            minLength={5}
            errorMessages={{
              'StringField.errorMinLength': 'Min 5 chars',
            }}
          />
          <Field.Number
            label="Field 3"
            errorMessages={{
              'Field.errorRequired': 'Required number',
            }}
            required
          />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const submitButton = document.querySelector('button')
      const field2 = screen.queryByLabelText('Field 2')

      // Should not show any error messages before clicking submit when no fields has been touched
      expect(screen.queryAllByRole('alert').length).toEqual(0)

      expect(screen.queryByText('Required string')).not.toBeInTheDocument()
      expect(screen.queryByText('Min 5 chars')).not.toBeInTheDocument()
      expect(screen.queryByText('Required number')).not.toBeInTheDocument()

      fireEvent.click(submitButton)

      await waitFor(() => {
        // After clicking submit, all three fields should show errors
        expect(screen.queryAllByRole('alert').length).toEqual(3)

        expect(screen.getByText('Required string')).toBeInTheDocument()
        expect(screen.getByText('Min 5 chars')).toBeInTheDocument()
        expect(screen.getByText('Required number')).toBeInTheDocument()
      })

      // Writing in one field should remove that error, while keeping the others visible
      await act(async () => {
        await userEvent.type(field2, 'de')
      })

      expect(screen.queryAllByRole('alert').length).toEqual(2)

      expect(screen.getByText('Required string')).toBeInTheDocument()
      expect(screen.queryByText('Min 5 chars')).not.toBeInTheDocument()
      expect(screen.getByText('Required number')).toBeInTheDocument()
    })

    it('should show errors for fields with no path-prop after clicking submit', async () => {
      // Make sure it still sets internal showAllError states, even if there is no fields with path triggering it
      render(
        <DataContext.Provider>
          <Field.String required />
          <Form.SubmitButton />
        </DataContext.Provider>
      )

      const submitButton = document.querySelector('button')
      fireEvent.click(submitButton)

      expect(screen.queryByRole('alert')).toBeInTheDocument()
    })

    describe('error messages', () => {
      it('should display custom pattern error message from provider', () => {
        render(
          <DataContext.Provider
            errorMessages={{
              'Field.errorPattern': 'Pattern provider error',
            }}
          >
            <Field.String
              path="/myKey"
              validateInitially
              pattern="^correct$"
              value="wrong"
            />
          </DataContext.Provider>
        )

        expect(screen.getByRole('alert')).toHaveTextContent(
          'Pattern provider error'
        )
      })

      it('should display custom pattern error message from provider with json pointer', () => {
        render(
          <DataContext.Provider
            errorMessages={{
              'Field.errorPattern': 'Pattern provider error',
              '/myKey': {
                'Field.errorPattern': 'Pattern provider myKey error',
              },
            }}
          >
            <Field.String
              path="/myKey"
              validateInitially
              pattern="^correct$"
              value="wrong"
            />
          </DataContext.Provider>
        )

        expect(screen.getByRole('alert')).toHaveTextContent(
          'Pattern provider myKey error'
        )
      })

      it('should display custom pattern error message from field', () => {
        render(
          <DataContext.Provider
            errorMessages={{
              'Field.errorPattern': 'Pattern provider error',
              '/myKey': {
                'Field.errorPattern': 'Pattern provider myKey error',
              },
            }}
          >
            <Field.String
              path="/myKey"
              validateInitially
              pattern="^correct$"
              value="wrong"
              errorMessages={{
                'Field.errorPattern': 'Pattern field error',
              }}
            />
          </DataContext.Provider>
        )

        expect(screen.getByRole('alert')).toHaveTextContent(
          'Pattern field error'
        )
      })

      describe('GlobalStatus', () => {
        it('should interact with GlobalStatus', async () => {
          vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)

          render(
            <>
              <GlobalStatus />
              <DataContext.Provider>
                <Field.String path="/myField" required minLength={5} />
                <Form.SubmitButton />
              </DataContext.Provider>
            </>
          )

          const input = document.querySelector('input')
          const submitButton = document.querySelector('button')

          expect(document.querySelector('.dnb-form-status')).toBeNull()
          expect(
            document.querySelector('.dnb-global-status__title')
          ).toBeNull()

          // Invoke the error
          await userEvent.type(input, 'x{Backspace}')
          fireEvent.blur(input)

          expect(
            document.querySelector('.dnb-form-status')
          ).toHaveTextContent(nb.Field.errorRequired)
          expect(
            document.querySelector('.dnb-global-status__title')
          ).toBeNull()

          fireEvent.click(submitButton)

          expect(
            document.querySelector('.dnb-global-status__title')
          ).toBeNull()

          await waitFor(() => {
            expect(
              document.querySelector('.dnb-global-status__title')
            ).toHaveTextContent(nb.Field.errorSummaryTitle)
          })

          await userEvent.type(input, 'foo')
          fireEvent.blur(input)

          expect(
            document.querySelector('.dnb-form-status')
          ).toHaveTextContent(
            nb.StringField.errorMinLength.replace('{minLength}', '5')
          )

          // GlobalStatus should remain visible since there are still errors
          await waitFor(() => {
            expect(
              document.querySelector('.dnb-global-status__title')
            ).toHaveTextContent(nb.Field.errorSummaryTitle)
          })
        })

        it('should interact with GlobalStatus with unique "globalStatusId"', async () => {
          vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)

          render(
            <>
              <GlobalStatus id="my-status" />
              <DataContext.Provider globalStatusId="my-status">
                <Field.String path="/myField" required minLength={5} />
                <Form.SubmitButton />
              </DataContext.Provider>
            </>
          )

          const input = document.querySelector('input')
          const submitButton = document.querySelector('button')

          expect(document.querySelector('.dnb-form-status')).toBeNull()
          expect(
            document.querySelector('.dnb-global-status__title')
          ).toBeNull()

          // Invoke the error
          await userEvent.type(input, 'x{Backspace}')
          fireEvent.blur(input)

          expect(
            document.querySelector('.dnb-form-status')
          ).toHaveTextContent(nb.Field.errorRequired)
          expect(
            document.querySelector('.dnb-global-status__title')
          ).toBeNull()

          fireEvent.click(submitButton)

          expect(
            document.querySelector('.dnb-global-status__title')
          ).toBeNull()

          await waitFor(() => {
            expect(
              document.querySelector('.dnb-global-status__title')
            ).toHaveTextContent(nb.Field.errorSummaryTitle)
          })

          expect(
            document.querySelector('.dnb-global-status__message__content')
          ).toHaveTextContent(nb.Field.errorRequired + 'Gå til')

          await userEvent.type(input, 'foo')
          fireEvent.blur(input)

          expect(
            document.querySelector('.dnb-form-status')
          ).toHaveTextContent(
            nb.StringField.errorMinLength.replace('{minLength}', '5')
          )

          // GlobalStatus should remain visible since there are still errors
          await waitFor(() => {
            expect(
              document.querySelector('.dnb-global-status__title')
            ).toHaveTextContent(nb.Field.errorSummaryTitle)
          })
        })

        it('should keep GlobalStatus visible until all errors are resolved', async () => {
          vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)

          render(
            <>
              <GlobalStatus id="my-status" />
              <DataContext.Provider globalStatusId="my-status">
                <Field.String path="/myField" required />
                <Field.String path="/otherField" required />
                <Form.SubmitButton />
              </DataContext.Provider>
            </>
          )

          const [firstInput, secondInput] = Array.from(
            document.querySelectorAll('input')
          )
          const submitButton = document.querySelector('button')

          expect(
            document.querySelector('.dnb-global-status__title')
          ).toBeNull()

          fireEvent.click(submitButton)

          await waitFor(() => {
            expect(
              document.querySelector('.dnb-global-status__title')
            ).toHaveTextContent(nb.Field.errorSummaryTitle)
          })

          // Type in the first field - GlobalStatus should persist
          await userEvent.type(firstInput, 'foo')
          fireEvent.blur(firstInput)

          expect(
            document.querySelector('.dnb-global-status__title')
          ).toHaveTextContent(nb.Field.errorSummaryTitle)

          // Fix the second field as well - GlobalStatus should now close
          await userEvent.type(secondInput, 'bar')
          fireEvent.blur(secondInput)

          await waitFor(() => {
            const heightAnimation = document.querySelector(
              '.dnb-height-animation'
            )
            if (heightAnimation) {
              simulateAnimationEnd(heightAnimation)
            }

            expect(
              document.querySelector('.dnb-global-status__title')
            ).toBeNull()
          })
        })

        it('should override GlobalStatus title when providing one', async () => {
          vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
          const myTitle = 'Custom title for global status'
          render(
            <>
              <GlobalStatus id="my-status" title={myTitle} />
              <DataContext.Provider globalStatusId="my-status">
                <Field.String path="/myField" required minLength={5} />
                <Form.SubmitButton />
              </DataContext.Provider>
            </>
          )

          const input = document.querySelector('input')
          const submitButton = document.querySelector('button')

          // Invoke the error
          await userEvent.type(input, 'x{Backspace}')
          fireEvent.blur(input)

          fireEvent.click(submitButton)

          await waitFor(() => {
            expect(
              document.querySelector('.dnb-global-status__title')
            ).toHaveTextContent(myTitle)
          })
        })
      })
    })

    describe('schema validation', () => {
      it('should show provider schema type error with path', async () => {
        const log = vi.spyOn(console, 'error').mockImplementation(() => {})

        const schema: JSONSchema = {
          type: 'object',
          properties: {
            myField: {
              type: 'number',
            },
          },
        }

        render(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
            data={{
              myField: 'invalid',
            }}
          >
            <TestField path="/myField" />
          </DataContext.Provider>
        )

        expect(screen.queryByRole('alert')).toBeInTheDocument()
        expect(screen.queryByRole('alert')).toHaveTextContent(
          'The field at path="/myField" value (invalid) type must be number'
        )

        expect(log).toHaveBeenCalledWith(
          'The field at path="/myField" value (invalid) type must be number'
        )

        log.mockRestore()
      })

      it('should handle errors when initial data is not given', async () => {
        const schema: JSONSchema = {
          type: 'object',
          properties: {
            myKey: {
              type: 'string',
              pattern: '^correct$',
            },
          },
          required: ['myKey'],
        }

        const { rerender } = render(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
            data={undefined}
          >
            <TestField path="/myKey" />
          </DataContext.Provider>
        )
        expect(screen.queryByRole('alert')).toBeInTheDocument()
        expect(screen.queryByRole('alert')).toHaveTextContent(
          nb.Field.errorRequired
        )

        rerender(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
            data={{ myKey: 'correct' }}
          >
            <TestField path="/myKey" />
          </DataContext.Provider>
        )
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        rerender(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
            data={{}}
          >
            <TestField path="/myKey" />
          </DataContext.Provider>
        )
        expect(screen.queryByRole('alert')).toBeInTheDocument()
        expect(screen.queryByRole('alert')).toHaveTextContent(
          nb.Field.errorRequired
        )

        rerender(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
            data={{ myKey: 'wrong' }}
          >
            <TestField path="/myKey" />
          </DataContext.Provider>
        )
        expect(screen.queryByRole('alert')).toBeInTheDocument()
        expect(screen.queryByRole('alert')).toHaveTextContent(
          'Du må skrive inn en gyldig verdi.'
        )

        rerender(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
            data={{ myKey: 'correct' }}
          >
            <TestField path="/myKey" />
          </DataContext.Provider>
        )
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      it('should handle errors from inner components and outer provider interchangeably', () => {
        const schema: JSONSchema = {
          type: 'object',
          properties: {
            myKey: {
              type: 'string',
              pattern: '^(one|two|three)$',
            },
          },
        }
        const { rerender } = render(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
            data={{ myKey: 'one' }}
          >
            <TestField path="/myKey" />
          </DataContext.Provider>
        )
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        // Change value so field component and provider both have errors
        rerender(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
            data={{ myKey: 'fooooooooo' }}
          >
            <TestField path="/myKey" maxLength={5} />
          </DataContext.Provider>
        )
        expect(screen.queryByRole('alert')).toBeInTheDocument()

        // Change value so only provider has errors (ensuring removed field error does not remove provider error)
        rerender(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
            data={{ myKey: 'fooo' }}
          >
            <TestField path="/myKey" maxLength={5} />
          </DataContext.Provider>
        )
        expect(screen.queryByRole('alert')).toBeInTheDocument()

        // Change value so only field component has error
        rerender(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
            data={{ myKey: 'three' }}
          >
            <TestField path="/myKey" maxLength={1} />
          </DataContext.Provider>
        )
        expect(screen.queryByRole('alert')).toBeInTheDocument()

        // Change value back to one with no errors again
        rerender(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
            data={{ myKey: 'three' }}
          >
            <TestField path="/myKey" maxLength={5} />
          </DataContext.Provider>
        )
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      it('should show provided errorMessages based on outer schema validation with injected value', () => {
        const schema: JSONSchema = {
          type: 'object',
          properties: {
            val: {
              type: 'string',
              minLength: 7,
            },
          },
        }

        render(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
            data={{ val: 'abc' }}
          >
            <TestField
              path="/val"
              errorMessages={{
                'StringField.errorMinLength': 'Minimum {minLength} chars.',
              }}
            />
          </DataContext.Provider>
        )

        expect(screen.getByRole('alert')).toHaveTextContent(
          'Minimum 7 chars.'
        )
      })

      it('should show default errorMessages based on outer schema validation with injected value', () => {
        const schema: JSONSchema = {
          type: 'object',
          properties: {
            val: {
              type: 'string',
              minLength: 486,
            },
          },
        }

        render(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
            data={{ val: 'abc' }}
          >
            <TestField path="/val" />
          </DataContext.Provider>
        )

        expect(
          screen.getByText(
            nb.StringField.errorMinLength.replace('{minLength}', '486')
          )
        ).toBeInTheDocument()
      })

      it('should log an error when path changes and the field is required', () => {
        const log = vi.spyOn(console, 'error').mockImplementation(() => {})

        const schema: JSONSchema = {
          type: 'object',
          properties: {
            foo: { type: 'number', minimum: 3 },
          },
        }

        const { rerender } = render(
          <DataContext.Provider
            data={{ foo: 'original' }}
            schema={schema}
            ajvInstance={makeAjvInstance()}
          >
            <Field.Number path="/foo" />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const inputElement = document.querySelector('input')
        const submitButton = document.querySelector('button')

        fireEvent.change(inputElement, {
          target: { value: '1' },
        })
        fireEvent.click(submitButton)

        rerender(
          <DataContext.Provider
            data={{ foo: 'changed' }}
            schema={schema}
            ajvInstance={makeAjvInstance()}
          >
            <Field.Number path="/fooBar" required />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        fireEvent.click(submitButton)

        expect(log).toHaveBeenNthCalledWith(
          1,
          'The field at path="/foo" value (original) type must be number'
        )
        expect(log).toHaveBeenNthCalledWith(
          2,
          'The field at path="/foo" value (changed) type must be number'
        )
        expect(log).toHaveBeenNthCalledWith(
          3,
          'The field at path="/foo" value (changed) type must be number'
        )

        log.mockRestore()
      })
    })

    describe('disabled and readOnly', () => {
      it('should skip required validation on disabled fields', () => {
        const { rerender } = render(<TestField value="" required />)

        expect(screen.queryByRole('alert')).toBeInTheDocument()

        rerender(<TestField value="value" required disabled />)

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      it('should skip schema validation on disabled fields', () => {
        const schema: JSONSchema = {
          type: 'object',
          required: ['myField'],
        }

        const { rerender } = render(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
          >
            <TestField path="/myField" />
          </DataContext.Provider>
        )

        expect(screen.queryByRole('alert')).toBeInTheDocument()

        rerender(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
          >
            <TestField path="/myField" disabled />
          </DataContext.Provider>
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      it('should skip required validation on readOnly fields', () => {
        const { rerender } = render(<TestField value="" required />)

        expect(screen.queryByRole('alert')).toBeInTheDocument()

        rerender(<TestField value="value" required readOnly />)

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      it('should skip schema validation on readOnly fields', () => {
        const schema: JSONSchema = {
          type: 'object',
          required: ['myField'],
        }

        const { rerender } = render(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
          >
            <TestField path="/myField" />
          </DataContext.Provider>
        )

        expect(screen.queryByRole('alert')).toBeInTheDocument()

        rerender(
          <DataContext.Provider
            schema={schema}
            ajvInstance={makeAjvInstance()}
          >
            <TestField path="/myField" readOnly />
          </DataContext.Provider>
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
    })

    describe('onSubmit', () => {
      it('should not submit when error prop has been set', () => {
        const onSubmit = vi.fn()

        const { rerender } = render(
          <DataContext.Provider onSubmit={onSubmit}>
            <Field.Number
              path="/foo"
              error={new Error('Show this error')}
            />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        fireEvent.click(document.querySelector('button'))

        expect(onSubmit).toHaveBeenCalledTimes(0)
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()

        rerender(
          <DataContext.Provider onSubmit={onSubmit}>
            <Field.Number path="/foo" error={undefined} />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        fireEvent.click(document.querySelector('button'))

        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenLastCalledWith(
          { foo: undefined },
          expect.anything()
        )
      })

      it('should call "onSubmit" on submit', async () => {
        const onSubmit: OnSubmit = vi.fn()

        const { rerender } = render(
          <DataContext.Provider onSubmit={onSubmit}>
            <Field.String path="/foo" required minLength={3} />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const inputElement = document.querySelector('input')
        const submitButton = document.querySelector('button')

        fireEvent.change(inputElement, {
          target: { value: '1' },
        })
        fireEvent.click(submitButton)
        expect(onSubmit).toHaveBeenCalledTimes(0)

        fireEvent.change(inputElement, {
          target: { value: '12' },
        })
        fireEvent.click(submitButton)
        expect(onSubmit).toHaveBeenCalledTimes(0)

        fireEvent.change(inputElement, {
          target: { value: '123' },
        })
        fireEvent.click(submitButton)

        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenLastCalledWith(
          { foo: '123' },
          expect.anything()
        )

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })

        rerender(
          <DataContext.Provider
            data={{ fooBar: 'changed' }}
            onSubmit={onSubmit}
          >
            <Field.String path="/fooBar" required minLength={3} />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        fireEvent.change(inputElement, {
          target: { value: 'Second Value' },
        })
        fireEvent.click(submitButton)

        expect(onSubmit).toHaveBeenCalledTimes(2)
        expect(onSubmit).toHaveBeenLastCalledWith(
          { fooBar: 'Second Value' },
          expect.anything()
        )
      })
    })

    describe('onSubmitRequest', () => {
      it('should call "onSubmitRequest" on invalid submit', () => {
        const log = vi.spyOn(console, 'error').mockImplementation(() => {})

        const onSubmitRequest = vi.fn()

        const { rerender } = render(
          <DataContext.Provider
            data={{ foo: 'original' }}
            onSubmitRequest={onSubmitRequest}
          >
            <Field.Number path="/foo" minimum={3} />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const inputElement = document.querySelector('input')
        const submitButton = document.querySelector('button')

        fireEvent.change(inputElement, {
          target: { value: '1' },
        })
        fireEvent.click(submitButton)

        expect(onSubmitRequest).toHaveBeenCalledTimes(1)
        expect(onSubmitRequest).toHaveBeenCalledWith(expect.anything())

        rerender(
          <DataContext.Provider
            data={{ fooBar: 'changed' }}
            onSubmitRequest={onSubmitRequest}
          >
            <Field.Number path="/fooBar" required />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        fireEvent.click(submitButton)

        expect(onSubmitRequest).toHaveBeenCalledTimes(2)
        expect(onSubmitRequest).toHaveBeenLastCalledWith(expect.anything())

        log.mockRestore()
      })

      it('should get called on invalid submit, set by a schema', () => {
        const log = vi.spyOn(console, 'error').mockImplementation(() => {})

        const onSubmitRequest = vi.fn()

        const schema: JSONSchema = {
          type: 'object',
          properties: {
            foo: { type: 'number', minimum: 3 },
          },
        }

        const { rerender } = render(
          <DataContext.Provider
            data={{ foo: 'original' }}
            onSubmitRequest={onSubmitRequest}
            schema={schema}
            ajvInstance={makeAjvInstance()}
          >
            <Field.Number path="/foo" />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        const inputElement = document.querySelector('input')
        const submitButton = document.querySelector('button')

        fireEvent.change(inputElement, {
          target: { value: '1' },
        })
        fireEvent.click(submitButton)

        expect(onSubmitRequest).toHaveBeenCalledTimes(1)
        expect(onSubmitRequest).toHaveBeenCalledWith(expect.anything())

        rerender(
          <DataContext.Provider
            data={{ foo: 'changed' }}
            onSubmitRequest={onSubmitRequest}
            schema={schema}
            ajvInstance={makeAjvInstance()}
          >
            <Field.Number path="/fooBar" required />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        fireEvent.click(submitButton)

        expect(onSubmitRequest).toHaveBeenCalledTimes(2)
        expect(onSubmitRequest).toHaveBeenLastCalledWith(expect.anything())

        log.mockRestore()
      })

      it('should get called on invalid submit, set by an error prop', () => {
        const onSubmitRequest = vi.fn()

        const { rerender } = render(
          <DataContext.Provider onSubmitRequest={onSubmitRequest}>
            <Field.Number
              path="/foo"
              error={new Error('Show this error')}
            />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        fireEvent.click(document.querySelector('button'))

        expect(onSubmitRequest).toHaveBeenCalledTimes(1)
        expect(onSubmitRequest).toHaveBeenCalledWith(expect.anything())
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()

        rerender(
          <DataContext.Provider onSubmitRequest={onSubmitRequest}>
            <Field.Number path="/foo" error={undefined} />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        fireEvent.click(document.querySelector('button'))

        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
        expect(onSubmitRequest).toHaveBeenCalledTimes(1)
      })

      it('should return errors in first parameter', async () => {
        let receivedErrors = null

        const onSubmitRequest: OnSubmitRequest = vi.fn(({ getErrors }) => {
          receivedErrors = getErrors()
        })

        render(
          <DataContext.Provider onSubmitRequest={onSubmitRequest}>
            <Field.String
              label="Foo"
              path="/foo"
              required
              defaultValue="foo"
            />
            <Field.String label="Bar" path="/bar" required />
            <Form.SubmitButton />
          </DataContext.Provider>
        )

        await userEvent.click(document.querySelector('button'))

        expect(onSubmitRequest).toHaveBeenCalledTimes(1)
        expect(onSubmitRequest).toHaveBeenLastCalledWith(
          expect.objectContaining({
            getErrors: expect.any(Function),
          })
        )
        expect(receivedErrors).toEqual([
          {
            path: '/bar',
            value: undefined,
            displayValue: undefined,
            label: 'Bar',
            props: expect.objectContaining({
              label: 'Bar',
            }),
            data: {
              bar: undefined,
              foo: 'foo',
            },
            error: new Error(nb.Field.errorRequired),
          },
        ])

        await userEvent.type(
          document.querySelector('input'),
          '{Backspace>3}'
        )
        await userEvent.click(document.querySelector('button'))

        expect(onSubmitRequest).toHaveBeenCalledTimes(2)
        expect(onSubmitRequest).toHaveBeenLastCalledWith(
          expect.objectContaining({
            getErrors: expect.any(Function),
          })
        )
        expect(receivedErrors).toEqual([
          {
            path: '/bar',
            value: undefined,
            displayValue: undefined,
            label: 'Bar',
            props: expect.objectContaining({
              label: 'Bar',
            }),
            data: {
              bar: undefined,
            },
            error: new Error(nb.Field.errorRequired),
          },
          {
            path: '/foo',
            value: undefined,
            displayValue: undefined,
            label: 'Foo',
            props: expect.objectContaining({
              label: 'Foo',
            }),
            data: {
              foo: undefined,
            },
            error: new Error(nb.Field.errorRequired),
          },
        ])

        await userEvent.type(document.querySelector('input'), 'foo')
        await userEvent.click(document.querySelector('button'))

        expect(onSubmitRequest).toHaveBeenCalledTimes(3)
        expect(onSubmitRequest).toHaveBeenLastCalledWith(
          expect.objectContaining({
            getErrors: expect.any(Function),
          })
        )
        expect(receivedErrors).toEqual([
          {
            path: '/bar',
            value: undefined,
            displayValue: undefined,
            label: 'Bar',
            props: expect.objectContaining({
              label: 'Bar',
            }),
            data: {
              bar: undefined,
              foo: 'foo',
            },
            error: new Error(nb.Field.errorRequired),
          },
        ])
      })

      it('should call "onSubmitRequest" event listener', async () => {
        const handleSubmitRequest = vi.fn()
        const onSubmitRequest: OnSubmitRequest = vi.fn()

        render(
          <DataContext.Provider onSubmitRequest={onSubmitRequest}>
            <Field.String
              label="Foo"
              path="/foo"
              required
              defaultValue="foo"
            />
            <Field.String label="Bar" path="/bar" required />
            <Form.SubmitButton />

            <DataContext.Consumer>
              {(context) => {
                context.setFieldEventListener?.(
                  '/',
                  'onSubmitRequest',
                  handleSubmitRequest
                )

                return null
              }}
            </DataContext.Consumer>
          </DataContext.Provider>
        )

        await userEvent.click(document.querySelector('button'))

        expect(onSubmitRequest).toHaveBeenCalledTimes(1)
        expect(onSubmitRequest).toHaveBeenLastCalledWith(
          expect.objectContaining({
            getErrors: expect.any(Function),
          })
        )
        expect(handleSubmitRequest).toHaveBeenCalledTimes(1)
        expect(handleSubmitRequest).toHaveBeenLastCalledWith()

        await userEvent.type(
          document.querySelector('input'),
          '{Backspace>3}'
        )
        await userEvent.click(document.querySelector('button'))

        expect(onSubmitRequest).toHaveBeenCalledTimes(2)
        expect(onSubmitRequest).toHaveBeenLastCalledWith(
          expect.objectContaining({
            getErrors: expect.any(Function),
          })
        )
        expect(handleSubmitRequest).toHaveBeenCalledTimes(2)
        expect(handleSubmitRequest).toHaveBeenLastCalledWith()

        await userEvent.type(document.querySelector('input'), 'foo')
        await userEvent.click(document.querySelector('button'))

        expect(onSubmitRequest).toHaveBeenCalledTimes(3)
        expect(onSubmitRequest).toHaveBeenLastCalledWith(
          expect.objectContaining({
            getErrors: expect.any(Function),
          })
        )
        expect(handleSubmitRequest).toHaveBeenCalledTimes(3)
        expect(handleSubmitRequest).toHaveBeenLastCalledWith()
      })

      it('should show error message returned from onSubmitRequest', async () => {
        const onSubmitRequest: OnSubmitRequest = vi.fn(() => {
          return new Error('Submit request error')
        })

        render(
          <Form.Handler onSubmitRequest={onSubmitRequest}>
            <Field.String path="/foo" required />
            <Form.SubmitButton />
          </Form.Handler>
        )

        await userEvent.click(document.querySelector('button'))

        expect(onSubmitRequest).toHaveBeenCalledTimes(1)

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-forms-form__status-message')
          ).toHaveTextContent('Submit request error')
        })
      })

      it('should show info message returned from onSubmitRequest', async () => {
        const onSubmitRequest: OnSubmitRequest = vi.fn(() => {
          return { info: 'Please fix the errors above' }
        })

        render(
          <Form.Handler onSubmitRequest={onSubmitRequest}>
            <Field.String path="/foo" required />
            <Form.SubmitButton />
          </Form.Handler>
        )

        await userEvent.click(document.querySelector('button'))

        expect(onSubmitRequest).toHaveBeenCalledTimes(1)

        await waitFor(() => {
          expect(
            document.querySelector(
              '.dnb-forms-form__status-message.dnb-form-status--information'
            )
          ).toHaveTextContent('Please fix the errors above')
        })
      })

      it('should show error message returned from async onSubmitRequest', async () => {
        const onSubmitRequest: OnSubmitRequest = vi.fn(async () => {
          return { error: new Error('Async submit request error') }
        })

        render(
          <Form.Handler onSubmitRequest={onSubmitRequest}>
            <Field.String path="/foo" required />
            <Form.SubmitButton />
          </Form.Handler>
        )

        await userEvent.click(document.querySelector('button'))

        expect(onSubmitRequest).toHaveBeenCalledTimes(1)

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-forms-form__status-message')
          ).toHaveTextContent('Async submit request error')
        })
      })

      it('should show warning message returned from onSubmitRequest', async () => {
        const onSubmitRequest: OnSubmitRequest = vi.fn(() => {
          return { warning: 'Some fields need attention' }
        })

        render(
          <Form.Handler onSubmitRequest={onSubmitRequest}>
            <Field.String path="/foo" required />
            <Form.SubmitButton />
          </Form.Handler>
        )

        await userEvent.click(document.querySelector('button'))

        expect(onSubmitRequest).toHaveBeenCalledTimes(1)

        await waitFor(() => {
          expect(
            document.querySelector(
              '.dnb-forms-form__status-message.dnb-form-status--warning'
            )
          ).toHaveTextContent('Some fields need attention')
        })
      })

      it('should replace onSubmitRequest error with onSubmit error after fixing validation', async () => {
        const onSubmitRequest: OnSubmitRequest = vi.fn(() => {
          return { error: new Error('Validation errors exist') }
        })
        const onSubmit: OnSubmit = vi.fn(() => {
          return { error: new Error('Server error occurred') }
        })

        render(
          <Form.Handler
            onSubmitRequest={onSubmitRequest}
            onSubmit={onSubmit}
          >
            <Field.String path="/foo" required />
            <Form.SubmitButton />
          </Form.Handler>
        )

        const inputElement = document.querySelector('input')
        const submitButton = document.querySelector('button')

        // Submit with empty required field — triggers onSubmitRequest
        await userEvent.click(submitButton)

        expect(onSubmitRequest).toHaveBeenCalledTimes(1)
        expect(onSubmit).not.toHaveBeenCalled()

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-forms-form__status-message')
          ).toHaveTextContent('Validation errors exist')
        })

        // Fill in the required field
        await userEvent.type(inputElement, 'some value')

        // Submit again — now validation passes, triggers onSubmit
        await userEvent.click(submitButton)

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-forms-form__status-message')
          ).toHaveTextContent('Server error occurred')
        })
      })

      it('should clear warning from onSubmitRequest after successful submit', async () => {
        const onSubmitRequest: OnSubmitRequest = vi.fn(() => {
          return { warning: 'Some fields need attention' }
        })
        const onSubmit: OnSubmit = vi.fn()

        render(
          <Form.Handler
            onSubmitRequest={onSubmitRequest}
            onSubmit={onSubmit}
          >
            <Field.String path="/foo" required />
            <Form.SubmitButton />
          </Form.Handler>
        )

        const inputElement = document.querySelector('input')
        const submitButton = document.querySelector('button')

        // Submit with empty required field — triggers onSubmitRequest
        await userEvent.click(submitButton)

        expect(onSubmitRequest).toHaveBeenCalledTimes(1)
        expect(onSubmit).not.toHaveBeenCalled()

        await waitFor(() => {
          expect(
            document.querySelector(
              '.dnb-forms-form__status-message.dnb-form-status--warning'
            )
          ).toHaveTextContent('Some fields need attention')
        })

        // Fill in the required field
        await userEvent.type(inputElement, 'some value')

        // Submit again — now validation passes, triggers onSubmit
        await userEvent.click(submitButton)

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })

        // Warning from onSubmitRequest should be cleared
        await waitFor(() => {
          expect(
            document.querySelector('.dnb-forms-form__status-message')
          ).toBeNull()
        })
      })

      it('should clear info from onSubmitRequest after successful submit', async () => {
        const onSubmitRequest: OnSubmitRequest = vi.fn(() => {
          return { info: 'Please review the errors above' }
        })
        const onSubmit: OnSubmit = vi.fn()

        render(
          <Form.Handler
            onSubmitRequest={onSubmitRequest}
            onSubmit={onSubmit}
          >
            <Field.String path="/foo" required />
            <Form.SubmitButton />
          </Form.Handler>
        )

        const inputElement = document.querySelector('input')
        const submitButton = document.querySelector('button')

        // Submit with empty required field — triggers onSubmitRequest
        await userEvent.click(submitButton)

        expect(onSubmitRequest).toHaveBeenCalledTimes(1)
        expect(onSubmit).not.toHaveBeenCalled()

        await waitFor(() => {
          expect(
            document.querySelector(
              '.dnb-forms-form__status-message.dnb-form-status--information'
            )
          ).toHaveTextContent('Please review the errors above')
        })

        // Fill in the required field
        await userEvent.type(inputElement, 'some value')

        // Submit again — now validation passes, triggers onSubmit
        await userEvent.click(submitButton)

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })

        // Info from onSubmitRequest should be cleared
        await waitFor(() => {
          expect(
            document.querySelector('.dnb-forms-form__status-message')
          ).toBeNull()
        })
      })
    })

    it('should revalidate with provided schema based on changes in external data', () => {
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})

      const schema: JSONSchema = {
        type: 'object',
        properties: {
          myKey: {
            type: 'string',
          },
        },
      }
      const validData = {
        myKey: 'some-value',
      }
      const invalidData = {
        myKey: 123,
      }
      const { rerender } = render(
        <DataContext.Provider
          schema={schema}
          ajvInstance={makeAjvInstance()}
          data={validData}
        >
          <Field.String
            path="/myKey"
            validateInitially
            validateContinuously
          />
        </DataContext.Provider>
      )
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()

      rerender(
        <DataContext.Provider
          schema={schema}
          ajvInstance={makeAjvInstance()}
          data={invalidData}
        >
          <Field.String
            path="/myKey"
            validateInitially
            validateContinuously
          />
        </DataContext.Provider>
      )

      expect(screen.queryByRole('alert')).toBeInTheDocument()

      rerender(
        <DataContext.Provider
          schema={schema}
          ajvInstance={makeAjvInstance()}
          data={validData}
        >
          <Field.String
            path="/myKey"
            validateInitially
            validateContinuously
          />
        </DataContext.Provider>
      )

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()

      log.mockRestore()
    })

    it('should revalidate correctly based on changes in provided schema', () => {
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})

      const schema1: JSONSchema = {
        type: 'object',
        properties: {
          myKey: {
            type: 'number',
          },
        },
      }
      const schema2: JSONSchema = {
        type: 'object',
        properties: {
          myKey: {
            type: 'string',
          },
        },
      }
      const data = {
        myKey: 'some-value',
      }
      const { rerender } = render(
        <DataContext.Provider
          schema={schema1}
          ajvInstance={makeAjvInstance()}
          defaultData={data}
        >
          <Field.String
            path="/myKey"
            validateInitially
            validateContinuously
          />
        </DataContext.Provider>
      )
      expect(screen.queryByRole('alert')).toBeInTheDocument()
      expect(screen.queryByRole('alert')).toHaveTextContent(
        'The field at path="/myKey" value (some-value) type must be number'
      )

      rerender(
        <DataContext.Provider
          schema={schema2}
          ajvInstance={makeAjvInstance()}
          defaultData={data}
        >
          <Field.String
            path="/myKey"
            validateInitially
            validateContinuously
          />
        </DataContext.Provider>
      )

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()

      rerender(
        <DataContext.Provider
          schema={schema1}
          ajvInstance={makeAjvInstance()}
          defaultData={data}
        >
          <Field.String
            path="/myKey"
            validateInitially
            validateContinuously
          />
        </DataContext.Provider>
      )

      expect(screen.queryByRole('alert')).toBeInTheDocument()

      log.mockRestore()
    })

    it('should accept custom ajv instance', async () => {
      const ajv = makeAjvInstance(
        new Ajv({
          strict: true,
          allErrors: true,
        })
      )

      ajv.addKeyword({
        keyword: 'isEven',
        validate: (schema: JSONSchema, value: string) => {
          return parseFloat(value) % 2 === 0
        },
      })

      const schema = {
        type: 'object',
        properties: {
          myKey: {
            type: 'string',
            isEven: true,
          },
        },
      } as const

      expect(ajv.validate(schema, { myKey: '1' })).toBe(false)

      render(
        <DataContext.Provider schema={schema} ajvInstance={ajv}>
          <Field.String
            path="/myKey"
            value="1"
            validateInitially
            validateContinuously
          />
        </DataContext.Provider>
      )

      expect(screen.queryByRole('alert')).toBeInTheDocument()

      await userEvent.type(screen.getByRole('textbox'), '{Backspace}2')

      expect(screen.queryByRole('alert')).toBeNull()
    })

    it('should display error message given in schema', async () => {
      const fieldSchema = {
        type: 'string',
        pattern: '[a-z]{1,}',
        errorMessage: 'message in field schema',
      } as const

      const { rerender } = render(
        <DataContext.Provider ajvInstance={makeAjvInstance()}>
          <Field.String
            schema={fieldSchema}
            path="/myKey"
            value=""
            validateInitially
          />
        </DataContext.Provider>
      )

      expect(screen.queryByRole('alert')).toHaveTextContent(
        'message in field schema'
      )

      const providerSchema = {
        type: 'object',
        properties: {
          myKey: {
            type: 'string',
            pattern: '[a-z]{1,}',
            errorMessage: 'Message in provider schema',
          },
        },
      } as const

      rerender(
        <DataContext.Provider
          schema={providerSchema}
          ajvInstance={makeAjvInstance()}
        >
          <Field.String path="/myKey" value="" validateInitially />
        </DataContext.Provider>
      )

      expect(screen.queryByRole('alert')).toHaveTextContent(
        'Message in provider schema'
      )

      const providerSharedSchema = {
        type: 'object',
        properties: {
          myKey: {
            type: 'string',
            minLength: 2,
            maxLength: 3,
            errorMessage: {
              minLength: 'minLength Message in provider schema',
              maxLength: 'maxLength Message in provider schema',
            },
          },
        },
      } as const

      rerender(
        <DataContext.Provider
          schema={providerSharedSchema}
          ajvInstance={makeAjvInstance()}
        >
          <Field.String path="/myKey" value="" />
        </DataContext.Provider>
      )

      const input = document.querySelector('input')

      await userEvent.type(input, '1')
      fireEvent.blur(input)

      expect(screen.queryByRole('alert')).toHaveTextContent(
        'minLength Message in provider schema'
      )

      await userEvent.type(input, '1234')
      fireEvent.blur(input)

      expect(screen.queryByRole('alert')).toHaveTextContent(
        'maxLength Message in provider schema'
      )
    })

    it('should accept custom ajv instance with custom error messages', () => {
      const ajv = makeAjvInstance(
        new Ajv({
          strict: true,
          allErrors: true,
        })
      )

      ajv.addKeyword({
        keyword: 'notEmpty',
        validate: (schema: JSONSchema, value: string) => {
          return value.length > 0
        },
      })

      const schema = {
        type: 'string',
        notEmpty: true, // The value must be more than one character.
      } as const

      const { rerender } = render(
        <DataContext.Provider ajvInstance={ajv}>
          <Field.String
            schema={{ ...schema, errorMessage: 'Message in schema' }}
            path="/myKey"
            value=""
            validateInitially
          />
        </DataContext.Provider>
      )

      expect(screen.queryByRole('alert')).toHaveTextContent(
        'Message in schema'
      )

      rerender(
        <DataContext.Provider
          ajvInstance={ajv}
          errorMessages={{
            notEmpty: 'Message in provider',
          }}
        >
          <Field.String
            schema={{ ...schema, errorMessage: 'Message in schema' }}
            path="/myKey"
            value=""
            validateInitially
          />
        </DataContext.Provider>
      )

      expect(screen.queryByRole('alert')).toHaveTextContent(
        'Message in schema'
      )

      rerender(
        <DataContext.Provider
          ajvInstance={ajv}
          errorMessages={{
            notEmpty: 'Message in provider',
          }}
        >
          <Field.String
            schema={schema}
            path="/myKey"
            value=""
            validateInitially
          />
        </DataContext.Provider>
      )

      expect(screen.queryByRole('alert')).toHaveTextContent(
        'Message in provider'
      )

      rerender(
        <DataContext.Provider
          ajvInstance={ajv}
          errorMessages={{
            notEmpty: 'Message in provider',
            '/myKey': {
              notEmpty: 'Message in provider for just one field',
            },
          }}
        >
          <Field.String
            schema={schema}
            path="/myKey"
            value=""
            validateInitially
          />
        </DataContext.Provider>
      )

      expect(screen.queryByRole('alert')).toHaveTextContent(
        'Message in provider for just one field'
      )

      rerender(
        <DataContext.Provider
          ajvInstance={ajv}
          errorMessages={{
            notEmpty: 'Message in provider',
            '/myKey': {
              notEmpty: 'Message in provider for just one field',
            },
          }}
        >
          <Field.String
            schema={schema}
            path="/myKey"
            value=""
            validateInitially
            errorMessages={{ notEmpty: 'Message for just this field' }}
          />
        </DataContext.Provider>
      )

      expect(screen.queryByRole('alert')).toHaveTextContent(
        'Message for just this field'
      )
    })

    it('should support locale in errorMessages', () => {
      const errorRequired = 'Display me, instead of the default message'

      render(
        <Form.Handler
          locale="en-GB"
          errorMessages={{
            'en-GB': {
              'Field.errorRequired': errorRequired,
            },
          }}
        >
          <Field.String required validateInitially />
        </Form.Handler>
      )

      expect(screen.queryByRole('alert')).toHaveTextContent(errorRequired)
    })

    it('should support locale in errorMessages when locale is given by the shared Provider', () => {
      const errorRequired = 'Display me, instead of the default message'

      render(
        <SharedProvider locale="en-GB">
          <Form.Handler
            errorMessages={{
              'en-GB': {
                'Field.errorRequired': errorRequired,
              },
            }}
          >
            <Field.String required validateInitially />
          </Form.Handler>
        </SharedProvider>
      )

      expect(screen.queryByRole('alert')).toHaveTextContent(errorRequired)
    })

    it('should keep field validation when locale changes in SharedProvider', () => {
      const onSubmit = vi.fn()

      const { rerender } = render(
        <SharedProvider locale="nb-NO">
          <Form.Handler
            onSubmit={onSubmit}
            ajvInstance={makeAjvInstance()}
            data={{ myValue: 'a' }}
            schema={{
              type: 'object',
              properties: {
                myValue: {
                  type: 'string',
                  minLength: 2,
                },
              },
            }}
          >
            <Field.String path="/myValue" validateInitially />
          </Form.Handler>
        </SharedProvider>
      )

      fireEvent.submit(document.querySelector('form'))
      expect(onSubmit).toHaveBeenCalledTimes(0)

      rerender(
        <SharedProvider locale="en-GB">
          <Form.Handler
            onSubmit={onSubmit}
            ajvInstance={makeAjvInstance()}
            data={{ myValue: 'a' }}
            schema={{
              type: 'object',
              properties: {
                myValue: {
                  type: 'string',
                  minLength: 2,
                },
              },
            }}
          >
            <Field.String path="/myValue" validateInitially />
          </Form.Handler>
        </SharedProvider>
      )

      expect(
        document.querySelector('.dnb-form-status')
      ).toBeInTheDocument()

      fireEvent.submit(document.querySelector('form'))
      expect(onSubmit).toHaveBeenCalledTimes(0)
    })

    it('should use a random number as the value of "showAllErrors" when setShowAllErrors with true is called', async () => {
      let dataContext = null

      const MockComponent = () => {
        const { setShowAllErrors } = useContext(DataContext.Context)

        return (
          <>
            <Button
              id="show"
              onClick={() => {
                setShowAllErrors(true)
              }}
            />
            <Button
              id="hide"
              onClick={() => {
                setShowAllErrors(false)
              }}
            />

            <DataContext.Consumer>
              {(context) => {
                dataContext = context
                return null
              }}
            </DataContext.Consumer>
          </>
        )
      }

      render(
        <Form.Handler>
          <MockComponent />
        </Form.Handler>
      )

      expect(dataContext).toMatchObject({ showAllErrors: false })

      fireEvent.submit(document.querySelector('form'))
      expect(dataContext).toMatchObject({
        showAllErrors: false,
      })

      await userEvent.click(document.querySelector('button#show'))

      fireEvent.submit(document.querySelector('form'))
      expect(dataContext).toMatchObject({
        showAllErrors: expect.any(Number),
      })

      await userEvent.click(document.querySelector('button#hide'))

      fireEvent.submit(document.querySelector('form'))
      expect(dataContext).toMatchObject({
        showAllErrors: false,
      })

      await userEvent.click(document.querySelector('button#show'))

      fireEvent.submit(document.querySelector('form'))
      expect(dataContext).toMatchObject({
        showAllErrors: expect.any(Number),
      })
    })
  })

  it('should run filterData with correct data in onSubmit', () => {
    const id = 'disabled-fields'
    const filterDataHandler = vi.fn(({ props }) => {
      if (props.disabled === true) {
        return false
      }

      return undefined
    })
    let filteredData = undefined
    const onSubmit: OnSubmit = vi.fn((data, { filterData }) => {
      filteredData = filterData(filterDataHandler)
    })

    const { rerender } = render(
      <Form.Handler id={id} onSubmit={onSubmit}>
        <Field.String path="/myField" disabled={true} value="foo" />
      </Form.Handler>
    )

    const form = document.querySelector('form')
    fireEvent.submit(form)

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenLastCalledWith(
      { myField: 'foo' },
      expect.anything()
    )
    expect(filterDataHandler).toHaveBeenCalledTimes(1)
    expect(filterDataHandler).toHaveBeenLastCalledWith({
      path: '/myField',
      value: 'foo',
      displayValue: 'foo',
      label: undefined,
      data: {
        myField: 'foo',
      },
      props: expect.objectContaining({
        disabled: true,
      }),
    })
    expect(filteredData).toEqual({})

    rerender(
      <Form.Handler id={id} onSubmit={onSubmit}>
        <Field.String path="/myField" disabled={false} value="bar" />
      </Form.Handler>
    )

    fireEvent.submit(form)

    expect(onSubmit).toHaveBeenCalledTimes(2)
    expect(onSubmit).toHaveBeenLastCalledWith(
      { myField: 'bar' },
      expect.anything()
    )
    expect(filterDataHandler).toHaveBeenCalledTimes(2)
    expect(filterDataHandler).toHaveBeenLastCalledWith({
      path: '/myField',
      value: 'bar',
      displayValue: 'bar',
      label: undefined,
      data: {
        myField: 'bar',
      },
      props: expect.objectContaining({
        disabled: false,
      }),
    })
    expect(filteredData).toEqual({
      myField: 'bar',
    })
  })

  it('should only render once', () => {
    const countRendered = vi.fn()

    const NestedMock = () => {
      const dataContext = useContext(DataContext.Context)
      countRendered(dataContext.data)
      return <></>
    }

    render(
      <DataContext.Provider data={{ foo: 'bar' }}>
        <NestedMock />
      </DataContext.Provider>
    )

    expect(countRendered).toHaveBeenCalledTimes(1)
    expect(countRendered).toHaveBeenLastCalledWith({ foo: 'bar' })
  })

  it('should only render the field for the changed path', () => {
    const firstNameRender = vi.fn()
    const lastNameRender = vi.fn()

    render(
      <Form.Handler
        defaultData={{ firstName: 'John', lastName: 'Smith' }}
        onChange={vi.fn()}
        onPathChange={vi.fn()}
      >
        <Profiler id="firstName" onRender={firstNameRender}>
          <Field.String path="/firstName" label="First name" />
        </Profiler>
        <Profiler id="lastName" onRender={lastNameRender}>
          <Field.String path="/lastName" label="Last name" />
        </Profiler>
      </Form.Handler>
    )

    firstNameRender.mockClear()
    lastNameRender.mockClear()

    fireEvent.change(document.querySelector('input[name="firstName"]'), {
      target: { value: 'Jane' },
    })

    expect(document.querySelector('input[name="firstName"]')).toHaveValue(
      'Jane'
    )
    expect(firstNameRender).toHaveBeenCalled()
    expect(lastNameRender).not.toHaveBeenCalled()
  })

  it('should only render the field for the changed path on first write', () => {
    const firstNameRender = vi.fn()
    const lastNameRender = vi.fn()

    render(
      <Form.Handler onChange={vi.fn()} onPathChange={vi.fn()}>
        <Profiler id="firstName" onRender={firstNameRender}>
          <Field.String path="/firstName" label="First name" />
        </Profiler>
        <Profiler id="lastName" onRender={lastNameRender}>
          <Field.String path="/lastName" label="Last name" />
        </Profiler>
      </Form.Handler>
    )

    firstNameRender.mockClear()
    lastNameRender.mockClear()

    fireEvent.change(document.querySelector('input[name="firstName"]'), {
      target: { value: 'Jane' },
    })

    expect(document.querySelector('input[name="firstName"]')).toHaveValue(
      'Jane'
    )
    expect(firstNameRender).toHaveBeenCalled()
    expect(lastNameRender).not.toHaveBeenCalled()
  })

  it('should only render the field for the changed path while the schema errors stay the same', () => {
    let lastNameRenders = 0

    // Profiler does not report renders caused by a context change
    const LastNameField = (props: { path: string }) => {
      useFieldProps(props)
      lastNameRenders++
      return null
    }

    const schema: JSONSchema = {
      type: 'object',
      properties: {
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        email: { type: 'string' },
      },
      required: ['email'],
    }

    render(
      <Form.Handler
        schema={schema}
        ajvInstance={makeAjvInstance()}
        defaultData={{ firstName: 'John', lastName: 'Smith' }}
      >
        <Field.String path="/firstName" label="First name" />
        <LastNameField path="/lastName" />
        <Field.String path="/email" label="Email" />
      </Form.Handler>
    )

    const rendersBefore = lastNameRenders

    fireEvent.change(document.querySelector('input[name="firstName"]'), {
      target: { value: 'Jane' },
    })
    fireEvent.change(document.querySelector('input[name="firstName"]'), {
      target: { value: 'Janet' },
    })

    expect(document.querySelector('input[name="firstName"]')).toHaveValue(
      'Janet'
    )
    expect(lastNameRenders).toBe(rendersBefore)

    fireEvent.submit(document.querySelector('form'))

    expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
      nb.Field.errorRequired
    )

    const rendersAfterSubmit = lastNameRenders

    fireEvent.change(document.querySelector('input[name="firstName"]'), {
      target: { value: 'Jan' },
    })
    fireEvent.change(document.querySelector('input[name="firstName"]'), {
      target: { value: 'Ja' },
    })

    expect(lastNameRenders).toBe(rendersAfterSubmit)
  })

  it('should update a schema error when only its message values change', () => {
    const minimumByType = { short: 3, long: 5, longer: 7 }
    const schema = z
      .object({ type: z.string(), code: z.string() })
      .superRefine((data, ctx) => {
        const minimum = minimumByType[data.type]
        if (data.code.length < minimum) {
          ctx.addIssue({
            code: 'too_small',
            origin: 'string',
            minimum,
            inclusive: true,
            input: data.code,
            path: ['code'],
            message: `Too small: expected string to have >=${minimum} characters`,
          })
        }
      })

    render(
      <Form.Handler
        schema={schema}
        defaultData={{ type: 'short', code: 'ab' }}
      >
        <Field.String path="/type" label="Type" />
        <Field.String path="/code" label="Code" validateInitially />
      </Form.Handler>
    )

    const minLengthMessage = (minLength: number) =>
      nb.StringField.errorMinLength.replace(
        '{minLength}',
        String(minLength)
      )

    expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
      minLengthMessage(3)
    )

    fireEvent.change(document.querySelector('input[name="type"]'), {
      target: { value: 'long' },
    })

    expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
      minLengthMessage(5)
    )

    fireEvent.change(document.querySelector('input[name="type"]'), {
      target: { value: 'longer' },
    })

    expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
      minLengthMessage(7)
    )
  })

  describe('with useData', () => {
    it('should set Provider data', () => {
      const props = { foo: 'bar' }
      renderHook(() => Form.useData(identifier, props))

      render(
        <DataContext.Provider id={identifier}>
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      const inputElement = document.querySelector('input')
      expect(inputElement).toHaveValue('bar')
    })

    it('should contain data on first render, when nested', () => {
      const initialData = { foo: 'bar' }
      const nestedMockData = []

      const NestedMock = () => {
        const { data } = Form.useData(identifier)
        nestedMockData.push(data)
        return <Field.String path="/foo" />
      }

      render(
        <DataContext.Provider id={identifier} data={initialData}>
          <NestedMock />
        </DataContext.Provider>
      )

      expect(nestedMockData.length).toBeGreaterThanOrEqual(1)
      expect(nestedMockData.length).toBeLessThanOrEqual(2)
      expect(nestedMockData[0]).toEqual(initialData)
      expect(nestedMockData.at(-1)).toEqual(initialData)

      const inputElement = document.querySelector('input')
      expect(inputElement).toHaveValue('bar')
    })

    it('should contain data on first render, when nested and in side car', () => {
      const log = spyOnEufemiaWarn()

      const initialData = { foo: 'bar' }
      const sidecarMockData = []
      const nestedMockData = []

      const SidecarMock = () => {
        const { data } = Form.useData(identifier)
        sidecarMockData.push(data)
        return <Field.String path="/foo" />
      }

      const NestedMock = () => {
        const { data } = Form.useData(identifier)
        nestedMockData.push(data)
        return <Field.String path="/foo" />
      }

      render(
        <>
          <SidecarMock />
          <DataContext.Provider id={identifier} data={initialData}>
            <NestedMock />
          </DataContext.Provider>
        </>
      )

      expect(sidecarMockData).toHaveLength(2)
      expect(sidecarMockData).toEqual([undefined, initialData])

      expect(nestedMockData.length).toBeGreaterThanOrEqual(1)
      expect(nestedMockData.length).toBeLessThanOrEqual(2)
      expect(nestedMockData[0]).toEqual(initialData)
      expect(nestedMockData.at(-1)).toEqual(initialData)

      const [sidecar, nested] = Array.from(
        document.querySelectorAll('input')
      )
      expect(sidecar).toHaveValue('') // Because the field is outside of the context
      expect(nested).toHaveValue('bar')

      log.mockRestore()
    })

    it('should be able to update data from side car', async () => {
      const sidecarMockData = []
      const nestedMockData = []

      const SidecarMock = () => {
        const { data, update } = Form.useData(identifier)

        useEffect(() => {
          update('/fieldA', () => 'updated A')
          update('/fieldB', () => 'updated B')
        }, [update])

        sidecarMockData.push(data)
        return null
      }

      const NestedMock = () => {
        const { data } = Form.useData(identifier)
        nestedMockData.push(data)
        return <Field.String path="/fieldB" />
      }

      render(
        <>
          <SidecarMock />
          <DataContext.Provider id={identifier}>
            <Field.String path="/fieldA" />
            <NestedMock />
          </DataContext.Provider>
        </>
      )

      expect(sidecarMockData.length).toBeGreaterThanOrEqual(2)
      expect(sidecarMockData.length).toBeLessThanOrEqual(4)
      expect(sidecarMockData[0]).toBeUndefined()
      expect(sidecarMockData.at(-1)).toEqual({
        fieldA: 'updated A',
        fieldB: 'updated B',
      })

      expect(nestedMockData.length).toBeGreaterThanOrEqual(2)
      expect(nestedMockData.length).toBeLessThanOrEqual(4)
      expect(nestedMockData[0]).toBeUndefined()
      expect(nestedMockData.at(-1)).toEqual({
        fieldA: 'updated A',
        fieldB: 'updated B',
      })

      const [sidecar, nested] = Array.from(
        document.querySelectorAll('input')
      )

      expect(sidecar).toHaveValue('updated A')
      expect(nested).toHaveValue('updated B')
    })

    it('should support StrictMode', async () => {
      const log = spyOnEufemiaWarn()

      const initialData = { foo: 'bar' }
      const sidecarMockData = []
      const nestedMockData = []

      const SidecarMock = () => {
        const { data } = Form.useData(identifier)
        sidecarMockData.push(data)
        return <Field.String path="/foo" />
      }

      const NestedMock = () => {
        const { data } = Form.useData(identifier)
        nestedMockData.push(data)
        return <Field.String path="/foo" />
      }

      render(
        <>
          <SidecarMock />
          <DataContext.Provider id={identifier} data={initialData}>
            <NestedMock />
          </DataContext.Provider>
        </>,
        { wrapper: StrictMode }
      )

      expect(sidecarMockData.length).toBeGreaterThanOrEqual(2)
      expect(sidecarMockData.length).toBeLessThanOrEqual(4)
      expect(sidecarMockData[0]).toBeUndefined()
      expect(sidecarMockData[1]).toBeUndefined()
      // With useSyncExternalStore, SidecarMock receives the Provider's data
      // via React's torn-snapshot detection after Provider mounts and seeds the shared state.

      expect(nestedMockData.length).toBeGreaterThanOrEqual(2)
      expect(nestedMockData.length).toBeLessThanOrEqual(4)
      expect(nestedMockData[0]).toEqual(initialData)
      expect(nestedMockData.at(-1)).toEqual(initialData)

      const [sidecar, nested] = Array.from(
        document.querySelectorAll('input')
      )
      expect(sidecar).toHaveValue('') // Because the field is outside of the context
      expect(nested).toHaveValue('bar')

      log.mockRestore()
    })

    it('should set Provider data when sessionStorageId was given', () => {
      window.sessionStorage.setItem(
        'session-id',
        JSON.stringify({
          foo: 'bar',
        })
      )

      render(
        <DataContext.Provider
          id={identifier}
          sessionStorageId="session-id"
        >
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      const { result } = renderHook(() =>
        Form.useData(identifier, { other: 'value' })
      )

      const inputElement = document.querySelector('input')
      expect(inputElement).toHaveValue('bar')

      expect(result.current.data).toEqual({ foo: 'bar', other: 'value' })
      expect(window.sessionStorage.getItem('session-id')).toBe(
        '{"foo":"bar"}'
      )
    })

    it('should update Provider data on hook "set" call', () => {
      const { result } = renderHook(() =>
        Form.useData(identifier, { foo: 'bar' })
      )

      render(
        <DataContext.Provider id={identifier}>
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      const inputElement = document.querySelector('input')

      expect(inputElement).toHaveValue('bar')

      act(() => {
        result.current.set({ foo: 'bar-changed' })
      })

      expect(inputElement).toHaveValue('bar-changed')
    })

    it('should merge data when Provider has data', () => {
      renderHook(() => Form.useData(identifier, { foo: 'changed' }))

      render(
        <DataContext.Provider
          id={identifier}
          data={{ foo: 'has data', other: 'data' }}
        >
          <Field.String path="/foo" />
          <Field.String path="/other" />
        </DataContext.Provider>
      )

      const [foo, other] = Array.from(document.querySelectorAll('input'))

      expect(foo).toHaveValue('changed')
      expect(other).toHaveValue('data')
    })

    it('should use data only from the first hook render', () => {
      const { result } = renderHook(() =>
        Form.useData(identifier, { foo: 'first data set' })
      )

      render(
        <DataContext.Provider
          id={identifier}
          data={{ foo: 'has data', other: 'data' }}
        >
          <Field.String path="/foo" />
          <Field.String path="/other" />
        </DataContext.Provider>
      )

      renderHook(() => Form.useData(identifier, { foo: 'changed' }))

      const [first, second] = Array.from(
        document.querySelectorAll('input')
      )

      expect(first).toHaveValue('first data set')

      act(() => {
        result.current.set({ foo: 'changed' })
      })

      expect(first).toHaveValue('changed')
      expect(second).toHaveValue('data')
    })

    it('should initially set data when Provider has no data', () => {
      renderHook(() => Form.useData(identifier, { foo: 'bar' }))

      const { rerender } = render(
        <DataContext.Provider id={identifier}>
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      const inputElement = document.querySelector('input')

      expect(inputElement).toHaveValue('bar')

      rerender(
        <DataContext.Provider id={identifier} data={{ foo: 'changed' }}>
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      expect(inputElement).toHaveValue('changed')
    })

    it('should return "update" method that lets you update the data', () => {
      const { result } = renderHook(() =>
        Form.useData(identifier, { foo: 'bar' })
      )
      const { update } = result.current

      render(
        <DataContext.Provider id={identifier}>
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      const inputElement = document.querySelector('input')

      expect(inputElement).toHaveValue('bar')

      act(() => {
        update('/foo', (value) => {
          return 'foo ' + value
        })
      })

      expect(inputElement).toHaveValue('foo bar')
    })

    it('should return "set" method that lets you update the data', () => {
      const { result } = renderHook(() =>
        Form.useData(identifier, { foo: 'bar' })
      )
      const { set } = result.current

      render(
        <DataContext.Provider id={identifier}>
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      const inputElement = document.querySelector('input')

      expect(inputElement).toHaveValue('bar')

      act(() => {
        set({ foo: 'foo bar' })
      })

      expect(inputElement).toHaveValue('foo bar')
    })

    it('should initial data via the "set" method', () => {
      const { result } = renderHook(() => Form.useData(identifier))
      const { set } = result.current

      render(
        <DataContext.Provider id={identifier}>
          <Field.String path="/foo" />
        </DataContext.Provider>
      )

      const inputElement = document.querySelector('input')

      expect(inputElement).toHaveValue('')

      act(() => {
        set({ foo: 'bar' })
      })

      expect(inputElement).toHaveValue('bar')
    })

    it('should rerender provider and its contents', () => {
      const existingData = { count: 1 }

      let countRender = 0

      const MockComponent = () => {
        const { data, update } = Form.useData(identifier, existingData)

        const increment = useCallback(() => {
          update('/count', (count) => {
            return count + 1
          })
        }, [update])

        countRender++

        return (
          <DataContext.Provider id={identifier}>
            <Field.Number path="/count" />
            <Form.SubmitButton onClick={increment} text={data.count} />
          </DataContext.Provider>
        )
      }

      const { rerender } = render(<MockComponent />)

      const inputElement = document.querySelector('input')
      const buttonElement = document.querySelector('button')

      expect(inputElement).toHaveValue('1')
      expect(buttonElement).toHaveTextContent('1')
      expect(countRender).toBe(1)

      fireEvent.click(document.querySelector('.dnb-forms-submit-button'))

      expect(inputElement).toHaveValue('2')
      expect(buttonElement).toHaveTextContent('2')
      expect(countRender).toBe(2)

      rerender(<MockComponent />)

      fireEvent.click(document.querySelector('.dnb-forms-submit-button'))

      expect(inputElement).toHaveValue('3')
      expect(buttonElement).toHaveTextContent('3')
      expect(countRender).toBe(4)
    })

    it('should not get overwritten by a Provider rerender', () => {
      let countRender = 0

      const MockComponent = () => {
        const { data, set } = Form.useData<{ count: number }>(identifier, {
          count: 1,
        })

        const increment = useCallback(() => {
          set({ count: data?.count + 1 })
        }, [data.count, set])

        countRender++

        return (
          <DataContext.Provider id={identifier} data={{ count: 0 }}>
            <Field.Number path="/count" />
            <Form.SubmitButton onClick={increment} text={data?.count} />
          </DataContext.Provider>
        )
      }

      const { rerender } = render(<MockComponent />)

      const inputElement = document.querySelector('input')
      const buttonElement = document.querySelector('button')

      expect(inputElement).toHaveValue('1')
      expect(buttonElement).toHaveTextContent('1')
      expect(countRender).toBe(1)

      fireEvent.click(document.querySelector('.dnb-forms-submit-button'))

      expect(inputElement).toHaveValue('2')
      expect(buttonElement).toHaveTextContent('2')
      expect(countRender).toBe(2)

      rerender(<MockComponent />)

      fireEvent.click(document.querySelector('.dnb-forms-submit-button'))

      expect(inputElement).toHaveValue('3')
      expect(buttonElement).toHaveTextContent('3')
      expect(countRender).toBe(4)
    })

    it('should return data given in the context provider after a rerender', () => {
      let countRender = 0

      const MockComponent = () => {
        const { data, update } = Form.useData<{ count: number }>(
          identifier
        )

        const increment = useCallback(() => {
          update('/count', (count) => {
            return count + 1
          })
        }, [update])

        countRender++

        return (
          <DataContext.Provider id={identifier} data={{ count: 1 }}>
            <Field.Number path="/count" />
            <Form.SubmitButton onClick={increment} text={data?.count} />
          </DataContext.Provider>
        )
      }

      render(<MockComponent />)

      const inputElement = document.querySelector('input')
      const buttonElement = document.querySelector('button')

      expect(inputElement).toHaveValue('1')
      expect(buttonElement).toHaveTextContent('1')
      expect(countRender).toBe(2)

      fireEvent.click(document.querySelector('.dnb-forms-submit-button'))

      expect(inputElement).toHaveValue('2')
      expect(buttonElement).toHaveTextContent('2')
      expect(countRender).toBe(3)
    })

    it('should update data via useEffect when data is given in useData', () => {
      let countRender = 0

      const MockComponent = () => {
        const { data, update } = Form.useData(identifier, { count: 1 })

        useEffect(() => {
          update('/count', (count) => count + 1)
        }, [update])

        countRender++

        return (
          <DataContext.Provider id={identifier}>
            <Field.Number path="/count" label={data?.count} />
          </DataContext.Provider>
        )
      }

      render(<MockComponent />)

      const inputElement = document.querySelector('input')
      const labelElement = document.querySelector('label')

      expect(inputElement).toHaveValue('2')
      expect(labelElement).toHaveTextContent('2')
      expect(countRender).toBe(2)
    })

    it('should update data via useEffect when data is given in the context provider', async () => {
      let countRender = 0
      const initialData = { count: 1 }

      const MockComponent = () => {
        const { data, update } = Form.useData<{ count: number }>(
          identifier
        )

        useEffect(() => {
          update('/count', () => 123)
        }, [update])

        countRender++

        return (
          <DataContext.Provider id={identifier} data={initialData}>
            <Field.Number path="/count" label={data?.count} />
          </DataContext.Provider>
        )
      }

      render(<MockComponent />)

      const inputElement = document.querySelector('input')
      const labelElement = document.querySelector('label')

      expect(inputElement).toHaveValue('123')
      expect(labelElement).toHaveTextContent('123')
      expect(countRender).toBe(2)
    })

    it('should return unvalidated data in sync', async () => {
      const initialData = { count: 1 }

      const onDataChange = vi.fn()

      const onChange = vi.fn(async () => {
        await wait(10)
      })

      const onChangeValidator = vi.fn(async (value) => {
        await wait(10)
        if (value !== 123) {
          return new Error('Invalid')
        }

        return undefined
      })

      const MockComponent = () => {
        const { data } = Form.useData<{ count: number }>(identifier)

        onDataChange(data)

        return (
          <DataContext.Provider id={identifier} data={initialData}>
            <Field.Number
              path="/count"
              label={data?.count}
              onChange={onChange}
              onChangeValidator={onChangeValidator}
            />
            <output>{JSON.stringify(data)}</output>
          </DataContext.Provider>
        )
      }

      render(<MockComponent />)

      const input = document.querySelector('input')
      const output = document.querySelector('output')

      expect(output).toHaveTextContent('{"count":1}')

      fireEvent.change(input, {
        target: { value: '12' },
      })

      expect(output).toHaveTextContent('{"count":12}')

      // executed in sync and unvalidated
      expect(onDataChange).toHaveBeenCalledTimes(3)
      expect(onDataChange).toHaveBeenLastCalledWith({ count: 12 })

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(0)
        expect(onChangeValidator).toHaveBeenCalledTimes(1)
        expect(onChangeValidator).toHaveBeenLastCalledWith(
          12,
          expect.anything()
        )
      })

      fireEvent.change(input, {
        target: { value: '123' },
      })

      expect(output).toHaveTextContent('{"count":123}')

      expect(onChange).toHaveBeenCalledTimes(0)
      expect(onChange).toHaveBeenCalledTimes(0)
      expect(onChangeValidator).toHaveBeenCalledTimes(2)
      expect(onChangeValidator).toHaveBeenLastCalledWith(
        123,
        expect.anything()
      )

      // executed in sync and unvalidated
      expect(onDataChange).toHaveBeenCalledTimes(4)
      expect(onDataChange).toHaveBeenLastCalledWith({ count: 123 })

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(1)
        expect(onChange).toHaveBeenLastCalledWith(123, expect.anything())

        expect(onChangeValidator).toHaveBeenCalledTimes(2)
        expect(onChangeValidator).toHaveBeenLastCalledWith(
          123,
          expect.anything()
        )
      })
    })

    it('should make filterData available in the hook', () => {
      const id = 'disabled-fields-hook'
      const filterDataHandler = vi.fn(({ props }) => {
        if (props.disabled === true) {
          return false
        }

        return undefined
      })
      let filteredData = undefined
      const onSubmit: OnSubmit = vi.fn((data, { filterData }) => {
        filteredData = filterData(filterDataHandler)
      })

      const { result } = renderHook((props = { myField: 'foo' }) =>
        Form.useData(id, props)
      )

      const { rerender } = render(
        <Form.Handler id={id} onSubmit={onSubmit}>
          <Field.String path="/myField" disabled={true} />
        </Form.Handler>
      )

      const form = document.querySelector('form')
      fireEvent.submit(form)

      expect(result.current).toEqual({
        data: { myField: 'foo' },
        reduceToVisibleFields: expect.any(Function),
        filterData: expect.any(Function),
        getValue: expect.any(Function),
        update: expect.any(Function),
        remove: expect.any(Function),
        set: expect.any(Function),
      })
      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenLastCalledWith(
        { myField: 'foo' },
        expect.anything()
      )
      expect(filterDataHandler).toHaveBeenCalledTimes(1)
      expect(filterDataHandler).toHaveBeenLastCalledWith({
        path: '/myField',
        value: 'foo',
        displayValue: 'foo',
        label: undefined,
        data: {
          myField: 'foo',
        },
        props: expect.objectContaining({
          disabled: true,
        }),
      })
      expect(filteredData).toEqual({})

      act(() => {
        result.current.set({ myField: 'bar' })
      })

      rerender(
        <Form.Handler id={id} onSubmit={onSubmit}>
          <Field.String path="/myField" disabled={false} />
        </Form.Handler>
      )

      fireEvent.submit(form)

      expect(result.current).toEqual({
        data: { myField: 'bar' },
        reduceToVisibleFields: expect.any(Function),
        filterData: expect.any(Function),
        getValue: expect.any(Function),
        update: expect.any(Function),
        remove: expect.any(Function),
        set: expect.any(Function),
      })
      expect(onSubmit).toHaveBeenCalledTimes(2)
      expect(onSubmit).toHaveBeenLastCalledWith(
        { myField: 'bar' },
        expect.anything()
      )
      expect(filterDataHandler).toHaveBeenCalledTimes(2)
      expect(filterDataHandler).toHaveBeenLastCalledWith({
        path: '/myField',
        value: 'bar',
        displayValue: 'bar',
        label: undefined,
        data: {
          myField: 'bar',
        },
        props: expect.objectContaining({
          disabled: false,
        }),
      })
      expect(filteredData).toEqual({
        myField: 'bar',
      })

      rerender(
        <Form.Handler id={id} onSubmit={onSubmit}>
          <Field.String path="/myField" disabled={true} />
        </Form.Handler>
      )

      expect(result.current.data).toEqual({
        myField: 'bar',
      })
      expect(result.current.filterData(filterDataHandler)).toEqual({})
      expect(filterDataHandler).toHaveBeenCalledTimes(3)
      expect(filterDataHandler).toHaveBeenLastCalledWith({
        path: '/myField',
        value: 'bar',
        displayValue: 'bar',
        label: undefined,
        data: {
          myField: 'bar',
        },
        props: expect.objectContaining({
          disabled: true,
        }),
      })
      expect(filteredData).toEqual({ myField: 'bar' })
    })

    describe('context support without id', () => {
      const MockComponent = ({
        setData = null,
        updatePath = null,
        updateValue = null,
      } = {}) => {
        const { data, set, update } = Form.useData()

        useEffect(() => {
          if (setData) {
            set(setData)
          }
        }, [setData, set])

        useEffect(() => {
          if (updateValue) {
            update(updatePath, () => updateValue)
          }
        }, [updateValue, set, update, updatePath])

        return <output>{JSON.stringify(data)}</output>
      }

      it('should return data from context', () => {
        render(
          <DataContext.Provider data={{ foo: 'bar' }}>
            <MockComponent />
          </DataContext.Provider>
        )

        const output = document.querySelector('output')
        expect(output).toHaveTextContent('{"foo":"bar"}')
      })

      it('should set data to context', () => {
        const data = { foo: 'bar' }
        const { rerender } = render(
          <DataContext.Provider data={data}>
            <MockComponent />
          </DataContext.Provider>
        )

        const output = document.querySelector('output')
        expect(output).toHaveTextContent('{"foo":"bar"}')

        rerender(
          <DataContext.Provider data={data}>
            <MockComponent
              setData={{
                foo: 'changed',
              }}
            />
          </DataContext.Provider>
        )

        expect(output).toHaveTextContent('{"foo":"changed"}')
      })

      it('should update data to context', () => {
        const data = { foo: 'bar' }
        const { rerender } = render(
          <DataContext.Provider data={data}>
            <MockComponent />
          </DataContext.Provider>
        )

        const output = document.querySelector('output')
        expect(output).toHaveTextContent('{"foo":"bar"}')

        rerender(
          <DataContext.Provider data={data}>
            <MockComponent updatePath="/foo" updateValue="changed" />
          </DataContext.Provider>
        )

        expect(output).toHaveTextContent('{"foo":"changed"}')
      })

      it('should provide filterData handler', () => {
        const filterDataHandler = vi.fn(({ props }) => {
          if (props.disabled === true) {
            return false
          }

          return undefined
        })

        const MockComponent = () => {
          const { filterData } = Form.useData()

          const data = filterData(filterDataHandler)

          return <output>{JSON.stringify(data)}</output>
        }

        render(
          <Form.Handler>
            <Field.String path="/foo" value="foo" disabled />
            <Field.String path="/bar" value="baz" />
            <MockComponent />
          </Form.Handler>
        )

        const output = document.querySelector('output')
        expect(output).toHaveTextContent('{"bar":"baz"}')
      })

      it('should update field value when data prop changes with id', () => {
        const { rerender } = render(
          <DataContext.Provider id={identifier} data={{ foo: 'original' }}>
            <Field.String path="/foo" />
          </DataContext.Provider>
        )

        const input = document.querySelector('input')

        expect(input).toHaveValue('original')

        rerender(
          <DataContext.Provider id={identifier} data={{ foo: 'changed' }}>
            <Field.String path="/foo" />
          </DataContext.Provider>
        )

        expect(input).toHaveValue('changed')
      })

      it('should preserve updated data prop after unmount and remount with id', () => {
        const { rerender, unmount } = render(
          <DataContext.Provider id={identifier} data={{ foo: 'original' }}>
            <Field.String path="/foo" />
          </DataContext.Provider>
        )

        const input = document.querySelector('input')
        expect(input).toHaveValue('original')

        // Update data prop
        rerender(
          <DataContext.Provider id={identifier} data={{ foo: 'updated' }}>
            <Field.String path="/foo" />
          </DataContext.Provider>
        )

        expect(input).toHaveValue('updated')

        // Unmount
        unmount()

        // Remount with the same updated data
        render(
          <DataContext.Provider id={identifier} data={{ foo: 'updated' }}>
            <Field.String path="/foo" />
          </DataContext.Provider>
        )

        const remountedInput = document.querySelector('input')
        expect(remountedInput).toHaveValue('updated')
      })

      it('should sync shared state when data prop changes with id', () => {
        const MockConsumer = () => {
          const { data } = Form.useData(identifier)
          return <span data-testid="consumer">{JSON.stringify(data)}</span>
        }

        // First render the Provider so the shared state is set up
        const { rerender } = render(
          <DataContext.Provider id={identifier} data={{ foo: 'original' }}>
            <Field.String path="/foo" />
            <MockConsumer />
          </DataContext.Provider>
        )

        const input = document.querySelector('input')
        const span = document.querySelector('[data-testid="consumer"]')

        expect(input).toHaveValue('original')
        expect(span).toHaveTextContent('{"foo":"original"}')

        rerender(
          <DataContext.Provider id={identifier} data={{ foo: 'changed' }}>
            <Field.String path="/foo" />
            <MockConsumer />
          </DataContext.Provider>
        )

        expect(input).toHaveValue('changed')
        expect(span).toHaveTextContent('{"foo":"changed"}')
      })

      it('should not carry over removed keys when data prop loses a key with id', () => {
        const MockConsumer = () => {
          const { data } = Form.useData(identifier)
          return <span data-testid="consumer">{JSON.stringify(data)}</span>
        }

        const { rerender } = render(
          <DataContext.Provider
            id={identifier}
            data={{ foo: 'original', bar: 'world' }}
          >
            <Field.String path="/foo" />
            <MockConsumer />
          </DataContext.Provider>
        )

        const span = document.querySelector('[data-testid="consumer"]')
        expect(span).toHaveTextContent('{"foo":"original","bar":"world"}')

        rerender(
          <DataContext.Provider id={identifier} data={{ foo: 'updated' }}>
            <Field.String path="/foo" />
            <MockConsumer />
          </DataContext.Provider>
        )

        // The removed key "bar" must not linger in shared state
        expect(span).toHaveTextContent('{"foo":"updated"}')
      })
    })
  })

  describe('required={false}', () => {
    it('should add optional label', () => {
      const { rerender } = render(
        <DataContext.Provider required>
          <Field.String label="Foo" />
          <Field.String label="Bar" required={false} />
          <Field.String label="Baz" />
        </DataContext.Provider>
      )

      const [first, second, third] = Array.from(
        document.querySelectorAll('label')
      )

      expect(first).toHaveTextContent('Foo')
      expect(second).toHaveTextContent(
        `Bar ${nb.Field.optionalLabelSuffix}`
      )
      expect(third).toHaveTextContent('Baz')

      rerender(
        <DataContext.Provider required>
          <Field.String label="Foo" required={false} />
          <Field.String label="Bar" />
          <Field.String label="Baz" required={false} />
        </DataContext.Provider>
      )

      expect(first).toHaveTextContent(
        `Foo ${nb.Field.optionalLabelSuffix}`
      )
      expect(second).toHaveTextContent('Bar')
      expect(third).toHaveTextContent(
        `Baz ${nb.Field.optionalLabelSuffix}`
      )
    })

    it('should prioritize labelSuffix over optionalLabel', () => {
      render(
        <DataContext.Provider required>
          <Field.Email
            label="e-post"
            required={false}
            labelSuffix="(suffix)"
          />
        </DataContext.Provider>
      )

      const labelElement = document.querySelector('label')
      expect(labelElement.textContent).toBe('e-post (suffix)')
    })

    it('should hide labelSuffix with empty string', () => {
      render(
        <DataContext.Provider required>
          <Field.Email label="e-post" required={false} labelSuffix="" />
        </DataContext.Provider>
      )

      const labelElement = document.querySelector('label')
      expect(labelElement.textContent).toBe('e-post')
    })

    it('should support translations', () => {
      render(
        <DataContext.Provider
          required
          translations={{
            'nb-NO': {
              Field: {
                optionalLabelSuffix: '(recommended)',
              },
            },
          }}
        >
          <Field.String label="Foo" />
          <Field.String label="Bar" required={false} />
          <Field.String label="Baz" />
        </DataContext.Provider>
      )

      const [first, second, third] = Array.from(
        document.querySelectorAll('label')
      )

      expect(first).toHaveTextContent('Foo')
      expect(second).toHaveTextContent('Bar (recommended)')
      expect(third).toHaveTextContent('Baz')
    })

    it('should override GlobalStatus title when providing errorSummaryTitle translation', async () => {
      vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
      const myTranslation = 'Custom translation for global status'
      render(
        <>
          <GlobalStatus id="my-status" />
          <DataContext.Provider
            globalStatusId="my-status"
            translations={{
              'nb-NO': {
                Field: {
                  errorSummaryTitle: myTranslation,
                },
              },
            }}
          >
            <Field.String path="/myField" required minLength={5} />
            <Form.SubmitButton />
          </DataContext.Provider>
        </>
      )

      const input = document.querySelector('input')
      const submitButton = document.querySelector('button')

      // Invoke the error
      await userEvent.type(input, 'x{Backspace}')
      fireEvent.blur(input)

      fireEvent.click(submitButton)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-global-status__title')
        ).toHaveTextContent(myTranslation)
      })
    })
  })

  describe('disabled', () => {
    it('should disable all fields', () => {
      render(
        <DataContext.Provider disabled>
          <Field.String path="/foo" />
          <Field.Number path="/bar" />
        </DataContext.Provider>
      )

      const [first, second] = Array.from(
        document.querySelectorAll('input')
      )
      expect(first).toBeDisabled()
      expect(second).toBeDisabled()
    })
  })

  describe('required', () => {
    it('should make all fields required', () => {
      const { rerender } = render(
        <DataContext.Provider required data={{ foo: 'original' }}>
          <Field.String path="/foo" value="foo" />
          <Field.String path="/bar" value="bar" />
          <Field.String path="/baz" value="baz" />
        </DataContext.Provider>
      )

      const [first, second, third] = Array.from(
        document.querySelectorAll('input')
      )
      expect(first).toHaveAttribute('aria-required', 'true')
      expect(second).toHaveAttribute('aria-required', 'true')
      expect(third).toHaveAttribute('aria-required', 'true')

      rerender(
        <DataContext.Provider data={{ foo: 'changed' }}>
          <Field.String path="/foo" value="foo" />
          <Field.String path="/bar" value="bar" />
          <Field.String path="/baz" value="baz" />
        </DataContext.Provider>
      )

      expect(first).not.toHaveAttribute('aria-required')
      expect(second).not.toHaveAttribute('aria-required')
      expect(third).not.toHaveAttribute('aria-required')
    })

    it('should make individual fields optional when required is false', () => {
      render(
        <DataContext.Provider required data={{ foo: 'original' }}>
          <Field.String path="/foo" value="foo" />
          <Field.String path="/bar" value="bar" required={false} />
          <Field.String path="/baz" value="baz" />
        </DataContext.Provider>
      )

      const [first, second, third] = Array.from(
        document.querySelectorAll('input')
      )
      expect(first).toHaveAttribute('aria-required', 'true')
      expect(second).not.toHaveAttribute('aria-required')
      expect(third).toHaveAttribute('aria-required', 'true')
    })

    it('should not override the required prop', () => {
      render(
        <DataContext.Provider required={false} data={{ foo: 'original' }}>
          <Field.String path="/foo" value="foo" />
          <Field.String path="/bar" value="bar" required />
          <Field.String path="/baz" value="baz" />
        </DataContext.Provider>
      )

      const [first, second, third] = Array.from(
        document.querySelectorAll('input')
      )
      expect(first).not.toHaveAttribute('aria-required', 'true')
      expect(second).toHaveAttribute('aria-required', 'true')
      expect(third).not.toHaveAttribute('aria-required', 'true')
    })
  })

  it('should transform a field value with "transformIn"', async () => {
    let submitData = null
    let changeData = null

    const onSubmit = vi.fn((data) => {
      submitData = data
    })
    const onChange = vi.fn((data) => {
      changeData = data
    })

    const transformIn = vi.fn(({ path, value }) => {
      if (path === '/foo' && value === 'foo') {
        return 'transformed'
      }
      return value
    })

    render(
      <Form.Handler
        onSubmit={onSubmit}
        onChange={onChange}
        transformIn={transformIn}
      >
        <Field.String path="/foo" defaultValue="foo" />
        <Field.String path="/myPath" defaultValue="My Value" />
      </Form.Handler>
    )

    const form = document.querySelector('form')
    fireEvent.submit(form)

    expect(document.querySelector('input')).toHaveValue('transformed')
    expect(submitData).toEqual({
      foo: 'transformed',
      myPath: 'My Value',
    })
    expect(changeData).toEqual(null)

    fireEvent.change(document.querySelector('input'), {
      target: { value: 'baz' },
    })
    expect(document.querySelector('input')).toHaveValue('baz')
    expect(submitData).toEqual({
      foo: 'transformed',
      myPath: 'My Value',
    })
    expect(changeData).toEqual({
      foo: 'baz',
      myPath: 'My Value',
    })

    fireEvent.change(document.querySelector('input'), {
      target: { value: 'foo' },
    })
    fireEvent.blur(document.querySelector('input'))
    expect(document.querySelector('input')).toHaveValue('transformed')
    expect(submitData).toEqual({
      foo: 'transformed',
      myPath: 'My Value',
    })
    expect(changeData).toEqual({
      foo: 'transformed',
      myPath: 'My Value',
    })
  })

  it('should transform a field value with "transformOut"', async () => {
    let submitData = null

    const onSubmit = vi.fn((data) => {
      submitData = data
    })

    const transformOut = vi.fn(({ path, value }) => {
      if (path === '/foo') {
        return 'bar'
      }
      return value
    })

    render(
      <Form.Handler onSubmit={onSubmit} transformOut={transformOut}>
        <Field.String path="/foo" defaultValue="foo" />
        <Field.String path="/myPath" defaultValue="My Value" />
      </Form.Handler>
    )

    const form = document.querySelector('form')
    fireEvent.submit(form)

    expect(submitData).toEqual({
      foo: 'bar',
      myPath: 'My Value',
    })
    expect(document.querySelector('input')).toHaveValue('foo')
  })

  it('should transform onChange value with "transformOut"', async () => {
    const onChange = vi.fn()

    render(
      <Form.Handler
        onChange={onChange}
        transformOut={({ value, displayValue, label }) => {
          return { value, displayValue, label }
        }}
      >
        <Field.String
          label="String label"
          path="/stringField"
          defaultValue="foo"
        />

        <Field.Selection
          label="Selection label"
          path="/selectionField"
          defaultValue="foo"
          variant="radio"
        >
          <Field.Option value="foo" title="Foo Value" />
          <Field.Option value="bar" title="Bar Value" />
        </Field.Selection>

        <Form.SubmitButton />
      </Form.Handler>
    )

    const stringField = document.querySelector('input')
    fireEvent.change(stringField, { target: { value: 'bar' } })

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith(
      {
        stringField: {
          value: 'bar',
          label: 'String label',
          displayValue: 'foo', // is not a part of the current render cycle
        },
        selectionField: {
          value: 'foo',
          label: 'Selection label',
          displayValue: 'Foo Value',
        },
      },
      {
        filterData: expect.any(Function),
      }
    )

    await userEvent.tab()
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}')

    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith(
      {
        stringField: {
          value: 'bar',
          label: 'String label',
          displayValue: 'bar', // now its updated
        },
        selectionField: {
          value: 'bar',
          label: 'Selection label',
          displayValue: 'Foo Value',
        },
      },
      {
        filterData: expect.any(Function),
      }
    )

    fireEvent.change(stringField, { target: { value: 'bar 2' } })

    expect(onChange).toHaveBeenCalledTimes(3)
    expect(onChange).toHaveBeenLastCalledWith(
      {
        stringField: {
          value: 'bar 2',
          label: 'String label',
          displayValue: 'bar', // is not a part of the current render cycle
        },
        selectionField: {
          value: 'bar',
          label: 'Selection label',
          displayValue: 'Bar Value',
        },
      },
      {
        filterData: expect.any(Function),
      }
    )
  })

  it('should transform submit data with "transformData"', async () => {
    let transformedData = undefined
    const onSubmit = vi.fn((data, { transformData }) => {
      transformedData = transformData(
        data,
        ({ value, displayValue, label }) => {
          return { value, displayValue, label }
        }
      )
    })

    render(
      <Form.Handler onSubmit={onSubmit}>
        <Field.String
          label="String label"
          path="/stringField"
          defaultValue="foo"
        />

        <Field.Selection
          label="Selection label"
          path="/selectionField"
          defaultValue="foo"
          variant="radio"
        >
          <Field.Option value="foo" title="Foo Value" />
          <Field.Option value="bar" title="Bar Value" />
        </Field.Selection>

        <Field.ArraySelection
          label="ArraySelection label"
          path="/arraySelectionField"
          defaultValue={['foo']}
          variant="checkbox"
        >
          <Field.Option value="foo" title="Foo Value" />
          <Field.Option value="bar" title="Bar Value" />
        </Field.ArraySelection>
      </Form.Handler>
    )

    const stringField = document.querySelector('input')
    fireEvent.change(stringField, { target: { value: 'bar' } })

    fireEvent.submit(document.querySelector('form'))

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(transformedData).toEqual({
      stringField: {
        value: 'bar',
        label: 'String label',
        displayValue: 'bar',
      },
      selectionField: {
        value: 'foo',
        label: 'Selection label',
        displayValue: 'Foo Value',
      },
      arraySelectionField: {
        value: ['foo'],
        label: 'ArraySelection label',
        displayValue: ['Foo Value'],
      },
    })

    await userEvent.tab()
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}')

    fireEvent.submit(document.querySelector('form'))

    expect(onSubmit).toHaveBeenCalledTimes(2)
    expect(transformedData).toEqual({
      stringField: {
        value: 'bar',
        label: 'String label',
        displayValue: 'bar',
      },
      selectionField: {
        value: 'bar',
        label: 'Selection label',
        displayValue: 'Bar Value',
      },
      arraySelectionField: {
        value: ['foo'],
        label: 'ArraySelection label',
        displayValue: ['Foo Value'],
      },
    })

    await userEvent.tab()
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')

    fireEvent.submit(document.querySelector('form'))

    expect(onSubmit).toHaveBeenCalledTimes(3)
    expect(transformedData).toEqual({
      stringField: {
        value: 'bar',
        label: 'String label',
        displayValue: 'bar',
      },
      selectionField: {
        value: 'bar',
        label: 'Selection label',
        displayValue: 'Bar Value',
      },
      arraySelectionField: {
        value: ['foo', 'bar'],
        label: 'ArraySelection label',
        displayValue: ['Foo Value', 'Bar Value'],
      },
    })
  })

  it('should transform submit data with "transformData" from fields inside Iterate', async () => {
    let transformedData = undefined
    const onSubmit = vi.fn((data, { transformData }) => {
      transformedData = transformData(
        data,
        ({ value, displayValue, label }) => {
          return { value, displayValue, label }
        }
      )
    })

    render(
      <Form.Handler
        onSubmit={onSubmit}
        defaultData={{
          accounts: [null],
        }}
      >
        <Iterate.Array path="/accounts">
          <Field.String
            label="Foo label"
            itemPath="/fooPath"
            defaultValue="foo value"
          />
        </Iterate.Array>
      </Form.Handler>
    )

    fireEvent.submit(document.querySelector('form'))

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(transformedData).toEqual({
      accounts: [
        {
          fooPath: {
            displayValue: 'foo value',
            label: 'Foo label',
            value: 'foo value',
          },
        },
      ],
    })

    const stringField = document.querySelector('input')
    fireEvent.change(stringField, { target: { value: 'bar value' } })

    fireEvent.submit(document.querySelector('form'))

    expect(onSubmit).toHaveBeenCalledTimes(2)
    expect(transformedData).toEqual({
      accounts: [
        {
          fooPath: {
            displayValue: 'bar value',
            label: 'Foo label',
            value: 'bar value',
          },
        },
      ],
    })
  })

  describe('reduceToVisibleFields', () => {
    it('should remove data entries of hidden fields using Visibility', async () => {
      let submitData = null

      const onSubmit = vi.fn((data, { reduceToVisibleFields }) => {
        submitData = reduceToVisibleFields(data)
      })

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Field.Boolean
            variant="button"
            path="/isVisible"
            defaultValue={false}
          />

          <Form.Visibility pathTrue="/isVisible">
            <Field.String
              path="/interactive"
              defaultValue="I am visible"
            />
          </Form.Visibility>
        </Form.Handler>
      )

      const form = document.querySelector('form')
      const button = document.querySelector('.dnb-chip input')

      fireEvent.submit(form)
      expect(submitData).toEqual({
        isVisible: false,
      })

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({
        interactive: 'I am visible',
        isVisible: true,
      })

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({
        isVisible: false,
      })

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({
        interactive: 'I am visible',
        isVisible: true,
      })
    })

    it('should remove data entries of hidden fields using Visibility within a Wizard', async () => {
      let submitData = null

      const onSubmit = vi.fn((data, { reduceToVisibleFields }) => {
        submitData = reduceToVisibleFields(data)
      })

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Wizard.Container>
            <Wizard.Step title="Step 1">
              <output>Step 1</output>

              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>

              <Field.Boolean
                variant="button"
                path="/isVisible"
                defaultValue={false}
              />

              <Form.Visibility pathTrue="/isVisible">
                <Field.String
                  path="/interactive"
                  defaultValue="I am visible"
                />
              </Form.Visibility>

              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      const form = document.querySelector('form')
      const button = () => document.querySelector('.dnb-chip input')
      const output = () => document.querySelector('output')

      expect(output().textContent).toBe('Step 1')

      fireEvent.submit(form)
      await waitFor(() => {
        expect(output().textContent).toBe('Step 2')
      })

      fireEvent.submit(form)
      expect(submitData).toEqual({
        isVisible: false,
      })

      await userEvent.click(button())
      fireEvent.submit(form)
      expect(submitData).toEqual({
        interactive: 'I am visible',
        isVisible: true,
      })

      await userEvent.click(button())
      fireEvent.submit(form)
      expect(submitData).toEqual({
        isVisible: false,
      })

      await userEvent.click(button())
      fireEvent.submit(form)
      expect(submitData).toEqual({
        interactive: 'I am visible',
        isVisible: true,
      })
    })

    it('should remove data entries of hidden Iterate.Array using Visibility within a Wizard', async () => {
      let submitData = null

      const onSubmit = vi.fn(async (data, { reduceToVisibleFields }) => {
        await new Promise((resolve) => requestAnimationFrame(resolve)) // ensure we wait for the fields to unmount
        submitData = reduceToVisibleFields(data, {
          removePaths: ['/isVisible'],
        })
      })

      render(
        <Form.Handler
          onSubmit={onSubmit}
          defaultData={{
            isVisible: true,
            myArray: ['foo', 'bar', 'baz'],
          }}
        >
          <Wizard.Container>
            <Wizard.Step title="Step 1">
              <Field.Boolean variant="button" path="/isVisible" />

              <Form.Visibility pathTrue="/isVisible">
                <Iterate.Array path="/myArray">
                  <Field.String itemPath="/" />
                </Iterate.Array>
              </Form.Visibility>

              <output>Step 1</output>
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      const form = document.querySelector('form')
      const button = () => document.querySelector('.dnb-chip input')
      const output = () => document.querySelector('output')
      const prevButton = () =>
        document.querySelector('.dnb-forms-previous-button')
      const nextButton = () =>
        document.querySelector('.dnb-forms-next-button')

      expect(output().textContent).toBe('Step 1')

      await userEvent.click(nextButton())
      await waitFor(() => {
        expect(output().textContent).toBe('Step 2')
      })

      fireEvent.submit(form)
      await waitFor(() => {
        expect(submitData).toEqual({
          myArray: ['foo', 'bar', 'baz'],
        })
      })

      await userEvent.click(prevButton())
      await waitFor(() => {
        expect(output().textContent).toBe('Step 1')
      })

      await userEvent.click(button())

      await userEvent.click(nextButton())
      await waitFor(() => {
        expect(output().textContent).toBe('Step 2')
      })

      fireEvent.submit(form)
      await waitFor(() => {
        expect(submitData).toEqual({})
      })

      await userEvent.click(prevButton())
      await waitFor(() => {
        expect(output().textContent).toBe('Step 1')
      })

      await userEvent.click(button())

      await userEvent.click(nextButton())
      await waitFor(() => {
        expect(output().textContent).toBe('Step 2')
      })

      fireEvent.submit(form)
      await waitFor(() => {
        expect(submitData).toEqual({
          myArray: ['foo', 'bar', 'baz'],
        })
      })
    })

    it('should still take in account "transformOut"', async () => {
      let submitData = null

      const onSubmit = vi.fn((data, { reduceToVisibleFields }) => {
        submitData = reduceToVisibleFields(data)
      })

      const transformOut = vi.fn(({ path, value }) => {
        if (path === '/interactive') {
          return 'bar'
        }
        return value
      })

      render(
        <Form.Handler onSubmit={onSubmit} transformOut={transformOut}>
          <Field.Boolean
            variant="button"
            path="/isVisible"
            defaultValue={false}
          />

          <Form.Visibility pathTrue="/isVisible">
            <Field.String
              path="/interactive"
              defaultValue="I am visible"
            />
          </Form.Visibility>
        </Form.Handler>
      )

      const form = document.querySelector('form')
      const button = document.querySelector('.dnb-chip input')

      fireEvent.submit(form)
      expect(submitData).toEqual({
        isVisible: false,
      })

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({
        interactive: 'bar',
        isVisible: true,
      })

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({
        isVisible: false,
      })

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({
        interactive: 'bar',
        isVisible: true,
      })
    })

    it('should keep paths with "keepPaths"', async () => {
      let submitData = null

      const onSubmit = vi.fn((data, { reduceToVisibleFields }) => {
        submitData = reduceToVisibleFields(data, {
          keepPaths: ['/otherExistingPath'],
          removePaths: ['/isVisible'],
        })
      })

      render(
        <Form.Handler
          onSubmit={onSubmit}
          data={{
            otherExistingPath: 'foo',
          }}
        >
          <Field.Boolean
            variant="button"
            path="/isVisible"
            defaultValue={false}
          />

          <Form.Visibility pathTrue="/isVisible">
            <Field.String
              path="/interactive"
              defaultValue="I am visible"
            />
          </Form.Visibility>
        </Form.Handler>
      )

      const form = document.querySelector('form')
      const button = document.querySelector('.dnb-chip input')

      fireEvent.submit(form)
      expect(submitData).toEqual({
        otherExistingPath: 'foo',
      })

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({
        interactive: 'I am visible',
        otherExistingPath: 'foo',
      })

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({
        otherExistingPath: 'foo',
      })

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({
        interactive: 'I am visible',
        otherExistingPath: 'foo',
      })
    })

    it('should exclude paths with "removePaths"', async () => {
      let submitData = null

      const onSubmit = vi.fn((data, { reduceToVisibleFields }) => {
        submitData = reduceToVisibleFields(data, {
          removePaths: ['/isVisible'],
        })
      })

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Field.Boolean
            variant="button"
            path="/isVisible"
            defaultValue={false}
          />

          <Form.Visibility pathTrue="/isVisible">
            <Field.String
              path="/interactive"
              defaultValue="I am visible"
            />
          </Form.Visibility>
        </Form.Handler>
      )

      const form = document.querySelector('form')
      const button = document.querySelector('.dnb-chip input')

      fireEvent.submit(form)
      expect(submitData).toEqual({})

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({
        interactive: 'I am visible',
      })

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({})

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({
        interactive: 'I am visible',
      })
    })

    it('should return visible data after unmount and mount', async () => {
      let submitData = null

      const onSubmit = vi.fn((data, { reduceToVisibleFields }) => {
        submitData = reduceToVisibleFields(data)
      })

      const MockComponent = () => {
        const [count, increment] = useReducer((state) => state + 1, 0)
        return (
          <Form.Handler onSubmit={onSubmit}>
            <button type="button" onClick={increment}>
              {count}
            </button>

            {count % 2 ? (
              <Field.String
                path="/interactive"
                defaultValue="I am visible"
              />
            ) : null}
          </Form.Handler>
        )
      }

      render(<MockComponent />)

      const form = document.querySelector('form')
      const button = document.querySelector('button')

      fireEvent.submit(form)
      expect(submitData).toEqual({})

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({
        interactive: 'I am visible',
      })

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({})

      await userEvent.click(button)
      fireEvent.submit(form)
      expect(submitData).toEqual({
        interactive: 'I am visible',
      })
    })
  })

  describe('countryCode', () => {
    it('should return undefined when no countryCode', async () => {
      let currentContext: ContextState = null

      render(
        <Form.Handler>
          <DataContext.Consumer>
            {(context) => {
              currentContext = context
              return null
            }}
          </DataContext.Consumer>
        </Form.Handler>
      )

      expect(currentContext?.countryCode).toBeUndefined()
    })

    it('should support countryCode given as a path', async () => {
      let currentContext: ContextState = null

      render(
        <Form.Handler countryCode="/countryCode">
          <Field.String path="/countryCode" defaultValue="SE" />
          <DataContext.Consumer>
            {(context) => {
              currentContext = context
              return null
            }}
          </DataContext.Consumer>
        </Form.Handler>
      )

      expect(currentContext?.countryCode).toBe('SE')

      await userEvent.type(
        document.querySelector('input'),
        '{Backspace>2}DK'
      )

      expect(currentContext?.countryCode).toBe('DK')
    })

    it('should support countryCode given as a path with value in data context', async () => {
      let currentContext: ContextState = null

      render(
        <Form.Handler
          countryCode="/countryCode"
          defaultData={{ countryCode: 'SE' }}
        >
          <Field.String path="/countryCode" />
          <DataContext.Consumer>
            {(context) => {
              currentContext = context
              return null
            }}
          </DataContext.Consumer>
        </Form.Handler>
      )

      expect(currentContext?.countryCode).toBe('SE')

      await userEvent.type(
        document.querySelector('input'),
        '{Backspace>2}DK'
      )

      expect(currentContext?.countryCode).toBe('DK')
    })

    it('should treat enableAsyncMode fields as async', async () => {
      let contextValue: ContextState = null

      const AsyncField = () => {
        const dataContext = useContext(DataContext.Context)

        useEffect(() => {
          dataContext?.setFieldInternals?.('/async-field', {
            enableAsyncMode: true,
          })
        }, [dataContext])

        return null
      }

      const Reporter = () => {
        contextValue = useContext(DataContext.Context)
        return null
      }

      render(
        <Form.Handler>
          <AsyncField />
          <Reporter />
        </Form.Handler>
      )

      await waitFor(() => {
        expect(contextValue?.hasFieldWithAsyncValidator?.()).toBeTruthy()
      })
    })
  })

  it('should not cause Maximum update depth exceeded when Form.useData is used outside Form.Handler with same id', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const MyForm = () => {
      const { data } = Form.useData(identifier, {
        locale: 'en-GB',
      })

      return (
        <Form.Handler id={identifier} locale={data?.locale}>
          <Field.String path="/myField" />
        </Form.Handler>
      )
    }

    render(<MyForm />)

    expect(log).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.stringContaining('Maximum update depth exceeded')
    )

    log.mockRestore()
  })
})
