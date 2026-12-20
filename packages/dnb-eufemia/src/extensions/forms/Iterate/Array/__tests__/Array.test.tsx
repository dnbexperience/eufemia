import {
  act,
  Profiler,
  StrictMode,
  useContext,
  useEffect,
  useState,
} from 'react'
import { fireEvent, render, waitFor, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as Iterate from '../..'
import * as DataContext from '../../../DataContext'
import { IterateItemContext } from '../..'
import type { JSONSchema, ReceiveAdditionalEventArgs } from '../../..'
import {
  Field,
  FieldBlock,
  Form,
  makeAjvInstance,
  Value,
  ValueBlock,
  Wizard,
} from '../../..'
import * as z from 'zod'
import { spyOnEufemiaWarn } from '../../../../../core/test-utils/testSetup'
import type { ContextState } from '../../../DataContext'

import nbNO from '../../../constants/locales/nb-NO'
const nb = nbNO['nb-NO']

describe('Iterate.Array', () => {
  describe('id', () => {
    it('should forward id to the Flex.Stack wrapper element', () => {
      render(
        <Iterate.Array id="my-array" value={['one', 'two']}>
          <Field.String itemPath="/" />
        </Iterate.Array>
      )

      const element = document.querySelector('#my-array')
      expect(element).toBeInTheDocument()
      expect(element).toHaveClass('dnb-forms-iterate')
    })

    it('should not render id when not provided', () => {
      render(
        <Iterate.Array value={['one']}>
          <Field.String itemPath="/" />
        </Iterate.Array>
      )

      const element = document.querySelector('.dnb-forms-iterate')
      expect(element).toBeInTheDocument()
      expect(element).not.toHaveAttribute('id')
    })
  })

  describe('layout engine', () => {
    it('uses the CSS gap layout engine by default', () => {
      render(
        <Iterate.Array value={['one', 'two']}>
          <Field.String itemPath="/" />
        </Iterate.Array>
      )

      expect(document.querySelector('.dnb-forms-iterate')).toHaveClass(
        'dnb-flex-container--css-gap'
      )
    })

    it('supports opting into the legacy layout engine', () => {
      render(
        <Iterate.Array layoutEngine="legacy" value={['one', 'two']}>
          <Field.String itemPath="/" />
        </Iterate.Array>
      )

      expect(document.querySelector('.dnb-forms-iterate')).not.toHaveClass(
        'dnb-flex-container--css-gap'
      )
    })
  })

  describe('with primitive elements', () => {
    it('should distribute values and receive callbacks', async () => {
      const onChange = vi.fn()

      render(
        <Iterate.Array value={['one', 'two', 'three']} onChange={onChange}>
          <Field.String itemPath="/" />
        </Iterate.Array>
      )
      const fields = document.querySelectorAll('input')
      expect(fields).toHaveLength(3)
      const [fieldOne, fieldTwo, fieldThree] = Array.from(fields)

      expect(fieldOne).toHaveDisplayValue('one')
      expect(fieldTwo).toHaveDisplayValue('two')
      expect(fieldThree).toHaveDisplayValue('three')

      await userEvent.type(fieldOne, '1')
      await userEvent.type(fieldThree, 'three')

      expect(fieldOne).toHaveDisplayValue('one1')
      expect(fieldTwo).toHaveDisplayValue('two')
      expect(fieldThree).toHaveDisplayValue('threethree')

      expect(onChange).toHaveBeenCalledTimes(6)
      expect(onChange).toHaveBeenNthCalledWith(
        1,
        ['one1', 'two', 'three'],
        expect.anything()
      )
      expect(onChange).toHaveBeenNthCalledWith(
        2,
        ['one1', 'two', 'threet'],
        expect.anything()
      )
      expect(onChange).toHaveBeenNthCalledWith(
        3,
        ['one1', 'two', 'threeth'],
        expect.anything()
      )
      expect(onChange).toHaveBeenNthCalledWith(
        4,
        ['one1', 'two', 'threethr'],
        expect.anything()
      )
      expect(onChange).toHaveBeenNthCalledWith(
        5,
        ['one1', 'two', 'threethre'],
        expect.anything()
      )
      expect(onChange).toHaveBeenNthCalledWith(
        6,
        ['one1', 'two', 'threethree'],
        expect.anything()
      )
    })

    it('should support a function callback as the children prop', async () => {
      const onChange = vi.fn()
      const callback = vi.fn(() => {
        return <Field.String itemPath="/" />
      })

      const data = ['one', 'two', 'three']

      render(
        <Iterate.Array value={data} onChange={onChange}>
          {callback}
        </Iterate.Array>
      )

      const fields = document.querySelectorAll('input')
      expect(fields).toHaveLength(3)
      const [fieldOne, fieldTwo, fieldThree] = Array.from(fields)

      expect(fieldOne).toHaveDisplayValue('one')
      expect(fieldTwo).toHaveDisplayValue('two')
      expect(fieldThree).toHaveDisplayValue('three')

      expect(callback).toHaveBeenCalledTimes(3)
      expect(callback).toHaveBeenNthCalledWith(
        1,
        'one',
        0,
        expect.arrayContaining([
          expect.objectContaining({
            arrayValue: data,
          }),
        ])
      )
      expect(callback).toHaveBeenNthCalledWith(
        2,
        'two',
        1,
        expect.arrayContaining([
          expect.objectContaining({
            arrayValue: data,
          }),
        ])
      )
      expect(callback).toHaveBeenNthCalledWith(
        3,
        'three',
        2,
        expect.arrayContaining([
          expect.objectContaining({
            arrayValue: data,
          }),
        ])
      )
    })

    it('should not rerender sibling item fields when a primitive item path changes', async () => {
      const firstItemRender = vi.fn()
      const secondItemRender = vi.fn()
      let collectedContext = null

      function RenderCounter() {
        const { index } = useContext(IterateItemContext) ?? {}

        if (index === 0) {
          firstItemRender()
        }
        if (index === 1) {
          secondItemRender()
        }

        return (
          <Profiler
            id={`item-${index}`}
            onRender={index === 0 ? firstItemRender : secondItemRender}
          >
            <Field.String itemPath="/" />
          </Profiler>
        )
      }

      render(
        <Form.Handler>
          <Iterate.Array path="/myList" defaultValue={['a', 'b']}>
            <RenderCounter />
          </Iterate.Array>
          <DataContext.Consumer>
            {(context) => {
              collectedContext = context
              return null
            }}
          </DataContext.Consumer>
        </Form.Handler>
      )

      const inputs = document.querySelectorAll('input')
      expect(inputs).toHaveLength(2)
      expect(inputs[0]).toHaveValue('a')
      expect(inputs[1]).toHaveValue('b')

      await waitFor(() => {
        expect(collectedContext.data).toEqual({ myList: ['a', 'b'] })
      })

      firstItemRender.mockClear()
      secondItemRender.mockClear()

      await userEvent.type(inputs[0], '1')

      expect(inputs[0]).toHaveValue('a1')
      expect(inputs[1]).toHaveValue('b')
      expect(firstItemRender).toHaveBeenCalled()
      expect(secondItemRender).not.toHaveBeenCalled()
    })

    it('should not rerender sibling name item fields when a primitive item path changes', async () => {
      const firstItemRender = vi.fn()
      const secondItemRender = vi.fn()
      let collectedContext = null

      function RenderCounter() {
        const { index } = useContext(IterateItemContext) ?? {}

        if (index === 0) {
          firstItemRender()
        }
        if (index === 1) {
          secondItemRender()
        }

        return (
          <Profiler
            id={`item-${index}`}
            onRender={index === 0 ? firstItemRender : secondItemRender}
          >
            <Field.Name.First itemPath="/" />
          </Profiler>
        )
      }

      render(
        <Form.Handler>
          <Iterate.Array path="/myList" defaultValue={['a', 'b']}>
            <RenderCounter />
          </Iterate.Array>
          <DataContext.Consumer>
            {(context) => {
              collectedContext = context
              return null
            }}
          </DataContext.Consumer>
        </Form.Handler>
      )

      const inputs = document.querySelectorAll('input')
      expect(inputs).toHaveLength(2)
      expect(inputs[0]).toHaveValue('a')
      expect(inputs[1]).toHaveValue('b')

      await waitFor(() => {
        expect(collectedContext.data).toEqual({ myList: ['a', 'b'] })
      })

      firstItemRender.mockClear()
      secondItemRender.mockClear()

      await userEvent.type(inputs[0], 'n')

      expect(inputs[0]).toHaveValue('an')
      expect(inputs[1]).toHaveValue('b')
      expect(firstItemRender).toHaveBeenCalled()
      expect(secondItemRender).not.toHaveBeenCalled()
    })

    describe('placeholder', () => {
      it('should show placeholder when value is undefined', () => {
        const renderProp = vi.fn()

        const list = undefined

        render(
          <Iterate.Array value={list} placeholder="Placeholder text">
            {renderProp}
          </Iterate.Array>
        )

        expect(
          document.querySelectorAll('.dnb-forms-section')
        ).toHaveLength(1)
        expect(
          document.querySelector('.dnb-forms-section')
        ).toHaveTextContent('Placeholder text')
      })

      it('should show placeholder when emptyValue is same as instance', () => {
        const renderProp = vi.fn()

        const list = []

        render(
          <Iterate.Array
            value={list}
            emptyValue={list}
            placeholder="Placeholder text"
          >
            {renderProp}
          </Iterate.Array>
        )

        expect(
          document.querySelectorAll('.dnb-forms-section')
        ).toHaveLength(1)
        expect(
          document.querySelector('.dnb-forms-section')
        ).toHaveTextContent('Placeholder text')
      })

      it('should show given placeholder when value is empty', () => {
        const renderProp = vi.fn()

        const list = []

        render(
          <Iterate.Array value={list} placeholder="Placeholder text">
            {renderProp}
          </Iterate.Array>
        )

        expect(
          document.querySelectorAll('.dnb-forms-section')
        ).toHaveLength(1)
        expect(
          document.querySelector('.dnb-forms-section')
        ).toHaveTextContent('Placeholder text')
      })

      it('should render span when placeholder is a string', () => {
        const list = []

        render(
          <Iterate.Array value={list} placeholder="Placeholder text">
            content
          </Iterate.Array>
        )

        expect(document.querySelectorAll('.dnb-span')).toHaveLength(1)
        expect(document.querySelector('.dnb-span')).toHaveTextContent(
          'Placeholder text'
        )
        expect(document.querySelector('.dnb-span')).toHaveClass(
          'dnb-t__size--small'
        )
      })
    })

    describe('label', () => {
      it('should replace {itemNo} in labels for fields and values', () => {
        render(
          <Iterate.Array value={['foo', 'bar']}>
            <Field.String itemPath="/" label="Field label {itemNo}" />
            <Value.String itemPath="/" label="Value label {itemNo}" />
          </Iterate.Array>
        )

        const [fieldLabel1, valueLabel1, fieldLabel2, valueLabel2] =
          Array.from(document.querySelectorAll('.dnb-form-label'))

        expect(fieldLabel1).toHaveTextContent('Field label 1')
        expect(fieldLabel2).toHaveTextContent('Field label 2')
        expect(valueLabel1).toHaveTextContent('Value label 1')
        expect(valueLabel2).toHaveTextContent('Value label 2')
      })

      it('should replace {itemNo} in labels for FieldBlock and ValueBlock', () => {
        render(
          <Iterate.Array value={['foo', 'bar']}>
            <FieldBlock label="FieldBlock label {itemNo}">
              content
            </FieldBlock>
            <ValueBlock label="ValueBlock label {itemNo}">
              content
            </ValueBlock>
          </Iterate.Array>
        )

        const [FieldBlock1, ValueBlock1, FieldBlock2, ValueBlock2] =
          Array.from(document.querySelectorAll('.dnb-form-label'))

        expect(FieldBlock1).toHaveTextContent('FieldBlock label 1')
        expect(ValueBlock1).toHaveTextContent('ValueBlock label 1')
        expect(FieldBlock2).toHaveTextContent('FieldBlock label 2')
        expect(ValueBlock2).toHaveTextContent('ValueBlock label 2')
      })
    })
  })

  describe('Zod validation', () => {
    it('shows localized min items error for Zod array schema', async () => {
      const schema = z.array(z.string()).min(3)

      render(
        <Form.Handler schema={schema}>
          <Iterate.Array path="/" value={['a']} validateInitially>
            <Field.String itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent(
          nb.IterateArray.errorMinItems.replace('{minItems}', '3')
        )
      })
    })

    it('shows localized max items error for Zod array schema', async () => {
      const schema = z.array(z.string()).max(1)

      render(
        <Form.Handler schema={schema}>
          <Iterate.Array path="/" value={['a', 'b']} validateInitially>
            <Field.String itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent(
          nb.IterateArray.errorMaxItems.replace('{maxItems}', '1')
        )
      })
    })
  })

  describe('with object elements', () => {
    it('should distribute values and receive callbacks', async () => {
      const onChange = vi.fn()

      render(
        <Iterate.Array
          value={[
            { foo: 'foo 0', bar: 'bar 0' },
            { foo: 'foo 1', bar: 'bar 1' },
            { foo: 'foo 2', bar: 'bar 2' },
          ]}
          onChange={onChange}
        >
          <Field.String itemPath="/foo" />
          <Field.String itemPath="/bar" />
        </Iterate.Array>
      )

      const fields = document.querySelectorAll('input')
      expect(fields).toHaveLength(6)
      const [
        object0FieldFoo,
        object0FieldBar,
        object1FieldFoo,
        object1FieldBar,
        object2FieldFoo,
        object2FieldBar,
      ] = Array.from(fields)

      expect(object0FieldFoo).toHaveDisplayValue('foo 0')
      expect(object0FieldBar).toHaveDisplayValue('bar 0')
      expect(object1FieldFoo).toHaveDisplayValue('foo 1')
      expect(object1FieldBar).toHaveDisplayValue('bar 1')
      expect(object2FieldFoo).toHaveDisplayValue('foo 2')
      expect(object2FieldBar).toHaveDisplayValue('bar 2')

      await userEvent.type(object0FieldBar, 'a')
      await userEvent.type(object2FieldFoo, 'c')
      expect(object0FieldFoo).toHaveDisplayValue('foo 0')
      expect(object0FieldBar).toHaveDisplayValue('bar 0a')
      expect(object2FieldFoo).toHaveDisplayValue('foo 2c')

      expect(onChange).toHaveBeenCalledTimes(2)
      expect(onChange).toHaveBeenNthCalledWith(
        1,
        [
          { foo: 'foo 0', bar: 'bar 0a' },
          { foo: 'foo 1', bar: 'bar 1' },
          { foo: 'foo 2', bar: 'bar 2' },
        ],
        expect.anything()
      )
      expect(onChange).toHaveBeenNthCalledWith(
        2,
        [
          { foo: 'foo 0', bar: 'bar 0a' },
          { foo: 'foo 1', bar: 'bar 1' },
          { foo: 'foo 2c', bar: 'bar 2' },
        ],
        expect.anything()
      )
    })

    it('should render array elements defined in the root data context', () => {
      const data = [
        { name: 'Iron Man' },
        { name: 'Captain America' },
        { name: 'Thor' },
      ]

      render(
        <Form.Handler data={data}>
          <Iterate.Array path="/">
            <Field.String itemPath="/name" />
          </Iterate.Array>
        </Form.Handler>
      )

      const inputs = document.querySelectorAll('input')

      expect(inputs).toHaveLength(3)
      expect(inputs[0]).toHaveValue('Iron Man')
      expect(inputs[1]).toHaveValue('Captain America')
      expect(inputs[2]).toHaveValue('Thor')
    })

    it('should not rerender array items when a scoped item path changes', async () => {
      const callback = vi.fn(
        (_value: { name: string }, _index: number) => {
          return <Field.String itemPath="/name" />
        }
      )

      render(
        <Form.Handler
          data={{ items: [{ name: 'Tony' }, { name: 'Steve' }] }}
        >
          <Iterate.Array path="/items">{callback}</Iterate.Array>
        </Form.Handler>
      )

      const inputs = document.querySelectorAll('input')
      expect(inputs).toHaveLength(2)
      expect(inputs[0]).toHaveValue('Tony')
      expect(inputs[1]).toHaveValue('Steve')

      const getRenderCountForIndex = (index: number) => {
        return callback.mock.calls.filter(([, itemIndex]) => {
          return itemIndex === index
        }).length
      }

      const initialFirstItemRenderCount = getRenderCountForIndex(0)
      const initialSecondItemRenderCount = getRenderCountForIndex(1)

      await userEvent.type(inputs[0], ' Stark')

      expect(inputs[0]).toHaveValue('Tony Stark')
      expect(inputs[1]).toHaveValue('Steve')
      expect(getRenderCountForIndex(0)).toBeGreaterThan(
        initialFirstItemRenderCount
      )
      expect(getRenderCountForIndex(1)).toBe(initialSecondItemRenderCount)
    })

    it.each([
      ['submit when the remaining items are valid', { name: 'C' }, 1],
      ['block submit when a shifted item is invalid', {}, 0],
    ])(
      'should %s after removing an invalid item',
      async (_, lastItem, expectedSubmitCount) => {
        const onSubmit = vi.fn()

        render(
          <Form.Handler
            defaultData={{ items: [{ name: 'A' }, {}, lastItem] }}
            onSubmit={onSubmit}
          >
            <Iterate.Array path="/items">
              <Field.String itemPath="/name" required />
              <Iterate.RemoveButton />
            </Iterate.Array>
          </Form.Handler>
        )

        await userEvent.click(
          document.querySelectorAll(
            '.dnb-forms-iterate-remove-element-button'
          )[1]
        )
        await waitFor(() => {
          expect(document.querySelectorAll('input')).toHaveLength(2)
        })

        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(expectedSubmitCount)
        })
        expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(
          1 - expectedSubmitCount
        )
      }
    )

    it.each([undefined, () => undefined])(
      'should keep the onBlurValidator error of an item that moves up with onChangeValidator %s',
      async (onChangeValidator) => {
        const onSubmit = vi.fn()
        const onBlurValidator = (value: string) => {
          if (value === 'admin') {
            return new Error('This name is taken')
          }

          return undefined
        }

        render(
          <Form.Handler
            defaultData={{ items: [{ name: 'A' }, {}, { name: 'C' }] }}
            onSubmit={onSubmit}
          >
            <Iterate.Array path="/items">
              <Field.String
                itemPath="/name"
                onBlurValidator={onBlurValidator}
                onChangeValidator={onChangeValidator}
              />
              <Iterate.RemoveButton />
            </Iterate.Array>
          </Form.Handler>
        )

        await userEvent.type(
          document.querySelectorAll('input')[1],
          'admin'
        )
        await userEvent.tab()
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('This name is taken')

        await userEvent.click(
          document.querySelectorAll(
            '.dnb-forms-iterate-remove-element-button'
          )[0]
        )
        await waitFor(() => {
          expect(document.querySelectorAll('input')).toHaveLength(2)
        })

        await waitFor(() => {
          expect(
            document.querySelector('.dnb-form-status')
          ).toHaveTextContent('This name is taken')
        })

        fireEvent.submit(document.querySelector('form'))
        expect(onSubmit).toHaveBeenCalledTimes(0)
      }
    )

    it('should call the onBlurValidator of an item that moves up only once with validateInitially', async () => {
      const onBlurValidator = vi.fn((value: string) => {
        if (value === 'admin') {
          return new Error('This name is taken')
        }

        return undefined
      })

      render(
        <Form.Handler
          defaultData={{ items: [{ name: 'A' }, { name: 'admin' }] }}
        >
          <Iterate.Array path="/items">
            <Field.String
              itemPath="/name"
              validateInitially
              onBlurValidator={onBlurValidator}
            />
            <Iterate.RemoveButton />
          </Iterate.Array>
        </Form.Handler>
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('This name is taken')
      })
      onBlurValidator.mockClear()

      await userEvent.click(
        document.querySelectorAll(
          '.dnb-forms-iterate-remove-element-button'
        )[0]
      )
      await waitFor(() => {
        expect(document.querySelectorAll('input')).toHaveLength(1)
      })
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100))
      })

      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        'This name is taken'
      )
      expect(onBlurValidator).toHaveBeenCalledTimes(1)
      expect(onBlurValidator).toHaveBeenLastCalledWith(
        'admin',
        expect.anything()
      )
    })

    it.each([true, false])(
      'should submit after removing a moved item with an async blur error (initial validation complete: %s)',
      async (initialValidationComplete) => {
        const onSubmit = vi.fn()
        let resolveValidation: (error: Error) => void
        const pendingValidation = new Promise<Error>((resolve) => {
          resolveValidation = resolve
        })
        let hasValidated = !initialValidationComplete
        const onBlurValidator = async (value: string) => {
          if (value !== 'admin') {
            return undefined
          }
          if (hasValidated) {
            return pendingValidation
          }
          hasValidated = true
          return new Error('This name is taken')
        }

        render(
          <Form.Handler
            defaultData={{ items: [{ name: 'A' }, {}, { name: 'C' }] }}
            onSubmit={onSubmit}
          >
            <Iterate.Array path="/items">
              <Field.String
                itemPath="/name"
                onBlurValidator={onBlurValidator}
              />
              <Iterate.RemoveButton />
            </Iterate.Array>
          </Form.Handler>
        )

        await userEvent.type(
          document.querySelectorAll('input')[1],
          'admin'
        )
        await userEvent.tab()
        await waitFor(() => {
          expect(document.querySelectorAll('input')[1].disabled).toBe(
            !initialValidationComplete
          )
          expect(
            document
              .querySelector('.dnb-form-status')
              ?.textContent?.includes('This name is taken') ?? false
          ).toBe(initialValidationComplete)
        })

        await userEvent.click(
          document.querySelector(
            '.dnb-forms-iterate-remove-element-button'
          )
        )
        await waitFor(() => {
          expect(document.querySelectorAll('input')).toHaveLength(2)
        })

        if (!initialValidationComplete) {
          await act(async () => {
            resolveValidation(new Error('This name is taken'))
            await pendingValidation
          })
        }
        await waitFor(() => {
          expect(document.querySelector('input').disabled).toBe(
            initialValidationComplete
          )
        })

        await userEvent.click(
          document.querySelector(
            '.dnb-forms-iterate-remove-element-button'
          )
        )
        await waitFor(() => {
          expect(document.querySelectorAll('input')).toHaveLength(1)
        })

        await act(async () => {
          resolveValidation(new Error('This name is taken'))
          await pendingValidation
        })
        expect(document.querySelector('input')).toHaveValue('C')
        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()

        fireEvent.submit(document.querySelector('form'))
        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })
      }
    )

    it('should submit when an async onChangeValidator finishes after its item was removed', async () => {
      const onSubmit = vi.fn()
      let resolveValidation: (error: Error) => void
      const onChangeValidator = (value: string) => {
        if (value !== 'Bbad') {
          return undefined
        }

        return new Promise<Error>((resolve) => {
          resolveValidation = resolve
        })
      }

      render(
        <Form.Handler
          defaultData={{
            items: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
          }}
          onSubmit={onSubmit}
        >
          <Iterate.Array path="/items">
            <Field.String
              itemPath="/name"
              onChangeValidator={onChangeValidator}
            />
            <Iterate.RemoveButton />
          </Iterate.Array>
        </Form.Handler>
      )

      await userEvent.type(document.querySelectorAll('input')[1], 'bad')
      await userEvent.click(
        document.querySelectorAll(
          '.dnb-forms-iterate-remove-element-button'
        )[1]
      )
      await waitFor(() => {
        expect(document.querySelectorAll('input')).toHaveLength(2)
      })

      await act(async () => {
        resolveValidation(new Error('Bad name'))
      })

      fireEvent.submit(document.querySelector('form'))
      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
      })
      expect(onSubmit.mock.calls[0][0]).toEqual({
        items: [{ name: 'A' }, { name: 'C' }],
      })
    })

    it('should submit when a connected async onBlurValidator finishes after its item was removed', async () => {
      const onSubmit = vi.fn()
      let resolveValidation: (error: Error) => void
      const onBlurValidator = (
        value: string,
        { connectWithItemPath }: ReceiveAdditionalEventArgs<string>
      ) => {
        const other = connectWithItemPath('/other').getValue()
        if (!String(other).includes('bad')) {
          return undefined
        }

        return new Promise<Error>((resolve) => {
          resolveValidation = resolve
        })
      }

      render(
        <Form.Handler
          defaultData={{
            items: [
              { name: 'A', other: 'x' },
              { name: 'B', other: 'x' },
              { name: 'C', other: 'y' },
            ],
          }}
          onSubmit={onSubmit}
        >
          <Iterate.Array path="/items">
            <Field.String
              itemPath="/name"
              onBlurValidator={onBlurValidator}
            />
            <Field.String itemPath="/other" />
            <Iterate.RemoveButton />
          </Iterate.Array>
        </Form.Handler>
      )

      const inputs = () => document.querySelectorAll('input')

      // Run the validator once, so it connects to the other field of B
      await userEvent.type(inputs()[2], '!')
      await userEvent.tab()

      await userEvent.type(inputs()[3], 'bad')
      await userEvent.click(
        document.querySelectorAll(
          '.dnb-forms-iterate-remove-element-button'
        )[1]
      )
      await waitFor(() => {
        expect(inputs()).toHaveLength(4)
      })

      await act(async () => {
        resolveValidation(new Error('Other is bad'))
      })

      fireEvent.submit(document.querySelector('form'))
      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
      })
      expect(onSubmit.mock.calls[0][0]).toEqual({
        items: [
          { name: 'A', other: 'x' },
          { name: 'C', other: 'y' },
        ],
      })
    })

    it('should submit when an async onChange finishes after the item above was removed', async () => {
      const onSubmit = vi.fn()
      let resolveChange: () => void
      const onChange = async () => {
        await new Promise<void>((resolve) => {
          resolveChange = resolve
        })
      }

      render(
        <Form.Handler
          defaultData={{ items: [{ name: 'A' }, { name: 'B' }] }}
          onSubmit={onSubmit}
        >
          <Iterate.Array path="/items">
            <Field.String itemPath="/name" onChange={onChange} />
            <Iterate.RemoveButton />
          </Iterate.Array>
        </Form.Handler>
      )

      await userEvent.type(document.querySelectorAll('input')[1], 'x')
      await userEvent.click(
        document.querySelectorAll(
          '.dnb-forms-iterate-remove-element-button'
        )[0]
      )
      await waitFor(() => {
        expect(document.querySelectorAll('input')).toHaveLength(1)
      })

      await act(async () => {
        resolveChange()
      })

      fireEvent.submit(document.querySelector('form'))
      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
      })
      expect(onSubmit.mock.calls[0][0]).toEqual({
        items: [{ name: 'Bx' }],
      })
    })

    it('should submit when the async onChange of a removed item returns an error', async () => {
      const onSubmit = vi.fn()
      let resolveChange: () => void
      const onChange = async (value: string) => {
        await new Promise<void>((resolve) => {
          resolveChange = resolve
        })

        return value === 'Bbad' ? new Error('Save failed') : undefined
      }

      render(
        <Form.Handler
          defaultData={{
            items: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
          }}
          onSubmit={onSubmit}
        >
          <Iterate.Array path="/items">
            <Field.String itemPath="/name" onChange={onChange} />
            <Iterate.RemoveButton />
          </Iterate.Array>
        </Form.Handler>
      )

      fireEvent.change(document.querySelectorAll('input')[1], {
        target: { value: 'Bbad' },
      })
      await userEvent.click(
        document.querySelectorAll(
          '.dnb-forms-iterate-remove-element-button'
        )[1]
      )
      await waitFor(() => {
        expect(document.querySelectorAll('input')).toHaveLength(2)
      })

      await act(async () => {
        resolveChange()
      })
      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      fireEvent.submit(document.querySelector('form'))
      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
      })
      expect(onSubmit.mock.calls[0][0]).toEqual({
        items: [{ name: 'A' }, { name: 'C' }],
      })
    })

    it('should block submit with the async onChange error of an item that moved up', async () => {
      const onSubmit = vi.fn()
      const resolvers: Array<() => void> = []
      const onChange = async (value: string) => {
        await new Promise<void>((resolve) => {
          resolvers.push(resolve)
        })

        return value === 'Bbad' ? new Error('Save failed') : undefined
      }

      render(
        <Form.Handler
          defaultData={{ items: [{ name: 'A' }, { name: 'B' }] }}
          onSubmit={onSubmit}
        >
          <Iterate.Array path="/items">
            <Field.String itemPath="/name" onChange={onChange} />
            <Iterate.RemoveButton />
          </Iterate.Array>
        </Form.Handler>
      )

      fireEvent.change(document.querySelectorAll('input')[1], {
        target: { value: 'Bbad' },
      })
      await userEvent.click(
        document.querySelectorAll(
          '.dnb-forms-iterate-remove-element-button'
        )[0]
      )
      await waitFor(() => {
        expect(document.querySelectorAll('input')).toHaveLength(1)
      })

      await act(async () => {
        resolvers.shift()()
      })
      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        'Save failed'
      )

      fireEvent.submit(document.querySelector('form'))
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100))
      })
      expect(onSubmit).toHaveBeenCalledTimes(0)

      fireEvent.change(document.querySelector('input'), {
        target: { value: 'Bgood' },
      })
      await waitFor(() => {
        expect(resolvers).toHaveLength(1)
      })
      await act(async () => {
        resolvers.shift()()
      })

      fireEvent.submit(document.querySelector('form'))
      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
      })
      expect(onSubmit.mock.calls[0][0]).toEqual({
        items: [{ name: 'Bgood' }],
      })
    })

    it.each([
      ['an item moves up', 0, 1],
      ['a new item takes the path of a removed item', 1, 2],
    ])(
      'should submit when %s during an async onBlurValidator',
      async (_, removeIndex, expectedInputs) => {
        const onSubmit = vi.fn()
        let calls = 0
        let resolveValidation: (result: undefined) => void

        // The first check is slow, the next ones answer from a cache
        const onBlurValidator = (value: string) => {
          if (value !== 'slow' || ++calls > 1) {
            return undefined
          }

          return new Promise<undefined>((resolve) => {
            resolveValidation = resolve
          })
        }

        render(
          <Form.Handler
            defaultData={{ items: [{ name: 'A' }, {}] }}
            onSubmit={onSubmit}
          >
            <Iterate.Array path="/items">
              <Field.String
                itemPath="/name"
                onBlurValidator={onBlurValidator}
              />
              <Iterate.RemoveButton />
            </Iterate.Array>
            <Iterate.PushButton path="/items" pushValue={{}} />
          </Form.Handler>
        )

        await userEvent.type(document.querySelectorAll('input')[1], 'slow')
        await userEvent.tab()
        await userEvent.click(
          document.querySelectorAll(
            '.dnb-forms-iterate-remove-element-button'
          )[removeIndex]
        )
        await waitFor(() => {
          expect(document.querySelectorAll('input')).toHaveLength(1)
        })

        await act(async () => {
          resolveValidation(undefined)
        })

        if (expectedInputs === 2) {
          await userEvent.click(
            document.querySelector('.dnb-forms-iterate-push-button')
          )
        }
        await waitFor(() => {
          expect(document.querySelectorAll('input')).toHaveLength(
            expectedInputs
          )
        })
        document.querySelectorAll('input').forEach((input) => {
          expect(input).not.toBeDisabled()
        })

        fireEvent.submit(document.querySelector('form'))
        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })
      }
    )

    it('should not cancel a submit when the deadline of a dropped async onBlurValidator runs out', async () => {
      const onSubmit = vi.fn()
      let calls = 0
      let resolveItem: (result: undefined) => void
      let resolveOther: (result: undefined) => void

      // The first check is slow, the next ones answer from a cache
      const itemValidator = (value: string) => {
        if (value !== 'slow' || ++calls > 1) {
          return undefined
        }

        return new Promise<undefined>((resolve) => {
          resolveItem = resolve
        })
      }
      const otherValidator = () => {
        return new Promise<undefined>((resolve) => {
          resolveOther = resolve
        })
      }

      render(
        <Form.Handler
          defaultData={{ items: [{ name: 'A' }, {}] }}
          onSubmit={onSubmit}
          asyncSubmitTimeout={1000}
        >
          <Iterate.Array path="/items">
            <Field.String
              itemPath="/name"
              onBlurValidator={itemValidator}
            />
            <Iterate.RemoveButton />
          </Iterate.Array>
          <Field.String path="/other" onBlurValidator={otherValidator} />
        </Form.Handler>
      )

      await userEvent.type(document.querySelectorAll('input')[1], 'slow')

      // The submit also waits for animation frames
      vi.useFakeTimers({
        toFake: [
          'setTimeout',
          'clearTimeout',
          'requestAnimationFrame',
          'cancelAnimationFrame',
        ],
      })
      onTestFinished(() => {
        vi.useRealTimers()
      })
      const advance = async (ms: number) => {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(ms)
        })
      }

      // The check starts on blur, and its deadline runs out after 1000 ms
      fireEvent.blur(document.querySelectorAll('input')[1])
      fireEvent.click(
        document.querySelectorAll(
          '.dnb-forms-iterate-remove-element-button'
        )[0]
      )
      await advance(100)
      expect(document.querySelectorAll('input')).toHaveLength(2)

      await act(async () => {
        resolveItem(undefined)
      })
      await advance(300)

      fireEvent.change(document.querySelectorAll('input')[1], {
        target: { value: 'x' },
      })
      fireEvent.submit(document.querySelector('form'))

      // The first deadline runs out while the submit waits for the other field
      await advance(700)
      await act(async () => {
        resolveOther(undefined)
      })
      await advance(100)

      expect(onSubmit).toHaveBeenCalledTimes(1)
    })

    it('should close the edit container of an invalid item that moved up once it is valid', async () => {
      render(
        <Form.Handler
          defaultData={{ items: [{ name: 'A' }, {}, { name: 'C' }] }}
        >
          <Iterate.Array path="/items" containerMode="edit">
            <Iterate.EditContainer>
              <Field.String itemPath="/name" required />
              <Iterate.RemoveButton />
            </Iterate.EditContainer>
            <Iterate.ViewContainer>
              <Value.String itemPath="/name" />
            </Iterate.ViewContainer>
          </Iterate.Array>
        </Form.Handler>
      )

      const items = () =>
        document.querySelectorAll('.dnb-forms-iterate__element')

      await userEvent.click(
        document.querySelectorAll('.dnb-forms-iterate__done-button')[1]
      )
      expect(
        items()[1].querySelector('.dnb-form-status')
      ).toHaveTextContent(nb.Field.errorRequired)

      await userEvent.click(
        document.querySelectorAll(
          '.dnb-forms-iterate-remove-element-button'
        )[0]
      )
      await waitFor(() => {
        expect(items()).toHaveLength(2)
      })

      await userEvent.type(document.querySelector('input'), 'B')
      await userEvent.click(
        document.querySelectorAll('.dnb-forms-iterate__done-button')[0]
      )

      await waitFor(() => {
        expect(
          items()[0].querySelector('.dnb-forms-section-edit-block')
        ).toHaveClass('dnb-height-animation--hidden')
      })
    })
  })

  describe('countPath', () => {
    it('should iterate over the amount given in countPath', () => {
      render(
        <Form.Handler data={{ count: 2 }}>
          <Iterate.Array path="/items" countPath="/count">
            <Field.Number itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      const inputs = document.querySelectorAll('input')
      expect(inputs).toHaveLength(2)
    })

    it('should update items when countPath value changes', async () => {
      render(
        <Form.Handler>
          <Field.Number path="/count" defaultValue={2} />

          <section>
            <Iterate.Array path="/items" countPath="/count">
              <Field.Number itemPath="/" />
            </Iterate.Array>
          </section>
        </Form.Handler>
      )

      expect(document.querySelectorAll('section input')).toHaveLength(2)

      await userEvent.type(document.querySelector('input'), '{Backspace}3')

      expect(document.querySelectorAll('section input')).toHaveLength(3)

      await userEvent.type(document.querySelector('input'), '{Backspace}0')

      expect(document.querySelectorAll('section input')).toHaveLength(0)

      await userEvent.type(document.querySelector('input'), '{Backspace}1')

      expect(document.querySelectorAll('section input')).toHaveLength(1)
    })

    it('should keep data context in sync when countPath value changes', async () => {
      const onChange = vi.fn()
      let collectedContext: ContextState = null

      render(
        <Form.Handler onChange={onChange}>
          <Field.Number path="/count" defaultValue={2} />

          <section>
            <Iterate.Array path="/items" countPath="/count">
              <Field.Number itemPath="/" defaultValue={2} />
            </Iterate.Array>
          </section>

          <DataContext.Context.Consumer>
            {(context) => {
              collectedContext = context
              return null
            }}
          </DataContext.Context.Consumer>
        </Form.Handler>
      )

      expect(document.querySelectorAll('section input')).toHaveLength(2)
      expect(onChange).toHaveBeenCalledTimes(0)
      expect(collectedContext.data).toEqual({
        count: 2,
        items: [2, 2],
      })

      await userEvent.type(
        document.querySelectorAll('section input')[0],
        '2'
      )
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenLastCalledWith(
        {
          count: 2,
          items: [22, 2],
        },
        expect.anything()
      )
      expect(collectedContext.data).toEqual({
        count: 2,
        items: [22, 2],
      })

      fireEvent.change(document.querySelector('input'), {
        target: { value: '3' },
      })

      expect(document.querySelectorAll('section input')).toHaveLength(3)
      expect(onChange).toHaveBeenCalledTimes(2)
      expect(onChange).toHaveBeenLastCalledWith(
        {
          count: 3, // we first only change this value
          items: [22, 2],
        },
        expect.anything()
      )
      expect(collectedContext.data).toEqual({
        count: 3,
        items: [22, 2, 2],
      })

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(3)
        expect(onChange).toHaveBeenLastCalledWith(
          {
            count: 3,
            items: [22, 2, 2],
          },
          expect.anything()
        )
      })

      expect(collectedContext.data).toEqual({
        count: 3,
        items: [22, 2, 2],
      })

      fireEvent.change(document.querySelector('input'), {
        target: { value: '1' },
      })

      expect(document.querySelectorAll('section input')).toHaveLength(1)
      expect(onChange).toHaveBeenCalledTimes(4)
      expect(onChange).toHaveBeenLastCalledWith(
        {
          count: 1, // we first only change this value
          items: [22, 2, 2],
        },
        expect.anything()
      )
      expect(collectedContext.data).toEqual({
        count: 1,
        items: [22],
      })

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(5)
        expect(onChange).toHaveBeenLastCalledWith(
          {
            count: 1,
            items: [22],
          },
          expect.anything()
        )
      })

      expect(collectedContext.data).toEqual({
        count: 1,
        items: [22],
      })
    })

    it('should use defaultValue from Field.Number', async () => {
      render(
        <Form.Handler data={{ count: 2 }}>
          <section>
            <Iterate.Array path="/items" countPath="/count">
              <Field.Number itemPath="/" defaultValue={2} />
            </Iterate.Array>
          </section>
        </Form.Handler>
      )

      const inputs = document.querySelectorAll('input')
      expect(inputs).toHaveLength(2)
      expect(inputs[0]).toHaveValue('2')
      expect(inputs[1]).toHaveValue('2')
    })

    it('should render input value defined by "countPathTransform"', () => {
      render(
        <Form.Handler data={{ count: 2 }}>
          <Iterate.Array
            path="/items"
            countPath="/count"
            countPathTransform={({ value, index }) =>
              'item' in (value || {}) ? value : { item: index }
            }
          >
            <Field.Number itemPath="/item" />
          </Iterate.Array>
        </Form.Handler>
      )

      const inputs = document.querySelectorAll('input')
      expect(inputs).toHaveLength(2)
      expect(inputs[0]).toHaveValue('0')
      expect(inputs[1]).toHaveValue('1')
    })

    it('should update item values when path data changes and countPath stays the same', async () => {
      function ChangeItems() {
        const { update } = Form.useData()

        return (
          <button
            type="button"
            onClick={() => {
              update('/items', [{ item: 7 }, { item: 8 }])
            }}
          >
            Change items
          </button>
        )
      }

      render(
        <Form.Handler
          data={{
            count: 2,
            items: [{ item: 1 }, { item: 2 }],
          }}
        >
          <Iterate.Array
            path="/items"
            countPath="/count"
            countPathTransform={({ value, index }) =>
              value ?? { item: index }
            }
          >
            <Field.Number itemPath="/item" />
          </Iterate.Array>

          <ChangeItems />
        </Form.Handler>
      )

      expect(document.querySelectorAll('input')[0]).toHaveValue('1')
      expect(document.querySelectorAll('input')[1]).toHaveValue('2')

      await userEvent.click(screen.getByText('Change items'))

      expect(document.querySelectorAll('input')[0]).toHaveValue('7')
      expect(document.querySelectorAll('input')[1]).toHaveValue('8')
    })

    it('should support React.StrictMode when using "countPathTransform"', () => {
      render(
        <StrictMode>
          <Form.Handler data={{ count: 2 }}>
            <Iterate.Array
              path="/items"
              countPath="/count"
              countPathTransform={({ value, index }) =>
                'item' in (value || {}) ? value : { item: index }
              }
            >
              <Field.Number itemPath="/item" defaultValue={2} />
            </Iterate.Array>
          </Form.Handler>
        </StrictMode>
      )

      const inputs = document.querySelectorAll('input')
      expect(inputs).toHaveLength(2)
      expect(inputs[0]).toHaveValue('0')
      expect(inputs[1]).toHaveValue('1')
    })

    it('should not iterate over invalid countPath', () => {
      render(
        <Form.Handler data={{ count: '' }}>
          <Iterate.Array path="/items" countPath="/count">
            <Field.Number itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelectorAll('input')).toHaveLength(0)
    })

    it('should not iterate over negative countPath', () => {
      render(
        <Form.Handler data={{ count: -1 }}>
          <Iterate.Array path="/items" countPath="/count">
            <Field.Number itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelectorAll('input')).toHaveLength(0)
    })

    it('should limit the iterate amount by given "countPathLimit" value', () => {
      render(
        <Form.Handler data={{ count: 10 }}>
          <Iterate.Array
            path="/items"
            countPath="/count"
            countPathLimit={2}
          >
            <Field.Number itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelectorAll('input')).toHaveLength(2)
    })
  })

  describe('required', () => {
    it('should show required error on initial render', () => {
      render(
        <Form.Handler>
          <Iterate.Array path="/items" required validateInitially>
            <Field.String itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        nb.Field.errorRequired
      )
    })

    it('should not inherit required from parent', () => {
      render(
        <Form.Handler required>
          <Iterate.Array path="/items" validateInitially>
            <Field.String itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()
    })

    it('should support custom error messages', () => {
      render(
        <Form.Handler>
          <Iterate.Array
            path="/items"
            required
            errorMessages={{
              'Field.errorRequired': 'Custom message',
            }}
            validateInitially
          >
            <Field.String itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        'Custom message'
      )
    })

    it('should show required error on submit', () => {
      render(
        <Form.Handler>
          <Iterate.Array path="/items" required>
            <Field.String itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      fireEvent.submit(document.querySelector('form'))

      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        nb.Field.errorRequired
      )
    })

    it('should show and hide required error', async () => {
      render(
        <Form.Handler>
          <Iterate.Array path="/items" required>
            <Field.String itemPath="/" />
          </Iterate.Array>
          <Iterate.PushButton path="/items" pushValue="baz" />
        </Form.Handler>
      )

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      fireEvent.submit(document.querySelector('form'))

      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        nb.Field.errorRequired
      )

      await userEvent.click(document.querySelector('button'))

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      })
    })

    it('should not keep error when step Wizard navigates away', async () => {
      render(
        <Form.Handler>
          <Wizard.Container>
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
              <Iterate.Array path="/items" required>
                content
              </Iterate.Array>
              <Iterate.PushButton path="/items" pushValue="baz" />
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      const nextButton = () => {
        return document.querySelector('.dnb-forms-next-button')
      }
      const output = () => {
        return document.querySelector('output')
      }

      expect(output()).toHaveTextContent('Step 1')
      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      fireEvent.submit(document.querySelector('form'))

      await userEvent.click(
        document.querySelector('.dnb-forms-iterate-push-button')
      )

      expect(output()).toHaveTextContent('Step 1')
      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      })

      await userEvent.click(nextButton())
      expect(output()).toHaveTextContent('Step 2')

      await expect(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()
      }).toNeverResolve()
    })

    it('should not show required error (or step error) initially in Wizard', async () => {
      render(
        <Form.Handler>
          <Wizard.Container>
            <Wizard.Step title="Step 1">
              <output>Step 1</output>
              <Wizard.Buttons />
            </Wizard.Step>

            <Wizard.Step title="Step 2">
              <output>Step 2</output>
              <Iterate.Array path="/items" required>
                content
              </Iterate.Array>
              <Wizard.Buttons />
            </Wizard.Step>
          </Wizard.Container>
        </Form.Handler>
      )

      const nextButton = () => {
        return document.querySelector('.dnb-forms-next-button')
      }
      const previousButton = () => {
        return document.querySelector('.dnb-forms-previous-button')
      }
      const output = () => {
        return document.querySelector('output')
      }

      expect(output()).toHaveTextContent('Step 1')
      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      await userEvent.click(nextButton())
      expect(output()).toHaveTextContent('Step 2')
      await expect(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()
      }).toNeverResolve()

      await userEvent.click(previousButton())
      expect(output()).toHaveTextContent('Step 1')
      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()
      })

      await userEvent.click(nextButton())
      expect(output()).toHaveTextContent('Step 2')
      await expect(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      }).toNeverResolve()
    })

    it('should report error to FieldBlock initially', async () => {
      render(
        <Form.Handler>
          <FieldBlock asFieldset>
            <Iterate.Array path="/items" required validateInitially>
              <Field.String itemPath="/" />
            </Iterate.Array>
          </FieldBlock>
        </Form.Handler>
      )

      expect(
        document.querySelector(
          '.dnb-forms-field-block__status > .dnb-form-status'
        )
      ).toHaveTextContent(nb.Field.errorRequired)
    })

    it('should show and hide error message user interaction', async () => {
      render(
        <Form.Handler
          defaultData={{
            items: ['foo', 'bar'],
          }}
        >
          <FieldBlock asFieldset>
            <Iterate.Array path="/items" required>
              <Field.String itemPath="/" />
              <Iterate.RemoveButton />
            </Iterate.Array>
          </FieldBlock>
          <Iterate.PushButton path="/items" pushValue="baz" />
        </Form.Handler>
      )

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      fireEvent.submit(document.querySelector('form'))

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      await userEvent.click(document.querySelector('button'))

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()

      await userEvent.click(document.querySelector('button'))

      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        nb.Field.errorRequired
      )

      // Add a new item
      await userEvent.click(document.querySelector('button'))

      expect(
        document.querySelector('.dnb-form-status')
      ).not.toBeInTheDocument()
    })
  })

  describe('minItems', () => {
    it('should show error with correct message', async () => {
      render(
        <Form.Handler defaultData={{ items: [] }}>
          <Iterate.Array path="/items" minItems={1} validateInitially>
            <Field.String itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        nb.IterateArray.errorMinItems.replace('{minItems}', '1')
      )
    })
  })

  describe('maxItems', () => {
    it('should show error with correct message', async () => {
      render(
        <Form.Handler defaultData={{ items: ['foo', 'bar'] }}>
          <Iterate.Array path="/items" maxItems={1} validateInitially>
            <Field.String itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        nb.IterateArray.errorMaxItems.replace('{maxItems}', '1')
      )
    })
  })

  describe('onChangeValidator', () => {
    it('should validate onChangeValidator initially (validateInitially)', async () => {
      const onChangeValidator = vi.fn((arrayValue) => {
        if (arrayValue.length === 2) {
          return new Error('Error message')
        }

        return undefined
      })

      render(
        <Form.Handler
          data={{
            items: ['foo', 'bar'],
          }}
        >
          <Iterate.Array
            path="/items"
            onChangeValidator={onChangeValidator}
            validateInitially
          >
            <Field.String itemPath="/" />
          </Iterate.Array>
          <Iterate.PushButton path="/items" pushValue="baz" />
        </Form.Handler>
      )

      expect(onChangeValidator).toHaveBeenCalledTimes(1)
      expect(onChangeValidator).toHaveBeenCalledWith(
        ['foo', 'bar'],
        expect.anything()
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('Error message')
      })

      fireEvent.click(document.querySelector('button'))

      expect(onChangeValidator).toHaveBeenCalledTimes(3)
      expect(onChangeValidator).toHaveBeenCalledWith(
        ['foo', 'bar', 'baz'],
        expect.anything()
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      })
    })

    it('should validate onChangeValidator on form submit', async () => {
      const onChangeValidator = vi.fn((arrayValue) => {
        if (arrayValue.length === 2) {
          return new Error('Error message')
        }

        return undefined
      })

      render(
        <Form.Handler
          data={{
            items: ['foo', 'bar'],
          }}
        >
          <Iterate.Array
            path="/items"
            onChangeValidator={onChangeValidator}
          >
            <Field.String itemPath="/" />
          </Iterate.Array>
          <Iterate.PushButton path="/items" pushValue="baz" />
        </Form.Handler>
      )

      expect(onChangeValidator).toHaveBeenCalledTimes(0)

      const form = document.querySelector('form')
      fireEvent.submit(form)

      expect(onChangeValidator).toHaveBeenCalledTimes(1)
      expect(onChangeValidator).toHaveBeenCalledWith(
        ['foo', 'bar'],
        expect.anything()
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('Error message')
      })

      fireEvent.click(document.querySelector('button'))

      expect(onChangeValidator).toHaveBeenCalledTimes(3)
      expect(onChangeValidator).toHaveBeenCalledWith(
        ['foo', 'bar', 'baz'],
        expect.anything()
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).not.toBeInTheDocument()
      })
    })

    it('should validate during typing and show error when duplicate item is added', async () => {
      const findFirstDuplication = (arr) =>
        arr.findIndex((e, i) => arr.indexOf(e) !== i)

      const onChangeValidator = vi.fn((arrayValue) => {
        const index = findFirstDuplication(arrayValue)
        if (index > -1) {
          const value = arrayValue[index]
          return new Error(`You cannot have duplicate items: ${value}`)
        }

        return undefined
      })

      render(
        <Form.Handler data={{ items: [null, 'foo'] }}>
          <Iterate.Array
            path="/items"
            onChangeValidator={onChangeValidator}
          >
            <Field.String itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      const input = document.querySelector('input')
      await userEvent.type(input, 'foo')

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toBeInTheDocument()
      })

      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        'You cannot have duplicate items: foo'
      )
    })
  })

  describe('using single render prop', () => {
    describe('with primitive elements', () => {
      it('should call renderers with each element value', () => {
        const renderProp = vi.fn()

        render(
          <Iterate.Array value={['first', 'second', 'third']}>
            {renderProp}
          </Iterate.Array>
        )

        expect(renderProp).toHaveBeenCalledTimes(3)
        expect(renderProp).toHaveBeenNthCalledWith(
          1,
          'first',
          0,
          expect.any(Array)
        )
        expect(renderProp).toHaveBeenNthCalledWith(
          2,
          'second',
          1,
          expect.any(Array)
        )
        expect(renderProp).toHaveBeenNthCalledWith(
          3,
          'third',
          2,
          expect.any(Array)
        )
      })
    })

    describe('with object elements and multiple render props', () => {
      it('should call renderers with each element value', () => {
        const renderProp1 = vi.fn()
        const renderProp2 = vi.fn()

        render(
          <Iterate.Array
            value={[
              { mem: 'A' },
              { mem: 'B' },
              { mem: 'C' },
              { mem: 'D', second: '2nd' },
            ]}
          >
            {renderProp1}
            {renderProp2}
          </Iterate.Array>
        )

        expect(renderProp1).toHaveBeenCalledTimes(4)
        expect(renderProp1).toHaveBeenNthCalledWith(
          1,
          { mem: 'A' },
          0,
          expect.any(Array)
        )
        expect(renderProp1).toHaveBeenNthCalledWith(
          2,
          { mem: 'B' },
          1,
          expect.any(Array)
        )
        expect(renderProp1).toHaveBeenNthCalledWith(
          3,
          { mem: 'C' },
          2,
          expect.any(Array)
        )
        expect(renderProp1).toHaveBeenNthCalledWith(
          4,
          { mem: 'D', second: '2nd' },
          3,
          expect.any(Array)
        )

        expect(renderProp2).toHaveBeenCalledTimes(4)
        expect(renderProp2).toHaveBeenNthCalledWith(
          1,
          { mem: 'A' },
          0,
          expect.any(Array)
        )
        expect(renderProp2).toHaveBeenNthCalledWith(
          2,
          { mem: 'B' },
          1,
          expect.any(Array)
        )
        expect(renderProp2).toHaveBeenNthCalledWith(
          3,
          { mem: 'C' },
          2,
          expect.any(Array)
        )
        expect(renderProp2).toHaveBeenNthCalledWith(
          4,
          { mem: 'D', second: '2nd' },
          3,
          expect.any(Array)
        )
      })
    })
  })

  describe('in DataContext', () => {
    it('should call onChange when new item is added', () => {
      const onChangeDataContext = vi.fn()
      const onChangeIterate = vi.fn()

      render(
        <DataContext.Provider onChange={onChangeDataContext}>
          <Iterate.Array path="/myList" onChange={onChangeIterate}>
            content
          </Iterate.Array>

          <Iterate.PushButton path="/myList" pushValue="foo" />
        </DataContext.Provider>
      )

      const addButton = document.querySelector('button')
      fireEvent.click(addButton)

      const elements = document.querySelectorAll(
        '.dnb-forms-iterate__element'
      )
      expect(elements).toHaveLength(1)

      expect(onChangeDataContext).toHaveBeenCalledTimes(1)
      expect(onChangeDataContext).toHaveBeenLastCalledWith(
        {
          myList: ['foo'],
        },
        expect.anything()
      )
      expect(onChangeIterate).toHaveBeenCalledTimes(1)
      expect(onChangeIterate).toHaveBeenLastCalledWith(['foo'])
    })

    it('should call onChange once when new item is added in StrictMode', () => {
      const onChangeIterate = vi.fn()

      render(
        <StrictMode>
          <DataContext.Provider>
            <Iterate.Array path="/myList" onChange={onChangeIterate}>
              content
            </Iterate.Array>

            <Iterate.PushButton path="/myList" pushValue="foo" />
          </DataContext.Provider>
        </StrictMode>
      )

      fireEvent.click(document.querySelector('button'))

      expect(onChangeIterate).toHaveBeenCalledTimes(1)
      expect(onChangeIterate).toHaveBeenLastCalledWith(['foo'])
    })

    it('should not warn when onChange updates the state of a parent', () => {
      const consoleErrorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => null)

      function App() {
        const [count, setCount] = useState(0)
        return (
          <DataContext.Provider>
            <output>{count}</output>
            <Iterate.Array
              path="/myList"
              onChange={(value) => {
                setCount((value as Array<unknown>).length)
              }}
            >
              content
            </Iterate.Array>

            <Iterate.PushButton path="/myList" pushValue="foo" />
          </DataContext.Provider>
        )
      }

      render(<App />)

      fireEvent.click(document.querySelector('button'))

      expect(document.querySelector('output')).toHaveTextContent('1')
      expect(consoleErrorSpy).not.toHaveBeenCalled()

      consoleErrorSpy.mockRestore()
    })

    describe('defaultValue on Iterate.Array', () => {
      it('should validate required fields', async () => {
        const onSubmit = vi.fn()

        render(
          <Form.Handler onSubmit={onSubmit}>
            <Iterate.Array path="/myList" defaultValue={[null]}>
              <Field.String itemPath="/" required />
            </Iterate.Array>
          </Form.Handler>
        )

        const form = document.querySelector('form')
        fireEvent.submit(form)

        expect(onSubmit).toHaveLength(0)

        await waitFor(() => {
          expect(
            document.querySelectorAll('.dnb-form-status')
          ).toHaveLength(1)
        })
      })

      it('should handle "defaultValue" (empty string) in React.StrictMode', () => {
        const onSubmit = vi.fn()

        render(
          <StrictMode>
            <Form.Handler onSubmit={onSubmit}>
              <Iterate.Array path="/myList" defaultValue={['']}>
                <Field.String itemPath="/" />
              </Iterate.Array>
            </Form.Handler>
          </StrictMode>
        )

        const form = document.querySelector('form')
        const input = document.querySelector('input')

        expect(input).toHaveValue('')

        fireEvent.submit(form)

        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenLastCalledWith(
          { myList: [''] },
          expect.anything()
        )
      })

      it('should handle "defaultValue" (with value) in React.StrictMode', () => {
        const onSubmit = vi.fn()

        render(
          <StrictMode>
            <Form.Handler onSubmit={onSubmit}>
              <Iterate.Array path="/myList" defaultValue={['foo']}>
                <Field.String itemPath="/" />
              </Iterate.Array>
            </Form.Handler>
          </StrictMode>
        )

        const form = document.querySelector('form')
        const input = document.querySelector('input')

        expect(input).toHaveValue('foo')

        fireEvent.submit(form)

        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenLastCalledWith(
          { myList: ['foo'] },
          expect.anything()
        )
      })

      it('should handle "defaultValue" (with null) in React.StrictMode', () => {
        const onSubmit = vi.fn()

        render(
          <StrictMode>
            <Form.Handler onSubmit={onSubmit}>
              <Iterate.Array path="/myList" defaultValue={[null]}>
                <Field.String itemPath="/" defaultValue="foo" />
              </Iterate.Array>
            </Form.Handler>
          </StrictMode>
        )

        const form = document.querySelector('form')
        const input = document.querySelector('input')

        expect(input).toHaveValue('foo')

        fireEvent.submit(form)

        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenLastCalledWith(
          { myList: ['foo'] },
          expect.anything()
        )
      })

      it('should not set defaultValue when item gets removed', () => {
        const onSubmit = vi.fn()

        render(
          <StrictMode>
            <Form.Handler onSubmit={onSubmit}>
              <Iterate.Array path="/myList" defaultValue={[null]}>
                <Field.String itemPath="/" defaultValue="foo" />
              </Iterate.Array>
            </Form.Handler>
          </StrictMode>
        )

        const form = document.querySelector('form')
        const input = document.querySelector('input')

        expect(input).toHaveValue('foo')

        fireEvent.submit(form)

        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenLastCalledWith(
          { myList: ['foo'] },
          expect.anything()
        )
      })

      it('should set empty array in the data context', () => {
        const onSubmit = vi.fn()

        render(
          <StrictMode>
            <Form.Handler onSubmit={onSubmit}>
              <Iterate.Array path="/myList">content</Iterate.Array>
            </Form.Handler>
          </StrictMode>
        )

        const form = document.querySelector('form')
        fireEvent.submit(form)

        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenLastCalledWith(
          { myList: undefined },
          expect.anything()
        )
      })

      it('should set undefined in the data context when not defaultValue is given', () => {
        const onSubmit = vi.fn()

        render(
          <StrictMode>
            <Form.Handler onSubmit={onSubmit}>
              <Iterate.Array path="/myList">content</Iterate.Array>
            </Form.Handler>
          </StrictMode>
        )

        const form = document.querySelector('form')
        fireEvent.submit(form)

        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenLastCalledWith(
          { myList: undefined },
          expect.anything()
        )
      })

      it('should respect an explicit emptyValue of undefined', () => {
        const onSubmit = vi.fn()

        render(
          <Form.Handler onSubmit={onSubmit}>
            <Iterate.Array path="/myList" emptyValue={undefined}>
              <Field.String itemPath="/" />
            </Iterate.Array>
          </Form.Handler>
        )

        const form = document.querySelector('form')
        fireEvent.submit(form)

        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(onSubmit).toHaveBeenLastCalledWith(
          { myList: undefined },
          expect.anything()
        )
      })
    })

    describe('with primitive elements', () => {
      describe('referenced with path', () => {
        it('should distribute values and receive callbacks on both iterate and context', async () => {
          const dataContextOnChange = vi.fn()
          const iterateOnChange = vi.fn()

          render(
            <DataContext.Provider
              data={{
                someList: ['foo', 'bar'],
                otherValue: 'lorem ipsu',
              }}
              onChange={dataContextOnChange}
            >
              <Iterate.Array path="/someList" onChange={iterateOnChange}>
                <Field.String itemPath="/" />
                <Field.String path="/otherValue" />
              </Iterate.Array>
            </DataContext.Provider>
          )

          const fields = document.querySelectorAll('input')
          expect(fields).toHaveLength(4)
          const fieldFoo = fields[0]
          const fieldLorem1 = fields[1]
          const fieldBar = fields[2]
          const fieldLorem2 = fields[3]
          expect(fieldFoo).toHaveDisplayValue('foo')
          expect(fieldLorem1).toHaveDisplayValue('lorem ipsu')
          expect(fieldBar).toHaveDisplayValue('bar')
          expect(fieldLorem2).toHaveDisplayValue('lorem ipsu')

          await userEvent.type(fieldFoo, 'ls')
          await userEvent.type(fieldLorem1, 'm')
          await userEvent.type(fieldBar, ' code')

          expect(iterateOnChange).toHaveBeenCalledTimes(7)

          expect(iterateOnChange).toHaveBeenNthCalledWith(
            1,
            ['fool', 'bar'],
            expect.anything()
          )
          expect(iterateOnChange).toHaveBeenNthCalledWith(
            2,
            ['fools', 'bar'],
            expect.anything()
          )
          expect(iterateOnChange).toHaveBeenNthCalledWith(
            3,
            ['fools', 'bar '],
            expect.anything()
          )
          expect(iterateOnChange).toHaveBeenNthCalledWith(
            4,
            ['fools', 'bar c'],
            expect.anything()
          )
          expect(iterateOnChange).toHaveBeenNthCalledWith(
            5,
            ['fools', 'bar co'],
            expect.anything()
          )
          expect(iterateOnChange).toHaveBeenNthCalledWith(
            6,
            ['fools', 'bar cod'],
            expect.anything()
          )
          expect(iterateOnChange).toHaveBeenNthCalledWith(
            7,
            ['fools', 'bar code'],
            expect.anything()
          )

          expect(dataContextOnChange).toHaveBeenCalledTimes(8)
          expect(dataContextOnChange).toHaveBeenNthCalledWith(
            1,
            {
              someList: ['fool', 'bar'],
              otherValue: 'lorem ipsu',
            },
            expect.anything()
          )
          expect(dataContextOnChange).toHaveBeenNthCalledWith(
            2,
            {
              someList: ['fools', 'bar'],
              otherValue: 'lorem ipsu',
            },
            expect.anything()
          )
          expect(dataContextOnChange).toHaveBeenNthCalledWith(
            3,
            {
              someList: ['fools', 'bar'],
              otherValue: 'lorem ipsum',
            },
            expect.anything()
          )
          expect(dataContextOnChange).toHaveBeenNthCalledWith(
            4,
            {
              someList: ['fools', 'bar '],
              otherValue: 'lorem ipsum',
            },
            expect.anything()
          )
          expect(dataContextOnChange).toHaveBeenNthCalledWith(
            5,
            {
              someList: ['fools', 'bar c'],
              otherValue: 'lorem ipsum',
            },
            expect.anything()
          )
          expect(dataContextOnChange).toHaveBeenNthCalledWith(
            6,
            {
              someList: ['fools', 'bar co'],
              otherValue: 'lorem ipsum',
            },
            expect.anything()
          )
          expect(dataContextOnChange).toHaveBeenNthCalledWith(
            7,
            {
              someList: ['fools', 'bar cod'],
              otherValue: 'lorem ipsum',
            },
            expect.anything()
          )
          expect(dataContextOnChange).toHaveBeenNthCalledWith(
            8,
            {
              someList: ['fools', 'bar code'],
              otherValue: 'lorem ipsum',
            },
            expect.anything()
          )
        })

        it('should filter data based with multi wildcard paths', () => {
          let filteredData = undefined
          const onSubmit = vi.fn(
            (data, { filterData }) =>
              (filteredData = filterData({
                '/firstList/0/secondList/*/foo': false,
                '/firstList/1/secondList/*/bar': false,
              }))
          )

          render(
            <DataContext.Provider
              onSubmit={onSubmit}
              data={{
                firstList: [
                  {
                    foo: 'foo 1',
                    secondList: [
                      { foo: 'foo 1', bar: 'bar 1' },
                      { foo: 'foo 2', bar: 'bar 2' },
                    ],
                  },
                  {
                    foo: 'foo 2',
                    secondList: [
                      { foo: 'foo 1', bar: 'bar 1' },
                      { foo: 'foo 2', bar: 'bar 2' },
                    ],
                  },
                ],
              }}
            >
              <Form.SubmitButton>Submit</Form.SubmitButton>
            </DataContext.Provider>
          )

          const submitButton = document.querySelector('button')

          fireEvent.click(submitButton)

          expect(onSubmit).toHaveBeenCalledTimes(1)
          expect(onSubmit).toHaveBeenLastCalledWith(
            {
              firstList: [
                {
                  foo: 'foo 1',
                  secondList: [
                    {
                      foo: 'foo 1',
                      bar: 'bar 1',
                    },
                    {
                      foo: 'foo 2',
                      bar: 'bar 2',
                    },
                  ],
                },
                {
                  foo: 'foo 2',
                  secondList: [
                    {
                      foo: 'foo 1',
                      bar: 'bar 1',
                    },
                    {
                      foo: 'foo 2',
                      bar: 'bar 2',
                    },
                  ],
                },
              ],
            },
            expect.anything()
          )
          expect(filteredData).toEqual({
            firstList: [
              {
                foo: 'foo 1',
                secondList: [
                  {
                    bar: 'bar 1',
                  },
                  {
                    bar: 'bar 2',
                  },
                ],
              },
              {
                foo: 'foo 2',
                secondList: [
                  {
                    foo: 'foo 1',
                  },
                  {
                    foo: 'foo 2',
                  },
                ],
              },
            ],
          })
        })
      })
    })
  })

  describe('should render without flex', () => {
    it('when "withoutFlex" is true', () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => {})

      const { container } = render(
        <Iterate.Array value={['one', 'two', 'three']} withoutFlex>
          <Value.String itemPath="/" />
        </Iterate.Array>
      )

      expect(container.children).toHaveLength(3)
      expect(container.querySelector('.dnb-flex-container')).toBeNull()
      expect(log).toHaveBeenCalledWith(
        expect.any(String),
        'Value components as siblings should be wrapped inside a Value.SummaryList:',
        { itemPath: '/', label: undefined, path: undefined }
      )

      log.mockRestore()
    })

    it('when inside "SummaryList"', () => {
      const { container } = render(
        <Value.SummaryList>
          <Iterate.Array value={['one', 'two', 'three']}>
            <Value.String itemPath="/" />
          </Iterate.Array>
        </Value.SummaryList>
      )

      expect(container.querySelector('.dnb-flex-container')).toBeNull()
    })

    it('when inside "Composition"', () => {
      const { container } = render(
        <Value.Composition>
          <Iterate.Array value={['one', 'two', 'three']}>
            <Value.String itemPath="/" />
          </Iterate.Array>
        </Value.Composition>
      )

      expect(container.querySelector('.dnb-flex-container')).toBeNull()
    })
  })

  describe('value and defaultValue', () => {
    it('should support "value" on fields inside iterate', () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler
          onSubmit={onSubmit}
          data={{
            myList: ['', undefined, null, 'something'],
          }}
        >
          <Iterate.Array path="/myList">
            {(value, index) => {
              return (
                <Field.String itemPath="/" value={`value ${index + 1}`} />
              )
            }}
          </Iterate.Array>
        </Form.Handler>
      )

      const form = document.querySelector('form')
      const [first, second, third, forth] = Array.from(
        document.querySelectorAll('input')
      )

      expect(first).toHaveValue('value 1')
      expect(second).toHaveValue('value 2')
      expect(third).toHaveValue('value 3')
      expect(forth).toHaveValue('value 4')

      fireEvent.submit(form)

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenLastCalledWith(
        {
          myList: ['value 1', 'value 2', 'value 3', 'value 4'],
        },
        expect.anything()
      )
    })

    it('should support "defaultValue" on fields inside iterate', () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler
          onSubmit={onSubmit}
          data={{
            myList: [undefined, null, 'something'],
          }}
        >
          <Iterate.Array path="/myList">
            {(value, index) => {
              return (
                <Field.String
                  itemPath="/"
                  defaultValue={`default value ${index + 1}`}
                />
              )
            }}
          </Iterate.Array>
        </Form.Handler>
      )

      const form = document.querySelector('form')
      const [first, second, third] = Array.from(
        document.querySelectorAll('input')
      )

      expect(first).toHaveValue('default value 1')
      expect(second).toHaveValue('default value 2')
      expect(third).toHaveValue('something')

      fireEvent.submit(form)

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenLastCalledWith(
        {
          myList: ['default value 1', 'default value 2', 'something'],
        },
        expect.anything()
      )
    })
  })

  describe('itemPath', () => {
    it('should preserve sibling values when stale iterate item callbacks are called out of order', async () => {
      let latestData = null
      const changeItemValue: Array<(value: string) => void> = []

      function CaptureItemChange(props: { index: number }) {
        const { handleChange } = useContext(IterateItemContext)

        useEffect(() => {
          changeItemValue[props.index] = (value) => {
            handleChange(`/${props.index}/name`, value)
          }
        }, [props.index, handleChange])

        return null
      }

      render(
        <Form.Handler
          data={{
            items: [{ name: '' }, { name: '' }],
          }}
          onChange={(data) => {
            latestData = data
          }}
        >
          <Iterate.Array path="/items">
            {(value, index) => {
              return <CaptureItemChange index={index} />
            }}
          </Iterate.Array>
        </Form.Handler>
      )

      await waitFor(() => {
        expect(changeItemValue.length).toBe(2)
      })

      const staleSecondItemChange = changeItemValue[1]

      act(() => {
        changeItemValue[0]('first')
      })

      await waitFor(() => {
        expect(latestData?.items?.[0]?.name).toBe('first')
      })

      act(() => {
        staleSecondItemChange('second')
      })

      await waitFor(() => {
        expect(latestData?.items?.[0]?.name).toBe('first')
        expect(latestData?.items?.[1]?.name).toBe('second')
      })
    })

    it('should iterate over the values given in data context', () => {
      const onSubmit = vi.fn()
      let collectedContext = null

      render(
        <Form.Handler
          onSubmit={onSubmit}
          data={{
            outer: [{ inner: ['value 1', 'value 2'] }],
          }}
        >
          <Iterate.Array path="/outer">
            <Iterate.Array itemPath="/inner">
              <Field.String itemPath="/" />
            </Iterate.Array>
          </Iterate.Array>

          <DataContext.Consumer>
            {(context) => {
              collectedContext = context
              return null
            }}
          </DataContext.Consumer>
        </Form.Handler>
      )

      const form = document.querySelector('form')
      const [first, second] = Array.from(
        document.querySelectorAll('input')
      )

      expect(first).toHaveValue('value 1')
      expect(second).toHaveValue('value 2')

      expect(collectedContext.data).toEqual({
        outer: [{ inner: ['value 1', 'value 2'] }],
      })

      fireEvent.submit(form)

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenLastCalledWith(
        {
          outer: [{ inner: ['value 1', 'value 2'] }],
        },
        expect.anything()
      )
    })

    it('should iterate over the values given as defaultValue', () => {
      const onSubmit = vi.fn()
      let collectedContext = null

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Iterate.Array
            path="/outer"
            defaultValue={[{ inner: ['value 1', 'value 2'] }]}
          >
            <Iterate.Array itemPath="/inner">
              <Field.String itemPath="/" />
            </Iterate.Array>
          </Iterate.Array>

          <DataContext.Consumer>
            {(context) => {
              collectedContext = context
              return null
            }}
          </DataContext.Consumer>
        </Form.Handler>
      )

      const form = document.querySelector('form')
      const [first, second] = Array.from(
        document.querySelectorAll('input')
      )

      expect(first).toHaveValue('value 1')
      expect(second).toHaveValue('value 2')

      fireEvent.submit(form)

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenLastCalledWith(
        {
          outer: [{ inner: ['value 1', 'value 2'] }],
        },
        expect.anything()
      )
      expect(collectedContext.data).toEqual({
        outer: [{ inner: ['value 1', 'value 2'] }],
      })
    })

    it('should iterate over the values given as defaultValue (nested)', () => {
      const onSubmit = vi.fn()
      let collectedContext = null

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Iterate.Array path="/outer" defaultValue={[{}]}>
            <Iterate.Array
              itemPath="/inner"
              defaultValue={['value 1', 'value 2']}
            >
              <Field.String itemPath="/" />
            </Iterate.Array>
          </Iterate.Array>

          <DataContext.Consumer>
            {(context) => {
              collectedContext = context
              return null
            }}
          </DataContext.Consumer>
        </Form.Handler>
      )

      const form = document.querySelector('form')
      const [first, second] = Array.from(
        document.querySelectorAll('input')
      )

      expect(first).toHaveValue('value 1')
      expect(second).toHaveValue('value 2')

      fireEvent.submit(form)

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenLastCalledWith(
        {
          outer: [{ inner: ['value 1', 'value 2'] }],
        },
        expect.anything()
      )
      expect(collectedContext.data).toEqual({
        outer: [{ inner: ['value 1', 'value 2'] }],
      })
    })

    it('should update data context on changes', async () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler
          onSubmit={onSubmit}
          data={{
            outer: [{ inner: ['value 1', 'value 2'] }],
          }}
        >
          <Iterate.Array path="/outer">
            <Iterate.Array itemPath="/inner">
              <Field.String itemPath="/" />
            </Iterate.Array>
          </Iterate.Array>
        </Form.Handler>
      )

      const form = document.querySelector('form')
      const [first, second] = Array.from(
        document.querySelectorAll('input')
      )

      expect(first).toHaveValue('value 1')
      expect(second).toHaveValue('value 2')

      await userEvent.type(first, '{Backspace}foo')
      await userEvent.type(second, '{Backspace}bar')

      expect(first).toHaveValue('value foo')
      expect(second).toHaveValue('value bar')

      fireEvent.submit(form)

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenLastCalledWith(
        {
          outer: [{ inner: ['value foo', 'value bar'] }],
        },
        expect.anything()
      )
    })

    it('should support "defaultValue" on fields inside nested iterate', () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler
          onSubmit={onSubmit}
          data={{
            outer: [{ inner: [undefined, null, 'something'] }],
          }}
        >
          <Iterate.Array path="/outer">
            <Iterate.Array itemPath="/inner">
              {(value, index) => {
                return (
                  <Field.String
                    itemPath="/"
                    defaultValue={`default value ${index + 1}`}
                  />
                )
              }}
            </Iterate.Array>
          </Iterate.Array>
        </Form.Handler>
      )

      const form = document.querySelector('form')
      const [first, second, third] = Array.from(
        document.querySelectorAll('input')
      )

      expect(first).toHaveValue('default value 1')
      expect(second).toHaveValue('default value 2')
      expect(third).toHaveValue('something')

      fireEvent.submit(form)

      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenLastCalledWith(
        {
          outer: [
            { inner: ['default value 1', 'default value 2', 'something'] },
          ],
        },
        expect.anything()
      )
    })

    it('should give fields in nested iterate a unique path per outer item', () => {
      const log = spyOnEufemiaWarn()
      const onSubmit = vi.fn()
      const data = {
        section: {
          outer: [{ inner: [{ name: 'a' }] }, { inner: [{ name: 'b' }] }],
        },
      }

      render(
        <Form.Handler onSubmit={onSubmit} defaultData={data}>
          <Form.Section path="/section">
            <Iterate.Array path="/outer">
              <Iterate.Array itemPath="/inner">
                <Field.String itemPath="/name" />
              </Iterate.Array>
            </Iterate.Array>
          </Form.Section>
        </Form.Handler>
      )

      expect(log).not.toHaveBeenCalledWith(
        expect.any(String),
        'Path declared multiple times:',
        expect.any(String)
      )

      const [first, second] = Array.from(
        document.querySelectorAll('input')
      )
      expect(first).toHaveValue('a')
      expect(second).toHaveValue('b')

      fireEvent.submit(document.querySelector('form'))

      expect(onSubmit).toHaveBeenLastCalledWith(
        {
          section: {
            outer: [
              { inner: [{ name: 'a' }] },
              { inner: [{ name: 'b' }] },
            ],
          },
        },
        expect.anything()
      )

      log.mockRestore()
    })

    it('should keep the error of a field in nested iterate when the same field in another outer item becomes valid', async () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler
          onSubmit={onSubmit}
          defaultData={{
            outer: [{ inner: [{}] }, { inner: [{}] }],
          }}
        >
          <Iterate.Array path="/outer">
            <Iterate.Array itemPath="/inner">
              <Field.String itemPath="/name" required />
            </Iterate.Array>
          </Iterate.Array>
        </Form.Handler>
      )

      const [first, second] = Array.from(
        document.querySelectorAll('input')
      )
      fireEvent.change(second, { target: { value: 'b' } })
      fireEvent.blur(second)
      fireEvent.submit(document.querySelector('form'))

      expect(onSubmit).not.toHaveBeenCalled()
      await waitFor(() => {
        expect(first).toHaveAttribute('aria-invalid', 'true')
      })
      expect(second).not.toHaveAttribute('aria-invalid')
    })

    it('should keep the error of a field in nested iterate when another outer item is removed', async () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler
          onSubmit={onSubmit}
          defaultData={{
            outer: [{ inner: [{}] }, { inner: [{}] }],
          }}
        >
          <Iterate.Array path="/outer">
            <Iterate.Array itemPath="/inner">
              <Field.String itemPath="/name" required />
            </Iterate.Array>
            <Iterate.RemoveButton />
          </Iterate.Array>
        </Form.Handler>
      )

      const buttons = document.querySelectorAll('button')
      fireEvent.click(buttons[1])

      await waitFor(() => {
        expect(document.querySelectorAll('input')).toHaveLength(1)
      })

      fireEvent.submit(document.querySelector('form'))

      expect(onSubmit).not.toHaveBeenCalled()
      await waitFor(() => {
        expect(document.querySelector('input')).toHaveAttribute(
          'aria-invalid',
          'true'
        )
      })
    })

    it('should show schema errors on fields in nested iterate', async () => {
      const onSubmit = vi.fn()
      const schema: JSONSchema = {
        type: 'object',
        properties: {
          outer: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                inner: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: { name: { type: 'string' } },
                    required: ['name'],
                  },
                },
              },
            },
          },
        },
      }

      render(
        <Form.Handler
          onSubmit={onSubmit}
          schema={schema}
          ajvInstance={makeAjvInstance()}
          defaultData={{
            outer: [{ inner: [{ name: 'a' }] }, { inner: [{}] }],
          }}
        >
          <Iterate.Array path="/outer">
            <Iterate.Array itemPath="/inner">
              <Field.String itemPath="/name" />
            </Iterate.Array>
          </Iterate.Array>
        </Form.Handler>
      )

      const [first, second] = Array.from(
        document.querySelectorAll('input')
      )
      expect(first).toHaveAttribute('aria-required', 'true')
      expect(second).toHaveAttribute('aria-required', 'true')

      fireEvent.submit(document.querySelector('form'))

      expect(onSubmit).not.toHaveBeenCalled()
      await waitFor(() => {
        expect(second).toHaveAttribute('aria-invalid', 'true')
      })
      expect(first).not.toHaveAttribute('aria-invalid')
    })

    it('should show Form.Visibility with itemPath and isValid when the field in nested iterate is valid', async () => {
      render(
        <Form.Handler defaultData={{ outer: [{ inner: [{ name: '' }] }] }}>
          <Iterate.Array path="/outer">
            <Iterate.Array itemPath="/inner">
              <Field.String itemPath="/name" required validateInitially />
              <Form.Visibility
                visibleWhen={{ itemPath: '/name', isValid: true }}
              >
                <output>valid</output>
              </Form.Visibility>
            </Iterate.Array>
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelector('output')).not.toBeInTheDocument()

      const input = document.querySelector('input')
      fireEvent.change(input, { target: { value: 'a' } })
      fireEvent.blur(input)

      await waitFor(() => {
        expect(document.querySelector('output')).toBeInTheDocument()
      })
    })

    it('should show Form.Visibility with itemPath and isValid only in the outer item where the field in nested iterate is valid', async () => {
      render(
        <Form.Handler
          defaultData={{
            outer: [{ inner: [{ name: '' }] }, { inner: [{ name: '' }] }],
          }}
        >
          <Iterate.Array path="/outer">
            <Iterate.Array itemPath="/inner">
              <Field.String itemPath="/name" required validateInitially />
              <Form.Visibility
                visibleWhen={{ itemPath: '/name', isValid: true }}
              >
                <output>valid</output>
              </Form.Visibility>
            </Iterate.Array>
          </Iterate.Array>
        </Form.Handler>
      )

      const second = document.querySelectorAll('input')[1]
      fireEvent.change(second, { target: { value: 'b' } })
      fireEvent.blur(second)

      const outerItems = document.querySelectorAll(
        '.dnb-forms-iterate__element .dnb-forms-iterate__element'
      )
      await waitFor(() => {
        expect(outerItems[1].querySelector('output')).toBeInTheDocument()
      })
      expect(outerItems[0].querySelector('output')).not.toBeInTheDocument()
    })

    it('should show Form.Visibility with itemPath and hasValue based on the value in the same outer item in nested iterate', () => {
      render(
        <Form.Handler
          defaultData={{
            outer: [
              { inner: [{ name: 'no' }] },
              { inner: [{ name: 'yes' }] },
            ],
          }}
        >
          <Iterate.Array path="/outer">
            <Iterate.Array itemPath="/inner">
              <Form.Visibility
                visibleWhen={{ itemPath: '/name', hasValue: 'yes' }}
              >
                <output>yes</output>
              </Form.Visibility>
            </Iterate.Array>
          </Iterate.Array>
        </Form.Handler>
      )

      const outerItems = document.querySelectorAll(
        '.dnb-forms-iterate__element .dnb-forms-iterate__element'
      )
      expect(outerItems[0].querySelector('output')).not.toBeInTheDocument()
      expect(outerItems[1].querySelector('output')).toBeInTheDocument()
    })

    it('should read the value of the same outer item with connectWithItemPath in nested iterate', async () => {
      const otherValues = []
      const onBlurValidator = (
        value: string,
        { connectWithItemPath }: ReceiveAdditionalEventArgs<string>
      ) => {
        otherValues.push(connectWithItemPath('/other').getValue())
        return undefined
      }

      render(
        <Form.Handler
          defaultData={{
            outer: [
              { inner: [{ name: 'a', other: 'first' }] },
              { inner: [{ name: 'b', other: 'second' }] },
            ],
          }}
        >
          <Iterate.Array path="/outer">
            <Iterate.Array itemPath="/inner">
              <Field.String
                itemPath="/name"
                onBlurValidator={onBlurValidator}
              />
            </Iterate.Array>
          </Iterate.Array>
        </Form.Handler>
      )

      const second = document.querySelectorAll('input')[1]
      fireEvent.change(second, { target: { value: 'bb' } })
      fireEvent.blur(second)

      await waitFor(() => {
        expect(otherValues).toContain('second')
      })
      expect(otherValues).not.toContain(undefined)
    })

    it('should use the same outer item for Form.Visibility withinIterate in nested iterate', () => {
      render(
        <Form.Handler
          defaultData={{
            outer: [
              { inner: [{ show: false }] },
              { inner: [{ show: true }] },
            ],
          }}
        >
          <Iterate.Array path="/outer">
            <Iterate.Array itemPath="/inner">
              <Form.Visibility pathTrue="/show" withinIterate>
                <output>shown</output>
              </Form.Visibility>
            </Iterate.Array>
          </Iterate.Array>
        </Form.Handler>
      )

      const outerItems = document.querySelectorAll(
        '.dnb-forms-iterate__element .dnb-forms-iterate__element'
      )
      expect(outerItems[0].querySelector('output')).not.toBeInTheDocument()
      expect(outerItems[1].querySelector('output')).toBeInTheDocument()
    })

    it('should include a Wizard step with includeWhen itemPath based on the same outer item in nested iterate', () => {
      render(
        <Form.Handler
          defaultData={{
            outer: [
              { inner: [{ show: false }] },
              { inner: [{ show: true }] },
            ],
          }}
        >
          <Iterate.Array path="/outer">
            <Iterate.Array itemPath="/inner">
              <Wizard.Container>
                <Wizard.Step title="Step one">
                  <output>one</output>
                </Wizard.Step>
                <Wizard.Step
                  title="Step two"
                  includeWhen={{ itemPath: '/show', hasValue: true }}
                >
                  <output>two</output>
                </Wizard.Step>
              </Wizard.Container>
            </Iterate.Array>
          </Iterate.Array>
        </Form.Handler>
      )

      const outerItems = document.querySelectorAll(
        '.dnb-forms-iterate__element .dnb-forms-iterate__element'
      )
      expect(outerItems[0].textContent).toContain('Steg 1 av 1')
      expect(outerItems[1].textContent).toContain('Steg 1 av 2')
    })

    it('should remove array item inside AnimatedContainer from data context when itemValue is undefined', async () => {
      let collectedContext = null

      render(
        <Form.Handler
          defaultData={{
            subdata: {
              items: [
                {
                  name: 'Item 1',
                  itemValue: undefined,
                },
                {
                  name: 'Item 2',
                  itemValue: undefined,
                },
              ],
            },
          }}
        >
          <Iterate.Array path="/subdata/items">
            <Iterate.AnimatedContainer>
              <Value.String itemPath="/name" />
              <Iterate.Toolbar>
                <Iterate.RemoveButton />
              </Iterate.Toolbar>
              <Field.ArraySelection itemPath="/itemValue">
                <Field.Option value="something">Option</Field.Option>
              </Field.ArraySelection>
            </Iterate.AnimatedContainer>
          </Iterate.Array>

          <DataContext.Consumer>
            {(context) => {
              collectedContext = context
              return null
            }}
          </DataContext.Consumer>
        </Form.Handler>
      )

      expect(
        document.querySelectorAll('.dnb-forms-iterate__element')
      ).toHaveLength(2)

      // Remove the item
      await userEvent.click(
        document.querySelector('.dnb-forms-iterate-remove-element-button')
      )

      await waitFor(() => {
        expect(
          document.querySelectorAll('.dnb-forms-iterate__element')
        ).toHaveLength(1)
        expect(collectedContext.data).toEqual({
          subdata: {
            items: [
              {
                name: 'Item 2',
                itemValue: undefined,
              },
            ],
          },
        })
      })

      // Remove the item
      await userEvent.click(
        document.querySelector('.dnb-forms-iterate-remove-element-button')
      )

      await waitFor(() => {
        expect(
          document.querySelectorAll('.dnb-forms-iterate__element')
        ).toHaveLength(0)
        expect(collectedContext.data).toEqual({
          subdata: {
            items: [],
          },
        })
      })
    })

    it('should write only to the nested path when nested two levels deep', async () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler
          defaultData={{ items: [{ sub: [{ deep: [{ b: '' }] }] }] }}
          onSubmit={onSubmit}
        >
          <Iterate.Array path="/items">
            <Iterate.Array itemPath="/sub">
              <Iterate.Array itemPath="/deep">
                <Field.String itemPath="/b" />
              </Iterate.Array>
            </Iterate.Array>
          </Iterate.Array>
        </Form.Handler>
      )

      const input = document.querySelector('input')
      await userEvent.type(input, 'x')
      expect(input).toHaveValue('x')

      fireEvent.submit(document.querySelector('form'))
      expect(onSubmit).toHaveBeenLastCalledWith(
        { items: [{ sub: [{ deep: [{ b: 'x' }] }] }] },
        expect.anything()
      )
    })
  })

  it('should contain tabindex of -1', () => {
    render(<Iterate.Array value={['one']}>content</Iterate.Array>)

    expect(
      document.querySelector('.dnb-forms-iterate__element')
    ).toHaveAttribute('tabindex', '-1')
  })

  it('should set elementRef', () => {
    let elementRef = null

    const ContextConsumer = () => {
      const context = useContext(IterateItemContext)

      useEffect(() => {
        elementRef = context.elementRef.current
      })

      return null
    }

    render(
      <Iterate.Array value={['one']}>
        <ContextConsumer />
      </Iterate.Array>
    )

    expect(elementRef).toBeDefined()
    expect(elementRef instanceof HTMLElement).toBeTruthy()
  })

  it('should set index and value', () => {
    let contextToTest = null

    const ContextConsumer = () => {
      const context = useContext(IterateItemContext)

      useEffect(() => {
        contextToTest = context
      })

      return null
    }

    render(
      <Iterate.Array value={['one']}>
        <ContextConsumer />
      </Iterate.Array>
    )

    expect(contextToTest).toMatchObject({
      index: 0,
      value: 'one',
    })
  })

  it('focuses on the block when focusOnOpen prop is true', async () => {
    const { rerender } = render(
      <Iterate.Array value={['foo']}>
        {(itemValue, index) => {
          return (
            <output>
              Content {JSON.stringify(itemValue)} {index}
            </output>
          )
        }}
      </Iterate.Array>
    )

    expect(
      document.querySelectorAll('.dnb-forms-iterate__element')
    ).toHaveLength(1)
    expect(document.querySelector('output')).toHaveTextContent(
      'Content "foo" 0'
    )

    rerender(
      <Iterate.Array value={['foo', 'bar']}>
        {(itemValue, index) => {
          return (
            <output>
              Content {JSON.stringify(itemValue)} {index}
            </output>
          )
        }}
      </Iterate.Array>
    )

    const outputs = document.querySelectorAll('output')
    expect(outputs[0]).toHaveTextContent('Content "foo" 0')
    expect(outputs[1]).toHaveTextContent('Content "bar" 1')
  })

  describe('limit', () => {
    it('should limit the number of rendered items', () => {
      const { rerender } = render(
        <Iterate.Array value={['foo', 'bar', 'baz']} limit={2}>
          <Value.String itemPath="/" />
        </Iterate.Array>
      )

      expect(
        document.querySelectorAll('.dnb-forms-iterate__element')
      ).toHaveLength(2)
      expect(document.body.textContent).toBe('foobar')

      rerender(
        <Iterate.Array value={['foo', 'bar', 'baz']} limit={1}>
          <Value.String itemPath="/" />
        </Iterate.Array>
      )

      expect(
        document.querySelectorAll('.dnb-forms-iterate__element')
      ).toHaveLength(1)
      expect(document.body.textContent).toBe('foo')
    })

    it('should not display a warning when the number of items exceeds the limit', () => {
      render(
        <Iterate.Array value={['foo', 'bar', 'baz']} limit={2}>
          <Value.String itemPath="/" />
        </Iterate.Array>
      )

      expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(0)
    })
  })

  describe('reverse', () => {
    it('should reverse the order of the items', () => {
      render(
        <Iterate.Array value={['foo', 'bar', 'baz']} reverse>
          <Value.String itemPath="/" label="Label {itemNo}" />
        </Iterate.Array>
      )

      expect(
        document.querySelectorAll('.dnb-forms-iterate__element')
      ).toHaveLength(3)
      expect(
        document.querySelectorAll(
          '.dnb-forms-iterate__element .dnb-forms-value-block__content'
        )[0]
      ).toHaveTextContent('baz')
      expect(
        document.querySelectorAll(
          '.dnb-forms-iterate__element .dnb-forms-value-block__content'
        )[1]
      ).toHaveTextContent('bar')
      expect(
        document.querySelectorAll(
          '.dnb-forms-iterate__element .dnb-forms-value-block__content'
        )[2]
      ).toHaveTextContent('foo')
      expect(
        document.querySelectorAll('.dnb-form-label')[0]
      ).toHaveTextContent('Label 3')
      expect(
        document.querySelectorAll('.dnb-form-label')[1]
      ).toHaveTextContent('Label 2')
      expect(
        document.querySelectorAll('.dnb-form-label')[2]
      ).toHaveTextContent('Label 1')
    })
  })

  describe('schema', () => {
    it('should show error with custom error message when "minItems" and "maxItems" is not met', async () => {
      const schema: JSONSchema = {
        type: 'array',
        minItems: 1,
        maxItems: 2,
      }

      const errorMessages = {
        minItems: 'You need at least {minItems} items.',
        maxItems: 'You cannot have more than {maxItems} items.',
      }

      const { rerender } = render(
        <Form.Handler
          ajvInstance={makeAjvInstance()}
          defaultData={{ items: [] }}
        >
          <Iterate.Array
            path="/items"
            schema={schema}
            errorMessages={errorMessages}
            validateInitially
          >
            <Field.String itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        'You need at least 1 items.'
      )

      rerender(
        <Form.Handler
          data={{ items: ['one', 'two', 'three'] }}
          ajvInstance={makeAjvInstance()}
        >
          <Iterate.Array
            path="/items"
            schema={schema}
            errorMessages={errorMessages}
            validateInitially
          >
            <Field.String itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        'You cannot have more than 2 items.'
      )
    })

    it('should show error with custom error message when "minItems" and "maxItems" is not met with global schema', async () => {
      const schema: JSONSchema = {
        type: 'object',
        properties: {
          items: {
            type: 'array',
            minItems: 1,
            maxItems: 2,
          },
        },
      }

      const errorMessages = {
        minItems: 'You need at least {minItems} items.',
        maxItems: 'You cannot have more than {maxItems} items.',
      }

      const { rerender } = render(
        <Form.Handler
          ajvInstance={makeAjvInstance()}
          schema={schema}
          defaultData={{ items: [] }}
        >
          <Iterate.Array
            path="/items"
            errorMessages={errorMessages}
            validateInitially
          >
            <Field.String itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        'You need at least 1 items.'
      )

      rerender(
        <Form.Handler
          data={{ items: ['one', 'two', 'three'] }}
          ajvInstance={makeAjvInstance()}
          schema={schema}
        >
          <Iterate.Array
            path="/items"
            errorMessages={errorMessages}
            validateInitially
          >
            <Field.String itemPath="/" />
          </Iterate.Array>
        </Form.Handler>
      )

      expect(document.querySelector('.dnb-form-status')).toHaveTextContent(
        'You cannot have more than 2 items.'
      )
    })

    it('should show error when "minItems" is not met', async () => {
      const schema: JSONSchema = {
        type: 'object',
        properties: {
          myList: {
            type: 'array',
            minItems: 1,
          },
        },
      }

      const foo = 'Remove me to see the minItems error.'
      const minItems = 'You need at least one item.'

      render(
        <Form.Handler
          schema={schema}
          ajvInstance={makeAjvInstance()}
          defaultData={{ myList: [{ foo }] }}
        >
          <Iterate.Array path="/myList" errorMessages={{ minItems }}>
            <Iterate.ViewContainer>
              <Value.String itemPath="/foo" />
            </Iterate.ViewContainer>

            <Iterate.EditContainer>
              <Field.String itemPath="/foo" />
            </Iterate.EditContainer>
          </Iterate.Array>

          <Iterate.PushButton
            text="Add"
            path="/myList"
            pushValue={{ foo }}
          />
        </Form.Handler>
      )

      expect(screen.getByText(foo)).toBeInTheDocument()
      expect(screen.queryByText(minItems)).not.toBeInTheDocument()

      await userEvent.click(screen.getByText('Fjern'))

      await waitFor(() => {
        expect(screen.queryByText(foo)).not.toBeInTheDocument()
        expect(screen.queryByText(minItems)).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status').textContent
        ).toBe(minItems)
      })

      await userEvent.click(screen.getByText('Add'))

      await waitFor(() => {
        expect(screen.getByText(foo)).toBeInTheDocument()
        expect(screen.queryByText(minItems)).not.toBeInTheDocument()
      })
    })
  })

  describe('when in Form.Section', () => {
    it('should write the correct path to the data context', async () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler
          defaultData={{
            mySection: {
              myList: [{ foo: 'foo' }],
            },
          }}
          onSubmit={onSubmit}
        >
          <Form.Section path="/mySection">
            <Iterate.Array path="/myList">
              <Iterate.ViewContainer>
                <Value.String itemPath="/foo" />
              </Iterate.ViewContainer>

              <Iterate.EditContainer>
                <Field.String itemPath="/foo" />
              </Iterate.EditContainer>
            </Iterate.Array>
          </Form.Section>
        </Form.Handler>
      )

      const input = document.querySelector('input')
      expect(input).toHaveValue('foo')
      expect(
        document.querySelector('.dnb-forms-value-block')
      ).toHaveTextContent('foo')

      await userEvent.type(input, '{Backspace>3}bar')
      expect(input).toHaveValue('bar')
      expect(
        document.querySelector('.dnb-forms-value-block')
      ).toHaveTextContent('bar')

      fireEvent.submit(document.querySelector('form'))
      expect(onSubmit).toHaveBeenCalledTimes(1)
      expect(onSubmit).toHaveBeenLastCalledWith(
        {
          mySection: {
            myList: [{ foo: 'bar' }],
          },
        },
        expect.anything()
      )
    })

    it('should write to the root when path starts with "//"', async () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler
          defaultData={{ items: [{ a: '' }] }}
          onSubmit={onSubmit}
        >
          <Form.Section path="/s">
            <Iterate.Array path="//items">
              <Field.String itemPath="/a" />
            </Iterate.Array>
          </Form.Section>
        </Form.Handler>
      )

      const input = document.querySelector('input')
      await userEvent.type(input, 'x')
      expect(input).toHaveValue('x')

      fireEvent.submit(document.querySelector('form'))
      expect(onSubmit).toHaveBeenLastCalledWith(
        { items: [{ a: 'x' }] },
        expect.anything()
      )
    })

    it('should write to the parent when path starts with "../"', async () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler
          defaultData={{ p: { items: [{ a: '' }] } }}
          onSubmit={onSubmit}
        >
          <Form.Section path="/p">
            <Form.Section path="/child">
              <Iterate.Array path="../items">
                <Field.String itemPath="/a" />
              </Iterate.Array>
            </Form.Section>
          </Form.Section>
        </Form.Handler>
      )

      const input = document.querySelector('input')
      await userEvent.type(input, 'x')
      expect(input).toHaveValue('x')

      fireEvent.submit(document.querySelector('form'))
      expect(onSubmit).toHaveBeenLastCalledWith(
        { p: { items: [{ a: 'x' }] } },
        expect.anything()
      )
    })

    describe('with a nested Iterate.Array using itemPath', () => {
      it('should write only to the section path', async () => {
        const onSubmit = vi.fn()

        render(
          <Form.Handler
            defaultData={{ s: { items: [{ sub: [{ b: '' }] }] } }}
            onSubmit={onSubmit}
          >
            <Form.Section path="/s">
              <Iterate.Array path="/items">
                <Iterate.Array itemPath="/sub">
                  <Field.String itemPath="/b" />
                </Iterate.Array>
              </Iterate.Array>
            </Form.Section>
          </Form.Handler>
        )

        const input = document.querySelector('input')
        await userEvent.type(input, 'x')
        expect(input).toHaveValue('x')

        fireEvent.submit(document.querySelector('form'))
        expect(onSubmit).toHaveBeenLastCalledWith(
          { s: { items: [{ sub: [{ b: 'x' }] }] } },
          expect.anything()
        )
      })

      it('should write only to the root when path starts with "//"', async () => {
        const onSubmit = vi.fn()

        render(
          <Form.Handler
            defaultData={{ items: [{ sub: [{ b: '' }] }] }}
            onSubmit={onSubmit}
          >
            <Form.Section path="/s">
              <Iterate.Array path="//items">
                <Iterate.Array itemPath="/sub">
                  <Field.String itemPath="/b" />
                </Iterate.Array>
              </Iterate.Array>
            </Form.Section>
          </Form.Handler>
        )

        const input = document.querySelector('input')
        await userEvent.type(input, 'x')
        expect(input).toHaveValue('x')

        fireEvent.submit(document.querySelector('form'))
        expect(onSubmit).toHaveBeenLastCalledWith(
          { items: [{ sub: [{ b: 'x' }] }] },
          expect.anything()
        )
      })

      it('should write only to the parent when path starts with "../"', async () => {
        const onSubmit = vi.fn()

        render(
          <Form.Handler
            defaultData={{ p: { items: [{ sub: [{ b: '' }] }] } }}
            onSubmit={onSubmit}
          >
            <Form.Section path="/p">
              <Form.Section path="/child">
                <Iterate.Array path="../items">
                  <Iterate.Array itemPath="/sub">
                    <Field.String itemPath="/b" />
                  </Iterate.Array>
                </Iterate.Array>
              </Form.Section>
            </Form.Section>
          </Form.Handler>
        )

        const input = document.querySelector('input')
        await userEvent.type(input, 'x')
        expect(input).toHaveValue('x')

        fireEvent.submit(document.querySelector('form'))
        expect(onSubmit).toHaveBeenLastCalledWith(
          { p: { items: [{ sub: [{ b: 'x' }] }] } },
          expect.anything()
        )
      })

      it('should show schema errors on fields in a nested Iterate.Array', async () => {
        const onSubmit = vi.fn()
        const schema: JSONSchema = {
          type: 'object',
          properties: {
            s: {
              type: 'object',
              properties: {
                items: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      sub: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: { b: { type: 'string' } },
                          required: ['b'],
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        }

        render(
          <Form.Handler
            onSubmit={onSubmit}
            schema={schema}
            ajvInstance={makeAjvInstance()}
            defaultData={{
              s: { items: [{ sub: [{ b: 'a' }] }, { sub: [{}] }] },
            }}
          >
            <Form.Section path="/s">
              <Iterate.Array path="/items">
                <Iterate.Array itemPath="/sub">
                  <Field.String itemPath="/b" />
                </Iterate.Array>
              </Iterate.Array>
            </Form.Section>
          </Form.Handler>
        )

        const [first, second] = Array.from(
          document.querySelectorAll('input')
        )
        expect(second).toHaveAttribute('aria-required', 'true')

        fireEvent.submit(document.querySelector('form'))

        expect(onSubmit).not.toHaveBeenCalled()
        await waitFor(() => {
          expect(second).toHaveAttribute('aria-invalid', 'true')
        })
        expect(first).not.toHaveAttribute('aria-invalid')
      })

      it('should show Form.Visibility with itemPath and isValid when the field is valid', async () => {
        render(
          <Form.Handler
            defaultData={{ s: { items: [{ sub: [{ b: '' }] }] } }}
          >
            <Form.Section path="/s">
              <Iterate.Array path="/items">
                <Iterate.Array itemPath="/sub">
                  <Field.String itemPath="/b" required validateInitially />
                  <Form.Visibility
                    visibleWhen={{ itemPath: '/b', isValid: true }}
                  >
                    <output>valid</output>
                  </Form.Visibility>
                </Iterate.Array>
              </Iterate.Array>
            </Form.Section>
          </Form.Handler>
        )

        expect(document.querySelector('output')).not.toBeInTheDocument()

        const input = document.querySelector('input')
        fireEvent.change(input, { target: { value: 'a' } })
        fireEvent.blur(input)

        await waitFor(() => {
          expect(document.querySelector('output')).toBeInTheDocument()
        })
      })

      it('should show Form.Visibility with itemPath and hasValue based on the value in the same outer item', () => {
        render(
          <Form.Handler
            defaultData={{
              s: {
                items: [{ sub: [{ b: 'no' }] }, { sub: [{ b: 'yes' }] }],
              },
            }}
          >
            <Form.Section path="/s">
              <Iterate.Array path="/items">
                <Iterate.Array itemPath="/sub">
                  <Form.Visibility
                    visibleWhen={{ itemPath: '/b', hasValue: 'yes' }}
                  >
                    <output>yes</output>
                  </Form.Visibility>
                </Iterate.Array>
              </Iterate.Array>
            </Form.Section>
          </Form.Handler>
        )

        const outerItems = document.querySelectorAll(
          '.dnb-forms-iterate__element .dnb-forms-iterate__element'
        )
        expect(
          outerItems[0].querySelector('output')
        ).not.toBeInTheDocument()
        expect(outerItems[1].querySelector('output')).toBeInTheDocument()
      })

      it('should write only to the section path when nested two levels deep', async () => {
        const onSubmit = vi.fn()

        render(
          <Form.Handler
            defaultData={{
              s: { items: [{ sub: [{ deep: [{ b: '' }] }] }] },
            }}
            onSubmit={onSubmit}
          >
            <Form.Section path="/s">
              <Iterate.Array path="/items">
                <Iterate.Array itemPath="/sub">
                  <Iterate.Array itemPath="/deep">
                    <Field.String itemPath="/b" />
                  </Iterate.Array>
                </Iterate.Array>
              </Iterate.Array>
            </Form.Section>
          </Form.Handler>
        )

        const input = document.querySelector('input')
        await userEvent.type(input, 'x')
        expect(input).toHaveValue('x')

        fireEvent.submit(document.querySelector('form'))
        expect(onSubmit).toHaveBeenLastCalledWith(
          { s: { items: [{ sub: [{ deep: [{ b: 'x' }] }] }] } },
          expect.anything()
        )
      })
    })

    it('should show error when "minItems" is not met', async () => {
      const schema: JSONSchema = {
        type: 'object',
        properties: {
          mySection: {
            type: 'object',
            properties: {
              myList: {
                type: 'array',
                minItems: 1,
              },
            },
          },
        },
      }

      const foo = 'Remove me to see the minItems error.'
      const minItems = 'You need at least one item.'

      render(
        <Form.Handler
          schema={schema}
          ajvInstance={makeAjvInstance()}
          defaultData={{
            mySection: {
              myList: [{ foo }],
            },
          }}
        >
          <Form.Section path="/mySection">
            <Iterate.Array path="/myList" errorMessages={{ minItems }}>
              <Iterate.ViewContainer>
                <Value.String itemPath="/foo" />
              </Iterate.ViewContainer>

              <Iterate.EditContainer>
                <Field.String itemPath="/foo" />
              </Iterate.EditContainer>
            </Iterate.Array>

            <Iterate.PushButton
              text="Add"
              path="/myList"
              pushValue={{ foo }}
            />
          </Form.Section>
        </Form.Handler>
      )

      expect(screen.getByText(foo)).toBeInTheDocument()
      expect(screen.queryByText(minItems)).not.toBeInTheDocument()

      await userEvent.click(screen.getByText('Fjern'))

      await waitFor(() => {
        expect(screen.queryByText(foo)).not.toBeInTheDocument()
        expect(screen.queryByText(minItems)).toBeInTheDocument()
        expect(
          document.querySelector('.dnb-form-status').textContent
        ).toBe(minItems)
      })

      await userEvent.click(screen.getByText('Add'))

      await waitFor(() => {
        expect(screen.getByText(foo)).toBeInTheDocument()
        expect(screen.queryByText(minItems)).not.toBeInTheDocument()
      })
    })
  })
})
