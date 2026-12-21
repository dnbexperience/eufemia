import { Activity, StrictMode, useState } from 'react'
import {
  act,
  fireEvent,
  render,
  renderHook,
  waitFor,
  screen,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import useFieldProps from '../useFieldProps'
import type { ContextState } from '../../DataContext'
import { Context, Provider } from '../../DataContext'
import FieldBoundaryContext from '../../DataContext/FieldBoundary/FieldBoundaryContext'
import FieldBoundaryProvider from '../../DataContext/FieldBoundary/FieldBoundaryProvider'
import FieldBlockContext from '../../FieldBlock/FieldBlockContext'
import WizardStepContext from '../../Wizard/Step/StepContext'
import WizardContext from '../../Wizard/Context'
import type {
  JSONSchema,
  OnChange,
  SubmitState,
  UseFieldProps,
} from '../../Forms'
import Field, {
  DataContext,
  FieldBlock,
  Form,
  FormError,
  Iterate,
  Wizard,
  makeAjvInstance,
} from '../../Forms'
import type { SectionContextState } from '../../Form/Section/SectionContext'
import SectionContext from '../../Form/Section/SectionContext'
import {
  spyOnEufemiaWarn,
  wait,
} from '../../../../core/test-utils/testSetup'
import { useSharedState } from '../../../../shared/helpers/useSharedState'
import { setAsyncValidatorBehavior } from '../../utils/validatorOptions'

import nbNO from '../../constants/locales/nb-NO'
import enGB from '../../constants/locales/en-GB'
const nb = nbNO['nb-NO']
const en = enGB['en-GB']

function getError(error: unknown) {
  return error as Error | FormError
}

describe('useFieldProps', () => {
  it('should call external onChange based change callbacks', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useFieldProps({ onChange }))

    const { handleChange } = result.current

    act(() => {
      handleChange('new-value')
    })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenNthCalledWith(
      1,
      'new-value',
      expect.anything()
    )
  })

  it('should update data context with initially given "value"', () => {
    const value = 'include this'

    const { result } = renderHook(
      () => useFieldProps({ path: '/foo', value }),
      { wrapper: Provider }
    )

    expect(result.current.dataContext.data).toEqual({
      foo: value,
    })
  })

  it('given "value" should take precedence over data context value', () => {
    const value = 'include this'
    const givenValue = 'given value'

    const { result } = renderHook(
      () => useFieldProps({ path: '/foo', value }),
      {
        wrapper: (props) => (
          <Provider data={{ foo: givenValue }} {...props} />
        ),
      }
    )

    expect(result.current.dataContext.data).toEqual({
      foo: value,
    })
  })

  describe('onStatusChange', () => {
    it('should call onStatusChange when statuses change', async () => {
      const onStatusChange = vi.fn()
      const initialError = new Error('initial')
      const { rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            onStatusChange,
            warning: 'initial warning',
            error: initialError,
          },
          wrapper: Provider,
        }
      )

      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(1)
        expect(onStatusChange).toHaveBeenLastCalledWith({
          info: undefined,
          warning: 'initial warning',
          error: initialError,
        })
      })

      rerender({
        onStatusChange,
        warning: 'updated warning',
        error: initialError,
      })

      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(2)
        expect(onStatusChange).toHaveBeenLastCalledWith({
          info: undefined,
          warning: 'updated warning',
          error: initialError,
        })
      })
    })

    it('calls onStatusChange when validateInitially reveals validation errors', async () => {
      const onStatusChange = vi.fn()

      renderHook(
        () =>
          useFieldProps({
            onStatusChange,
            required: true,
            validateInitially: true,
            emptyValue: '',
            value: '',
          }),
        { wrapper: Provider }
      )

      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(1)
        expect(onStatusChange).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.anything(),
          })
        )
      })
    })

    it('should call onStatusChange when info is set', async () => {
      const onStatusChange = vi.fn()
      const { rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            onStatusChange,
            info: 'initial info',
          },
          wrapper: Provider,
        }
      )

      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(1)
        expect(onStatusChange).toHaveBeenLastCalledWith({
          info: 'initial info',
          warning: undefined,
          error: undefined,
        })
      })

      rerender({
        onStatusChange,
        info: 'updated info',
      })

      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(2)
        expect(onStatusChange).toHaveBeenLastCalledWith({
          info: 'updated info',
          warning: undefined,
          error: undefined,
        })
      })
    })

    it('should call onStatusChange when warning is set', async () => {
      const onStatusChange = vi.fn()

      renderHook(
        () =>
          useFieldProps({
            onStatusChange,
            warning: 'warning message',
          }),
        { wrapper: Provider }
      )

      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(1)
        expect(onStatusChange).toHaveBeenCalledWith({
          info: undefined,
          warning: 'warning message',
          error: undefined,
        })
      })
    })

    it('should call onStatusChange when error prop is set', async () => {
      const onStatusChange = vi.fn()
      const errorValue = new Error('some error')

      renderHook(
        () =>
          useFieldProps({
            onStatusChange,
            error: errorValue,
          }),
        { wrapper: Provider }
      )

      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(1)
        expect(onStatusChange).toHaveBeenCalledWith({
          info: undefined,
          warning: undefined,
          error: errorValue,
        })
      })
    })

    it('should call onStatusChange when going from error to no error', async () => {
      const onStatusChange = vi.fn()
      const errorValue = new Error('some error')
      const { rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            onStatusChange,
            error: errorValue,
          },
          wrapper: Provider,
        }
      )

      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(1)
        expect(onStatusChange).toHaveBeenLastCalledWith({
          info: undefined,
          warning: undefined,
          error: errorValue,
        })
      })

      rerender({
        onStatusChange,
        error: undefined,
      })

      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(2)
        expect(onStatusChange).toHaveBeenLastCalledWith({
          info: undefined,
          warning: undefined,
          error: undefined,
        })
      })
    })

    it('should call onStatusChange when info, warning and error are set together', async () => {
      const onStatusChange = vi.fn()
      const errorValue = new Error('total problem')

      renderHook(
        () =>
          useFieldProps({
            onStatusChange,
            info: 'Info message',
            warning: 'Warning message',
            error: errorValue,
          }),
        { wrapper: Provider }
      )

      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(1)
        expect(onStatusChange).toHaveBeenCalledWith({
          info: 'Info message',
          warning: 'Warning message',
          error: errorValue,
        })
      })
    })

    it('should not call onStatusChange when validateInitially is true but no status is visible', async () => {
      const onStatusChange = vi.fn()

      renderHook(
        () =>
          useFieldProps({
            onStatusChange,
            validateInitially: true,
          }),
        { wrapper: Provider }
      )

      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(0)
      })
    })

    it('should call onStatusChange when validateContinuously reveals validation errors', async () => {
      const onStatusChange = vi.fn()

      const { rerender } = renderHook(
        (props) =>
          useFieldProps({
            onStatusChange,
            required: true,
            validateContinuously: true,
            validateInitially: true,
            emptyValue: '',
            ...props,
          }),
        {
          initialProps: { value: 'valid' },
          wrapper: Provider,
        }
      )

      // Initially no error should be called (valid value)
      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(0)
      })

      // Change to invalid value (empty when required)
      rerender({ value: '' })

      // Wait for validation to process and error to appear
      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalled()
        expect(onStatusChange).toHaveBeenLastCalledWith(
          expect.objectContaining({
            error: expect.anything(),
          })
        )
      })

      // Clear the mock to track new calls
      onStatusChange.mockClear()

      // Change back to valid value
      rerender({ value: 'valid again' })

      // Wait for error to clear
      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalled()
        expect(onStatusChange).toHaveBeenLastCalledWith({
          info: undefined,
          warning: undefined,
          error: undefined,
        })
      })
    })

    it('should call onStatusChange when error prop changes without validateContinuously', async () => {
      const onStatusChange = vi.fn()
      const error1 = new Error('Error 1')
      const error2 = new Error('Error 2')

      const { rerender } = renderHook(
        (props) =>
          useFieldProps({
            onStatusChange,
            ...props,
          }),
        {
          initialProps: { error: undefined },
          wrapper: Provider,
        }
      )

      // Initially no error should be called
      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(0)
      })

      // Set error prop
      rerender({ error: error1 })

      // Wait for onStatusChange to be called with error
      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(1)
        expect(onStatusChange).toHaveBeenLastCalledWith({
          info: undefined,
          warning: undefined,
          error: error1,
        })
      })

      // Change to different error
      rerender({ error: error2 })

      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(2)
        expect(onStatusChange).toHaveBeenLastCalledWith({
          info: undefined,
          warning: undefined,
          error: error2,
        })
      })

      // Clear error
      rerender({ error: undefined })

      await waitFor(() => {
        expect(onStatusChange).toHaveBeenCalledTimes(3)
        expect(onStatusChange).toHaveBeenLastCalledWith({
          info: undefined,
          warning: undefined,
          error: undefined,
        })
      })
    })
  })

  describe('validateContinuously', () => {
    it('should show and hide error when validation changes', async () => {
      const { rerender, result } = renderHook(
        (props) =>
          useFieldProps({
            required: true,
            validateContinuously: true,
            emptyValue: '',
            ...props,
          }),
        {
          initialProps: { value: '' },
        }
      )

      // Mark as changed to enable validation from now on
      result.current.setChanged(true)

      // Initially there should be no error
      await waitFor(() => {
        expect(result.current.hasError).toBeFalsy()
      })

      // Change to valid value
      rerender({ value: 'valid value' })

      // Wait for validation to pass and hideError to be called
      await waitFor(() => {
        expect(result.current.hasError).toBeFalsy()
        expect(result.current.error).toBeUndefined()
      })

      // Change back to invalid value - error should appear again
      rerender({ value: '' })

      // Error should appear again
      // so that subsequent errors can be revealed correctly
      await waitFor(() => {
        expect(result.current.hasError).toBeTruthy()
      })

      // Change to valid again
      rerender({ value: 'valid again' })

      await waitFor(() => {
        expect(result.current.hasError).toBeFalsy()
      })
    })

    it('should automatically use onBlurValidator as onChangeValidator when validateContinuously is enabled', async () => {
      const onBlurValidator = vi.fn((value: string) => {
        if (value.length < 3) {
          return new Error('Value must be at least 3 characters')
        }
        return undefined
      })

      const { result } = renderHook(
        (props) =>
          useFieldProps({
            validateContinuously: true,
            onBlurValidator,
            emptyValue: '',
            ...props,
          }),
        {
          initialProps: { value: '' },
        }
      )

      // Change value to invalid - onBlurValidator should be called as onChangeValidator
      act(() => {
        result.current.handleChange('ab')
      })

      await waitFor(() => {
        expect(onBlurValidator).toHaveBeenCalled()
        expect(result.current.hasError).toBeTruthy()
        expect(result.current.error).toBeInstanceOf(Error)
        expect(getError(result.current.error).message).toBe(
          'Value must be at least 3 characters'
        )
      })

      // Clear the mock to track new calls
      onBlurValidator.mockClear()

      // Change value to valid - onBlurValidator should be called again
      act(() => {
        result.current.handleChange('abc')
      })

      await waitFor(() => {
        expect(onBlurValidator).toHaveBeenCalled()
        expect(result.current.hasError).toBeFalsy()
        expect(result.current.error).toBeUndefined()
      })
    })

    it('should not use onBlurValidator as onChangeValidator when explicit onChangeValidator is provided', async () => {
      const onBlurValidator = vi.fn((value: string) => {
        return new Error('onBlurValidator error')
      })

      const onChangeValidator = vi.fn((value: string) => {
        if (value.length < 3) {
          return new Error('onChangeValidator error')
        }
        return undefined
      })

      const { result } = renderHook(
        (props) =>
          useFieldProps({
            validateContinuously: true,
            onBlurValidator,
            onChangeValidator,
            emptyValue: '',
            ...props,
          }),
        {
          initialProps: { value: '' },
        }
      )

      // Change value to invalid - onChangeValidator should be called, not onBlurValidator
      act(() => {
        result.current.handleChange('ab')
      })

      await waitFor(() => {
        expect(onChangeValidator).toHaveBeenCalled()
        expect(onBlurValidator).not.toHaveBeenCalled()
        expect(result.current.hasError).toBeTruthy()
        expect(result.current.error).toBeInstanceOf(Error)
        expect(getError(result.current.error).message).toBe(
          'onChangeValidator error'
        )
      })
    })

    it('should not use onBlurValidator as onChangeValidator when validateContinuously is false', async () => {
      const onBlurValidator = vi.fn((value: string) => {
        return new Error('onBlurValidator error')
      })

      const { result } = renderHook(
        (props) =>
          useFieldProps({
            validateContinuously: false,
            onBlurValidator,
            emptyValue: '',
            ...props,
          }),
        {
          initialProps: { value: '' },
        }
      )

      // Change value - onBlurValidator should not be called as onChangeValidator
      act(() => {
        result.current.handleChange('ab')
      })

      await waitFor(() => {
        expect(onBlurValidator).not.toHaveBeenCalled()
        expect(result.current.hasError).toBeFalsy()
        expect(result.current.error).toBeUndefined()
      })

      // Only when blurring should onBlurValidator be called
      act(() => {
        result.current.handleBlur()
      })

      await waitFor(() => {
        expect(onBlurValidator).toHaveBeenCalled()
        expect(result.current.hasError).toBeTruthy()
      })
    })

    it('should not display error initially when validateContinuously and required are both enabled', async () => {
      const { result } = renderHook(
        (props) =>
          useFieldProps({
            validateContinuously: true,
            required: true,
            emptyValue: '',
            ...props,
          }),
        {
          initialProps: { value: '' },
        }
      )

      // Error should not be displayed initially when field is required and empty
      // (validateContinuously should only validate on change, not initially)
      expect(result.current.hasError).toBeFalsy()
      expect(result.current.error).toBeUndefined()

      // Change to valid value - still no error
      act(() => {
        result.current.handleChange('valid value')
      })

      await waitFor(() => {
        expect(result.current.hasError).toBeFalsy()
        expect(result.current.error).toBeUndefined()
      })

      // Change back to empty - error should appear on change
      act(() => {
        result.current.handleChange('')
      })

      await waitFor(() => {
        expect(result.current.hasError).toBeTruthy()
        expect(result.current.error).toBeInstanceOf(Error)
      })
    })
  })

  describe('defaultValue', () => {
    it('should update data context with initially given "defaultValue"', () => {
      const defaultValue = 'include this'

      const { result } = renderHook(
        () => useFieldProps({ path: '/foo', defaultValue }),
        { wrapper: Provider }
      )

      expect(result.current.dataContext.data).toEqual({
        foo: defaultValue,
      })
    })

    it('should support ReactStrict mode', () => {
      const defaultValue = 'include this'

      const { result } = renderHook(
        () => useFieldProps({ path: '/foo', defaultValue }),
        {
          wrapper: ({ children }) => {
            return (
              <StrictMode>
                <Provider>{children}</Provider>
              </StrictMode>
            )
          },
        }
      )

      expect(result.current.dataContext.data).toEqual({
        foo: defaultValue,
      })
    })

    it('given "defaultValue" should not take precedence over data context value', () => {
      const givenValue = 'given value'
      const defaultValue = 'include this'

      const { result } = renderHook(
        () => useFieldProps({ path: '/foo', defaultValue }),
        {
          wrapper: (props) => (
            <StrictMode>
              <Provider data={{ foo: givenValue }} {...props} />
            </StrictMode>
          ),
        }
      )

      expect(result.current.dataContext.data).toEqual({
        foo: givenValue,
      })
    })

    it('should not update data context with changed "defaultValue" after rerendering', () => {
      const givenValue = 'given value'
      const defaultValue = 'include this'

      const { result, rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            path: '/foo',
            defaultValue,
          },
          wrapper: (props) => (
            <Provider data={{ foo: givenValue }} {...props} />
          ),
        }
      )

      expect(result.current.dataContext.data).toEqual({
        foo: givenValue,
      })

      rerender({ path: '/foo', defaultValue: 'new value' })

      expect(result.current.dataContext.data).toEqual({
        foo: givenValue,
      })
    })

    it('changed "defaultValue" should not update value', () => {
      const defaultValue = 'use this value'
      const changedValue = 'changed value'

      const { result, rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            defaultValue,
          },
        }
      )

      expect(result.current.value).toBe(defaultValue)

      rerender({ defaultValue: changedValue })

      expect(result.current.value).toBe(defaultValue)
    })
  })

  it('should return correct "hasError" state but no error object when nested in "FieldBlock"', async () => {
    const wrapper = ({ children }) => <FieldBlock>{children}</FieldBlock>

    const { result } = renderHook(
      () =>
        useFieldProps({
          value: 'foo',
          emptyValue: '',
          required: true,
        }),
      {
        wrapper,
      }
    )

    const { handleFocus, handleBlur, handleChange } = result.current

    act(() => {
      handleFocus()
      handleChange('')
    })
    expect(result.current.error).toBeUndefined()
    expect(result.current.hasError).toBeFalsy()

    act(() => {
      handleBlur()
    })
    await waitFor(() => {
      expect(result.current.error).toBeUndefined()
      expect(result.current.hasError).toBeTruthy()
    })

    act(() => {
      handleFocus()
      handleChange('a')
      handleBlur()
    })
    await waitFor(() => {
      expect(result.current.error).toBeUndefined()
      expect(result.current.hasError).toBeFalsy()
    })
  })

  describe('using focus callbacks', () => {
    it('should return the error when the value is invalid AND it is not in focus', async () => {
      const { result } = renderHook(() =>
        useFieldProps({
          value: 'foo',
          emptyValue: '',
          required: true,
        })
      )

      const { handleFocus, handleBlur, handleChange } = result.current

      act(() => {
        handleFocus()
        handleChange('')
      })

      expect(result.current.error).toBeUndefined()

      act(() => {
        handleBlur()
      })
      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(Error)
      })

      act(() => {
        handleFocus()
        handleChange('a')
        handleBlur()
      })
      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })
    })
  })

  describe('without using focus callbacks', () => {
    it('should return the error as long as the value is invalid', async () => {
      const { result } = renderHook(() =>
        useFieldProps({
          value: 'foo',
          emptyValue: '',
          required: true,
        })
      )

      const { handleChange } = result.current

      act(() => {
        handleChange('')
      })
      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(Error)
      })

      act(() => {
        handleChange('abc')
      })
      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })
    })
  })

  describe('with local validation', () => {
    it('should not return error when validateInitially is set to false', async () => {
      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          value: '',
          onChangeValidator: () => {
            return new Error('Error message')
          },
          onBlurValidator: () => {
            return new Error('Error message')
          },
          validateInitially: false,
        },
      })

      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })

      act(() => {
        result.current.handleChange('x')
        result.current.handleBlur()
      })

      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(Error)
      })
    })

    it('should set info, warning and error when returned by onChange', () => {
      const onChange = () => {
        return {
          info: 'Info message',
          warning: 'Warning message',
          error: new Error('Error message'),
        }
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange,
        },
      })

      const { handleChange } = result.current

      act(() => {
        handleChange('123')
      })

      expect(result.current.info).toBe('Info message')
      expect(result.current.warning).toBe('Warning message')
      expect(getError(result.current.error).message).toBe('Error message')
    })

    it('should validate schema', async () => {
      const schema: JSONSchema = {
        type: 'string',
        pattern: '^(valid)$',
      }

      const { result } = renderHook(
        () =>
          useFieldProps({
            value: 'valid',
            schema,
          }),
        {
          wrapper: ({ children }) => (
            <Provider ajvInstance={makeAjvInstance()}>{children}</Provider>
          ),
        }
      )

      const { handleChange, handleFocus } = result.current

      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })

      act(() => {
        handleChange('invalid')
      })

      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(Error)
      })

      act(() => {
        handleFocus()
        handleChange('valid')
      })

      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })
    })

    it('should bypass schema type error when empty string or null is given', async () => {
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})

      const schema: JSONSchema = {
        type: 'number',
      }

      const { result } = renderHook(
        () =>
          useFieldProps({
            value: '',
            schema,
          }),
        {
          wrapper: ({ children }) => (
            <Provider ajvInstance={makeAjvInstance()}>{children}</Provider>
          ),
        }
      )

      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })

      act(() => {
        result.current.handleChange(null)
      })

      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })

      act(() => {
        result.current.handleChange('invalid')
      })

      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(Error)
        expect(getError(result.current.error).message).toBe(
          'The field value (invalid) type must be number'
        )
      })

      expect(log).toHaveBeenCalledTimes(1)
      expect(log).toHaveBeenNthCalledWith(
        1,
        'The field value (invalid) type must be number'
      )

      log.mockRestore()
    })

    it('should show schema type error initially', async () => {
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})

      const schema: JSONSchema = {
        type: 'number',
      }

      const { result, rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            value: 'invalid',
            schema,
          },
          wrapper: ({ children }) => (
            <Provider ajvInstance={makeAjvInstance()}>{children}</Provider>
          ),
        }
      )

      const { handleChange } = result.current

      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(Error)
        expect(getError(result.current.error).message).toBe(
          'The field value (invalid) type must be number'
        )
      })

      act(() => {
        handleChange('')
      })

      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })

      rerender({
        value: 'invalid',
        schema: {
          type: 'string',
        },
      })

      act(() => {
        handleChange('valid')
      })

      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })

      act(() => {
        handleChange(123)
      })

      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(Error)
        expect(getError(result.current.error).message).toBe(
          'The field value (123) type must be string'
        )
      })

      expect(log).toHaveBeenCalledTimes(2)
      expect(log).toHaveBeenNthCalledWith(
        1,
        'The field value (invalid) type must be number'
      )
      expect(log).toHaveBeenNthCalledWith(
        2,
        'The field value (123) type must be string'
      )

      log.mockRestore()
    })

    it('should have correct validation order', async () => {
      const schema: JSONSchema = {
        type: 'string',
        pattern: '^(?!throw-on-schema$).*', // fail when "throw-on-schema" is given
      }

      const initialProps = {
        required: true,

        // Step 1.
        validateRequired: (value: string) => {
          return value === 'throw-on-required'
            ? new Error(value)
            : undefined
        },

        // Step 2.
        schema,

        // Step 3.
        onChangeValidator: async (value: string) => {
          return value === 'throw-onChangeValidator'
            ? new Error(value)
            : undefined
        },

        // Step: whenever handleBlur is called, and there is not error yet
        onBlurValidator: (value: string) => {
          return value === 'throw-onBlurValidator'
            ? new Error(value)
            : undefined
        },
        path: '/foo',
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps,
        wrapper: ({ children }) => (
          <Provider ajvInstance={makeAjvInstance()}>{children}</Provider>
        ),
      })

      // Try onBlurValidator
      act(() => {
        result.current.handleChange('throw-onBlurValidator')
        result.current.handleBlur()
      })
      await waitFor(() => {
        expect(getError(result.current.error).message).toBe(
          'throw-onBlurValidator'
        )
      })

      // Try required
      act(() => {
        result.current.handleChange('make change')
        result.current.handleChange('throw-on-required')
        result.current.handleBlur()
      })
      await waitFor(() => {
        expect(getError(result.current.error).message).toBe(
          'throw-on-required'
        )
      })

      // Remove error
      act(() => {
        result.current.handleChange(undefined)
      })
      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })

      // Try onBlurValidator
      act(() => {
        result.current.handleChange('throw-onBlurValidator')
        result.current.handleBlur()
      })
      await waitFor(() => {
        expect(getError(result.current.error).message).toBe(
          'throw-onBlurValidator'
        )
      })

      // Try schema
      act(() => {
        result.current.handleChange('make change')
        result.current.handleChange('throw-on-schema')
        result.current.handleBlur()
      })
      await waitFor(() => {
        expect(getError(result.current.error).message).toBe(
          nb.Field.errorPattern
        )
      })

      // Remove error
      act(() => {
        result.current.handleChange(undefined)
      })
      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })

      // Try onBlurValidator
      act(() => {
        result.current.handleChange('throw-onBlurValidator')
        result.current.handleBlur()
      })
      await waitFor(() => {
        expect(getError(result.current.error).message).toBe(
          'throw-onBlurValidator'
        )
      })

      // Remove error
      act(() => {
        result.current.handleChange(undefined)
      })
      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })

      // Try onChangeValidator
      act(() => {
        result.current.handleChange('make change')
        result.current.handleChange('throw-onChangeValidator')
      })
      await waitFor(() => {
        expect(getError(result.current.error).message).toBe(
          'throw-onChangeValidator'
        )
      })

      // Try onBlurValidator
      act(() => {
        result.current.handleChange('throw-onBlurValidator')
        result.current.handleBlur()
      })
      await waitFor(() => {
        expect(getError(result.current.error).message).toBe(
          'throw-onBlurValidator'
        )
      })
    })

    it('should render error message given as string', () => {
      const wrapper = ({ children }) => <FieldBlock>{children}</FieldBlock>

      const error = 'A formatted error message'

      const { rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: { error },
          wrapper,
        }
      )

      expect(document.querySelector('.dnb-form-status').textContent).toBe(
        'A formatted error message'
      )

      rerender({ error: undefined })

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()
    })

    it('should render error message given as JSX', () => {
      const wrapper = ({ children }) => <FieldBlock>{children}</FieldBlock>

      const error = (
        <>
          A <strong>formatted</strong> error message
        </>
      )

      const { rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: { error },
          wrapper,
        }
      )

      expect(
        document.querySelector('.dnb-form-status__text').innerHTML
      ).toBe('A <strong>formatted</strong> error message')
      expect(document.querySelector('.dnb-form-status').textContent).toBe(
        'A formatted error message'
      )

      rerender({ error: undefined })

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()
    })

    it('should render error messages given as JSX in an array', () => {
      const wrapper = ({ children }) => <FieldBlock>{children}</FieldBlock>

      const { rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            error: [
              <>
                First <strong>formatted</strong> error message
              </>,
              <>
                Second <strong>formatted</strong> error message
              </>,
            ],
          },
          wrapper,
        }
      )

      expect(
        document.querySelector('.dnb-form-status__text').innerHTML
      ).toBe(
        nb.Field.errorSummary +
          `<ul class="dnb-ul"><li class="dnb-li">First <strong>formatted</strong> error message</li><li class="dnb-li">Second <strong>formatted</strong> error message</li></ul>`
      )

      rerender({ error: undefined })

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()
    })

    describe('errorMessages', () => {
      it('should show given error from errorMessages', () => {
        const { result } = renderHook(() =>
          useFieldProps({
            value: undefined,
            required: true,
            validateInitially: true,
            errorMessages: {
              'Field.errorRequired': 'Show this message',
            },
          })
        )
        expect(result.current.error).toBeInstanceOf(Error)
        expect(getError(result.current.error).message).toBe(
          'Show this message'
        )
      })

      it('should update error message given via errorMessages', () => {
        const props = {
          value: undefined,
          required: true,
          validateInitially: true,
        }
        const { result, rerender } = renderHook(
          (props: any) => useFieldProps(props),
          {
            initialProps: {
              ...props,
              errorMessages: {
                'Field.errorRequired': 'Show this message',
              },
            },
          }
        )
        expect(result.current.error).toBeInstanceOf(Error)
        expect(getError(result.current.error).message).toBe(
          'Show this message'
        )

        rerender({
          ...props,
          errorMessages: {
            'Field.errorRequired': 'Update the message',
          },
        })

        expect(getError(result.current.error).message).toBe(
          'Update the message'
        )
      })

      it('should update required error message when locale changes', async () => {
        const MockComponent = () => {
          const props = useFieldProps({
            value: undefined,
            required: true,
            validateInitially: true,
          })
          return (
            <div data-testid="error-message">
              {getError(props.error)?.message}
            </div>
          )
        }

        const { rerender } = render(
          <Provider locale="nb-NO">
            <MockComponent />
          </Provider>
        )

        await waitFor(() => {
          expect(screen.getByTestId('error-message').textContent).toBe(
            nb.Field.errorRequired
          )
        })

        rerender(
          <Provider locale="en-GB">
            <MockComponent />
          </Provider>
        )

        await waitFor(() => {
          expect(screen.getByTestId('error-message').textContent).toBe(
            en.Field.errorRequired
          )
        })
      })

      describe('when the locale changes', () => {
        const LocaleApp = ({
          children,
        }: {
          children: React.ReactNode
        }) => {
          const [locale, setLocale] = useState<'nb-NO' | 'en-GB'>('nb-NO')

          return (
            <Form.Handler locale={locale}>
              <button
                type="button"
                id="change-locale"
                onClick={() =>
                  setLocale((current) =>
                    current === 'nb-NO' ? 'en-GB' : 'nb-NO'
                  )
                }
              >
                Change locale
              </button>
              {children}
            </Form.Handler>
          )
        }
        const changeLocale = () =>
          userEvent.click(document.querySelector('button#change-locale'))
        const statuses = () =>
          Array.from(
            document.querySelectorAll('.dnb-form-status--error')
          ).map((element) => element.textContent)

        it('should not reveal the required error of an untouched field with an onBlurValidator', async () => {
          render(
            <LocaleApp>
              <Field.String
                label="With onBlurValidator"
                path="/withValidator"
                required
                onBlurValidator={() => undefined}
              />
              <Field.String label="Street" path="/street" required />
            </LocaleApp>
          )

          expect(statuses()).toEqual([])

          await changeLocale()
          await wait(10)
          expect(statuses()).toEqual([])

          await changeLocale()
          await wait(10)
          expect(statuses()).toEqual([])
        })

        // Every built-in field with an onBlurValidator
        const builtInFields: Array<
          [
            string,
            (props: {
              required?: boolean
              validateInitially?: boolean
            }) => React.ReactNode,
          ]
        > = [
          ['Field.Name', (props) => <Field.Name path="/a" {...props} />],
          [
            'Field.Name.First',
            (props) => <Field.Name.First path="/a" {...props} />,
          ],
          [
            'Field.Name.Last',
            (props) => <Field.Name.Last path="/a" {...props} />,
          ],
          [
            'Field.Name.Company',
            (props) => <Field.Name.Company path="/a" {...props} />,
          ],
          [
            'Field.PostalCodeAndCity',
            (props) => (
              <Field.PostalCodeAndCity
                postalCode={{ path: '/a', ...props }}
                city={{ path: '/b', ...props }}
              />
            ),
          ],
          [
            'Field.NationalIdentityNumber',
            (props) => (
              <Field.NationalIdentityNumber path="/a" {...props} />
            ),
          ],
          [
            'Field.OrganizationNumber',
            (props) => <Field.OrganizationNumber path="/a" {...props} />,
          ],
          [
            'Field.BankAccountNumber',
            (props) => <Field.BankAccountNumber path="/a" {...props} />,
          ],
          ['Field.Date', (props) => <Field.Date path="/a" {...props} />],
          [
            'Field.Date with range',
            (props) => <Field.Date path="/a" range {...props} />,
          ],
          [
            'Field.DateOfBirth',
            (props) => <Field.DateOfBirth path="/a" {...props} />,
          ],
          [
            'Field.Expiry',
            (props) => <Field.Expiry path="/a" {...props} />,
          ],
          ['Field.Time', (props) => <Field.Time path="/a" {...props} />],
          [
            'Field.String with an async onBlurValidator',
            (props) => (
              <Field.String
                label="With async onBlurValidator"
                path="/a"
                onBlurValidator={async () => undefined}
                {...props}
              />
            ),
          ],
        ]

        it.each(builtInFields)(
          'should not reveal the required error of an untouched %s',
          async (_, renderField) => {
            render(
              <LocaleApp>
                {renderField({ required: true })}
                <Field.String label="Street" path="/street" required />
              </LocaleApp>
            )

            await changeLocale()
            await wait(10)
            expect(statuses()).toEqual([])

            await changeLocale()
            await wait(10)
            expect(statuses()).toEqual([])
          }
        )

        it.each(builtInFields)(
          'should not reveal the required error of an untouched %s with validateInitially={false}',
          async (_, renderField) => {
            render(
              <LocaleApp>
                {renderField({ required: true, validateInitially: false })}
              </LocaleApp>
            )

            // The second change showed the error before
            await changeLocale()
            await wait(10)
            expect(statuses()).toEqual([])

            await changeLocale()
            await wait(10)
            expect(statuses()).toEqual([])
          }
        )

        it('should not reveal the error of an invalid value the user has not touched', async () => {
          render(
            <LocaleApp>
              <Field.String
                label="With onBlurValidator"
                path="/a"
                defaultValue="abc"
                pattern="^z$"
                onBlurValidator={() => undefined}
              />
            </LocaleApp>
          )

          await changeLocale()
          await wait(10)
          expect(statuses()).toEqual([])
        })

        it('should not reveal an onBlurValidator error while the user is still typing', async () => {
          render(
            <LocaleApp>
              <Field.String
                label="With onBlurValidator"
                path="/withValidator"
                onBlurValidator={(value: string) =>
                  value === 'x' ? new Error('Blur error') : undefined
                }
              />
            </LocaleApp>
          )

          const input = document.querySelector('input')
          await userEvent.type(input, 'x')
          expect(statuses()).toEqual([])

          // Change the locale without a blur on the field
          fireEvent.click(document.querySelector('button#change-locale'))
          await wait(10)
          expect(statuses()).toEqual([])

          // The error still shows on blur
          fireEvent.blur(input)
          await waitFor(() => {
            expect(statuses()).toEqual(['Blur error'])
          })
        })

        it('should not reveal an onBlurValidator error again while the user is typing a new value', async () => {
          render(
            <LocaleApp>
              <Field.Name.First path="/firstName" />
            </LocaleApp>
          )

          const input = document.querySelector('input')
          await userEvent.type(input, '1')
          fireEvent.blur(input)
          await waitFor(() => {
            expect(statuses()).toEqual([nb.FirstName.errorPattern])
          })

          // The error is hidden while the user types a new value
          fireEvent.focus(input)
          await userEvent.type(input, '2')
          expect(statuses()).toEqual([])

          // Change the locale without a blur on the field
          fireEvent.click(document.querySelector('button#change-locale'))
          await wait(10)
          expect(statuses()).toEqual([])

          // The error shows again on blur, in the new locale
          fireEvent.blur(input)
          await waitFor(() => {
            expect(statuses()).toEqual([en.FirstName.errorPattern])
          })
        })

        it('should translate a visible required error of a field with an onBlurValidator', async () => {
          render(
            <LocaleApp>
              <Field.String
                label="With onBlurValidator"
                path="/withValidator"
                required
                onBlurValidator={() => undefined}
              />
            </LocaleApp>
          )

          const input = document.querySelector('input')
          await userEvent.type(input, 'a{Backspace}')
          fireEvent.blur(input)

          await waitFor(() => {
            expect(statuses()).toEqual([nb.Field.errorRequired])
          })

          await changeLocale()
          await waitFor(() => {
            expect(statuses()).toEqual([en.Field.errorRequired])
          })

          await changeLocale()
          await waitFor(() => {
            expect(statuses()).toEqual([nb.Field.errorRequired])
          })
        })

        it('should translate visible errors after a submit', async () => {
          render(
            <LocaleApp>
              <Field.Name.First path="/firstName" required />
              <Field.String label="Street" path="/street" required />
              <Form.SubmitButton />
            </LocaleApp>
          )

          await userEvent.click(
            document.querySelector('button[type="submit"]')
          )
          await waitFor(() => {
            expect(statuses()).toEqual([
              nb.FirstName.errorRequired,
              nb.Field.errorRequired,
            ])
          })

          await changeLocale()
          await waitFor(() => {
            expect(statuses()).toEqual([
              en.FirstName.errorRequired,
              en.Field.errorRequired,
            ])
          })
        })

        it('should translate and keep a visible onBlurValidator error', async () => {
          render(
            <LocaleApp>
              <Field.Name.First path="/firstName" />
            </LocaleApp>
          )

          const input = document.querySelector('input')
          await userEvent.type(input, '1')
          fireEvent.blur(input)

          await waitFor(() => {
            expect(statuses()).toEqual([nb.FirstName.errorPattern])
          })

          await changeLocale()
          await waitFor(() => {
            expect(statuses()).toEqual([en.FirstName.errorPattern])
          })
        })

        it('should still block submit and show the hidden required error after the locale changed', async () => {
          render(
            <LocaleApp>
              <Field.Name.First path="/firstName" required />
              <Form.SubmitButton />
            </LocaleApp>
          )

          await changeLocale()
          await wait(10)
          expect(statuses()).toEqual([])

          await userEvent.click(
            document.querySelector('button[type="submit"]')
          )

          await waitFor(() => {
            expect(statuses()).toEqual([en.FirstName.errorRequired])
          })
        })
      })

      it.each([
        [
          'a message key',
          () => new FormError('Field.errorRequired'),
          nb.Field.errorRequired,
          en.Field.errorRequired,
        ],
        [
          'a message key with values',
          () =>
            new FormError('NumberField.errorMaximum', {
              messageValues: { maximum: '5' },
            }),
          nb.NumberField.errorMaximum.replace('{maximum}', '5'),
          en.NumberField.errorMaximum.replace('{maximum}', '5'),
        ],
      ])(
        'should translate a given FormError with %s again when the locale changes',
        (_, createError, nbMessage, enMessage) => {
          // The same instance in every render
          const error = createError()
          const MockComponent = () => {
            const props = useFieldProps({ error })
            return (
              <output className="error-message">
                {getError(props.error)?.message}
              </output>
            )
          }
          const message = () =>
            document.querySelector('.error-message').textContent

          const { rerender } = render(
            <Provider locale="nb-NO">
              <MockComponent />
            </Provider>
          )
          expect(message()).toBe(nbMessage)

          rerender(
            <Provider locale="en-GB">
              <MockComponent />
            </Provider>
          )
          expect(message()).toBe(enMessage)

          rerender(
            <Provider locale="nb-NO">
              <MockComponent />
            </Provider>
          )
          expect(message()).toBe(nbMessage)

          // A message that the app changes after it was translated is the new key
          error.message = 'Field.errorPattern'
          rerender(
            <Provider locale="en-GB">
              <MockComponent />
            </Provider>
          )
          expect(message()).toBe(en.Field.errorPattern)
        }
      )

      it('should not warn when error already contains a localized sentence with a period', () => {
        const log = spyOnEufemiaWarn()

        const { result } = renderHook(() =>
          useFieldProps({
            error: new FormError(nb.Field.errorRequired),
          })
        )

        expect(getError(result.current.error).message).toBe(
          nb.Field.errorRequired
        )
        expect(log).not.toHaveBeenCalledWith(
          expect.anything(),
          expect.stringContaining('Could not resolve translation key')
        )

        log.mockRestore()
      })

      it('should interpolate placeholders when error already contains a localized template', () => {
        const log = spyOnEufemiaWarn()

        const { result } = renderHook(() =>
          useFieldProps({
            error: new FormError(nb.StringField.errorMinLength, {
              messageValues: {
                minLength: '6',
              },
            }),
          })
        )

        expect(getError(result.current.error).message).toBe(
          nb.StringField.errorMinLength.replace('{minLength}', '6')
        )
        expect(log).not.toHaveBeenCalledWith(
          expect.anything(),
          expect.stringContaining('Could not resolve translation key')
        )

        log.mockRestore()
      })

      it('should render error message given as JSX', () => {
        const wrapper = ({ children }) => (
          <FieldBlock>{children}</FieldBlock>
        )

        const errorMessages = {
          'MyCustom.message': (
            <>
              A <strong>formatted</strong> error message
            </>
          ),
        }
        const error = new FormError('MyCustom.message')

        const { rerender } = renderHook(
          (props: any) => useFieldProps(props),
          {
            initialProps: {
              error,
              errorMessages,
            },
            wrapper,
          }
        )

        expect(
          document.querySelector('.dnb-form-status__text').innerHTML
        ).toBe('A <strong>formatted</strong> error message')
        expect(
          document.querySelector('.dnb-form-status').textContent
        ).toBe('A formatted error message')

        rerender({ error: undefined, errorMessages })

        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      })
    })

    it('should validate required when value is empty string', () => {
      const { result } = renderHook(() =>
        useFieldProps({
          value: '',
          required: true,
          validateInitially: true,
        })
      )
      expect(result.current.error).toBeInstanceOf(Error)
    })

    it('should validate "validateRequired"', async () => {
      const validateRequired = vi.fn((v, { emptyValue, required }) => {
        return required && emptyValue === 'empty' && v > 1
          ? new FormError('Field.errorRequired')
          : undefined
      })
      const onChange = vi.fn()
      const onBlur = vi.fn()

      const { result } = renderHook(() =>
        useFieldProps({
          value: 1,
          required: true,
          emptyValue: 'empty',
          validateInitially: true,
          validateRequired,
          errorMessages: {
            'Field.errorRequired': 'Show this message',
          },
          onChange,
          onBlur,
        })
      )

      const { handleChange } = result.current

      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })

      act(() => {
        handleChange(2)
      })

      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(Error)
        expect(getError(result.current.error).message).toBe(
          'Show this message'
        )
      })

      act(() => {
        handleChange(1)
      })

      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })
    })

    it('should return error when required is set and the value is empty', async () => {
      const { result } = renderHook(() =>
        useFieldProps({
          value: undefined,
          required: true,
          validateInitially: true,
        })
      )
      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(Error)
      })
    })

    describe('disabled and readOnly', () => {
      it('should skip validation when disabled is given', async () => {
        const { result, rerender } = renderHook(
          (props: any) => useFieldProps(props),
          {
            initialProps: {
              path: '/foo',
              value: '',
              required: true,
              validateInitially: true,
            },
          }
        )

        expect(result.current.error).toBeInstanceOf(Error)

        rerender({
          disabled: true,
        } as any)

        expect(result.current.error).toBeUndefined()
      })

      it('should skip validation when readOnly is given', async () => {
        const { result, rerender } = renderHook(
          (props: any) => useFieldProps(props),
          {
            initialProps: {
              path: '/foo',
              value: '',
              required: true,
              validateInitially: true,
            },
          }
        )

        expect(result.current.error).toBeInstanceOf(Error)

        rerender({
          readOnly: true,
        } as any)

        expect(result.current.error).toBeUndefined()
      })
    })
  })

  describe('onBlur', () => {
    it('should provide "additionalArgs" to onBlur', () => {
      const onBlur: OnChange<unknown> = vi.fn()

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onBlur,
          value: '',
          foo: 'bar',
        },
      })

      const { handleChange, handleBlur } = result.current

      expect(onBlur).toHaveBeenCalledTimes(0)

      act(() => {
        handleChange('123')
        handleBlur()
      })

      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenCalledWith(
        '123',
        expect.objectContaining({
          props: expect.objectContaining({ foo: 'bar' }),
        })
      )
    })
  })

  describe('onFocus', () => {
    it('should provide "additionalArgs" to onFocus', () => {
      const onFocus: OnChange<unknown> = vi.fn()

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onFocus,
          value: '',
          foo: 'bar',
        },
      })

      const { handleChange, handleFocus } = result.current

      expect(onFocus).toHaveBeenCalledTimes(0)

      act(() => {
        handleChange('123')
        handleFocus()
      })

      expect(onFocus).toHaveBeenCalledTimes(1)
      expect(onFocus).toHaveBeenCalledWith(
        '123',
        expect.objectContaining({
          props: expect.objectContaining({ foo: 'bar' }),
        })
      )
    })
  })

  describe('with sync onChange', () => {
    it('should provide "additionalArgs" to onChange', () => {
      const onChange: OnChange<unknown> = vi.fn()

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange,
          value: '',
          foo: 'bar',
        },
      })

      const { handleChange } = result.current

      expect(onChange).toHaveBeenCalledTimes(0)

      act(() => {
        handleChange('456')
      })

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith(
        '456',
        expect.objectContaining({
          props: expect.objectContaining({ foo: 'bar' }),
        })
      )
    })
  })

  describe('with async onChange', () => {
    const validateBlur = async (result, value) => {
      act(() => {
        result.current.handleChange(value)
        result.current.handleBlur()
      })
    }

    it('should not set fieldState on rerender or on blur', async () => {
      const onChange: OnChange<unknown> = async () => {
        return null
      }

      const { result, rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            onChange,
            value: '',
          },
        }
      )

      expect(result.current.fieldState).toBeUndefined()

      act(() => {
        result.current.handleBlur()
      })

      expect(result.current.fieldState).toBe(undefined)

      rerender({
        onChange,
        value: '456',
      })

      expect(result.current.fieldState).toBe(undefined)
    })

    it('should set fieldState to pending and success on changes', async () => {
      const onChange: OnChange<unknown> = async () => {
        return null
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange,
        },
      })

      const { handleChange } = result.current

      expect(result.current.fieldState).toBeUndefined()

      act(() => {
        handleChange('123')
      })

      expect(result.current.fieldState).toBe('pending')

      await waitFor(() => {
        expect(result.current.fieldState).toBe('complete')
      })

      act(() => {
        handleChange('456')
      })

      expect(result.current.fieldState).toBe('pending')

      await waitFor(() => {
        expect(result.current.fieldState).toBe('complete')
      })
    })

    it('should set fieldState to complete when error returned from onChange', async () => {
      const onChange: OnChange<unknown> = async () => {
        await wait(1)

        return new Error('Error message')
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange,
        },
      })

      const { handleChange } = result.current

      expect(result.current.fieldState).toBeUndefined()

      act(() => {
        handleChange('123')
      })

      expect(result.current.fieldState).toBe('pending')
      expect(result.current.error).toBeUndefined()

      await waitFor(() => {
        expect(result.current.fieldState).toBe('error')
        expect(result.current.error).toBeInstanceOf(Error)
      })

      act(() => {
        handleChange('456')
      })

      expect(result.current.fieldState).toBe('pending')
      expect(result.current.error).toBeUndefined()

      await waitFor(() => {
        expect(result.current.fieldState).toBe('error')
        expect(result.current.error).toBeInstanceOf(Error)
      })
    })

    it('should validate "onChangeValidator" before onChange call', async () => {
      const events = []

      const onChange: OnChange<unknown> = async (value) => {
        events.push('onChange')

        if (value === '456') {
          return { success: 'saved' } as const
        }

        return undefined
      }
      const onChangeValidator = async () => {
        events.push('onChangeValidator')
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange,
          onChangeValidator,
          value: '',
        },
      })

      expect(result.current.fieldState).toBeUndefined()

      await validateBlur(result, '123')

      expect(result.current.fieldState).toBe('pending')
      expect(events).toEqual(['onChangeValidator'])

      await waitFor(() => {
        expect(result.current.fieldState).toBe('complete')
        expect(events).toEqual(['onChangeValidator', 'onChange'])
      })

      // Reset events
      events.splice(0, events.length)

      await validateBlur(result, '456')

      expect(result.current.fieldState).toBe('pending')
      expect(events).toEqual(['onChangeValidator'])

      await waitFor(() => {
        expect(result.current.fieldState).toBe('success')
        expect(events).toEqual(['onChangeValidator', 'onChange'])
      })
    })

    it('should validate "onBlurValidator" before onChange call', async () => {
      const events = []

      const onChange: OnChange<unknown> = async (value) => {
        events.push('onChange')

        if (value === '456') {
          return { success: 'saved' } as const
        }

        return undefined
      }
      const onBlurValidator = async () => {
        events.push('onBlurValidator')
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange,
          onBlurValidator,
          value: '',
        },
      })

      expect(result.current.fieldState).toBeUndefined()

      await validateBlur(result, '123')

      expect(result.current.fieldState).toBe('pending')
      expect(events).toEqual(['onBlurValidator'])

      await waitFor(() => {
        expect(result.current.fieldState).toBe('complete')
        expect(events).toEqual(['onBlurValidator', 'onChange'])
      })

      // Reset events
      events.splice(0, events.length)

      await validateBlur(result, '456')

      expect(result.current.fieldState).toBe('pending')
      expect(events).toEqual(['onBlurValidator'])

      await waitFor(() => {
        expect(result.current.fieldState).toBe('success')
        expect(events).toEqual(['onBlurValidator', 'onChange'])
      })
    })

    it('should set "disabled" on blur when "onBlurValidator" and async onChange is given', async () => {
      const onChange: OnChange<unknown> = async () => null
      const onChangeValidator = async () => null
      const onBlurValidator = async () => null

      const { result, rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            onChange,
            onChangeValidator,
            onBlurValidator,
          },
        }
      )

      expect(result.current.disabled).toBeUndefined()

      act(() => {
        result.current.handleChange('123')
      })

      expect(result.current.disabled).toBeUndefined()

      await waitFor(() => {
        expect(result.current.disabled).toBeUndefined()
      })

      act(() => {
        result.current.handleChange('456')
      })

      expect(result.current.disabled).toBeUndefined()

      await waitFor(() => {
        expect(result.current.disabled).toBeUndefined()
      })

      rerender({
        onChange,
        onChangeValidator: undefined,
        onBlurValidator,
      })

      act(() => {
        result.current.handleChange('789')
      })

      expect(result.current.disabled).toBeUndefined()

      act(() => {
        result.current.handleBlur()
      })

      expect(result.current.disabled).toBeTruthy()

      await waitFor(() => {
        expect(result.current.disabled).toBeUndefined()
      })
    })

    it('should validate "onChangeValidator" and "onBlurValidator" before onChange call', async () => {
      const events = []

      const onChange: OnChange<unknown> = async (value) => {
        events.push('onChange')

        if (value === '456') {
          return { success: 'saved' } as const
        }

        return undefined
      }
      const onChangeValidator = async () => {
        events.push('onChangeValidator')
      }
      const onBlurValidator = async () => {
        events.push('onBlurValidator')
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange,
          onChangeValidator,
          onBlurValidator,
          value: '',
        },
      })

      expect(result.current.fieldState).toBeUndefined()

      await validateBlur(result, '123')

      expect(result.current.fieldState).toBe('pending')
      expect(events).toEqual(['onChangeValidator', 'onBlurValidator'])

      await waitFor(() => {
        expect(result.current.fieldState).toBe('complete')
        expect(events).toEqual([
          'onChangeValidator',
          'onBlurValidator',
          'onChange',
        ])
      })

      // Reset events
      events.splice(0, events.length)

      await validateBlur(result, '456')

      expect(result.current.fieldState).toBe('pending')
      expect(events).toEqual(['onChangeValidator', 'onBlurValidator'])

      await waitFor(() => {
        expect(result.current.fieldState).toBe('success')
        expect(events).toEqual([
          'onChangeValidator',
          'onBlurValidator',
          'onChange',
        ])
      })
    })

    it('should skip onChange call when "onChangeValidator" returns error', async () => {
      const events = []
      const onChange: OnChange<unknown> = async () => {
        events.push('onChange')
      }
      const onChangeValidator = async () => {
        events.push('onChangeValidator')

        return new Error('Error message')
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange,
          onChangeValidator,
          value: '',
        },
      })

      expect(result.current.fieldState).toBeUndefined()

      await validateBlur(result, '123')

      expect(result.current.fieldState).toBe('pending')
      expect(events).toEqual(['onChangeValidator'])

      await waitFor(() => {
        expect(result.current.fieldState).toBe('error')
      })

      // Reset events
      events.splice(0, events.length)

      await validateBlur(result, '456')

      expect(result.current.fieldState).toBe('pending')
      expect(events).toEqual(['onChangeValidator'])

      await waitFor(() => {
        expect(result.current.fieldState).toBe('error')
        expect(events).toEqual(['onChangeValidator'])
      })
    })

    it('should skip onChange call when "onBlurValidator" returns error', async () => {
      const events = []
      const onChange: OnChange<unknown> = vi.fn(async () => {
        events.push('onChange')
      })
      const onBlurValidator = vi.fn(async () => {
        events.push('onBlurValidator')

        return new Error('Error message')
      })

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange,
          onBlurValidator,
          value: '',
        },
      })

      expect(result.current.fieldState).toBeUndefined()

      await validateBlur(result, '123')

      expect(result.current.fieldState).toBe('pending')
      expect(events).toEqual(['onBlurValidator'])

      await waitFor(() => {
        expect(getError(result.current.error).message).toBe(
          'Error message'
        )
        expect(result.current.fieldState).toBe('complete')
      })

      // Reset events
      events.splice(0, events.length)

      await validateBlur(result, '456')

      expect(result.current.fieldState).toBe('pending')
      expect(events).toEqual(['onBlurValidator'])

      await waitFor(() => {
        expect(getError(result.current.error).message).toBe(
          'Error message'
        )
        expect(result.current.fieldState).toBe('complete')
        expect(events).toEqual(['onBlurValidator'])
      })

      expect(onChange).not.toHaveBeenCalled()
      expect(onBlurValidator).toHaveBeenCalledTimes(2)
    })

    it('should yield error object when returned by async onChange', async () => {
      const onChange: OnChange<unknown> = async () => {
        return new Error('Error message')
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange,
        },
      })

      const { handleChange } = result.current

      act(() => {
        handleChange('123')
      })

      expect(result.current.error).toBeUndefined()

      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(Error)
      })
    })

    it.each([
      ['the older call finishes first', ['bad', 'ok']],
      ['the newer call finishes first', ['ok', 'bad']],
    ])(
      'should only use the result of the latest async onChange when %s',
      async (_, order) => {
        const onSubmit = vi.fn()
        const resolvers: Record<string, () => void> = {}
        const onChange = async (value: string) => {
          await new Promise<void>((resolve) => {
            resolvers[value] = resolve
          })

          return value === 'bad' ? new Error('Save failed') : undefined
        }

        render(
          <Form.Handler onSubmit={onSubmit}>
            <Field.String path="/myValue" onChange={onChange} />
          </Form.Handler>
        )

        const input = document.querySelector('input')

        fireEvent.change(input, { target: { value: 'bad' } })
        await waitFor(() => {
          expect(resolvers.bad).toBeDefined()
        })
        fireEvent.change(input, { target: { value: 'ok' } })
        await waitFor(() => {
          expect(resolvers.ok).toBeDefined()
        })

        for (const value of order) {
          await act(async () => {
            resolvers[value]()
          })
        }

        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()

        fireEvent.submit(document.querySelector('form'))
        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })
        expect(onSubmit.mock.calls[0][0]).toEqual({ myValue: 'ok' })
      }
    )

    it('should wait for both "onChangeValidator" and "onBlurValidator" and DataContext onChange before local onChange call', async () => {
      const events = []
      const path = '/foo'

      const onChange: OnChange<unknown> = async () => {
        events.push('onChangeField')
      }
      const onChangeForm: OnChange<{ foo: string }> = async ({ foo }) => {
        events.push('onChangeForm')

        if (foo === '456') {
          return { success: 'saved' } as const
        } else {
          return new Error('Error message')
        }
      }
      const onChangeValidator = async () => {
        events.push('onChangeValidator')
      }
      const onBlurValidator = async () => {
        events.push('onBlurValidator')
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange,
          onChangeValidator,
          onBlurValidator,
          path,
          value: '',
        },
        wrapper: ({ children }) => {
          return <Provider onChange={onChangeForm}>{children}</Provider>
        },
      })

      expect(result.current.fieldState).toBeUndefined()

      await validateBlur(result, '123')

      expect(result.current.fieldState).toBe('pending')
      expect(events).toEqual(['onChangeValidator', 'onBlurValidator'])

      await waitFor(() => {
        expect(result.current.fieldState).toBe('error')
        expect(events).toEqual([
          'onChangeValidator',
          'onBlurValidator',
          'onChangeForm',
        ])
      })

      // Reset events
      events.splice(0, events.length)

      await validateBlur(result, '456')

      expect(result.current.fieldState).toBe('pending')
      expect(events).toEqual(['onChangeValidator', 'onBlurValidator'])

      await waitFor(() => {
        expect(result.current.fieldState).toBe('success')
        expect(events).toEqual([
          'onChangeValidator',
          'onBlurValidator',
          'onChangeForm',
          'onChangeField',
        ])
      })
    })

    it('should handle gracefully the "onChangeValidator" and "onBlurValidator" and DataContext "onChange" and before the local onChange call', async () => {
      const events = []
      const path = '/foo'

      const onChangeField: OnChange<string> = async (value) => {
        events.push('onChangeField')

        if (value === 'invalid') {
          return new Error('Error message by onChangeField')
        }

        return { success: 'saved' } as const
      }
      const onChangeForm: OnChange<{ foo: string }> = async ({ foo }) => {
        events.push('onChangeForm')

        if (foo === 'invalid') {
          return new Error('Error message by onChangeForm')
        }

        return { success: 'saved' } as const
      }
      const onChangeValidator = async (value) => {
        events.push('onChangeValidator')

        if (value === 'invalid') {
          return new Error('Error message by onChangeValidator')
        }

        return undefined
      }
      const onBlurValidator = async (value) => {
        events.push('onBlurValidator')

        if (value === 'invalid') {
          return new Error('Error message by onBlurValidator')
        }

        return undefined
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange: onChangeField,
          onChangeValidator,
          onBlurValidator,
          path,
          value: '',
        },
        wrapper: ({ children }) => {
          return <Provider onChange={onChangeForm}>{children}</Provider>
        },
      })

      expect(events).toEqual([])
      expect(result.current.fieldState).toBeUndefined()
      expect(result.current.error).toBeUndefined()

      act(() => {
        result.current.handleChange('valid')
      })

      expect(result.current.fieldState).toBe('pending')
      expect(result.current.error).toBeUndefined()

      await waitFor(() => {
        expect(events).toEqual([
          'onChangeValidator',
          'onChangeForm',
          'onChangeField',
        ])
        expect(result.current.fieldState).toBe('success')
        expect(result.current.error).toBeUndefined()
      })

      act(() => {
        result.current.handleBlur()
      })

      expect(result.current.fieldState).toBe('pending')

      await waitFor(() => {
        expect(events).toEqual([
          'onChangeValidator',
          'onChangeForm',
          'onChangeField',
          'onBlurValidator',
        ])
        expect(result.current.fieldState).toBe('complete')
        expect(result.current.error).toBeUndefined()
      })

      // Reset events
      events.splice(0, events.length)

      act(() => {
        result.current.handleChange('invalid')
      })

      expect(events).toEqual(['onChangeValidator'])
      expect(result.current.fieldState).toBe('pending')
      expect(result.current.error).toBeUndefined()

      await waitFor(() => {
        expect(events).toEqual(['onChangeValidator'])
        expect(result.current.fieldState).toBe('error')
        expect(result.current.error).toBeInstanceOf(Error)
      })

      act(() => {
        result.current.handleBlur()
      })

      expect(result.current.fieldState).toBe('pending')
      expect(result.current.error).toBeInstanceOf(Error)
      expect(getError(result.current.error).message).toBe(
        'Error message by onChangeValidator'
      )

      await waitFor(() => {
        expect(events).toEqual(['onChangeValidator', 'onBlurValidator'])
        expect(result.current.fieldState).toBe('error')
        expect(result.current.error).toBeInstanceOf(Error)
        expect(getError(result.current.error).message).toBe(
          'Error message by onBlurValidator'
        )
      })

      // Reset events
      events.splice(0, events.length)

      act(() => {
        result.current.handleChange('valid')
      })

      expect(events).toEqual(['onChangeValidator'])
      expect(result.current.fieldState).toBe('pending')
      expect(result.current.error).toBeUndefined()

      await waitFor(() => {
        expect(events).toEqual([
          'onChangeValidator',
          'onChangeForm',
          'onChangeField',
        ])
        expect(result.current.fieldState).toBe('success')
        expect(result.current.error).toBeUndefined()
      })

      // Reset events
      events.splice(0, events.length)

      act(() => {
        result.current.handleBlur()
      })

      expect(events).toEqual(['onBlurValidator'])
      expect(result.current.fieldState).toBe('pending')
      expect(result.current.error).toBeUndefined()

      await waitFor(() => {
        expect(events).toEqual(['onBlurValidator'])
        expect(result.current.fieldState).toBe('complete')
        expect(result.current.error).toBeUndefined()
      })
    })

    it('should have correct order for when calling the "onChangeValidator" (if initiated and "onBlurValidator") and DataContext "onChange", before the local onChange call', async () => {
      const events = []
      const path = '/foo'

      const onChangeField: OnChange<string> = async (value) => {
        events.push('onChangeField')

        if (value === 'invalid-onChangeField') {
          return new Error('Error in onChangeField')
        }

        if (value !== 'invalid-onChangeForm') {
          return { success: 'saved' } as const
        }

        return undefined
      }
      const onChangeForm: OnChange<{ foo: string }> = async ({ foo }) => {
        events.push('onChangeForm')

        if (foo === 'invalid-onChangeForm') {
          return new Error('Error in onChangeForm')
        }

        if (foo !== 'invalid-onChangeField') {
          return { success: 'saved' } as const
        }

        return undefined
      }
      const onChangeValidator = async (value) => {
        events.push('onChangeValidator')

        if (value === 'invalid-onChangeValidator') {
          return new Error('Error in onChangeValidator')
        }

        return undefined
      }
      const onBlurValidator = async (value) => {
        events.push('onBlurValidator')

        if (value === 'invalid-onBlurValidator') {
          return new Error('Error in onBlurValidator')
        }

        return undefined
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange: onChangeField,
          onChangeValidator,
          onBlurValidator,
          path,
          value: '',
        },
        wrapper: ({ children }) => {
          return <Provider onChange={onChangeForm}>{children}</Provider>
        },
      })

      /**
       * The order we test in is:
       *
       * - onChangeValidator
       * - onBlurValidator (if initiated)
       * - onChangeForm
       * - onChangeField
       */

      expect(events).toEqual([])
      expect(result.current.fieldState).toBeUndefined()

      act(() => {
        result.current.handleChange('valid')
      })

      expect(result.current.fieldState).toBe('pending')

      await waitFor(() => {
        expect(events).toEqual([
          'onChangeValidator',
          'onChangeForm',
          'onChangeField',
        ])
        expect(result.current.fieldState).toBe('success')
        expect(result.current.error).toBeUndefined()
      })

      act(() => {
        result.current.handleBlur()
      })

      expect(result.current.fieldState).toBe('pending')

      await waitFor(() => {
        expect(events).toEqual([
          'onChangeValidator',
          'onChangeForm',
          'onChangeField',
          'onBlurValidator',
        ])
        expect(result.current.fieldState).toBe('complete')
        expect(result.current.error).toBeUndefined()
      })

      // Reset events
      events.splice(0, events.length)

      act(() => {
        result.current.handleChange('invalid-onChangeValidator')
      })

      expect(events).toEqual(['onChangeValidator'])
      expect(result.current.fieldState).toBe('pending')
      expect(result.current.error).toBeUndefined()

      await waitFor(() => {
        expect(events).toEqual(['onChangeValidator'])
        expect(result.current.fieldState).toBe('error')
        expect(getError(result.current.error).message).toBe(
          'Error in onChangeValidator'
        )
      })

      // Reset events
      events.splice(0, events.length)

      act(() => {
        result.current.handleChange('invalid-onBlurValidator')
      })

      expect(events).toEqual(['onChangeValidator'])

      await waitFor(() => {
        expect(events).toEqual([
          'onChangeValidator',
          'onChangeForm',
          'onChangeField',
        ])
        expect(result.current.fieldState).toBe('success')
      })

      act(() => {
        result.current.handleBlur()
      })

      expect(result.current.fieldState).toBe('pending')

      await waitFor(() => {
        expect(events).toEqual([
          'onChangeValidator',
          'onChangeForm',
          'onChangeField',
          'onBlurValidator',
        ])
        expect(result.current.fieldState).toBe('error')
        expect(getError(result.current.error).message).toBe(
          'Error in onBlurValidator'
        )
      })

      // Reset events
      events.splice(0, events.length)

      act(() => {
        result.current.handleChange('invalid-onChangeForm')
      })

      expect(events).toEqual(['onChangeValidator'])

      expect(result.current.fieldState).toBe('pending')

      await waitFor(() => {
        expect(events).toEqual(['onChangeValidator', 'onChangeForm'])
        expect(result.current.fieldState).toBe('error')
        expect(getError(result.current.error).message).toBe(
          'Error in onChangeForm'
        )
      })

      // Reset events
      events.splice(0, events.length)

      act(() => {
        result.current.handleChange('invalid-onChangeField')
      })

      expect(events).toEqual(['onChangeValidator'])

      expect(result.current.fieldState).toBe('pending')

      await waitFor(() => {
        expect(events).toEqual([
          'onChangeValidator',
          'onChangeForm',
          'onChangeField',
        ])
        expect(result.current.fieldState).toBe('error')
        expect(getError(result.current.error).message).toBe(
          'Error in onChangeField'
        )
      })

      // Reset events
      events.splice(0, events.length)

      act(() => {
        result.current.handleChange('invalid-onBlurValidator')
      })

      expect(events).toEqual(['onChangeValidator'])

      await waitFor(() => {
        expect(events).toEqual([
          'onChangeValidator',
          'onChangeForm',
          'onChangeField',
        ])
        expect(result.current.fieldState).toBe('success')
      })

      act(() => {
        result.current.handleBlur()
      })

      await waitFor(() => {
        expect(events).toEqual([
          'onChangeValidator',
          'onChangeForm',
          'onChangeField',
          'onBlurValidator',
        ])
        expect(result.current.fieldState).toBe('error')
        expect(getError(result.current.error).message).toBe(
          'Error in onBlurValidator'
        )
      })
    })

    it('should set info, warning and error when returned by async onChange', async () => {
      const onChange: OnChange<unknown> = async () => {
        return {
          info: 'Info message',
          warning: 'Warning message',
          error: new Error('Error message'),
        }
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange,
        },
      })

      const { handleChange } = result.current

      act(() => {
        handleChange('123')
      })

      expect(result.current.info).toBeUndefined()
      expect(result.current.warning).toBeUndefined()
      expect(result.current.error).toBeUndefined()

      await waitFor(() => {
        expect(result.current.info).toBe('Info message')
        expect(result.current.warning).toBe('Warning message')
        expect(getError(result.current.error).message).toBe(
          'Error message'
        )
      })
    })

    it('should provide "additionalArgs" to onChange', async () => {
      const onChange: OnChange<unknown> = vi.fn(async () => {
        return null
      })

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChange,
          value: '',
          foo: 'bar',
        },
      })

      const { handleChange } = result.current

      expect(onChange).toHaveBeenCalledTimes(0)

      act(() => {
        handleChange('456')
      })

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(1)
      })
      expect(onChange).toHaveBeenCalledWith(
        '456',
        expect.objectContaining({
          props: expect.objectContaining({ foo: 'bar' }),
        })
      )
    })
  })

  describe('htmlAttributes', () => {
    it('should forward custom aria attributes', async () => {
      const { result } = renderHook(() =>
        useFieldProps({
          'aria-label': 'custom attribute',
        })
      )

      expect(result.current.htmlAttributes).toEqual({
        'aria-label': 'custom attribute',
      })
    })

    it('should combine attributes', async () => {
      const { result } = renderHook(() =>
        useFieldProps({
          id: 'unique',
          error: new Error('error'),
          'aria-describedby': 'existing-id',
        })
      )

      expect(result.current.htmlAttributes).toEqual({
        'aria-describedby': 'existing-id unique-form-status--error',
        'aria-invalid': 'true',
      })
    })

    it('should remove aria-invalid when the error is gone and the props stay the same', () => {
      const props = {
        required: true,
        validateInitially: true,
        value: undefined,
      }
      const { result } = renderHook(() => useFieldProps(props))

      expect(result.current.htmlAttributes).toEqual({
        'aria-describedby': expect.stringContaining('-form-status--error'),
        'aria-invalid': 'true',
        'aria-required': 'true',
      })

      act(() => {
        result.current.handleChange('a')
      })

      expect(result.current.htmlAttributes).toEqual({
        'aria-required': 'true',
      })
    })

    it('should return false by default', async () => {
      const { result } = renderHook(() =>
        useFieldProps({
          value: undefined,
          validateInitially: true,
        })
      )

      expect(result.current.htmlAttributes).toEqual({})
    })

    it('should return empty htmlAttributes when optional prop is true and required prop is true', async () => {
      const { result } = renderHook(() =>
        useFieldProps({
          value: undefined,
          required: false,
        })
      )

      expect(result.current.htmlAttributes).toEqual({})
      expect(result.current.error).not.toBeInstanceOf(Error)
    })

    describe('required', () => {
      it('should return aria-required=true when required prop is true', async () => {
        const { result } = renderHook(() =>
          useFieldProps({
            value: undefined,
            required: true,
          })
        )

        expect(result.current.error).not.toBeInstanceOf(Error)
        expect(result.current.htmlAttributes).toEqual({
          'aria-required': 'true',
        })
      })

      it('should return aria-required=true when defined in schema', async () => {
        const schema: JSONSchema = {
          type: 'object',
          properties: {
            myField: {
              type: 'string',
            },
          },
          required: ['myField'],
        }

        const { result } = renderHook(() =>
          useFieldProps({
            path: '/myField',
            value: undefined,
            schema,
          })
        )

        expect(result.current.htmlAttributes).toEqual({
          'aria-required': 'true',
        })
      })

      it('should return aria-required=true when required in context schema', async () => {
        const schema: JSONSchema = {
          type: 'object',
          properties: {
            myField: {
              type: 'string',
            },
          },
          required: ['myField'],
        }

        const { result } = renderHook(
          () =>
            useFieldProps({
              path: '/myField',
              value: undefined,
            }),
          {
            wrapper: ({ children }) => {
              const ajv = makeAjvInstance()
              return (
                <Provider schema={schema} ajvInstance={ajv}>
                  {children}
                </Provider>
              )
            },
          }
        )

        expect(result.current.htmlAttributes).toEqual({
          'aria-required': 'true',
        })
      })

      it('should return aria-required=true when required inside nested context schema', async () => {
        const schema: JSONSchema = {
          type: 'object',
          properties: {
            myObject: {
              type: 'object',
              properties: {
                myField: {
                  type: 'string',
                },
              },
              required: ['myField'],
            },
          },
        }

        const { result } = renderHook(
          () =>
            useFieldProps({
              path: '/myObject/myField',
              value: undefined,
            }),
          {
            wrapper: ({ children }) => {
              const ajv = makeAjvInstance()
              return (
                <Provider schema={schema} ajvInstance={ajv}>
                  {children}
                </Provider>
              )
            },
          }
        )

        expect(result.current.htmlAttributes).toEqual({
          'aria-required': 'true',
        })
      })

      it('should resolve required fields inside array item schemas', () => {
        const schema: JSONSchema = {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  requiredField: { type: 'string' },
                  optionalField: { type: 'string' },
                },
                required: ['requiredField'],
              },
            },
          },
        }

        const { result } = renderHook(
          () => ({
            requiredField: useFieldProps({
              itemPath: '/requiredField',
            }),
            optionalField: useFieldProps({
              itemPath: '/optionalField',
            }),
          }),
          {
            wrapper: ({ children }) => (
              <Provider schema={schema} ajvInstance={makeAjvInstance()}>
                <Iterate.Array path="/items" value={[{}]}>
                  {children}
                </Iterate.Array>
              </Provider>
            ),
          }
        )

        expect(result.current.requiredField.htmlAttributes).toEqual({
          'aria-required': 'true',
        })
        expect(result.current.optionalField.htmlAttributes).toEqual({})
      })

      it('should keep fields optional when only a described parent object is required', () => {
        const schema: JSONSchema = {
          type: 'object',
          properties: {
            section: {
              type: 'object',
              properties: {
                optionalField: { type: 'string' },
              },
            },
          },
          required: ['section'],
        }

        const { result } = renderHook(
          () => useFieldProps({ path: '/optionalField' }),
          {
            wrapper: ({ children }) => (
              <Provider schema={schema} ajvInstance={makeAjvInstance()}>
                <SectionContext value={{ path: '/section' }}>
                  {children}
                </SectionContext>
              </Provider>
            ),
          }
        )

        expect(result.current.htmlAttributes).toEqual({})
      })
    })

    it('should return true on required and invalid', async () => {
      const { result } = renderHook(() =>
        useFieldProps({
          id: 'unique',
          value: undefined,
          required: true,
          validateInitially: true,
        })
      )

      expect(result.current.error).toBeInstanceOf(Error)
      expect(result.current.htmlAttributes).toEqual({
        'aria-invalid': 'true',
        'aria-required': 'true',
        'aria-describedby': 'unique-form-status--error',
      })
    })

    it('should return aria-describedby', async () => {
      const { result, rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {},
        }
      )

      expect(result.current.htmlAttributes).toEqual({})

      rerender({ info: 'info' })

      expect(result.current.htmlAttributes).toEqual({
        'aria-describedby': expect.stringMatching(/id-.*-form-status/),
      })

      rerender({ warning: 'warning' })

      expect(result.current.htmlAttributes).toEqual({
        'aria-describedby': expect.stringMatching(/id-.*-form-status/),
      })

      rerender({ error: new Error('error') })

      expect(result.current.htmlAttributes).toEqual({
        'aria-describedby': expect.stringMatching(/id-.*-form-status/),
        'aria-invalid': 'true',
      })

      rerender({})

      expect(result.current.htmlAttributes).toEqual({})
    })

    it('should combine all aria', async () => {
      const { result } = renderHook(() =>
        useFieldProps({ error: new Error('error'), required: true })
      )

      expect(result.current.htmlAttributes).toEqual({
        'aria-describedby': expect.stringMatching(/id-.*-form-status/),
        'aria-invalid': 'true',
        'aria-required': 'true',
      })
    })
  })

  describe('value manipulation with transformers', () => {
    it('should call "transformIn" and "transformOut"', () => {
      const transformIn = vi.fn((v) => v - 1)
      const transformOut = vi.fn((v) => v + 1)
      const onChange = vi.fn()

      const { result } = renderHook(() =>
        useFieldProps({
          value: 1,
          onChange,
          transformIn,
          transformOut,
        })
      )

      const { handleChange } = result.current

      expect(transformIn).toHaveBeenCalledTimes(1)
      expect(transformIn).toHaveBeenLastCalledWith(1)
      expect(transformOut).toHaveBeenCalledTimes(0)

      act(() => {
        handleChange(2)
      })

      expect(transformIn).toHaveBeenCalledTimes(2)
      expect(transformIn).toHaveBeenLastCalledWith(1)
      expect(transformOut).toHaveBeenCalledTimes(2)
      expect(transformOut).toHaveBeenNthCalledWith(1, 2, expect.anything())
      expect(transformOut).toHaveBeenNthCalledWith(2, 2, expect.anything())

      act(() => {
        handleChange(4)
      })

      expect(transformIn).toHaveBeenCalledTimes(3)
      expect(transformIn).toHaveBeenLastCalledWith(1)
      expect(transformOut).toHaveBeenCalledTimes(4)
      expect(transformOut).toHaveBeenNthCalledWith(3, 4, expect.anything())
      expect(transformOut).toHaveBeenNthCalledWith(4, 4, expect.anything())
    })

    it('should call "transformOut" initially when path is given', () => {
      const transformOut = vi.fn((v) => v + 1)

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          path: '/myPath',
          value: 1,
          transformOut,
        },
        wrapper: Provider,
      })

      expect(transformOut).toHaveBeenCalledTimes(1)
      expect(transformOut).toHaveBeenLastCalledWith(1, undefined)
      expect(result.current.dataContext.data).toEqual({
        myPath: 2,
      })
      expect(result.current.value).toEqual(1)
    })

    it('should call "transformOut" initially when "value" is given', () => {
      const transformOut = vi.fn((v) => v + 1)
      const value = 1

      const { result } = renderHook(
        () => useFieldProps({ path: '/foo', transformOut, value }),
        { wrapper: Provider }
      )

      expect(result.current.dataContext.data).toEqual({
        foo: 2,
      })
      expect(result.current.value).toEqual(1)
      expect(transformOut).toHaveBeenCalledTimes(1)
    })

    it('should call "transformOut" initially when "defaultValue" is given', () => {
      const transformOut = vi.fn((v) => v + 1)
      const transformIn = vi.fn((v) => v - 1)
      const defaultValue = 2

      const { result } = renderHook(
        () =>
          useFieldProps({
            path: '/foo',
            transformOut,
            transformIn,
            defaultValue,
          }),
        { wrapper: Provider }
      )

      expect(result.current.dataContext.data).toEqual({
        foo: 2,
      })
      expect(result.current.value).toEqual(1)
      expect(transformOut).toHaveBeenCalledTimes(1)
      expect(transformIn).toHaveBeenCalledTimes(3)
    })

    it('should call "transformIn" and "transformOut" after "fromInput" and "toInput"', () => {
      const transformIn = vi.fn((v) => v - 1)
      const transformOut = vi.fn((v) => v + 1)
      const toInput = vi.fn((v) => v - 1)
      const fromInput = vi.fn((v) => v + 1)
      const onChange = vi.fn()

      const { result } = renderHook(() =>
        useFieldProps({
          value: 1,
          onChange,
          transformIn,
          transformOut,
          fromInput,
          toInput,
        })
      )

      const { handleChange } = result.current

      expect(transformIn).toHaveBeenCalledTimes(1)
      expect(transformIn).toHaveBeenLastCalledWith(1)
      expect(transformOut).toHaveBeenCalledTimes(0)

      act(() => {
        handleChange(2)
      })

      expect(transformIn).toHaveBeenCalledTimes(2)
      expect(transformIn).toHaveBeenLastCalledWith(1)
      expect(transformOut).toHaveBeenCalledTimes(2)
      expect(transformOut).toHaveBeenNthCalledWith(1, 3, expect.anything())
      expect(transformOut).toHaveBeenNthCalledWith(2, 3, expect.anything())

      act(() => {
        handleChange(4)
      })

      expect(transformIn).toHaveBeenCalledTimes(3)
      expect(transformIn).toHaveBeenLastCalledWith(1)
      expect(transformOut).toHaveBeenCalledTimes(4)
      expect(transformOut).toHaveBeenNthCalledWith(3, 5, expect.anything())
      expect(transformOut).toHaveBeenNthCalledWith(4, 5, expect.anything())
    })

    it('should call "fromInput" and "toInput"', () => {
      const fromInput = vi.fn((v) => v + 1)
      const toInput = vi.fn((v) => v - 1)
      const onChange = vi.fn()

      const { result } = renderHook(() =>
        useFieldProps({
          value: 1,
          onChange,
          fromInput,
          toInput,
        })
      )

      const { handleChange } = result.current

      expect(fromInput).toHaveBeenCalledTimes(0)
      expect(toInput).toHaveBeenCalledTimes(1)

      act(() => {
        handleChange(2)
      })

      expect(fromInput).toHaveBeenCalledTimes(1)
      expect(toInput).toHaveBeenCalledTimes(2)
      expect(fromInput).toHaveBeenLastCalledWith(2)
      expect(toInput).toHaveBeenLastCalledWith(3)

      act(() => {
        handleChange(4)
      })

      expect(fromInput).toHaveBeenCalledTimes(2)
      expect(toInput).toHaveBeenCalledTimes(3)
      expect(fromInput).toHaveBeenLastCalledWith(4)
      expect(toInput).toHaveBeenLastCalledWith(5)

      /**
       * NB: "forceUpdate" is initiator that "toInput" is called more often.
       */
    })

    it('should call "toEvent"', () => {
      const toEvent = vi.fn((v) => v + 1)
      const onChange = vi.fn()
      const onFocus = vi.fn()
      const onBlur = vi.fn()

      const { result } = renderHook(() =>
        useFieldProps({
          value: 1,
          toEvent,
          onChange,
          onFocus,
          onBlur,
        })
      )

      const { handleFocus, handleBlur, handleChange } = result.current

      expect(toEvent).toHaveBeenCalledTimes(0)

      act(() => {
        handleFocus()
        handleChange(2)
        handleBlur()
      })

      expect(toEvent).toHaveBeenCalledTimes(3)
      expect(toEvent).toHaveBeenLastCalledWith(2, 'onBlur')

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenLastCalledWith(3, expect.anything())
      expect(onFocus).toHaveBeenCalledTimes(1)
      expect(onFocus).toHaveBeenLastCalledWith(2, expect.anything())
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenLastCalledWith(3, expect.anything())

      act(() => {
        handleFocus()
        handleChange(4)
        handleBlur()
      })

      expect(toEvent).toHaveBeenCalledTimes(6)
      expect(toEvent).toHaveBeenLastCalledWith(4, 'onBlur')

      expect(onChange).toHaveBeenCalledTimes(2)
      expect(onChange).toHaveBeenLastCalledWith(5, expect.anything())
      expect(onFocus).toHaveBeenCalledTimes(2)
      expect(onFocus).toHaveBeenLastCalledWith(3, expect.anything())
      expect(onBlur).toHaveBeenCalledTimes(2)
      expect(onBlur).toHaveBeenLastCalledWith(5, expect.anything())
    })

    it('should call "fromExternal"', () => {
      const fromExternal = vi.fn((v) => v + 1)
      const onChange = vi.fn()
      const onFocus = vi.fn()
      const onBlur = vi.fn()

      const { result } = renderHook(() =>
        useFieldProps({
          value: 1,
          fromExternal,
          onChange,
          onFocus,
          onBlur,
        })
      )

      const { handleFocus, handleBlur, handleChange } = result.current

      expect(fromExternal).toHaveBeenCalledTimes(1)
      expect(fromExternal).toHaveBeenLastCalledWith(1)

      act(() => {
        handleFocus()
        handleChange(2)
        handleBlur()
      })

      expect(fromExternal).toHaveBeenCalledTimes(1)
      expect(fromExternal).toHaveBeenLastCalledWith(1)

      expect(onFocus).toHaveBeenCalledTimes(1)
      expect(onFocus).toHaveBeenLastCalledWith(2, expect.anything())
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenLastCalledWith(2, expect.anything())

      act(() => {
        handleFocus()
        handleChange(4)
        handleBlur()
      })

      expect(fromExternal).toHaveBeenCalledTimes(1)
      expect(fromExternal).toHaveBeenLastCalledWith(1)

      expect(onFocus).toHaveBeenCalledTimes(2)
      expect(onFocus).toHaveBeenLastCalledWith(2, expect.anything())
      expect(onBlur).toHaveBeenCalledTimes(2)
      expect(onBlur).toHaveBeenLastCalledWith(4, expect.anything())

      expect(onChange).toHaveBeenCalledTimes(1)
    })

    it('should call "transformValue"', () => {
      const transformValue = vi.fn((v) => v + 1)

      const { result } = renderHook(() =>
        useFieldProps({
          value: 1,
          transformValue,
        })
      )

      const { handleFocus, handleBlur, handleChange } = result.current

      expect(transformValue).toHaveBeenCalledTimes(0)

      act(() => {
        handleFocus()
        handleChange(2)
        handleBlur()
      })

      expect(transformValue).toHaveBeenCalledTimes(1)
      expect(transformValue).toHaveBeenLastCalledWith(2, 1)

      act(() => {
        handleFocus()
        handleChange(4)
        handleBlur()
      })

      expect(transformValue).toHaveBeenCalledTimes(2)
      expect(transformValue).toHaveBeenLastCalledWith(4, 3)
    })

    it('"provideAdditionalArgs" should provide additional arguments to "onFocus", "onBlur" and "onChange" and "transformOut"', () => {
      const onFocus = vi.fn()
      const onBlur = vi.fn()
      const onChange = vi.fn()
      const transformOut = vi.fn((value) => value + 1)
      const provideAdditionalArgs = vi.fn((value) => {
        return {
          value,
          foo: 'bar',
        }
      })

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          path: '/myPath',
          value: 1,
          onFocus,
          onBlur,
          onChange,
          transformOut,
          provideAdditionalArgs,
        },
        wrapper: Provider,
      })

      const { handleFocus, handleBlur, handleChange } = result.current

      expect(transformOut).toHaveBeenCalledTimes(1)
      expect(transformOut).toHaveBeenLastCalledWith(1, {
        foo: 'bar',
        value: 1,
      })
      expect(result.current.value).toBe(1)
      expect(result.current.dataContext.data).toEqual({
        myPath: 2,
      })

      act(() => {
        handleFocus()
        handleChange(2)
        handleBlur()
      })

      expect(result.current.value).toBe(2)
      expect(result.current.dataContext.data).toEqual({
        myPath: 3,
      })
      expect(transformOut).toHaveBeenCalledTimes(5)
      expect(transformOut).toHaveBeenNthCalledWith(1, 1, {
        value: 1,
        foo: 'bar',
      })
      expect(transformOut).toHaveBeenNthCalledWith(2, 1, {
        value: 1,
        foo: 'bar',
      })
      expect(transformOut).toHaveBeenNthCalledWith(3, 2, {
        value: 2,
        foo: 'bar',
      })
      expect(transformOut).toHaveBeenNthCalledWith(4, 2, {
        value: 2,
        foo: 'bar',
      })
      expect(transformOut).toHaveBeenNthCalledWith(5, 2, {
        value: 2,
        foo: 'bar',
      })
      expect(onFocus).toHaveBeenCalledTimes(1)
      expect(onFocus).toHaveBeenLastCalledWith(2, {
        value: 1,
        foo: 'bar',
      })
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenLastCalledWith(3, {
        value: 2,
        foo: 'bar',
      })
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenLastCalledWith(3, {
        value: 2,
        foo: 'bar',
      })

      act(() => {
        handleFocus()
        handleChange(4)
        handleBlur()
      })

      expect(result.current.value).toBe(4)
      expect(result.current.dataContext.data).toEqual({
        myPath: 5,
      })
      expect(transformOut).toHaveBeenCalledTimes(9)
      expect(transformOut).toHaveBeenLastCalledWith(4, {
        value: 4,
        foo: 'bar',
      })
      expect(onFocus).toHaveBeenCalledTimes(2)
      expect(onFocus).toHaveBeenLastCalledWith(3, {
        value: 2,
        foo: 'bar',
      })
      expect(onBlur).toHaveBeenCalledTimes(2)
      expect(onBlur).toHaveBeenLastCalledWith(5, {
        value: 4,
        foo: 'bar',
      })
      expect(onChange).toHaveBeenCalledTimes(2)
      expect(onChange).toHaveBeenLastCalledWith(5, {
        value: 4,
        foo: 'bar',
      })
    })
  })

  describe('updating internal value', () => {
    it('should update the internal value, but not call any event handler', () => {
      const onFocus = vi.fn()
      const onBlur = vi.fn()
      const onChange = vi.fn()

      const { result } = renderHook(() =>
        useFieldProps({
          value: 'foo',
          onFocus,
          onBlur,
          onChange,
        })
      )

      const { handleFocus, handleBlur, updateValue } = result.current

      act(() => {
        handleFocus()
        handleBlur()
        updateValue('')
      })

      expect(onFocus).toHaveBeenLastCalledWith('foo', expect.anything())
      expect(onBlur).toHaveBeenLastCalledWith('foo', expect.anything())

      act(() => {
        handleFocus()
        updateValue('a')
        handleBlur()
      })

      expect(onFocus).toHaveBeenLastCalledWith('', expect.anything())
      expect(onBlur).toHaveBeenLastCalledWith('a', expect.anything())

      expect(onChange).toHaveBeenCalledTimes(0)
      expect(onFocus).toHaveBeenCalledTimes(2)
      expect(onBlur).toHaveBeenCalledTimes(2)
    })

    it('should not call fromInput', () => {
      const fromInput = vi.fn((v) => v)
      const toInput = vi.fn((v) => v)
      const onChange = vi.fn()

      const { result } = renderHook(() =>
        useFieldProps({
          value: 'foo',
          onChange,
          fromInput,
          toInput,
        })
      )

      const { updateValue, handleChange } = result.current

      act(() => {
        updateValue('')
      })

      expect(fromInput).toHaveBeenCalledTimes(0)

      act(() => {
        updateValue('bar')
      })

      expect(fromInput).toHaveBeenCalledTimes(0)
      expect(onChange).toHaveBeenCalledTimes(0)

      act(() => {
        handleChange('')
      })

      expect(fromInput).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledTimes(1)

      act(() => {
        updateValue('unchanged')
      })

      expect(fromInput).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledTimes(1)

      act(() => {
        handleChange('unchanged')
      })

      expect(fromInput).toHaveBeenCalledTimes(2)
      expect(toInput).toHaveBeenCalledTimes(5)
      expect(onChange).toHaveBeenCalledTimes(1)
    })

    it('should update the internal value and run error validation', async () => {
      const onFocus = vi.fn()
      const onBlur = vi.fn()
      const onChange = vi.fn()

      const { result } = renderHook(() =>
        useFieldProps({
          value: 'foo',
          emptyValue: '',
          onFocus,
          onBlur,
          onChange,
          required: true,
        })
      )

      const { handleFocus, handleBlur, updateValue } = result.current

      act(() => {
        handleFocus()
        handleBlur()
        updateValue('')
      })

      expect(onFocus).toHaveBeenLastCalledWith('foo', expect.anything())
      expect(onBlur).toHaveBeenLastCalledWith('foo', expect.anything())

      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(Error)
      })

      act(() => {
        handleFocus()
        updateValue('a')
        handleBlur()
      })

      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })

      expect(onFocus).toHaveBeenLastCalledWith('', expect.anything())
      expect(onBlur).toHaveBeenLastCalledWith('a', expect.anything())

      expect(onChange).toHaveBeenCalledTimes(0)
      expect(onFocus).toHaveBeenCalledTimes(2)
      expect(onBlur).toHaveBeenCalledTimes(2)
    })
  })

  it('should return "hasError" when outer FieldBlocks as error', () => {
    let hasOuterError = false
    const MockComponent = (props) => {
      const { hasError } = useFieldProps(props)
      hasOuterError = hasError
      return null
    }

    const { rerender } = render(
      <FieldBlock error={new Error('Error message')}>
        <MockComponent />
      </FieldBlock>
    )

    expect(hasOuterError).toBeTruthy()

    rerender(
      <FieldBlock>
        <MockComponent />
      </FieldBlock>
    )

    expect(hasOuterError).toBeFalsy()
  })

  it('should translate required error', () => {
    const { result } = renderHook(
      () =>
        useFieldProps({
          validateInitially: true,
          required: true,
        }),
      {
        wrapper: ({ children }) => (
          <Form.Handler
            locale="en-GB"
            translations={{
              'en-GB': {
                Field: {
                  errorRequired: 'new required error message',
                },
              },
            }}
          >
            {children}
          </Form.Handler>
        ),
      }
    )

    expect(result.current.error).toEqual(
      new Error('new required error message')
    )
  })

  it('should return autoComplete based on DataContext', () => {
    const { result, rerender } = renderHook(
      (props: any) => useFieldProps(props),
      {
        initialProps: {},
        wrapper: ({ children }) => (
          <Form.Handler autoComplete>{children}</Form.Handler>
        ),
      }
    )

    expect(result.current.autoComplete).toBe('on')

    rerender({ autoComplete: 'something' })

    expect(result.current.autoComplete).toBe('something')
  })

  it('should return data-attributes', () => {
    const dataAttributes = {
      'data-long-key': 'long-key',
      'data-testid': 'testid',
    } as Record<string, unknown>

    const { result } = renderHook(() => useFieldProps(dataAttributes))

    expect(result.current.htmlAttributes).toEqual(
      expect.objectContaining(dataAttributes)
    )
  })

  it('should return data-attributes combined with aria-*', () => {
    const htmlAttributes = {
      'data-long-key': 'long-key',
      'data-testid': 'testid',
      'aria-label': 'custom attribute',
    } as Record<string, unknown>

    const { result } = renderHook(() => useFieldProps(htmlAttributes))

    expect(result.current.htmlAttributes).toEqual(
      expect.objectContaining(htmlAttributes)
    )
  })

  it('should forward props in a props object', () => {
    const props = {
      foo: 'bar',
    } as Record<string, unknown>

    const { result } = renderHook(() => useFieldProps(props))

    expect(result.current.props).toEqual(expect.objectContaining(props))
  })

  it('should set props and emptyValue in Provider', () => {
    const props = {
      path: '/foo',
      value: 'my value',
      emptyValue: 'custom empty value',
    }

    const setFieldInternalsDataContext = vi.fn()
    const setMountedFieldState = vi.fn()

    const dataContextValue = {
      setFieldInternals: setFieldInternalsDataContext,
      setMountedFieldState,
    } as unknown as ContextState

    const { rerender } = renderHook((props: any) => useFieldProps(props), {
      initialProps: props,
      wrapper: ({ children }) => {
        return <Context value={dataContextValue}>{children}</Context>
      },
    })

    expect(setFieldInternalsDataContext).toHaveBeenCalledTimes(1)
    expect(setFieldInternalsDataContext).toHaveBeenLastCalledWith(
      props.path,
      { id: expect.any(String), props }
    )

    rerender({
      ...props,
      value: 'new value',
      emptyValue: 'new empty value',
    })

    expect(setFieldInternalsDataContext).toHaveBeenCalledTimes(3)
    expect(setFieldInternalsDataContext).toHaveBeenLastCalledWith(
      props.path,
      {
        id: expect.any(String),
        props: {
          ...props,
          value: 'new value',
          emptyValue: 'new empty value',
        },
      }
    )
  })

  it('should call async context onChange when no error is present', async () => {
    const onChange = vi.fn(async () => null)

    const { result } = renderHook((props: any) => useFieldProps(props), {
      initialProps: {
        path: '/foo',
        error: undefined,
      },
      wrapper: (props) => <Provider {...props} onChange={onChange} />,
    })

    await act(async () => {
      result.current.handleChange('new-value')
    })

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith(
      { foo: 'new-value' },
      expect.anything()
    )
    expect(result.current.error).toBeUndefined()
  })

  it('should not call async context onChange when error is present', async () => {
    const onChange = vi.fn(async () => null)

    const { result } = renderHook((props: any) => useFieldProps(props), {
      initialProps: {
        path: '/foo',
        error: new Error('Error message'),
      },
      wrapper: (props) => <Provider {...props} onChange={onChange} />,
    })

    await act(async () => {
      result.current.handleChange('new-value')
    })

    expect(onChange).toHaveBeenCalledTimes(0)
    expect(result.current.error).toBeInstanceOf(Error)
  })

  it('should set emptyValue when handleChange gets undefined', async () => {
    const onSubmit = vi.fn(() => null)

    const first = {}
    const { result } = renderHook((props: any) => useFieldProps(props), {
      initialProps: {
        path: '/foo',
        emptyValue: first,
      },
      wrapper: (props) => <Form.Handler {...props} onSubmit={onSubmit} />,
    })

    const form = document.querySelector('form')

    fireEvent.submit(form)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenLastCalledWith(
      { foo: first },
      expect.anything()
    )
    expect(result.current.value).toBe(first)

    const second = {}
    act(() => {
      result.current.handleChange(second)
    })

    fireEvent.submit(form)
    expect(onSubmit).toHaveBeenCalledTimes(2)
    expect(onSubmit).toHaveBeenLastCalledWith(
      { foo: second },
      expect.anything()
    )
    expect(result.current.value).toBe(second)

    act(() => {
      result.current.handleChange(undefined)
    })

    fireEvent.submit(form)
    expect(onSubmit).toHaveBeenCalledTimes(3)
    expect(onSubmit).toHaveBeenLastCalledWith(
      { foo: first },
      expect.anything()
    )
    expect(result.current.value).toBe(first)
  })

  it('should not call onChange when value is not changed', async () => {
    const onChange = vi.fn(async () => null)

    const { result } = renderHook((props: any) => useFieldProps(props), {
      initialProps: {
        path: '/foo',
        value: 'my-value',
      },
      wrapper: (props) => <Provider {...props} onChange={onChange} />,
    })

    await act(async () => {
      result.current.handleChange('my-value')
    })

    expect(onChange).toHaveBeenCalledTimes(0)
  })

  it('should call onChange regardless of value is changed or not when executeOnChangeRegardlessOfUnchangedValue is true', async () => {
    const onChange = vi.fn(async () => null)

    const { result } = renderHook(
      (props) =>
        useFieldProps(props, {
          executeOnChangeRegardlessOfUnchangedValue: true,
        }),
      {
        initialProps: {
          path: '/foo',
          value: 'my-value',
        },
        wrapper: (props) => <Provider {...props} onChange={onChange} />,
      }
    )

    await act(async () => {
      result.current.handleChange('my-value')
    })

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith(
      { foo: 'my-value' },
      expect.anything()
    )
  })

  it('should call async context onChange regardless of error when executeOnChangeRegardlessOfError is true', async () => {
    const onChange = vi.fn(async () => null)

    const { result } = renderHook(
      (props) =>
        useFieldProps(props, {
          executeOnChangeRegardlessOfError: true,
        }),
      {
        initialProps: {
          path: '/foo',
          error: new Error('Error message'),
        },
        wrapper: (props) => <Provider {...props} onChange={onChange} />,
      }
    )

    await act(async () => {
      result.current.handleChange('new-value')
    })

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith(
      { foo: 'new-value' },
      expect.anything()
    )
    expect(result.current.error).toBeInstanceOf(Error)
  })

  describe('with NaN as the value', () => {
    it('should render a NaN item in Iterate.Array without an update loop', () => {
      const onChange = vi.fn()

      render(
        <Form.Handler defaultData={{ list: [NaN] }} onChange={onChange}>
          <Iterate.Array path="/list">
            <Field.Number itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelector('input')).toHaveValue('')
      expect(onChange).not.toHaveBeenCalled()
    })

    it('should handle an item value that becomes NaN later', () => {
      let update = null
      const SetData = () => {
        update = Form.useData().update
        return null
      }

      render(
        <Form.Handler defaultData={{ list: [{ share: 1 }] }}>
          <SetData />
          <Iterate.Array path="/list">
            <Field.Number itemPath="/share" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelector('input')).toHaveValue('1')

      act(() => {
        update('/list/0/share', () => 0 / 0)
      })

      expect(document.querySelector('input')).toHaveValue('')
    })

    it('should let the user replace a NaN item with a number', async () => {
      const onChange = vi.fn()

      render(
        <Form.Handler defaultData={{ list: [NaN] }} onChange={onChange}>
          <Iterate.Array path="/list">
            <Field.Number itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      await userEvent.type(document.querySelector('input'), '12')

      expect(document.querySelector('input')).toHaveValue('12')
      expect(onChange).toHaveBeenLastCalledWith(
        { list: [12] },
        expect.anything()
      )
    })

    it('should replace a NaN path value with the defaultValue', () => {
      let data = null
      const GetData = () => {
        data = Form.useData().data
        return null
      }

      render(
        <Form.Handler defaultData={{ n: NaN }}>
          <GetData />
          <Field.Number path="/n" defaultValue={7} />
        </Form.Handler>
      )

      expect(document.querySelector('input')).toHaveValue('7')
      expect(data).toEqual({ n: 7 })
    })

    it('should replace a NaN item value with the defaultValue', () => {
      let data = null
      const GetData = () => {
        data = Form.useData().data
        return null
      }

      render(
        <Form.Handler defaultData={{ list: [{ share: NaN }] }}>
          <GetData />
          <Iterate.Array path="/list">
            <Field.Number itemPath="/share" defaultValue={7} />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelector('input')).toHaveValue('7')
      expect(data).toEqual({ list: [{ share: 7 }] })
    })
  })

  describe('onChangeValidator', () => {
    it('should return error when onChangeValidator callback returns error', async () => {
      const { result, rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            onChangeValidator: () => new Error('This is wrong...'),
            value: 'foo',
            validateInitially: true,
          },
        }
      )

      await waitFor(() => {
        expect(result.current.error).toBeInstanceOf(Error)
      })

      rerender({
        onChangeValidator: () => undefined,
        value: 'bar',
        validateInitially: true,
      })

      await waitFor(() => {
        expect(result.current.error).toBeUndefined()
      })
    })

    describe('with async onChangeValidator', () => {
      const validateBlur = async (result, value = Date.now()) => {
        act(() => {
          result.current.handleChange(String(value))
          result.current.handleBlur()
        })
      }

      it('should set fieldState', async () => {
        const onChangeValidator = async () => {
          await wait(1)

          return null
        }

        const { result, rerender } = renderHook(
          (props: any) => useFieldProps(props),
          {
            initialProps: {
              onChangeValidator,
              value: '',
            },
          }
        )

        expect(result.current.fieldState).toBeUndefined()
        expect(result.current.error).toBeUndefined()
        expect(result.current.disabled).toBeUndefined()

        await validateBlur(result)

        expect(result.current.fieldState).toBe('pending')
        expect(result.current.error).toBeUndefined()
        expect(result.current.disabled).toBeUndefined()

        await waitFor(() => {
          expect(result.current.fieldState).toBe('complete')
          expect(result.current.error).toBeUndefined()
          expect(result.current.disabled).toBeUndefined()
        })

        rerender({
          onChangeValidator,
          value: '456',
        })

        expect(result.current.fieldState).toBe('pending')
        expect(result.current.error).toBeUndefined()
        expect(result.current.disabled).toBeUndefined()

        await waitFor(() => {
          expect(result.current.fieldState).toBe('complete')
          expect(result.current.error).toBeUndefined()
          expect(result.current.disabled).toBeUndefined()
        })
      })

      it('should set fieldState and disabled in SharedState', async () => {
        let count = 0
        const validator = async () => {
          await wait(1)

          count++

          if (count > 2) {
            return new Error('Error message')
          }

          return null
        }

        const { result, rerender } = renderHook(
          (props: any) => useFieldProps(props),
          {
            initialProps: {
              onChangeValidator: validator,
              onBlurValidator: undefined,
              value: '',
              info: 'Info message',
              warning: 'Warning message',
            },
          }
        )
        const id = result.current.id
        const { result: sharedResult } = renderHook(() =>
          useSharedState<{
            disabled: boolean
            error: Error
            fieldState: SubmitState
            info: string
            warning: string
          }>('field-block-props-' + id)
        )
        expect(sharedResult.current.data).toEqual({
          disabled: undefined,
          error: undefined,
          fieldState: undefined,
          info: 'Info message',
          warning: 'Warning message',
        })

        expect(result.current.fieldState).toBeUndefined()
        expect(result.current.error).toBeUndefined()
        expect(result.current.disabled).toBeUndefined()

        await validateBlur(result)

        expect(result.current.fieldState).toBe('pending')
        expect(result.current.error).toBeUndefined()
        expect(result.current.disabled).toBeUndefined()
        expect(sharedResult.current.get().fieldState).toBe('pending')
        expect(sharedResult.current.get().error).toBeUndefined()
        expect(sharedResult.current.get().disabled).toBeUndefined()

        await waitFor(() => {
          expect(result.current.fieldState).toBe('complete')
          expect(result.current.error).toBeUndefined()
          expect(result.current.disabled).toBeUndefined()
          expect(sharedResult.current.get().fieldState).toBe('complete')
          expect(sharedResult.current.get().error).toBeUndefined()
          expect(sharedResult.current.get().disabled).toBeUndefined()
        })

        rerender({
          onChangeValidator: validator,
          onBlurValidator: undefined,
          value: '456',
          info: 'Info message changed',
          warning: 'Warning message changed',
        })

        expect(sharedResult.current.get()).toEqual({
          disabled: undefined,
          error: undefined,
          fieldState: 'pending',
          info: 'Info message changed',
          warning: 'Warning message changed',
        })

        expect(result.current.fieldState).toBe('pending')
        expect(result.current.error).toBeUndefined()
        expect(result.current.disabled).toBeUndefined()
        expect(sharedResult.current.get().fieldState).toBe('pending')
        expect(sharedResult.current.get().error).toBeUndefined()
        expect(sharedResult.current.get().disabled).toBeUndefined()

        await waitFor(() => {
          expect(result.current.fieldState).toBe('complete')
          expect(result.current.error).toBeUndefined()
          expect(result.current.disabled).toBeUndefined()
          expect(sharedResult.current.get().fieldState).toBe('complete')
          expect(sharedResult.current.get().error).toBeUndefined()
          expect(sharedResult.current.get().disabled).toBeUndefined()
        })

        rerender({
          onChangeValidator: undefined,
          onBlurValidator: validator,
          value: '456',
          info: 'Info message changed',
          warning: 'Warning message changed',
        })

        await validateBlur(result)

        expect(result.current.fieldState).toBe('pending')
        expect(result.current.error).toBeUndefined()
        expect(result.current.disabled).toBeTruthy()
        expect(sharedResult.current.get().fieldState).toBe('pending')
        expect(sharedResult.current.get().error).toBeUndefined()
        expect(sharedResult.current.get().disabled).toBeTruthy()

        await waitFor(() => {
          expect(result.current.fieldState).toBe('error')
          expect(result.current.error).toBeInstanceOf(Error)
          expect(result.current.disabled).toBeUndefined()
          expect(sharedResult.current.get().fieldState).toBe('error')
          expect(sharedResult.current.get().error).toBeInstanceOf(Error)
          expect(sharedResult.current.get().disabled).toBeUndefined()

          expect(sharedResult.current.get()).toEqual({
            disabled: undefined,
            error: new Error('Error message'),
            fieldState: 'error',
            info: 'Info message changed',
            warning: 'Warning message changed',
          })
        })
      })

      it('should set fieldState to error for async onChangeValidator', async () => {
        const onChangeValidator = async () => {
          await wait(1)

          return new Error('Error message')
        }

        const { result, rerender } = renderHook(
          (props: any) => useFieldProps(props),
          {
            initialProps: {
              onChangeValidator,
              value: '',
            },
          }
        )

        expect(result.current.fieldState).toBeUndefined()
        expect(result.current.error).toBeUndefined()

        await validateBlur(result)

        expect(result.current.fieldState).toBe('pending')
        expect(result.current.error).toBeUndefined()

        await waitFor(() => {
          expect(result.current.fieldState).toBe('error')
          expect(result.current.error).toBeInstanceOf(Error)
        })

        rerender({
          onChangeValidator,
          value: '456',
        })

        expect(result.current.fieldState).toBe('pending')
        expect(result.current.error).toBeUndefined()

        await waitFor(() => {
          expect(result.current.fieldState).toBe('error')
          expect(result.current.error).toBeInstanceOf(Error)
        })
      })

      it('should hide fieldState error when disabled', async () => {
        const onChangeValidator = async () => {
          await wait(1)

          return new Error('Error message')
        }

        const { result, rerender } = renderHook(
          (props: any) => useFieldProps(props),
          {
            initialProps: {
              onChangeValidator,
              value: '',
              disabled: undefined,
            },
          }
        )

        expect(result.current.fieldState).toBeUndefined()
        expect(result.current.error).toBeUndefined()

        await validateBlur(result)

        expect(result.current.fieldState).toBe('pending')
        expect(result.current.error).toBeUndefined()

        await waitFor(() => {
          expect(result.current.fieldState).toBe('error')
          expect(result.current.error).toBeInstanceOf(Error)
        })

        rerender({
          onChangeValidator,
          value: '456',
          disabled: true,
        })

        expect(result.current.fieldState).toBeUndefined()
        expect(result.current.error).toBeUndefined()
      })

      it('should not show error when onChangeValidator has no error, but schema has', async () => {
        const original = window.requestAnimationFrame
        window.requestAnimationFrame = vi.fn(
          (callback: FrameRequestCallback) => {
            return window.setTimeout(() => callback(0), 0)
          }
        ) as typeof window.requestAnimationFrame

        const onChangeValidator = vi.fn(async (value) => {
          if (value === '1234') {
            return new Error('onChangeValidator error')
          }

          return undefined
        })
        const schema: JSONSchema = {
          type: 'string',
          pattern: '^[0-9]{4}$',
        }

        render(
          <Provider ajvInstance={makeAjvInstance()}>
            <Field.String
              schema={schema}
              onChangeValidator={onChangeValidator}
            />
          </Provider>
        )

        const input = document.querySelector('input')
        await userEvent.type(input, '1{Backspace}1')

        expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1)
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        await userEvent.type(input, '234')

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'onChangeValidator error'
          )
        })

        window.requestAnimationFrame = original
      })

      it('should clear pending state when a marked async validator returns synchronously', async () => {
        let resolveValidation: (error?: Error) => void = () => undefined
        const onChangeValidator = setAsyncValidatorBehavior(
          (value: string) => {
            if (value.length < 4) {
              return undefined
            }

            return new Promise<Error | undefined>((resolve) => {
              resolveValidation = resolve
            })
          }
        )

        const { result } = renderHook(
          (props: any) => useFieldProps(props),
          {
            initialProps: { onChangeValidator },
          }
        )

        act(() => {
          result.current.handleChange('1234')
        })

        expect(result.current.fieldState).toBe('pending')

        act(() => {
          result.current.handleChange('123')
        })

        await waitFor(() => {
          expect(result.current.fieldState).toBe('complete')
          expect(result.current.error).toBeUndefined()
        })

        resolveValidation(new Error('Stale error'))

        await waitFor(() => {
          expect(result.current.fieldState).toBe('complete')
          expect(result.current.error).toBeUndefined()
        })
      })

      it('should ignore an older async validator result', async () => {
        const validations: Array<(error?: Error) => void> = []
        const onChangeValidator = vi.fn(
          () =>
            new Promise<Error | undefined>((resolve) => {
              validations.push(resolve)
            })
        )

        const { result } = renderHook(
          (props: any) => useFieldProps(props),
          {
            initialProps: { onChangeValidator },
          }
        )

        act(() => {
          result.current.handleChange('first')
          result.current.handleChange('second')
        })

        expect(result.current.fieldState).toBe('pending')
        expect(validations).toHaveLength(2)

        validations[1]()

        await waitFor(() => {
          expect(result.current.fieldState).toBe('complete')
          expect(result.current.error).toBeUndefined()
        })

        validations[0](new Error('Stale error'))

        await waitFor(() => {
          expect(result.current.fieldState).toBe('complete')
          expect(result.current.error).toBeUndefined()
        })
      })

      it('should show pending state for marked async path validation', async () => {
        const validations: Array<(error?: Error) => void> = []
        const onChangeValidator = setAsyncValidatorBehavior(
          (value: string, { connectWithPath }) => {
            connectWithPath('/dependency').getValue()

            return new Promise<Error | undefined>((resolve) => {
              validations.push(resolve)
            })
          }
        )

        render(
          <Form.Handler>
            <Field.String path="/dependency" className="dependency" />
            <Field.String
              path="/value"
              className="value"
              defaultValue="value"
              onChangeValidator={onChangeValidator}
              validateInitially
            />
          </Form.Handler>
        )

        const valueIndicator = document.querySelector(
          '.value .dnb-forms-submit-indicator'
        )

        await waitFor(() => {
          expect(valueIndicator).toHaveClass(
            'dnb-forms-submit-indicator--state-pending'
          )
        })

        validations[0]()

        await waitFor(() => {
          expect(valueIndicator).toHaveClass(
            'dnb-forms-submit-indicator--state-complete'
          )
        })

        const validationCount = validations.length
        const dependencyInput = document.querySelector('.dependency input')
        fireEvent.change(dependencyInput, { target: { value: 'changed' } })

        await waitFor(() => {
          expect(validations.length).toBeGreaterThan(validationCount)
          expect(valueIndicator).toHaveClass(
            'dnb-forms-submit-indicator--state-pending'
          )
        })

        validations.slice(validationCount).forEach((resolve) => resolve())

        await waitFor(() => {
          expect(valueIndicator).toHaveClass(
            'dnb-forms-submit-indicator--state-complete'
          )
        })
      })
    })

    describe('validateInitially', () => {
      it('should show error message initially', async () => {
        const onChangeValidator = vi.fn(() => {
          return new Error('My Error')
        })

        render(
          <Form.Handler>
            <Field.Number
              onChangeValidator={onChangeValidator}
              validateInitially
            />
          </Form.Handler>
        )

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
        })
        expect(onChangeValidator).toHaveBeenCalledTimes(1)
      })

      it('should show error message initially when onChangeValidator is async', async () => {
        const onChangeValidator = vi.fn(async () => {
          return new Error('My Error')
        })

        render(
          <Form.Handler>
            <Field.Number
              label="Label"
              onChangeValidator={onChangeValidator}
              validateInitially
            />
          </Form.Handler>
        )

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
        })
        expect(onChangeValidator).toHaveBeenCalledTimes(1)
      })
    })

    describe('connectWithPath', () => {
      const onChangeValidatorFn: UseFieldProps<number>['onChangeValidator'] =
        (num, { connectWithPath }) => {
          const amount = connectWithPath('/refValue').getValue()

          if (amount >= num) {
            return new Error(`The amount should be greater than ${amount}`)
          }

          return undefined
        }

      it('should show onChangeValidator error on form submit', async () => {
        const onChangeValidator = vi.fn(onChangeValidatorFn)

        render(
          <Form.Handler>
            <Field.Number path="/refValue" defaultValue={2} />

            <Field.Number
              path="/myNumberWithOnChangeValidator"
              defaultValue={2}
              onChangeValidator={onChangeValidator}
            />
          </Form.Handler>
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'The amount should be greater than 2'
          )
        })
        expect(onChangeValidator).toHaveBeenCalledTimes(1)
        expect(onChangeValidator).toHaveBeenLastCalledWith(
          2,
          expect.objectContaining({
            connectWithPath: expect.any(Function),
          })
        )
      })

      it('should update error message on input change', async () => {
        const onChangeValidator = vi.fn(onChangeValidatorFn)

        render(
          <Form.Handler>
            <Field.Number path="/refValue" defaultValue={2} />

            <Field.Number
              path="/myNumberWithOnChangeValidator"
              defaultValue={2}
              onChangeValidator={onChangeValidator}
            />
          </Form.Handler>
        )

        const [inputWithRefValue] = Array.from(
          document.querySelectorAll('input')
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        // Show error message
        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'The amount should be greater than 2'
          )
        })

        // Make a change to the ref input
        await userEvent.type(inputWithRefValue, '2')

        expect(screen.queryByRole('alert')).toHaveTextContent(
          'The amount should be greater than 22'
        )
      })

      it('should hide error message when validation is successful', async () => {
        const onChangeValidator = vi.fn(onChangeValidatorFn)

        render(
          <Form.Handler>
            <Field.Number path="/refValue" defaultValue={2} />

            <Field.Number
              path="/myNumberWithOnChangeValidator"
              defaultValue={2}
              onChangeValidator={onChangeValidator}
            />
          </Form.Handler>
        )

        const [inputWithRefValue] = Array.from(
          document.querySelectorAll('input')
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        // Show error message
        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'The amount should be greater than 2'
          )
        })

        await userEvent.type(inputWithRefValue, '{Backspace}')

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(onChangeValidator).toHaveBeenCalledTimes(2)
        expect(onChangeValidator).toHaveBeenLastCalledWith(
          2,
          expect.objectContaining({
            connectWithPath: expect.any(Function),
          })
        )
      })

      it('should keep error message hidden after validation is successful and another input change', async () => {
        const onChangeValidator = vi.fn(onChangeValidatorFn)

        render(
          <Form.Handler>
            <Field.Number path="/refValue" defaultValue={2} />

            <Field.Number
              path="/myNumberWithOnChangeValidator"
              defaultValue={2}
              onChangeValidator={onChangeValidator}
            />
          </Form.Handler>
        )

        const [inputWithRefValue] = Array.from(
          document.querySelectorAll('input')
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        // Show error message
        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'The amount should be greater than 2'
          )
        })

        await userEvent.type(inputWithRefValue, '{Backspace}')

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(onChangeValidator).toHaveBeenCalledTimes(2)

        await userEvent.type(inputWithRefValue, '2')

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      describe('validateInitially', () => {
        it('should show error message initially', async () => {
          const onChangeValidator = vi.fn(onChangeValidatorFn)

          render(
            <Form.Handler>
              <Field.Number path="/refValue" defaultValue={2} />

              <Field.Number
                path="/myNumberWithOnChangeValidator"
                defaultValue={2}
                onChangeValidator={onChangeValidator}
                validateInitially
              />
            </Form.Handler>
          )

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).toHaveTextContent(
              'The amount should be greater than 2'
            )
          })
        })

        it('should show error message continuously when using onChangeValidator', async () => {
          const onChangeValidator = vi.fn(onChangeValidatorFn)

          render(
            <Form.Handler>
              <Field.Number path="/refValue" defaultValue={2} />

              <Field.Number
                path="/myNumberWithOnChangeValidator"
                defaultValue={2}
                onChangeValidator={onChangeValidator}
                validateInitially
              />
            </Form.Handler>
          )

          const [inputWithRefValue] = Array.from(
            document.querySelectorAll('input')
          )

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).toHaveTextContent(
              'The amount should be greater than 2'
            )
          })

          await userEvent.type(inputWithRefValue, '{Backspace}')

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()

          await userEvent.type(inputWithRefValue, '3')

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
          })
        })
      })

      describe('validateUnchanged', () => {
        it('should show error message initially', async () => {
          const onChangeValidator = vi.fn(onChangeValidatorFn)

          render(
            <Form.Handler>
              <Field.Number path="/refValue" defaultValue={2} />

              <Field.Number
                path="/myNumberWithOnChangeValidator"
                defaultValue={2}
                onChangeValidator={onChangeValidator}
                validateUnchanged
              />
            </Form.Handler>
          )

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).toHaveTextContent(
              'The amount should be greater than 2'
            )
          })
        })

        it('should hide and show error message while typing', async () => {
          const onChangeValidator = vi.fn(onChangeValidatorFn)

          render(
            <Form.Handler>
              <Field.Number path="/refValue" defaultValue={2} />

              <Field.Number
                path="/myNumberWithOnChangeValidator"
                defaultValue={2}
                onChangeValidator={onChangeValidator}
                validateUnchanged
              />
            </Form.Handler>
          )

          const [inputWithRefValue] = Array.from(
            document.querySelectorAll('input')
          )

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).toHaveTextContent(
              'The amount should be greater than 2'
            )
          })

          await userEvent.type(inputWithRefValue, '{Backspace}')

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()

          await userEvent.type(inputWithRefValue, '3')

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).toHaveTextContent(
              'The amount should be greater than 3'
            )
          })
        })
      })

      describe('validateContinuously', () => {
        it('should show not show error message initially', async () => {
          const onChangeValidator = vi.fn(onChangeValidatorFn)

          render(
            <Form.Handler>
              <Field.Number path="/refValue" defaultValue={2} />

              <Field.Number
                path="/myNumberWithOnChangeValidator"
                defaultValue={2}
                onChangeValidator={onChangeValidator}
                validateContinuously
              />
            </Form.Handler>
          )

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })

        it('should hide and show error message while typing', async () => {
          const onChangeValidator = vi.fn(onChangeValidatorFn)

          render(
            <Form.Handler>
              <Field.Number path="/refValue" defaultValue={2} />

              <Field.Number
                path="/myNumberWithOnChangeValidator"
                defaultValue={2}
                onChangeValidator={onChangeValidator}
                validateContinuously
              />
            </Form.Handler>
          )

          const [inputWithRefValue] = Array.from(
            document.querySelectorAll('input')
          )

          // Show error message
          fireEvent.submit(document.querySelector('form'))

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).toHaveTextContent(
              'The amount should be greater than 2'
            )
          })

          await userEvent.type(inputWithRefValue, '{Backspace}')

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()

          await userEvent.type(inputWithRefValue, '3')

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).toHaveTextContent(
              'The amount should be greater than 3'
            )
          })
        })
      })

      it('should not run the validator of an unmounted field when the connected path changes', async () => {
        const onChangeValidator = vi.fn(onChangeValidatorFn)

        const MockForm = ({ showField }: { showField: boolean }) => (
          <Form.Handler>
            <Field.Number path="/refValue" defaultValue={2} />

            {showField && (
              <Field.Number
                path="/myNumberWithOnChangeValidator"
                defaultValue={2}
                onChangeValidator={onChangeValidator}
                validateInitially
              />
            )}
          </Form.Handler>
        )

        const { rerender } = render(<MockForm showField />)

        await waitFor(() => {
          expect(onChangeValidator).toHaveBeenCalled()
        })

        rerender(<MockForm showField={false} />)
        onChangeValidator.mockClear()

        await userEvent.type(document.querySelector('input'), '3')

        expect(onChangeValidator).not.toHaveBeenCalled()
      })

      it('should not run the validator of an unmounted field that re-rendered before it was unmounted', async () => {
        const onChangeValidator = vi.fn(onChangeValidatorFn)

        const MockForm = ({ showField }: { showField: boolean }) => (
          <Form.Handler>
            <Field.Number path="/refValue" defaultValue={2} />

            {showField && (
              <Field.Number
                path="/myNumberWithOnChangeValidator"
                defaultValue={2}
                onChangeValidator={onChangeValidator}
              />
            )}
          </Form.Handler>
        )

        const { rerender } = render(<MockForm showField />)

        const [, inputWithValidator] = Array.from(
          document.querySelectorAll('input')
        )
        await userEvent.type(inputWithValidator, '1')

        expect(onChangeValidator).toHaveBeenCalled()

        rerender(<MockForm showField={false} />)
        onChangeValidator.mockClear()

        await userEvent.type(document.querySelector('input'), '3')

        expect(onChangeValidator).not.toHaveBeenCalled()
      })

      it('should still validate when the connected path changes after the field was hidden and shown again', async () => {
        const onChangeValidator = vi.fn(onChangeValidatorFn)

        const MockForm = ({ mode }: { mode: 'visible' | 'hidden' }) => (
          <Form.Handler>
            <Field.Number path="/refValue" defaultValue={2} />

            <Activity mode={mode}>
              <Field.Number
                path="/myNumberWithOnChangeValidator"
                defaultValue={2}
                onChangeValidator={onChangeValidator}
              />
            </Activity>
          </Form.Handler>
        )

        const { rerender } = render(<MockForm mode="visible" />)

        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'The amount should be greater than 2'
          )
        })

        rerender(<MockForm mode="hidden" />)
        rerender(<MockForm mode="visible" />)

        await userEvent.type(document.querySelector('input'), '2')

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'The amount should be greater than 22'
          )
        })
      })

      it('should not run the validator of a field that unmounted before an async validator connected', async () => {
        let resolvePending: () => void
        const pending = new Promise<void>((resolve) => {
          resolvePending = resolve
        })
        const onChangeValidator = vi.fn()
        const validator: UseFieldProps<number>['onChangeValidator'] =
          async (num, { connectWithPath }) => {
            onChangeValidator(num)
            await pending
            connectWithPath('/refValue')
            return undefined
          }

        const MockForm = ({ showField }: { showField: boolean }) => (
          <Form.Handler>
            <Field.Number path="/refValue" defaultValue={2} />

            {showField && (
              <Field.Number
                path="/myNumberWithOnChangeValidator"
                defaultValue={5}
                onChangeValidator={validator}
                validateInitially
              />
            )}
          </Form.Handler>
        )

        const { rerender } = render(<MockForm showField />)

        await waitFor(() => {
          expect(onChangeValidator).toHaveBeenCalled()
        })

        rerender(<MockForm showField={false} />)

        await act(async () => resolvePending())
        onChangeValidator.mockClear()

        await userEvent.type(document.querySelector('input'), '3')
        await act(() => new Promise((resolve) => setTimeout(resolve, 50)))

        expect(onChangeValidator).not.toHaveBeenCalled()
      })
    })

    describe('connectWithItemPath', () => {
      const onChangeValidatorFn: UseFieldProps<number>['onChangeValidator'] =
        (num, { connectWithItemPath }) => {
          const amount = connectWithItemPath('/refValue').getValue()

          if (amount >= num) {
            return new Error(`The amount should be greater than ${amount}`)
          }

          return undefined
        }

      it('should show onChangeValidator error on form submit', async () => {
        const onChangeValidator = vi.fn(onChangeValidatorFn)

        render(
          <Form.Handler
            defaultData={{
              myList: [
                {
                  refValue: 2,
                  myNumberWithOnChangeValidator: 2,
                },
              ],
            }}
          >
            <Iterate.Array path="/myList">
              <Field.Number itemPath="/refValue" />

              <Field.Number
                itemPath="/myNumberWithOnChangeValidator"
                onChangeValidator={onChangeValidator}
              />
            </Iterate.Array>
          </Form.Handler>
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'The amount should be greater than 2'
          )
        })
        expect(onChangeValidator).toHaveBeenCalledTimes(1)
        expect(onChangeValidator).toHaveBeenLastCalledWith(
          2,
          expect.objectContaining({
            connectWithPath: expect.any(Function),
          })
        )
      })

      it('should update error message on input change', async () => {
        const onChangeValidator = vi.fn(onChangeValidatorFn)

        render(
          <Form.Handler
            defaultData={{
              myList: [{ refValue: 2, myNumberWithOnChangeValidator: 2 }],
            }}
          >
            <Iterate.Array path="/myList">
              <Field.Number itemPath="/refValue" />

              <Field.Number
                itemPath="/myNumberWithOnChangeValidator"
                onChangeValidator={onChangeValidator}
              />
            </Iterate.Array>
          </Form.Handler>
        )

        const [inputWithRefValue] = Array.from(
          document.querySelectorAll('input')
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        // Show error message
        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'The amount should be greater than 2'
          )
        })

        // Make a change to the ref input
        await userEvent.type(inputWithRefValue, '2')

        expect(screen.queryByRole('alert')).toHaveTextContent(
          'The amount should be greater than 22'
        )
      })

      it('should hide error message when validation is successful', async () => {
        const onChangeValidator = vi.fn(onChangeValidatorFn)

        render(
          <Form.Handler
            defaultData={{
              myList: [{ refValue: 2, myNumberWithOnChangeValidator: 2 }],
            }}
          >
            <Iterate.Array path="/myList">
              <Field.Number itemPath="/refValue" />

              <Field.Number
                itemPath="/myNumberWithOnChangeValidator"
                onChangeValidator={onChangeValidator}
              />
            </Iterate.Array>
          </Form.Handler>
        )

        const [inputWithRefValue] = Array.from(
          document.querySelectorAll('input')
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        // Show error message
        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'The amount should be greater than 2'
          )
        })

        await userEvent.type(inputWithRefValue, '{Backspace}')

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(onChangeValidator).toHaveBeenCalledTimes(2)
        expect(onChangeValidator).toHaveBeenLastCalledWith(
          2,
          expect.objectContaining({
            connectWithPath: expect.any(Function),
          })
        )
      })

      it('should keep error message hidden after validation is successful and another input change', async () => {
        const onChangeValidator = vi.fn(onChangeValidatorFn)

        render(
          <Form.Handler
            defaultData={{
              myList: [{ refValue: 2, myNumberWithOnChangeValidator: 2 }],
            }}
          >
            <Iterate.Array path="/myList">
              <Field.Number itemPath="/refValue" />

              <Field.Number
                itemPath="/myNumberWithOnChangeValidator"
                onChangeValidator={onChangeValidator}
              />
            </Iterate.Array>
          </Form.Handler>
        )

        const [inputWithRefValue] = Array.from(
          document.querySelectorAll('input')
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        // Show error message
        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'The amount should be greater than 2'
          )
        })

        await userEvent.type(inputWithRefValue, '{Backspace}')

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(onChangeValidator).toHaveBeenCalledTimes(2)

        await userEvent.type(inputWithRefValue, '2')

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      describe('validateInitially', () => {
        it('should show error message initially', async () => {
          const onChangeValidator = vi.fn(onChangeValidatorFn)

          render(
            <Form.Handler defaultData={{ myArray: [{}] }}>
              <Iterate.Array path="/myArray">
                <Field.Number itemPath="/refValue" defaultValue={2} />

                <Field.Number
                  itemPath="/myNumberWithOnChangeValidator"
                  defaultValue={2}
                  onChangeValidator={onChangeValidator}
                  validateInitially
                />
              </Iterate.Array>
            </Form.Handler>
          )

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).toHaveTextContent(
              'The amount should be greater than 2'
            )
          })
        })

        it('should show error message continuously when using onChangeValidator', async () => {
          const onChangeValidator = vi.fn(onChangeValidatorFn)

          render(
            <Form.Handler defaultData={{ myArray: [{}] }}>
              <Iterate.Array path="/myArray">
                <Field.Number itemPath="/refValue" defaultValue={2} />

                <Field.Number
                  itemPath="/myNumberWithOnChangeValidator"
                  defaultValue={2}
                  onChangeValidator={onChangeValidator}
                  validateInitially
                />
              </Iterate.Array>
            </Form.Handler>
          )

          const [inputWithRefValue] = Array.from(
            document.querySelectorAll('input')
          )

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).toHaveTextContent(
              'The amount should be greater than 2'
            )
          })

          await userEvent.type(inputWithRefValue, '{Backspace}')

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()

          await userEvent.type(inputWithRefValue, '3')

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
          })
        })
      })

      describe('validateUnchanged', () => {
        it('should show error message initially', async () => {
          const onChangeValidator = vi.fn(onChangeValidatorFn)

          render(
            <Form.Handler defaultData={{ myList: [{}] }}>
              <Iterate.Array path="/myList">
                <Field.Number itemPath="/refValue" defaultValue={2} />

                <Field.Number
                  itemPath="/myNumberWithOnChangeValidator"
                  defaultValue={2}
                  onChangeValidator={onChangeValidator}
                  validateUnchanged
                />
              </Iterate.Array>
            </Form.Handler>
          )

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).toHaveTextContent(
              'The amount should be greater than 2'
            )
          })
        })

        it('should hide and show error message while typing', async () => {
          const onChangeValidator = vi.fn(onChangeValidatorFn)

          render(
            <Form.Handler defaultData={{ myList: [{}] }}>
              <Iterate.Array path="/myList">
                <Field.Number itemPath="/refValue" defaultValue={2} />

                <Field.Number
                  itemPath="/myNumberWithOnChangeValidator"
                  defaultValue={2}
                  onChangeValidator={onChangeValidator}
                  validateUnchanged
                />
              </Iterate.Array>
            </Form.Handler>
          )

          const [inputWithRefValue] = Array.from(
            document.querySelectorAll('input')
          )

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).toHaveTextContent(
              'The amount should be greater than 2'
            )
          })

          await userEvent.type(inputWithRefValue, '{Backspace}')

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()

          await userEvent.type(inputWithRefValue, '3')

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).toHaveTextContent(
              'The amount should be greater than 3'
            )
          })
        })
      })

      describe('validateContinuously', () => {
        it('should show not show error message initially', async () => {
          const onChangeValidator = vi.fn(onChangeValidatorFn)

          render(
            <Form.Handler defaultData={{ myList: [{}] }}>
              <Iterate.Array path="/myList">
                <Field.Number itemPath="/refValue" defaultValue={2} />

                <Field.Number
                  itemPath="/myNumberWithOnChangeValidator"
                  defaultValue={2}
                  onChangeValidator={onChangeValidator}
                  validateContinuously
                />
              </Iterate.Array>
            </Form.Handler>
          )

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })

        it('should hide and show error message while typing', async () => {
          const onChangeValidator = vi.fn(onChangeValidatorFn)

          render(
            <Form.Handler defaultData={{ myList: [{}] }}>
              <Iterate.Array path="/myList">
                <Field.Number itemPath="/refValue" defaultValue={2} />

                <Field.Number
                  itemPath="/myNumberWithOnChangeValidator"
                  defaultValue={2}
                  onChangeValidator={onChangeValidator}
                  validateContinuously
                />
              </Iterate.Array>
            </Form.Handler>
          )

          const [inputWithRefValue] = Array.from(
            document.querySelectorAll('input')
          )

          // Show error message
          fireEvent.submit(document.querySelector('form'))

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).toHaveTextContent(
              'The amount should be greater than 2'
            )
          })

          await userEvent.type(inputWithRefValue, '{Backspace}')

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()

          await userEvent.type(inputWithRefValue, '3')

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
            expect(screen.queryByRole('alert')).toHaveTextContent(
              'The amount should be greater than 3'
            )
          })
        })
      })
    })

    describe('onChangeValidators given as an array', () => {
      it('should call all onChangeValidators returned as an array', async () => {
        const fooValidator = vi.fn((value) => {
          if (value.includes('foo')) {
            return new Error('foo')
          }

          return undefined
        })

        const barValidator = vi.fn((value) => {
          if (value.includes('bar')) {
            return new Error('bar')
          }

          return undefined
        })

        const myOnChangeValidator = vi.fn(() => {
          return [fooValidator, barValidator]
        })

        render(
          <Form.Handler>
            <Field.String
              path="/myField"
              defaultValue="foo"
              onChangeValidator={myOnChangeValidator}
              validateUnchanged
            />
          </Form.Handler>
        )

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toHaveTextContent('foo')
        })
        expect(myOnChangeValidator).toHaveBeenCalledTimes(1)
        expect(fooValidator).toHaveBeenCalledTimes(1)
        expect(barValidator).toHaveBeenCalledTimes(0)

        await userEvent.type(
          document.querySelector('input'),
          '{Backspace}bar'
        )

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toHaveTextContent('bar')
        })
        expect(myOnChangeValidator).toHaveBeenCalledTimes(5)
        expect(fooValidator).toHaveBeenCalledTimes(5)
        expect(barValidator).toHaveBeenCalledTimes(4)
      })

      it('should call all validators returned as an array (mixed async and sync)', async () => {
        const fooValidator = vi.fn(async (value) => {
          if (value.includes('foo')) {
            return new Error('foo')
          }

          return undefined
        })

        const barValidator = vi.fn((value) => {
          if (value.includes('bar')) {
            return new Error('bar')
          }

          return undefined
        })

        // The main validator needs to be async, because it contains async validators in the array
        const myValidator = vi.fn(async () => {
          return [fooValidator, barValidator]
        })

        render(
          <Form.Handler>
            <Field.String
              label="Label"
              path="/myField"
              defaultValue="foo"
              onChangeValidator={myValidator}
              validateUnchanged
            />
          </Form.Handler>
        )

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toHaveTextContent('foo')
        })
        expect(myValidator).toHaveBeenCalledTimes(1)
        expect(fooValidator).toHaveBeenCalledTimes(1)
        expect(barValidator).toHaveBeenCalledTimes(0)

        await userEvent.type(
          document.querySelector('input'),
          '{Backspace}bar'
        )

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toHaveTextContent('bar')
        })
        expect(myValidator).toHaveBeenCalledTimes(5)
        expect(fooValidator).toHaveBeenCalledTimes(5)
        expect(barValidator).toHaveBeenCalledTimes(4)
      })
    })

    it('should rerender returned error message given as JSX', () => {
      const onChangeValidator = (value) => {
        if (value === '1') {
          return (
            <>
              A <strong>formatted</strong> error message
            </>
          )
        }

        return undefined
      }
      const wrapper = ({ children }) => <FieldBlock>{children}</FieldBlock>

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: { onChangeValidator },
        wrapper,
      })

      act(() => {
        result.current.handleChange('1')
      })

      expect(
        document.querySelector('.dnb-form-status__text').innerHTML
      ).toBe('A <strong>formatted</strong> error message')
      expect(document.querySelector('.dnb-form-status').textContent).toBe(
        'A formatted error message'
      )

      act(() => {
        result.current.handleChange('12')
      })

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()
    })

    it('should rerender returned error message given as string', () => {
      const onChangeValidator = (value) => {
        if (value === '1') {
          return 'A formatted error message'
        }

        return undefined
      }
      const wrapper = ({ children }) => <FieldBlock>{children}</FieldBlock>

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: { onChangeValidator },
        wrapper,
      })

      act(() => {
        result.current.handleChange('1')
      })

      expect(document.querySelector('.dnb-form-status').textContent).toBe(
        'A formatted error message'
      )

      act(() => {
        result.current.handleChange('12')
      })

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()
    })

    describe('exportValidators', () => {
      it('should call exported validators from mock component', async () => {
        let internalValidators, fooValidator, barValidator, bazValidator

        const MockComponent = (props) => {
          barValidator = vi.fn((value) => {
            if (value.includes('bar')) {
              return new Error('bar')
            }

            return undefined
          })

          bazValidator = vi.fn((value) => {
            if (value.includes('baz')) {
              return new Error('baz')
            }

            return undefined
          })

          internalValidators = vi.fn((value) => {
            return barValidator(value) || bazValidator(value)
          })

          return (
            <Field.String
              exportValidators={{ barValidator, bazValidator }}
              onChangeValidator={internalValidators}
              {...props}
            />
          )
        }

        const publicValidator = vi.fn(
          (value, { validators: { barValidator, bazValidator } }) => {
            fooValidator = vi.fn(() => {
              if (value.includes('foo')) {
                return new Error('foo')
              }

              return undefined
            })

            return [fooValidator, barValidator, bazValidator]
          }
        )

        render(
          <Form.Handler>
            <MockComponent
              path="/myField"
              defaultValue="foo"
              onChangeValidator={publicValidator}
              validateUnchanged
            />
          </Form.Handler>
        )

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toHaveTextContent('foo')
        })
        expect(publicValidator).toHaveBeenCalledTimes(1)
        expect(fooValidator).toHaveBeenCalledTimes(1)
        expect(barValidator).toHaveBeenCalledTimes(0)
        expect(bazValidator).toHaveBeenCalledTimes(0)
        expect(internalValidators).toHaveBeenCalledTimes(0)

        expect(publicValidator).toHaveBeenLastCalledWith(
          'foo',
          expect.objectContaining({
            validators: {
              barValidator,
              bazValidator,
            },
          })
        )

        await userEvent.type(
          document.querySelector('input'),
          '{Backspace}bar'
        )
        await waitFor(() => {
          expect(screen.queryByRole('alert')).toHaveTextContent('bar')
        })
        expect(publicValidator).toHaveBeenCalledTimes(5)
        expect(fooValidator).toHaveBeenCalledTimes(1)
        expect(barValidator).toHaveBeenCalledTimes(4)
        expect(bazValidator).toHaveBeenCalledTimes(3)
        expect(internalValidators).toHaveBeenCalledTimes(0)

        await userEvent.type(
          document.querySelector('input'),
          '{Backspace}baz'
        )

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toHaveTextContent('baz')
        })
        expect(publicValidator).toHaveBeenCalledTimes(9)
        expect(fooValidator).toHaveBeenCalledTimes(1)
        expect(barValidator).toHaveBeenCalledTimes(8)
        expect(bazValidator).toHaveBeenCalledTimes(7)
        expect(internalValidators).toHaveBeenCalledTimes(0)
      })

      it('should export and call same validator without "Maximum call stack size exceeded"', async () => {
        const onBlurValidator = vi.fn((value) => {
          if (value === '1234') {
            return Error('Error message')
          }

          return undefined
        })

        render(
          <Field.String
            onBlurValidator={onBlurValidator}
            exportValidators={{ onBlurValidator }}
          />
        )

        const input = document.querySelector('input')

        await userEvent.type(input, '123')
        fireEvent.blur(input)

        expect(onBlurValidator).toHaveBeenCalledTimes(1)
        expect(document.querySelector('.dnb-form-status')).toBeNull()

        await userEvent.type(input, '4')
        fireEvent.blur(input)

        expect(onBlurValidator).toHaveBeenCalledTimes(2)
        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status')
          ).toHaveTextContent('Error message')
        })
      })

      it('should show error on every value change', async () => {
        const exportedValidator = vi.fn((value) => {
          if (value === '1234') {
            return Error('Error message')
          }

          return undefined
        })

        const myValidator = vi.fn((value, { validators }) => {
          const { exportedValidator } = validators

          return [exportedValidator]
        })

        const MockComponent = (props) => {
          return (
            <Field.String
              label="Label"
              onBlurValidator={props.onBlurValidator}
              exportValidators={{ exportedValidator }}
            />
          )
        }

        render(<MockComponent onBlurValidator={myValidator} />)

        const input = document.querySelector('input')

        await userEvent.type(input, '123')
        fireEvent.blur(input)

        expect(document.querySelector('.dnb-form-status')).toBeNull()

        await userEvent.type(input, '4')
        fireEvent.blur(input)

        expect(exportedValidator).toHaveBeenCalledTimes(2)
        expect(myValidator).toHaveBeenCalledTimes(2)
        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status')
          ).toHaveTextContent('Error message')
        })

        await userEvent.type(input, '{Backspace}4')
        fireEvent.blur(input)

        expect(exportedValidator).toHaveBeenCalledTimes(3)
        expect(myValidator).toHaveBeenCalledTimes(3)
        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status')
          ).toHaveTextContent('Error message')
        })
      })

      it('should support mixed sync and async validators', async () => {
        const exportedValidator = vi.fn(async (value) => {
          if (value === '1234') {
            return Error('Error message')
          }

          return undefined
        })

        const myValidator = vi.fn((value, { validators }) => {
          const { exportedValidator } = validators

          return [exportedValidator]
        })

        const MockComponent = (props) => {
          return (
            <Field.String
              label="Label"
              onBlurValidator={props.onBlurValidator}
              exportValidators={{ exportedValidator }}
            />
          )
        }

        render(<MockComponent onBlurValidator={myValidator} />)

        const input = document.querySelector('input')

        await userEvent.type(input, '123')
        fireEvent.blur(input)

        expect(document.querySelector('.dnb-form-status')).toBeNull()

        // The field is disabled while the async validator runs, so wait for
        // it before changing the value again
        await waitFor(() => {
          expect(input).not.toBeDisabled()
        })

        await userEvent.type(input, '4')
        fireEvent.blur(input)

        expect(exportedValidator).toHaveBeenCalledTimes(1)
        expect(myValidator).toHaveBeenCalledTimes(4)
        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status')
          ).toHaveTextContent('Error message')
        })

        await waitFor(() => {
          expect(input).not.toBeDisabled()
        })

        await userEvent.type(input, '{Backspace}4')
        fireEvent.blur(input)

        expect(exportedValidator).toHaveBeenCalledTimes(2)
        expect(myValidator).toHaveBeenCalledTimes(6)
        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status')
          ).toHaveTextContent('Error message')
        })
      })

      it('should call returned validators (barValidator should not be called)', async () => {
        let internalValidators, fooValidator, barValidator, bazValidator

        const MockComponent = (props) => {
          barValidator = vi.fn((value) => {
            if (value.includes('bar')) {
              return new Error('bar')
            }

            return undefined
          })

          bazValidator = vi.fn((value) => {
            if (value.includes('baz')) {
              return new Error('baz')
            }

            return undefined
          })

          internalValidators = vi.fn((value) => {
            return barValidator(value) || bazValidator(value)
          })

          return (
            <Field.String
              exportValidators={{ barValidator, bazValidator }}
              onChangeValidator={internalValidators}
              {...props}
            />
          )
        }

        const publicValidator = vi.fn(
          (value, { validators: { bazValidator } }) => {
            fooValidator = vi.fn(() => {
              if (value.includes('foo')) {
                return new Error('foo')
              }

              return undefined
            })

            return [fooValidator, bazValidator]
          }
        )

        render(
          <Form.Handler>
            <MockComponent
              path="/myField"
              defaultValue="foo"
              onChangeValidator={publicValidator}
              validateUnchanged
            />
          </Form.Handler>
        )

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toHaveTextContent('foo')
        })
        expect(publicValidator).toHaveBeenCalledTimes(1)
        expect(fooValidator).toHaveBeenCalledTimes(1)
        expect(barValidator).toHaveBeenCalledTimes(0)
        expect(bazValidator).toHaveBeenCalledTimes(0)
        expect(internalValidators).toHaveBeenCalledTimes(0)

        expect(publicValidator).toHaveBeenLastCalledWith(
          'foo',
          expect.objectContaining({
            validators: {
              barValidator,
              bazValidator,
            },
          })
        )

        await userEvent.type(
          document.querySelector('input'),
          '{Backspace}bar' // remove one letter from bar, so the bar validator should return undefined
        )
        await waitFor(() => {
          // Here we should not see the bar validator called
          expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })
        expect(publicValidator).toHaveBeenCalledTimes(5)
        expect(fooValidator).toHaveBeenCalledTimes(1)
        expect(barValidator).toHaveBeenCalledTimes(0)
        expect(bazValidator).toHaveBeenCalledTimes(4)
        expect(internalValidators).toHaveBeenCalledTimes(0)

        await userEvent.type(
          document.querySelector('input'),
          '{Backspace}baz'
        )

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toHaveTextContent('baz')
        })
        expect(publicValidator).toHaveBeenCalledTimes(9)
        expect(fooValidator).toHaveBeenCalledTimes(1)
        expect(barValidator).toHaveBeenCalledTimes(0)
        expect(bazValidator).toHaveBeenCalledTimes(8)
        expect(internalValidators).toHaveBeenCalledTimes(0)
      })

      it('should show error when validateInitially is set to true', async () => {
        const exportedValidator = vi.fn(() => {
          return Error('Error message')
        })

        const myValidator = vi.fn((value, { validators }) => {
          const { exportedValidator } = validators
          return [exportedValidator]
        })

        const MockComponent = (props) => {
          return (
            <Field.String
              label="Label"
              onChangeValidator={props.onChangeValidator}
              exportValidators={{ exportedValidator }}
              validateInitially
            />
          )
        }

        render(<MockComponent onChangeValidator={myValidator} />)

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status')
          ).toBeInTheDocument()
        })
      })

      it('should not run exported internal validators when a onChangeValidator is given', async () => {
        const exportedValidator = vi.fn(() => {
          return undefined
        })

        const myValidator = vi.fn(() => {
          return undefined
        })

        const MockComponent = (props) => {
          return (
            <Field.String
              label="Label"
              onChangeValidator={props.onChangeValidator}
              exportValidators={{ exportedValidator }}
              validateInitially
            />
          )
        }

        render(<MockComponent onChangeValidator={myValidator} />)

        await expect(() => {
          expect(
            document.querySelector('.dnb-form-status')
          ).toBeInTheDocument()
        }).toNeverResolve()
      })

      it('should not call internal validators when they are not returned in the publicValidator', async () => {
        let internalValidators, barValidator, bazValidator

        const MockComponent = (props) => {
          barValidator = vi.fn((value) => {
            if (value.includes('bar')) {
              return new Error('bar')
            }

            return undefined
          })

          bazValidator = vi.fn((value) => {
            if (value.includes('baz')) {
              return new Error('baz')
            }

            return undefined
          })

          internalValidators = vi.fn((value) => {
            return barValidator(value) || bazValidator(value)
          })

          return (
            <Field.String
              exportValidators={{ barValidator, bazValidator }}
              onChangeValidator={internalValidators}
              {...props}
            />
          )
        }

        const publicValidator = vi.fn((value) => {
          if (value.includes('foo')) {
            return new Error('foo')
          }

          return undefined
        })

        render(
          <Form.Handler>
            <MockComponent
              path="/myField"
              defaultValue="foo"
              onChangeValidator={publicValidator}
              validateUnchanged
            />
          </Form.Handler>
        )

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toHaveTextContent('foo')
        })
        expect(publicValidator).toHaveBeenCalledTimes(1)
        expect(barValidator).toHaveBeenCalledTimes(0)
        expect(bazValidator).toHaveBeenCalledTimes(0)
        expect(internalValidators).toHaveBeenCalledTimes(0)

        expect(publicValidator).toHaveBeenLastCalledWith(
          'foo',
          expect.objectContaining({
            validators: {
              barValidator,
              bazValidator,
            },
          })
        )

        await userEvent.type(
          document.querySelector('input'),
          '{Backspace}bar'
        )
        await expect(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
        }).toNeverResolve()
        expect(publicValidator).toHaveBeenCalledTimes(5)
        expect(barValidator).toHaveBeenCalledTimes(0)
        expect(bazValidator).toHaveBeenCalledTimes(0)
        expect(internalValidators).toHaveBeenCalledTimes(0)

        await userEvent.type(
          document.querySelector('input'),
          '{Backspace}baz'
        )

        await expect(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
        }).toNeverResolve()
        expect(publicValidator).toHaveBeenCalledTimes(9)
        expect(barValidator).toHaveBeenCalledTimes(0)
        expect(bazValidator).toHaveBeenCalledTimes(0)
        expect(internalValidators).toHaveBeenCalledTimes(0)
      })
    })
  })

  describe('onBlurValidator', () => {
    describe('validateInitially', () => {
      it('should show error message initially', async () => {
        const onBlurValidator = vi.fn(() => {
          return new Error('My Error')
        })

        render(
          <Form.Handler>
            <Field.Number
              onBlurValidator={onBlurValidator}
              validateInitially
            />
          </Form.Handler>
        )

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
        })
        expect(onBlurValidator).toHaveBeenCalledTimes(1)
      })

      it('should show error message initially when onBlurValidator is async', async () => {
        const onBlurValidator = vi.fn(async () => {
          return new Error('My Error')
        })

        render(
          <Form.Handler>
            <Field.Number
              label="Label"
              onBlurValidator={onBlurValidator}
              validateInitially
            />
          </Form.Handler>
        )

        expect(
          document.querySelector('.dnb-forms-submit-indicator')
        ).toHaveClass('dnb-forms-submit-indicator--state-pending')

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
        })
        expect(onBlurValidator).toHaveBeenCalledTimes(1)
      })
    })

    it.each(['unmounted', 'hidden by Activity'])(
      'should submit when the field is %s during an async validation and shown again',
      async (hideMode) => {
        const onSubmit = vi.fn()
        let calls = 0
        let resolveValidation: (result: undefined) => void

        // The first check is slow, the next ones answer from a cache
        const onBlurValidator = () => {
          if (++calls > 1) {
            return undefined
          }

          return new Promise<undefined>((resolve) => {
            resolveValidation = resolve
          })
        }

        const MyForm = () => {
          const [show, setShow] = useState(true)
          const field = (
            <Field.String
              path="/myValue"
              onBlurValidator={onBlurValidator}
            />
          )

          return (
            <Form.Handler onSubmit={onSubmit}>
              {hideMode === 'unmounted' ? (
                show && field
              ) : (
                <Activity mode={show ? 'visible' : 'hidden'}>
                  {field}
                </Activity>
              )}
              <button type="button" onClick={() => setShow(!show)}>
                Toggle
              </button>
            </Form.Handler>
          )
        }

        render(<MyForm />)

        const toggle = document.querySelector('button[type="button"]')

        await userEvent.type(document.querySelector('input'), 'a')
        await userEvent.click(toggle)
        await act(async () => {
          resolveValidation(undefined)
        })
        await userEvent.click(toggle)

        expect(document.querySelector('input')).not.toBeDisabled()

        fireEvent.submit(document.querySelector('form'))
        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })
      }
    )

    describe('connectWithPath', () => {
      const onBlurValidatorFn: UseFieldProps<number>['onBlurValidator'] = (
        num,
        { connectWithPath }
      ) => {
        const amount = connectWithPath('/refValue').getValue()

        if (amount >= num) {
          return new Error(`The amount should be greater than ${amount}`)
        }

        return undefined
      }

      it('should show onBlurValidator error on form submit', async () => {
        const onBlurValidator = vi.fn(onBlurValidatorFn)

        render(
          <Form.Handler>
            <Field.Number path="/refValue" defaultValue={2} />

            <Field.Number
              path="/myNumberWithOnBlurValidator"
              defaultValue={2}
              onBlurValidator={onBlurValidator}
            />
          </Form.Handler>
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'The amount should be greater than 2'
          )
        })

        expect(onBlurValidator).toHaveBeenCalledTimes(1)
        expect(onBlurValidator).toHaveBeenLastCalledWith(
          2,
          expect.objectContaining({
            connectWithPath: expect.any(Function),
          })
        )
      })

      it('should update error message on input change', async () => {
        const onBlurValidator = vi.fn(onBlurValidatorFn)

        render(
          <Form.Handler>
            <Field.Number path="/refValue" defaultValue={12} />

            <Field.Number
              path="/myNumberWithOnBlurValidator"
              defaultValue={1}
              onBlurValidator={onBlurValidator}
            />
          </Form.Handler>
        )

        const [inputWithRefValue, inputWithOnBlurValidator] = Array.from(
          document.querySelectorAll('input')
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        // Make a change to the input with the validator
        await userEvent.type(inputWithOnBlurValidator, '2')
        fireEvent.blur(inputWithOnBlurValidator)

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'The amount should be greater than 12'
          )
        })

        // Make a change to the ref input
        await userEvent.type(inputWithRefValue, '3')

        expect(screen.queryByRole('alert')).toHaveTextContent(
          'The amount should be greater than 123'
        )
      })

      it('should hide error message when validation is successful', async () => {
        const onBlurValidator = vi.fn(onBlurValidatorFn)

        render(
          <Form.Handler>
            <Field.Number path="/refValue" defaultValue={2} />

            <Field.Number
              path="/myNumberWithOnBlurValidator"
              defaultValue={2}
              onBlurValidator={onBlurValidator}
            />
          </Form.Handler>
        )

        const [inputWithRefValue] = Array.from(
          document.querySelectorAll('input')
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        // Show error message
        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
        })

        await userEvent.type(inputWithRefValue, '{Backspace}')

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(onBlurValidator).toHaveBeenCalledTimes(2)
        expect(onBlurValidator).toHaveBeenLastCalledWith(
          2,
          expect.objectContaining({
            connectWithPath: expect.any(Function),
          })
        )
      })

      it('should keep error message hidden during ref input change', async () => {
        const onBlurValidator = vi.fn(onBlurValidatorFn)

        render(
          <Form.Handler>
            <Field.Number path="/refValue" defaultValue={2} />

            <Field.Number
              path="/myNumberWithOnBlurValidator"
              defaultValue={2}
              onBlurValidator={onBlurValidator}
            />
          </Form.Handler>
        )

        const [inputWithRefValue] = Array.from(
          document.querySelectorAll('input')
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        // Show error message
        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
        })

        await userEvent.type(inputWithRefValue, '{Backspace}')

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(onBlurValidator).toHaveBeenCalledTimes(2)

        await userEvent.type(inputWithRefValue, '2')

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      it.each(['in order', 'in reverse order'])(
        'should enable the field again when the connected field changes during an async validation (resolved %s)',
        async (order) => {
          const resolvers: Array<() => void> = []
          const onBlurValidator: UseFieldProps<string>['onBlurValidator'] =
            (value, { connectWithPath }) => {
              connectWithPath('/refValue').getValue()

              return new Promise<undefined>((resolve) => {
                resolvers.push(() => resolve(undefined))
              })
            }

          render(
            <Form.Handler>
              <Field.String path="/refValue" />
              <Field.String
                path="/myValue"
                onBlurValidator={onBlurValidator}
              />
            </Form.Handler>
          )

          const [inputWithRefValue, input] = Array.from(
            document.querySelectorAll('input')
          )

          await userEvent.type(input, 'a')
          await userEvent.tab()
          await waitFor(() => {
            expect(input).toBeDisabled()
          })

          await userEvent.type(inputWithRefValue, 'b')
          expect(resolvers).toHaveLength(2)

          await act(async () => {
            const list =
              order === 'in order' ? resolvers : [...resolvers].reverse()
            for (const resolve of list) {
              resolve()
              await wait(1)
            }
          })

          await waitFor(() => {
            expect(input).not.toBeDisabled()
          })
        }
      )

      describe('validateInitially', () => {
        it('should show error message initially', async () => {
          const onBlurValidator = vi.fn(onBlurValidatorFn)

          render(
            <Form.Handler>
              <Field.Number path="/refValue" defaultValue={2} />

              <Field.Number
                path="/myNumberWithOnBlurValidator"
                defaultValue={2}
                onBlurValidator={onBlurValidator}
                validateInitially
              />
            </Form.Handler>
          )

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
          })
        })

        it('should not show error message while typing', async () => {
          const onBlurValidator = vi.fn(onBlurValidatorFn)

          render(
            <Form.Handler>
              <Field.Number path="/refValue" defaultValue={2} />

              <Field.Number
                path="/myNumberWithOnBlurValidator"
                defaultValue={2}
                onBlurValidator={onBlurValidator}
                validateInitially
              />
            </Form.Handler>
          )

          const [inputWithRefValue] = Array.from(
            document.querySelectorAll('input')
          )

          expect(screen.queryByRole('alert')).toBeInTheDocument()

          await userEvent.type(inputWithRefValue, '{Backspace}')

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()

          await userEvent.type(inputWithRefValue, '3')

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })
      })

      describe('validateUnchanged', () => {
        it('should not show error message initially', async () => {
          const onBlurValidator = vi.fn(onBlurValidatorFn)

          render(
            <Form.Handler>
              <Field.Number path="/refValue" defaultValue={2} />

              <Field.Number
                path="/myNumberWithOnBlurValidator"
                defaultValue={2}
                onBlurValidator={onBlurValidator}
                validateUnchanged
              />
            </Form.Handler>
          )

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })

        it('should not show error message while typing', async () => {
          const onBlurValidator = vi.fn(onBlurValidatorFn)

          render(
            <Form.Handler>
              <Field.Number path="/refValue" defaultValue={2} />

              <Field.Number
                path="/myNumberWithOnBlurValidator"
                defaultValue={2}
                onBlurValidator={onBlurValidator}
                validateUnchanged
              />
            </Form.Handler>
          )

          const [inputWithRefValue] = Array.from(
            document.querySelectorAll('input')
          )

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()

          await userEvent.type(inputWithRefValue, '{Backspace}')

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()

          await userEvent.type(inputWithRefValue, '3')

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })
      })

      describe('validateContinuously', () => {
        it('should show not show error message initially', async () => {
          const onBlurValidator = vi.fn(onBlurValidatorFn)

          render(
            <Form.Handler>
              <Field.Number path="/refValue" defaultValue={2} />

              <Field.Number
                path="/myNumberWithOnBlurValidator"
                defaultValue={2}
                onBlurValidator={onBlurValidator}
                validateContinuously
              />
            </Form.Handler>
          )

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })
      })
    })

    describe('connectWithItemPath', () => {
      const onBlurValidatorFn: UseFieldProps<number>['onBlurValidator'] = (
        num,
        { connectWithItemPath }
      ) => {
        const amount = connectWithItemPath('/refValue').getValue()

        if (amount >= num) {
          return new Error(`The amount should be greater than ${amount}`)
        }

        return undefined
      }

      it('should show onBlurValidator error on form submit', async () => {
        const onBlurValidator = vi.fn(onBlurValidatorFn)

        render(
          <Form.Handler
            defaultData={{
              myList: [{}],
            }}
          >
            <Iterate.Array path="/myList">
              <Field.Number itemPath="/refValue" defaultValue={2} />

              <Field.Number
                itemPath="/myNumberWithOnBlurValidator"
                defaultValue={2}
                onBlurValidator={onBlurValidator}
              />
            </Iterate.Array>
          </Form.Handler>
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'The amount should be greater than 2'
          )
        })

        expect(onBlurValidator).toHaveBeenCalledTimes(1)
        expect(onBlurValidator).toHaveBeenLastCalledWith(
          2,
          expect.objectContaining({
            connectWithPath: expect.any(Function),
          })
        )
      })

      it('should update error message on input change', async () => {
        const onBlurValidator = vi.fn(onBlurValidatorFn)

        render(
          <Form.Handler
            defaultData={{
              myList: [{}],
            }}
          >
            <Iterate.Array path="/myList">
              <Field.Number itemPath="/refValue" defaultValue={12} />

              <Field.Number
                itemPath="/myNumberWithOnBlurValidator"
                defaultValue={1}
                onBlurValidator={onBlurValidator}
              />
            </Iterate.Array>
          </Form.Handler>
        )

        const [inputWithRefValue, inputWithOnBlurValidator] = Array.from(
          document.querySelectorAll('input')
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        // Make a change to the input with the validator
        await userEvent.type(inputWithOnBlurValidator, '2')
        fireEvent.blur(inputWithOnBlurValidator)

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
          expect(screen.queryByRole('alert')).toHaveTextContent(
            'The amount should be greater than 12'
          )
        })

        // Make a change to the ref input
        await userEvent.type(inputWithRefValue, '3')

        expect(screen.queryByRole('alert')).toHaveTextContent(
          'The amount should be greater than 123'
        )
      })

      it('should hide error message when validation is successful', async () => {
        const onBlurValidator = vi.fn(onBlurValidatorFn)

        render(
          <Form.Handler
            defaultData={{
              myList: [{}],
            }}
          >
            <Iterate.Array path="/myList">
              <Field.Number itemPath="/refValue" defaultValue={2} />

              <Field.Number
                itemPath="/myNumberWithOnBlurValidator"
                defaultValue={2}
                onBlurValidator={onBlurValidator}
              />
            </Iterate.Array>
          </Form.Handler>
        )

        const [inputWithRefValue] = Array.from(
          document.querySelectorAll('input')
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        // Show error message
        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
        })

        await userEvent.type(inputWithRefValue, '{Backspace}')

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(onBlurValidator).toHaveBeenCalledTimes(2)
        expect(onBlurValidator).toHaveBeenLastCalledWith(
          2,
          expect.objectContaining({
            connectWithPath: expect.any(Function),
          })
        )
      })

      it('should keep error message hidden during ref input change', async () => {
        const onBlurValidator = vi.fn(onBlurValidatorFn)

        render(
          <Form.Handler
            defaultData={{
              myList: [{}],
            }}
          >
            <Iterate.Array path="/myList">
              <Field.Number itemPath="/refValue" defaultValue={2} />

              <Field.Number
                itemPath="/myNumberWithOnBlurValidator"
                defaultValue={2}
                onBlurValidator={onBlurValidator}
              />
            </Iterate.Array>
          </Form.Handler>
        )

        const [inputWithRefValue] = Array.from(
          document.querySelectorAll('input')
        )

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        // Show error message
        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toBeInTheDocument()
        })

        await userEvent.type(inputWithRefValue, '{Backspace}')

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(onBlurValidator).toHaveBeenCalledTimes(2)

        await userEvent.type(inputWithRefValue, '2')

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      describe('validateInitially', () => {
        it('should show error message initially', async () => {
          const onBlurValidator = vi.fn(onBlurValidatorFn)

          render(
            <Form.Handler defaultData={{ myArray: [{}] }}>
              <Iterate.Array path="/myArray">
                <Field.Number itemPath="/refValue" defaultValue={2} />

                <Field.Number
                  itemPath="/myNumberWithOnBlurValidator"
                  defaultValue={2}
                  onBlurValidator={onBlurValidator}
                  validateInitially
                />
              </Iterate.Array>
            </Form.Handler>
          )

          await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeInTheDocument()
          })
        })

        it('should not show error message while typing', async () => {
          const onBlurValidator = vi.fn(onBlurValidatorFn)

          render(
            <Form.Handler
              defaultData={{
                myList: [{}],
              }}
            >
              <Iterate.Array path="/myList">
                <Field.Number itemPath="/refValue" defaultValue={2} />

                <Field.Number
                  itemPath="/myNumberWithOnBlurValidator"
                  defaultValue={2}
                  onBlurValidator={onBlurValidator}
                  validateInitially
                />
              </Iterate.Array>
            </Form.Handler>
          )

          const [inputWithRefValue] = Array.from(
            document.querySelectorAll('input')
          )

          expect(screen.queryByRole('alert')).toBeInTheDocument()

          await userEvent.type(inputWithRefValue, '{Backspace}')

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()

          await userEvent.type(inputWithRefValue, '3')

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })
      })

      describe('validateUnchanged', () => {
        it('should not show error message initially', async () => {
          const onBlurValidator = vi.fn(onBlurValidatorFn)

          render(
            <Form.Handler defaultData={{ myArray: [{}] }}>
              <Iterate.Array path="/myArray">
                <Field.Number itemPath="/refValue" defaultValue={2} />

                <Field.Number
                  itemPath="/myNumberWithOnBlurValidator"
                  defaultValue={2}
                  onBlurValidator={onBlurValidator}
                  validateUnchanged
                />
              </Iterate.Array>
            </Form.Handler>
          )

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })

        it('should not show error message while typing', async () => {
          const onBlurValidator = vi.fn(onBlurValidatorFn)

          render(
            <Form.Handler defaultData={{ myArray: [{}] }}>
              <Iterate.Array path="/myArray">
                <Field.Number itemPath="/refValue" defaultValue={2} />

                <Field.Number
                  itemPath="/myNumberWithOnBlurValidator"
                  defaultValue={2}
                  onBlurValidator={onBlurValidator}
                  validateUnchanged
                />
              </Iterate.Array>
            </Form.Handler>
          )

          const [inputWithRefValue] = Array.from(
            document.querySelectorAll('input')
          )

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()

          await userEvent.type(inputWithRefValue, '{Backspace}')

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()

          await userEvent.type(inputWithRefValue, '3')

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })
      })

      describe('validateContinuously', () => {
        it('should show not show error message initially', async () => {
          const onBlurValidator = vi.fn(onBlurValidatorFn)

          render(
            <Form.Handler defaultData={{ myArray: [{}] }}>
              <Iterate.Array path="/myArray">
                <Field.Number itemPath="/refValue" defaultValue={2} />

                <Field.Number
                  itemPath="/myNumberWithOnBlurValidator"
                  defaultValue={2}
                  onBlurValidator={onBlurValidator}
                  validateContinuously
                />
              </Iterate.Array>
            </Form.Handler>
          )

          expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })
      })
    })

    describe('exportValidators', () => {
      it('should call returned validators (barValidator should not be called)', async () => {
        let internalValidators, fooValidator, barValidator, bazValidator

        const MockComponent = (props) => {
          barValidator = vi.fn((value) => {
            if (value.includes('bar')) {
              return new Error('bar')
            }

            return undefined
          })

          bazValidator = vi.fn((value) => {
            if (value.includes('baz')) {
              return new Error('baz')
            }

            return undefined
          })

          internalValidators = vi.fn((value) => {
            return barValidator(value) || bazValidator(value)
          })

          return (
            <Field.String
              exportValidators={{ barValidator, bazValidator }}
              onBlurValidator={internalValidators}
              {...props}
            />
          )
        }

        const publicValidator = vi.fn(
          (value, { validators: { bazValidator } }) => {
            fooValidator = vi.fn(() => {
              if (value.includes('foo')) {
                return new Error('foo')
              }

              return undefined
            })

            return [fooValidator, bazValidator]
          }
        )

        render(
          <Form.Handler>
            <MockComponent
              path="/myField"
              defaultValue="foo"
              onBlurValidator={publicValidator}
            />
          </Form.Handler>
        )

        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toHaveTextContent('foo')
        })
        expect(publicValidator).toHaveBeenCalledTimes(1)
        expect(fooValidator).toHaveBeenCalledTimes(1)
        expect(barValidator).toHaveBeenCalledTimes(0)
        expect(bazValidator).toHaveBeenCalledTimes(0)
        expect(internalValidators).toHaveBeenCalledTimes(0)

        expect(publicValidator).toHaveBeenLastCalledWith(
          'foo',
          expect.objectContaining({
            validators: {
              barValidator,
              bazValidator,
            },
          })
        )

        const input = document.querySelector('input')

        await userEvent.type(
          input,
          '{Backspace}bar' // remove one letter from bar, so the bar validator should return undefined
        )
        fireEvent.blur(input)
        await waitFor(() => {
          // Here we should not see the bar validator called
          expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })
        expect(publicValidator).toHaveBeenCalledTimes(2)
        expect(fooValidator).toHaveBeenCalledTimes(1)
        expect(barValidator).toHaveBeenCalledTimes(0)
        expect(bazValidator).toHaveBeenCalledTimes(1)
        expect(internalValidators).toHaveBeenCalledTimes(0)

        await userEvent.type(input, ' baz')
        fireEvent.blur(input)

        await waitFor(() => {
          expect(screen.queryByRole('alert')).toHaveTextContent('baz')
        })
        expect(publicValidator).toHaveBeenCalledTimes(3)
        expect(fooValidator).toHaveBeenCalledTimes(1)
        expect(barValidator).toHaveBeenCalledTimes(0)
        expect(bazValidator).toHaveBeenCalledTimes(2)
        expect(internalValidators).toHaveBeenCalledTimes(0)
      })
    })

    it('should not call onBlurValidator when required error is present', () => {
      const onBlurValidator = vi.fn(() => new Error('This is wrong...'))

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onBlurValidator,
          required: true,
        },
      })

      expect(result.current.error).toBeUndefined()

      act(() => {
        result.current.handleChange('something')
        result.current.handleChange('')
        result.current.handleBlur()
      })

      expect(getError(result.current.error).message).toBe(
        nb.Field.errorRequired
      )

      act(() => {
        result.current.handleChange('something')
        result.current.handleBlur()
      })

      expect(getError(result.current.error).message).toBe(
        'This is wrong...'
      )
    })

    it('should not call onBlurValidator when pattern error is present', () => {
      const schema: JSONSchema = {
        type: 'string',
        pattern: '[0-9]',
      }

      const onBlurValidator = vi.fn(() => new Error('This is wrong...'))

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onBlurValidator,
          schema,
        },
        wrapper: ({ children }) => (
          <Provider ajvInstance={makeAjvInstance()}>{children}</Provider>
        ),
      })

      expect(result.current.error).toBeUndefined()

      act(() => {
        result.current.handleChange('something')
        result.current.handleBlur()
      })

      expect(getError(result.current.error).message).toBe(
        nb.Field.errorPattern
      )

      act(() => {
        result.current.handleChange('123')
        result.current.handleBlur()
      })

      expect(getError(result.current.error).message).toBe(
        'This is wrong...'
      )
    })

    it('should always show onBlurValidator over onChangeValidator', async () => {
      const onChangeValidator = vi.fn(
        () => new Error('Error message by onChangeValidator')
      )

      const onBlurValidator = vi.fn(
        () => new Error('Error message by onBlurValidator')
      )

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onChangeValidator,
          onBlurValidator,
        },
      })

      expect(result.current.error).toBeUndefined()

      await act(async () => {
        result.current.handleChange('something')
      })
      await act(async () => {
        result.current.handleBlur()
      })

      expect(getError(result.current.error).message).toBe(
        'Error message by onBlurValidator'
      )

      await act(async () => {
        result.current.handleChange('123')
      })
      await act(async () => {
        result.current.handleBlur()
      })

      expect(getError(result.current.error).message).toBe(
        'Error message by onBlurValidator'
      )
    })

    it('should call onBlurValidator when the error initiator is an async onChangeValidator', async () => {
      const onBlurValidator = vi.fn(
        () => new Error('Error message by onBlurValidator')
      )
      const onChangeValidator = vi.fn(
        async () => new Error('Error message by onChangeValidator')
      )

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onBlurValidator,
          onChangeValidator,
          required: true,
        },
      })

      expect(result.current.error).toBeUndefined()

      act(() => {
        result.current.handleChange('something')
        result.current.handleChange('')
      })

      await act(() => wait(1)) // to ensure that "localErrorInitiator" is set to "required"

      act(() => {
        result.current.handleBlur()
      })

      expect(getError(result.current.error).message).toBe(
        'Error message by onBlurValidator'
      )
    })

    it('should call onBlurValidator when the error initiator is an async onChange handler', async () => {
      const onBlurValidator = vi.fn(
        () => new Error('Error message by onBlurValidator')
      )
      const onChange = vi.fn(async () => null)

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onBlurValidator,
          onChange,
          required: true,
        },
      })

      expect(result.current.error).toBeUndefined()

      act(() => {
        result.current.handleChange('something')
        result.current.handleChange('')
      })

      await act(() => wait(1)) // to ensure that "localErrorInitiator" is set to "required"

      act(() => {
        result.current.handleBlur()
      })

      expect(getError(result.current.error).message).toBe(
        'Error message by onBlurValidator'
      )
    })

    it('should call onBlurValidator when the error initiator is onChangeValidator and the onChangeValidator is async', async () => {
      const onBlurValidator = vi.fn(
        () => new Error('Error message by onBlurValidator')
      )
      const onChangeValidator = vi.fn(
        async () => new Error('Error message by onChangeValidator')
      )

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onBlurValidator,
          onChangeValidator,
          required: true,
        },
      })

      expect(result.current.error).toBeUndefined()

      act(() => {
        result.current.handleChange('something')
      })

      await act(() => wait(1)) // to ensure that "localErrorInitiator" is set to "required"

      act(() => {
        result.current.handleBlur()
      })

      expect(getError(result.current.error).message).toBe(
        'Error message by onBlurValidator'
      )
    })

    it('should show error when validateInitially is set to true', async () => {
      const exportedValidator = vi.fn(() => {
        return Error('Error message')
      })

      const myValidator = vi.fn((value, { validators }) => {
        const { exportedValidator } = validators
        return [exportedValidator]
      })

      const MockComponent = (props) => {
        return (
          <Field.String
            onBlurValidator={props.onBlurValidator}
            exportValidators={{ exportedValidator }}
            validateInitially
          />
        )
      }

      render(<MockComponent onBlurValidator={myValidator} />)

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()
      })
    })

    const validateBlur = async (result, value = Date.now()) => {
      act(() => {
        result.current.handleChange(String(value))
        result.current.handleBlur()
      })
    }

    it('should set fieldState to error for async onBlurValidator', async () => {
      const onBlurValidator = async () => {
        await wait(1)

        return new Error('Error message')
      }

      const { result, rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            onBlurValidator,
            value: '',
          },
        }
      )

      expect(result.current.fieldState).toBeUndefined()
      expect(result.current.error).toBeUndefined()

      await validateBlur(result)

      expect(result.current.fieldState).toBe('pending')
      expect(result.current.error).toBeUndefined()

      await waitFor(() => {
        expect(result.current.fieldState).toBe('error')
        expect(result.current.error).toBeInstanceOf(Error)
      })

      rerender({
        onBlurValidator,
        value: '456',
      })

      expect(result.current.fieldState).toBe('error')
      expect(result.current.error).toBeUndefined()

      await validateBlur(result)

      expect(result.current.fieldState).toBe('pending')
      expect(result.current.error).toBeUndefined()

      await waitFor(() => {
        expect(result.current.fieldState).toBe('error')
        expect(result.current.error).toBeInstanceOf(Error)
      })
    })

    it('should return disable=true during async onBlurValidator validation', async () => {
      const onBlurValidator = async () => {
        await wait(1)

        return null
      }

      const { result, rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            onBlurValidator,
            value: '',
          },
        }
      )

      expect(result.current.fieldState).toBeUndefined()
      expect(result.current.disabled).toBeUndefined()

      await validateBlur(result)

      expect(result.current.fieldState).toBe('pending')
      expect(result.current.disabled).toBeTruthy()

      await waitFor(() => {
        expect(result.current.fieldState).toBe('complete')
        expect(result.current.disabled).toBeUndefined()
      })

      rerender({
        onBlurValidator,
        value: '456',
      })

      expect(result.current.fieldState).toBe('complete')
      expect(result.current.disabled).toBeUndefined()

      await validateBlur(result)

      expect(result.current.fieldState).toBe('pending')
      expect(result.current.disabled).toBeTruthy()

      await waitFor(() => {
        expect(result.current.fieldState).toBe('complete')
        expect(result.current.disabled).toBeUndefined()
      })
    })

    it('should rerender returned error when onBlurValidator returns array with different errors', () => {
      const firstReturn = [new Error('first error')]
      const secondReturn = [
        new Error('first error'),
        new Error('second error'),
      ]

      let count = 0
      const onBlurValidator = () => {
        count++
        if (count > 1) {
          return secondReturn
        }
        return firstReturn
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onBlurValidator,
          value: '',
        },
      })

      expect(result.current.error).toBeUndefined()

      act(() => {
        result.current.handleChange('1')
        result.current.handleBlur()
      })
      expect(count).toBe(1)
      expect(result.current.error['errors']).toEqual(firstReturn)

      act(() => {
        result.current.handleBlur()
      })
      expect(count).toBe(2)
      expect(result.current.error['errors']).toEqual(secondReturn)
    })

    it('should rerender returned error when onBlurValidator returns array changed error', () => {
      const firstReturn = [new Error('Error message')]
      const secondReturn = [new Error('Changed error message')]

      let count = 0
      const onBlurValidator = () => {
        count++
        if (count > 1) {
          return secondReturn
        }
        return firstReturn
      }

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: {
          onBlurValidator,
          value: '',
        },
      })

      expect(result.current.error).toBeUndefined()

      act(() => {
        result.current.handleChange('1')
        result.current.handleBlur()
      })
      expect(count).toBe(1)
      expect(result.current.error['errors']).toEqual(firstReturn)

      act(() => {
        result.current.handleBlur()
      })
      expect(count).toBe(2)
      expect(result.current.error['errors']).toEqual(secondReturn)
    })

    it('should rerender returned error message given as JSX', () => {
      const onBlurValidator = (value) => {
        if (value === '1') {
          return (
            <>
              A <strong>formatted</strong> error message
            </>
          )
        }

        return undefined
      }
      const wrapper = ({ children }) => <FieldBlock>{children}</FieldBlock>

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: { onBlurValidator },
        wrapper,
      })

      act(() => {
        result.current.handleChange('1')
        result.current.handleBlur()
      })

      expect(
        document.querySelector('.dnb-form-status__text').innerHTML
      ).toBe('A <strong>formatted</strong> error message')
      expect(document.querySelector('.dnb-form-status').textContent).toBe(
        'A formatted error message'
      )

      act(() => {
        result.current.handleChange('12')
      })

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()
    })

    it('should rerender returned error message given as string', () => {
      const onBlurValidator = (value) => {
        if (value === '1') {
          return 'A formatted error message'
        }

        return undefined
      }
      const wrapper = ({ children }) => <FieldBlock>{children}</FieldBlock>

      const { result } = renderHook((props: any) => useFieldProps(props), {
        initialProps: { onBlurValidator },
        wrapper,
      })

      act(() => {
        result.current.handleChange('1')
        result.current.handleBlur()
      })

      expect(document.querySelector('.dnb-form-status').textContent).toBe(
        'A formatted error message'
      )

      act(() => {
        result.current.handleChange('12')
      })

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()
    })
  })

  describe('revealError', () => {
    it('should report error downwards', () => {
      const revealErrorDataContext = vi.fn()
      const revealErrorBoundary = vi.fn()
      const setFieldErrorWizard = vi.fn()
      const showFieldErrorFieldBlock = vi.fn()
      const handlePathChangeUnvalidated = vi.fn()

      const { result, rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            path: '/foo',
            required: false,
          },
          wrapper: ({ children }) => {
            const dataContextValue = {
              revealError: revealErrorDataContext,
              handlePathChangeUnvalidated,
              setMountedFieldState: vi.fn(),
            } as unknown as ContextState
            const fieldBoundaryContextErrorValue = {
              revealError: revealErrorBoundary,
            }
            const fieldBlockContextValue = {
              showFieldError: showFieldErrorFieldBlock,
            }
            const wizardContextValue = {
              setFieldError: setFieldErrorWizard,
            }
            const wizardStepContextValue = {
              index: 1,
            }
            return (
              <Context value={dataContextValue}>
                <FieldBoundaryContext
                  value={fieldBoundaryContextErrorValue}
                >
                  <FieldBlockContext value={fieldBlockContextValue}>
                    <WizardContext value={wizardContextValue}>
                      <WizardStepContext value={wizardStepContextValue}>
                        {children}
                      </WizardStepContext>
                    </WizardContext>
                  </FieldBlockContext>
                </FieldBoundaryContext>
              </Context>
            )
          },
        }
      )

      const { revealError } = result.current

      expect(revealErrorDataContext).toHaveBeenCalledTimes(0)
      expect(revealErrorBoundary).toHaveBeenCalledTimes(0)
      expect(showFieldErrorFieldBlock).toHaveBeenCalledTimes(0)
      expect(setFieldErrorWizard).toHaveBeenCalledTimes(0)

      revealError()

      expect(revealErrorDataContext).toHaveBeenCalledTimes(1)
      expect(revealErrorDataContext).toHaveBeenLastCalledWith(
        '/foo',
        false
      )
      expect(revealErrorBoundary).toHaveBeenCalledTimes(1)
      expect(revealErrorBoundary).toHaveBeenLastCalledWith('/foo', false)
      expect(showFieldErrorFieldBlock).toHaveBeenCalledTimes(1)
      expect(showFieldErrorFieldBlock).toHaveBeenLastCalledWith(
        expect.stringMatching(/^id-/),
        false,
        expect.objectContaining({ records: [], mounted: true })
      )
      const [fieldBlockIdentifier, , blockRecordOwner] =
        showFieldErrorFieldBlock.mock.lastCall
      expect(setFieldErrorWizard).toHaveBeenLastCalledWith(
        1,
        '/foo',
        false
      )

      rerender({
        path: '/foo',
        required: true,
      })

      revealError()

      expect(revealErrorDataContext).toHaveBeenCalledTimes(2)
      expect(revealErrorDataContext).toHaveBeenLastCalledWith('/foo', true)
      expect(revealErrorBoundary).toHaveBeenCalledTimes(2)
      expect(revealErrorBoundary).toHaveBeenLastCalledWith('/foo', true)
      expect(showFieldErrorFieldBlock).toHaveBeenCalledTimes(2)
      expect(showFieldErrorFieldBlock).toHaveBeenLastCalledWith(
        fieldBlockIdentifier,
        true,
        blockRecordOwner
      )
      expect(setFieldErrorWizard).toHaveBeenLastCalledWith(1, '/foo', true)
    })

    it('should remove error from context when field has no error', async () => {
      let dataContextError = null
      let fieldBoundaryContextError = null
      let hasInvalidStepsState = null

      const MockComponent = () => {
        return (
          <Form.Handler>
            <FieldBoundaryProvider>
              <Wizard.Container>
                <DataContext.Consumer>
                  {(context) => {
                    dataContextError = context.hasVisibleError
                    return null
                  }}
                </DataContext.Consumer>

                <FieldBoundaryContext.Consumer>
                  {(context) => {
                    fieldBoundaryContextError = context.hasVisibleError
                    return null
                  }}
                </FieldBoundaryContext.Consumer>

                <WizardContext.Consumer>
                  {(context) => {
                    hasInvalidStepsState = context.hasInvalidStepsState
                    return null
                  }}
                </WizardContext.Consumer>

                <Wizard.Step title="Step 1">
                  <Field.Selection
                    variant="autocomplete"
                    path="/foo"
                    data={[
                      {
                        value: 'foo',
                        title: 'Foo',
                      },
                      {
                        value: 'bar',
                        title: 'Bar',
                      },
                    ]}
                    onChangeValidator={(value) => {
                      if (value === 'foo') {
                        return new Error('Show this error!')
                      }

                      return undefined
                    }}
                    required
                  />
                </Wizard.Step>
              </Wizard.Container>
            </FieldBoundaryProvider>
          </Form.Handler>
        )
      }

      render(<MockComponent />)

      expect(dataContextError).toBe(false)
      expect(fieldBoundaryContextError).toBe(false)
      expect(hasInvalidStepsState()).toBe(false)

      fireEvent.submit(document.querySelector('form'))

      expect(dataContextError).toBe(true)
      expect(fieldBoundaryContextError).toBe(true)
      expect(hasInvalidStepsState()).toBe(true)

      await userEvent.type(document.querySelector('input'), 'foo')
      await userEvent.click(
        document.querySelectorAll('[role="option"]')[0]
      )

      expect(document.querySelector('input')).toHaveValue('Foo')

      expect(dataContextError).toBe(true)
      expect(fieldBoundaryContextError).toBe(true)
      expect(hasInvalidStepsState()).toBe(true)

      expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        'Show this error!'
      )

      await userEvent.click(document.querySelector('input'))
      await userEvent.click(
        document.querySelectorAll('[role="option"]')[1]
      )

      expect(document.querySelector('input')).toHaveValue('Bar')
      expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(0)

      expect(dataContextError).toBe(false)
      expect(fieldBoundaryContextError).toBe(false)
      expect(hasInvalidStepsState()).toBe(false)
    })
  })

  describe('setMountedFieldState', () => {
    it('should mount and unmount when the field is removed from the DOM', () => {
      const setMountedFieldState = vi.fn()

      const { unmount } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            path: '/foo',
          },
          wrapper: ({ children }) => {
            const value = {
              setMountedFieldState,
            } as unknown as ContextState
            return <Context value={value}>{children}</Context>
          },
        }
      )

      expect(setMountedFieldState).toHaveBeenCalledTimes(2)
      expect(setMountedFieldState).toHaveBeenNthCalledWith(1, '/foo', {
        isPreMounted: true,
      })
      expect(setMountedFieldState).toHaveBeenNthCalledWith(2, '/foo', {
        isMounted: true,
        isPreMounted: true,
      })

      unmount()

      expect(setMountedFieldState).toHaveBeenCalledTimes(3)
      expect(setMountedFieldState).toHaveBeenLastCalledWith('/foo', {
        isMounted: false,
        isPreMounted: false,
      })
    })

    it('should not re-register the field when the data context setMountedFieldState identity changes between renders', () => {
      const setMountedFieldState = vi.fn()

      const { rerender } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            path: '/foo',
          },
          wrapper: ({ children }) => {
            // Provide a new function identity on every render, like a linked
            // Form.Outlet does when it re-creates its data context on each
            // validation version bump. The field must stay registered without
            // tearing down and re-running its mount effect, otherwise it
            // triggers a re-render feedback loop on mount.
            const value = {
              setMountedFieldState: (
                ...args: Parameters<typeof setMountedFieldState>
              ) => setMountedFieldState(...args),
            } as unknown as ContextState
            return <Context value={value}>{children}</Context>
          },
        }
      )

      expect(setMountedFieldState).toHaveBeenCalledTimes(2)
      expect(setMountedFieldState).toHaveBeenNthCalledWith(1, '/foo', {
        isPreMounted: true,
      })
      expect(setMountedFieldState).toHaveBeenNthCalledWith(2, '/foo', {
        isMounted: true,
        isPreMounted: true,
      })

      rerender({ path: '/foo' })
      rerender({ path: '/foo' })
      rerender({ path: '/foo' })

      // The field stays registered: no extra mount/unmount toggling even
      // though the context function identity changed on every render.
      expect(setMountedFieldState).toHaveBeenCalledTimes(2)
    })

    it('should set isVisible when within a visibility context', () => {
      const setMountedFieldState = vi.fn()

      const { unmount } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            path: '/foo',
          },
          wrapper: ({ children }) => {
            const value = {
              setMountedFieldState,
            } as unknown as ContextState
            return (
              <Context value={value}>
                <Form.Visibility visible>{children}</Form.Visibility>
              </Context>
            )
          },
        }
      )

      expect(setMountedFieldState).toHaveBeenCalledTimes(3)
      expect(setMountedFieldState).toHaveBeenNthCalledWith(1, '/foo', {
        isPreMounted: true,
      })
      expect(setMountedFieldState).toHaveBeenNthCalledWith(2, '/foo', {
        isVisible: true,
      })
      expect(setMountedFieldState).toHaveBeenNthCalledWith(3, '/foo', {
        isMounted: true,
        isPreMounted: true,
      })

      unmount()

      expect(setMountedFieldState).toHaveBeenCalledTimes(4)
      expect(setMountedFieldState).toHaveBeenNthCalledWith(4, '/foo', {
        isMounted: false,
        isPreMounted: false,
      })
    })

    it('should set isVisible when within a visibility context with a negative visibility', () => {
      const setMountedFieldState = vi.fn()

      const { unmount } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: {
            path: '/foo',
          },
          wrapper: ({ children }) => {
            const value = {
              setMountedFieldState,
            } as unknown as ContextState
            return (
              <Context value={value}>
                <Form.Visibility visible={false} keepInDOM>
                  {children}
                </Form.Visibility>
              </Context>
            )
          },
        }
      )

      expect(setMountedFieldState).toHaveBeenCalledTimes(3)
      expect(setMountedFieldState).toHaveBeenNthCalledWith(1, '/foo', {
        isPreMounted: true,
      })
      expect(setMountedFieldState).toHaveBeenNthCalledWith(2, '/foo', {
        isVisible: false,
      })
      expect(setMountedFieldState).toHaveBeenNthCalledWith(3, '/foo', {
        isMounted: true,
        isPreMounted: true,
      })

      unmount()

      expect(setMountedFieldState).toHaveBeenCalledTimes(4)
      expect(setMountedFieldState).toHaveBeenNthCalledWith(4, '/foo', {
        isMounted: false,
        isPreMounted: false,
      })
    })

    it('should set isMounted to true when Wizard step has changed', () => {
      const log = spyOnEufemiaWarn()
      const setMountedFieldState = vi.fn()

      let activeIndex = 0
      const { rerender, unmount } = renderHook(
        (props: any) => useFieldProps(props),
        {
          initialProps: { path: '/foo' },
          wrapper: ({ children }) => {
            const value = {
              setMountedFieldState,
            } as unknown as ContextState
            activeIndex++
            return (
              <Context value={value}>
                <WizardContext
                  value={{
                    activeIndex,
                  }}
                >
                  {children}
                </WizardContext>
              </Context>
            )
          },
        }
      )

      expect(setMountedFieldState).toHaveBeenCalledTimes(2)
      expect(setMountedFieldState).toHaveBeenNthCalledWith(1, '/foo', {
        isPreMounted: true,
      })
      expect(setMountedFieldState).toHaveBeenNthCalledWith(2, '/foo', {
        isMounted: true,
        isPreMounted: true,
      })

      rerender({ path: '/bar' })

      expect(setMountedFieldState).toHaveBeenCalledTimes(5)
      expect(setMountedFieldState).toHaveBeenNthCalledWith(3, '/bar', {
        isPreMounted: true,
      })
      expect(setMountedFieldState).toHaveBeenNthCalledWith(4, '/foo', {
        isMounted: false,
        isPreMounted: false,
      })
      expect(setMountedFieldState).toHaveBeenNthCalledWith(5, '/bar', {
        isMounted: true,
        isPreMounted: true,
      })

      unmount()

      expect(setMountedFieldState).toHaveBeenCalledTimes(6)
      expect(setMountedFieldState).toHaveBeenNthCalledWith(2, '/foo', {
        isMounted: true,
        isPreMounted: true,
      })

      log.mockRestore()
    })
  })

  describe('warn about duplicated paths', () => {
    let log = null
    beforeEach(() => {
      log = spyOnEufemiaWarn()
    })
    afterEach(() => {
      log.mockRestore()
    })

    it('for the "path" prop', () => {
      render(
        <StrictMode>
          <Form.Handler>
            <Field.String path="/myPath" />
            <Field.String path="/myPath" />
          </Form.Handler>
        </StrictMode>
      )

      expect(log).toHaveBeenCalledWith(
        expect.any(String),
        'Path declared multiple times:',
        '/myPath'
      )
    })

    it('should not warn when omitMultiplePathWarning is true', () => {
      const MockComponent = () => {
        useFieldProps(
          { path: '/myPath' },
          { omitMultiplePathWarning: true }
        )
        return null
      }

      render(
        <StrictMode>
          <Form.Handler>
            <MockComponent />
            <MockComponent />
          </Form.Handler>
        </StrictMode>
      )

      expect(log).toHaveBeenCalledTimes(0)
    })

    it('should not warn when process.env.NODE_ENV is not production', () => {
      const originalNodeEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'production'

      render(
        <StrictMode>
          <Form.Handler>
            <Field.String path="/myPath" />
            <Field.String path="/myPath" />
          </Form.Handler>
        </StrictMode>
      )

      expect(log).toHaveBeenCalledTimes(0)
      process.env.NODE_ENV = originalNodeEnv
    })

    it('for the "itemPath" prop', () => {
      render(
        <StrictMode>
          <Form.Handler>
            <Iterate.Array value={['foo', 'bar']}>
              <Field.String itemPath="/myPath" defaultValue="foo" />
              <Field.String itemPath="/myPath" defaultValue="bar" />
            </Iterate.Array>
          </Form.Handler>
        </StrictMode>
      )

      expect(log).toHaveBeenCalledWith(
        expect.any(String),
        'Path declared multiple times:',
        '/0/myPath'
      )
    })

    it('for the "itemPath" prop distributed in several Iterate.Array', () => {
      render(
        <StrictMode>
          <Form.Handler>
            <Iterate.Array value={['foo']}>
              <Field.String itemPath="/myPath" defaultValue="foo" />
            </Iterate.Array>
            <Iterate.Array value={['bar']}>
              <Field.String itemPath="/myPath" defaultValue="bar" />
            </Iterate.Array>
          </Form.Handler>
        </StrictMode>
      )

      expect(log).toHaveBeenCalledWith(
        expect.any(String),
        'Path declared multiple times:',
        '/0/myPath'
      )
    })

    it('should not warn when path is used in iterate', () => {
      render(
        <StrictMode>
          <Form.Handler>
            <Iterate.Array value={['foo']}>
              <Field.String path="/myPath" />
            </Iterate.Array>
          </Form.Handler>
        </StrictMode>
      )

      expect(log).toHaveBeenCalledTimes(0)
    })

    it('should not warn when path uses ../ to reference a parent section', () => {
      render(
        <StrictMode>
          <Form.Handler
            data={{
              section: {
                target: 'value',
                child: {},
              },
            }}
          >
            <Form.Section path="/section">
              <Field.String path="/target" />
              <Form.Section path="/child">
                <Field.String path="../target" />
              </Form.Section>
            </Form.Section>
          </Form.Handler>
        </StrictMode>
      )

      expect(log).toHaveBeenCalledTimes(0)
    })
  })
})

describe('AJV schema warnings', () => {
  it('warns when Field has JSON Schema but Form.Handler has no ajvInstance', async () => {
    const log = spyOnEufemiaWarn()

    const schema: JSONSchema = {
      type: 'string',
      pattern: '.*',
    }

    render(
      <Form.Handler>
        <Field.String path="/foo" schema={schema} />
      </Form.Handler>
    )

    await waitFor(() =>
      expect(log).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringContaining(
          'Field (/foo) received a JSON Schema but no ajvInstance'
        )
      )
    )

    log.mockRestore()
  })
})

describe('Zod schema support', () => {
  // Mock Zod schema for testing
  const mockZodSchema = {
    safeParse: vi.fn(),
    parse: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    // Mock successful Zod validation by default
    mockZodSchema.safeParse.mockReturnValue({ success: true, data: {} })
  })

  it('validates against context JSON Schema (regression test)', async () => {
    const identifier = '/nested/testField'
    const errorPrioritization: SectionContextState['errorPrioritization'] =
      ['contextSchema', 'fieldSchema']

    const jsonSchema = {
      type: 'object',
      properties: {
        nested: {
          type: 'object',
          properties: {
            testField: {
              type: 'string',
              pattern: '^(valid)$',
            },
          },
          required: ['testField'],
        },
      },
    }

    const wrapper = ({ children }) => (
      <SectionContext value={{ path: '', errorPrioritization }}>
        <Provider schema={jsonSchema} ajvInstance={makeAjvInstance()}>
          {children}
        </Provider>
      </SectionContext>
    )

    const { result } = renderHook(
      () =>
        useFieldProps({
          path: identifier,
          value: '',
        }),
      { wrapper }
    )

    // Failing value -> expect error from context JSON Schema
    act(() => {
      result.current.handleChange('invalid') // does not match ^(valid)$
    })
    await waitFor(() => {
      expect(result.current.error).toBeInstanceOf(Error)
    })

    // Passing value -> error cleared
    act(() => {
      result.current.handleChange('valid')
    })
    await waitFor(() => {
      expect(result.current.error).toBeUndefined()
    })
  })

  it('should handle undefined schema gracefully', () => {
    const identifier = '/testField'
    const errorPrioritization: SectionContextState['errorPrioritization'] =
      ['contextSchema']

    const wrapper = ({ children }) => (
      <SectionContext value={{ path: '', errorPrioritization }}>
        <Provider schema={undefined}>{children}</Provider>
      </SectionContext>
    )

    const { result } = renderHook(
      () => useFieldProps({ path: identifier }),
      {
        wrapper,
      }
    )

    // Should handle undefined schema gracefully
    expect(result.current).toBeDefined()
    expect(result.current.path).toBe(identifier)
  })

  it('should work with mixed schema types in different contexts', () => {
    const identifier = '/testField'

    // Test with Zod schema
    const zodWrapper = ({ children }) => (
      <SectionContext
        value={{
          path: '',
          errorPrioritization: ['contextSchema', 'fieldSchema'],
        }}
      >
        <Provider schema={mockZodSchema}>{children}</Provider>
      </SectionContext>
    )

    const { result: zodResult } = renderHook(
      () =>
        useFieldProps({
          path: identifier,
          required: true,
        }),
      { wrapper: zodWrapper }
    )

    expect(zodResult.current.required).toBe(true)

    // Test with JSON Schema
    const jsonSchema = {
      type: 'object',
      properties: {
        testField: {
          type: 'string',
        },
      },
    }

    const jsonWrapper = ({ children }) => (
      <SectionContext
        value={{
          path: '',
          errorPrioritization: ['contextSchema', 'fieldSchema'],
        }}
      >
        <Provider schema={jsonSchema} ajvInstance={makeAjvInstance()}>
          {children}
        </Provider>
      </SectionContext>
    )

    const { result: jsonResult } = renderHook(
      () =>
        useFieldProps({
          path: identifier,
        }),
      { wrapper: jsonWrapper }
    )

    expect(jsonResult.current).toBeDefined()
  })

  it('surfaces context Zod validation errors after change', async () => {
    const identifier = '/testField'

    // Mock Zod validation failure for any value
    mockZodSchema.safeParse.mockReturnValue({
      success: false,
      error: {
        issues: [
          {
            message: 'Invalid value',
            code: 'custom',
            path: ['testField'],
          },
        ],
      },
    })

    const wrapper = ({ children }) => (
      <Provider schema={mockZodSchema}>{children}</Provider>
    )

    const { result } = renderHook(
      () =>
        useFieldProps({
          path: identifier,
          value: '',
        }),
      { wrapper }
    )

    // Trigger change without focus to reveal errors
    act(() => {
      result.current.handleChange('invalid')
    })

    await waitFor(() => {
      expect(result.current.error).toBeInstanceOf(Error)
    })
  })

  it('should not crash when using JSON Pointer logic with Zod schema (tests the fix)', () => {
    const identifier = '/testField'
    const errorPrioritization: SectionContextState['errorPrioritization'] =
      ['contextSchema', 'fieldSchema']

    const wrapper = ({ children }) => (
      <SectionContext value={{ path: '', errorPrioritization }}>
        <Provider schema={mockZodSchema} ajvInstance={makeAjvInstance()}>
          {children}
        </Provider>
      </SectionContext>
    )

    // This test specifically verifies that the JSON Pointer logic doesn't crash
    // when used with a Zod schema. Without the fix, this would try to use
    // pointer.has() on a Zod schema object, which would fail.
    const { result } = renderHook(
      () => useFieldProps({ path: identifier }),
      { wrapper }
    )

    // The hook should work without throwing errors
    expect(result.current).toBeDefined()
    expect(result.current.path).toBe(identifier)
  })

  it('prioritizes context Zod schema over failing field schema when errorPrioritization starts with contextSchema', async () => {
    const errorPrioritization: SectionContextState['errorPrioritization'] =
      ['contextSchema', 'fieldSchema']

    // Field-level JSON Schema that fails for value 'invalid'
    const fieldSchema = {
      type: 'string',
      pattern: '^(valid)$',
    }

    // Context Zod schema succeeds (mocked in beforeEach)
    const wrapper = ({ children }) => (
      <SectionContext value={{ path: '', errorPrioritization }}>
        <Provider schema={mockZodSchema} ajvInstance={makeAjvInstance()}>
          {children}
        </Provider>
      </SectionContext>
    )

    const { result } = renderHook(
      () =>
        useFieldProps({
          path: '/field',
          value: 'invalid', // fails field schema
          schema: fieldSchema, // local field schema
          validateInitially: true,
        }),
      { wrapper }
    )

    // Drive validation by changing the value (ensures local validator would run if not prioritized)
    act(() => {
      result.current.handleChange('invalid2')
    })

    // Since context schema is prioritized, the local field schema must not run -> no error
    await waitFor(() => {
      expect(result.current.error).toBeUndefined()
    })
  })

  it('prioritizes field schema when errorPrioritization starts with fieldSchema (with context Zod schema)', async () => {
    const errorPrioritization: SectionContextState['errorPrioritization'] =
      ['fieldSchema', 'contextSchema']

    // Field-level JSON Schema that fails for value 'invalid'
    const fieldSchema = {
      type: 'string',
      pattern: '^(valid)$',
    }

    // Context Zod schema succeeds (mocked in beforeEach)
    const wrapper = ({ children }) => (
      <SectionContext value={{ path: '', errorPrioritization }}>
        <Provider schema={mockZodSchema} ajvInstance={makeAjvInstance()}>
          {children}
        </Provider>
      </SectionContext>
    )

    const { result } = renderHook(
      () =>
        useFieldProps({
          path: '/field',
          value: 'invalid', // fails field schema
          schema: fieldSchema, // local field schema
          validateInitially: true,
        }),
      { wrapper }
    )

    // Drive validation to ensure the local validator runs
    act(() => {
      result.current.handleChange('invalid2')
    })

    // Since field schema is prioritized, the local field schema runs -> error present
    await waitFor(() => {
      expect(result.current.error).toBeInstanceOf(Error)
    })
  })
})
