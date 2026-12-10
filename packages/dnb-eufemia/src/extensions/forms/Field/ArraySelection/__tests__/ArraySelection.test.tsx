import { useState } from 'react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import {
  act,
  render,
  fireEvent,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeComponent } from '../../../../../core/test-utils/testSetup'
import {
  Field,
  FieldBlock,
  Form,
  Iterate,
  makeAjvInstance,
  DataContext,
} from '../../..'
import nbNO from '../../../constants/locales/nb-NO'
import Chip from '../../../../../components/Chip'
const nb = nbNO['nb-NO']

describe('ArraySelection', () => {
  it.each(['checkbox', 'button', 'checkbox-button'] as const)(
    'names the %s group, not each option, with aria-label',
    (variant) => {
      render(
        <Field.ArraySelection variant={variant} aria-label="Interests">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.ArraySelection>
      )

      const group = document.querySelector('[role="group"]')
      const options = group.querySelectorAll('input')
      expect(group).toHaveAccessibleName('Interests')
      expect(options[0]).toHaveAccessibleName('Foo')
      expect(options[1]).toHaveAccessibleName('Bar')
    }
  )

  it.each(['button', 'checkbox-button'] as const)(
    'keeps %s selection independent of a surrounding Chip.Group',
    async (variant) => {
      const onChange = vi.fn()
      const onGroupChange = vi.fn()
      render(
        <Chip.Group value="parent" onChange={onGroupChange}>
          <Chip value="parent">Parent</Chip>
          <Field.ArraySelection
            variant={variant}
            value={['one']}
            onChange={onChange}
          >
            <Field.Option value="one">One</Field.Option>
            <Field.Option value="two">Two</Field.Option>
          </Field.ArraySelection>
        </Chip.Group>
      )

      const [one, two] = document.querySelectorAll(
        '.dnb-forms-field-array-selection .dnb-chip input'
      )
      expect(one).toHaveAttribute('type', 'checkbox')
      expect(two).toHaveAttribute('type', 'checkbox')
      expect(one).toBeChecked()
      expect(two).not.toBeChecked()

      await userEvent.click(two)

      expect(one).toBeChecked()
      expect(two).toBeChecked()
      expect(onChange).toHaveBeenCalledWith(
        ['one', 'two'],
        expect.anything()
      )
      expect(onGroupChange).not.toHaveBeenCalled()
      expect(document.querySelector('.dnb-chip input')).toBeChecked()
    }
  )

  describe('checkbox', () => {
    it('renders correctly', () => {
      render(
        <Field.ArraySelection>
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.Option value="option2">Option 2</Field.Option>
        </Field.ArraySelection>
      )

      expect(screen.getByText('Option 1')).toBeInTheDocument()
      expect(screen.getByText('Option 2')).toBeInTheDocument()
    })

    it('should use fieldset when label is provided', () => {
      render(
        <Field.ArraySelection label="Test Label">
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.Option value="option2">Option 2</Field.Option>
        </Field.ArraySelection>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(document.querySelectorAll('fieldset')).toHaveLength(1)
      expect(document.querySelectorAll('legend')).toHaveLength(1)
      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(fieldset).toHaveAttribute('role', 'group')
      expect(legend).toHaveAttribute('id')
      // Checkboxes should have individual labels
      expect(document.querySelectorAll('label')).toHaveLength(2)
    })

    it('should support size', () => {
      render(
        <Field.ArraySelection size="large">
          <Field.Option value="option2">Option 2</Field.Option>
        </Field.ArraySelection>
      )

      const fieldArraySelectionElement: HTMLInputElement =
        document.querySelector('.dnb-forms-field-array-selection')
      expect(fieldArraySelectionElement.classList).toContain(
        'dnb-forms-field-block--label-height-large'
      )

      const checkboxElement: HTMLInputElement =
        document.querySelector('.dnb-checkbox')
      expect(checkboxElement.classList).toContain('dnb-checkbox--large')
    })

    it('renders help', () => {
      render(
        <Field.ArraySelection
          help={{ title: 'Help title', content: 'Help content' }}
        >
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.Option value="option2">Option 2</Field.Option>
        </Field.ArraySelection>
      )
      expect(document.querySelectorAll('.dnb-help-button')).toHaveLength(1)
    })

    it('keeps the option help button enabled when Form.Handler is disabled', () => {
      render(
        <Form.Handler disabled>
          <Field.ArraySelection>
            <Field.Option
              value="option1"
              help={{ title: 'Help title', content: 'Help content' }}
            >
              Option 1
            </Field.Option>
          </Field.ArraySelection>
        </Form.Handler>
      )

      expect(document.querySelector('input')).toBeDisabled()
      expect(
        document.querySelector('button.dnb-help-button')
      ).not.toBeDisabled()
    })

    it('renders help with React component title', () => {
      function CustomTitle() {
        return <>Component title</>
      }

      render(
        <Field.ArraySelection>
          <Field.Option
            value="option1"
            help={{
              title: <CustomTitle />,
              content: 'Help content',
            }}
          >
            Option 1
          </Field.Option>
        </Field.ArraySelection>
      )

      const button = document.querySelector('.dnb-help-button')
      expect(button).toHaveAttribute('aria-label', 'Hjelpetekst')

      fireEvent.click(document.querySelector('button.dnb-modal__trigger'))

      const dialogContent = document.querySelector('.dnb-modal__content')
      expect(dialogContent).toHaveTextContent('Help content')
    })

    it('renders help with convertible JSX title', () => {
      render(
        <Field.ArraySelection>
          <Field.Option
            value="option1"
            help={{
              title: <>Translatable title</>,
              content: 'Help content',
            }}
          >
            Option 1
          </Field.Option>
        </Field.ArraySelection>
      )

      const button = document.querySelector('.dnb-help-button')
      expect(button).toHaveAttribute('aria-label', 'Translatable title')

      fireEvent.click(document.querySelector('button.dnb-modal__trigger'))

      const dialogContent = document.querySelector('.dnb-modal__content')
      expect(dialogContent).toHaveTextContent('Help content')
    })

    it('precede option title over children', async () => {
      render(
        <Field.ArraySelection>
          <Field.Option value="foo" title="title a">
            child a
          </Field.Option>
          <Field.Option value="bar" title="title b">
            child b
          </Field.Option>
        </Field.ArraySelection>
      )
      const options = document.querySelectorAll('.dnb-checkbox')
      expect(options[0].textContent).toBe('title a')
      expect(options[1].textContent).toBe('title b')
    })

    it('supports render prop children with current values', async () => {
      function Component() {
        const [value, setValue] = useState<Array<string>>(['foo'])

        return (
          <Field.ArraySelection
            value={value}
            onChange={(nextValue) => {
              setValue((nextValue as Array<string>) ?? [])
            }}
          >
            {({ value }) => {
              return (
                <>
                  <Field.Option
                    value="foo"
                    title={value?.includes('foo') ? 'Foo selected' : 'Foo'}
                  />
                  <Field.Option
                    value="bar"
                    title={value?.includes('bar') ? 'Bar selected' : 'Bar'}
                  />
                </>
              )
            }}
          </Field.ArraySelection>
        )
      }

      render(<Component />)

      let options = document.querySelectorAll('.dnb-checkbox')
      expect(options[0].textContent).toBe('Foo selected')
      expect(options[1].textContent).toBe('Bar')

      await userEvent.click(document.querySelectorAll('input')[1])

      options = document.querySelectorAll('.dnb-checkbox')
      expect(options[0].textContent).toBe('Foo selected')
      expect(options[1].textContent).toBe('Bar selected')
    })

    it('supports render prop children with options from dataPath', () => {
      let receivedOptions = []

      render(
        <Form.Handler
          data={{
            myList: [
              { value: 'foo', title: 'Foo!', amount: 100 },
              { value: 'bar', title: 'Bar!', amount: 200 },
            ],
          }}
        >
          <Field.ArraySelection dataPath="/myList">
            {({ options = [] }) => {
              receivedOptions = options

              return options.map(({ value, title, amount }) => {
                return (
                  <Field.Option
                    key={value}
                    value={value}
                    title={`${title} ${amount}`}
                  />
                )
              })
            }}
          </Field.ArraySelection>
        </Form.Handler>
      )

      const options = Array.from(
        document.querySelectorAll('.dnb-checkbox')
      )

      expect(options).toHaveLength(2)
      expect(options[0]).toHaveTextContent('Foo! 100')
      expect(options[1]).toHaveTextContent('Bar! 200')

      expect(receivedOptions).toEqual([
        { value: 'foo', title: 'Foo!', amount: 100 },
        { value: 'bar', title: 'Bar!', amount: 200 },
      ])
    })

    it('handles selection correctly', () => {
      const handleChange = vi.fn()
      render(
        <Field.ArraySelection onChange={handleChange}>
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.Option value="option2">Option 2</Field.Option>
        </Field.ArraySelection>
      )

      fireEvent.click(screen.getByText('Option 1'))
      expect(handleChange).toHaveBeenLastCalledWith(
        ['option1'],
        expect.anything()
      )

      fireEvent.click(screen.getByText('Option 2'))
      expect(handleChange).toHaveBeenLastCalledWith(
        ['option1', 'option2'],
        expect.anything()
      )

      fireEvent.click(screen.getByText('Option 1'))
      expect(handleChange).toHaveBeenLastCalledWith(
        ['option2'],
        expect.anything()
      )
    })

    it('handles emptyValue correctly', () => {
      const handleChange = vi.fn()
      render(
        <Field.ArraySelection onChange={handleChange} emptyValue={[]}>
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.Option value="option2">Option 2</Field.Option>
        </Field.ArraySelection>
      )

      fireEvent.click(screen.getByText('Option 1'))
      fireEvent.click(screen.getByText('Option 1'))
      expect(handleChange).toHaveBeenLastCalledWith([], expect.anything())
    })

    it('displays error message when error prop is provided', () => {
      const errorMessage = new Error('This is what is wrong...')
      render(
        <Field.ArraySelection error={errorMessage}>
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.Option value="option2">Option 2</Field.Option>
        </Field.ArraySelection>
      )

      const element = document.querySelector('.dnb-form-status')

      expect(element).toBeInTheDocument()
      expect(element).toHaveClass('dnb-form-status--error')
      expect(element).toHaveTextContent('This is what is wrong...')
    })

    it('applies the correct layout class when layout prop is provided', () => {
      const layout = 'horizontal'
      render(
        <Field.ArraySelection layout={layout}>
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.Option value="option2">Option 2</Field.Option>
        </Field.ArraySelection>
      )

      const element = document.querySelector(
        '.dnb-forms-field-block__grid'
      )
      expect(element).toHaveClass(
        `dnb-forms-field-block--layout-${layout}`
      )
    })

    it('should render variant class', () => {
      render(
        <Field.ArraySelection>
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.Option value="option2">Option 2</Field.Option>
        </Field.ArraySelection>
      )

      expect(
        document.querySelector('.dnb-forms-field-array-selection')
      ).toHaveClass('dnb-forms-field-array-selection--variant-checkbox')
    })

    it('applies the correct layout class when optionsLayout prop is provided', () => {
      const optionsLayout = 'horizontal'
      render(
        <Field.ArraySelection optionsLayout={optionsLayout}>
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.Option value="option2">Option 2</Field.Option>
        </Field.ArraySelection>
      )

      const element = document.querySelector(
        '.dnb-forms-field-array-selection'
      )
      expect(element).toHaveClass(
        `dnb-forms-field-array-selection--options-layout--${optionsLayout}`
      )
    })

    it('has correct elements when "checkbox" is provided', () => {
      render(
        <Field.ArraySelection>
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.Option value="option2">Option 2</Field.Option>
        </Field.ArraySelection>
      )

      const [option1, option2] = Array.from(
        document.querySelectorAll('input')
      )
      expect(option1).toBeInTheDocument()
      expect(option2).toBeInTheDocument()
    })

    it('disables all options when disabled prop is true', () => {
      render(
        <Field.ArraySelection disabled>
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.Option value="option2">Option 2</Field.Option>
        </Field.ArraySelection>
      )

      const [option1, option2] = Array.from(
        document.querySelectorAll('input')
      )

      expect(option1).toBeDisabled()
      expect(option2).toBeDisabled()
    })

    it('should render options in nested elements', () => {
      render(
        <Field.ArraySelection>
          <div>
            <Field.Option value="option1">Option 1</Field.Option>
            <div>
              <Field.Option value="option2">Option 2</Field.Option>
            </div>
          </div>
        </Field.ArraySelection>
      )

      const [option1, option2] = Array.from(
        document.querySelectorAll('input')
      )

      expect(option1).toBeInTheDocument()
      expect(option2).toBeInTheDocument()
    })

    it('should render nested fields', () => {
      render(
        <Field.ArraySelection>
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.String />
          <Form.Visibility visible>
            <Field.Option value="option2">Option 2</Field.Option>
          </Form.Visibility>
        </Field.ArraySelection>
      )

      const [option1, option2, option3] = Array.from(
        document.querySelectorAll('input')
      )

      expect(option1).toHaveAttribute('type', 'checkbox')
      expect(option2).toHaveAttribute('type', 'text')
      expect(option3).toHaveAttribute('type', 'checkbox')
    })

    it('has error class when error prop is provided', () => {
      const errorMessage = new Error('This is what is wrong...')
      render(
        <Field.ArraySelection error={errorMessage}>
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.Option value="option2">Option 2</Field.Option>
        </Field.ArraySelection>
      )

      const [option1, option2] = Array.from(
        document.querySelectorAll('.dnb-checkbox')
      )

      expect(option1).toHaveClass('dnb-checkbox__status--error')
      expect(option2).toHaveClass('dnb-checkbox__status--error')
    })

    it('renders error', () => {
      render(
        <Field.ArraySelection error={new Error('Error message')}>
          <Field.Option value="A" title="Fooo!" />
          <Field.Option value="B" title="Baar!" />
          <Field.Option value="C" title="Bazz!" />
          <Field.Option value="D" title="Quxx!" />
        </Field.ArraySelection>
      )

      const element = document.querySelector('.dnb-form-status')
      expect(element).toHaveTextContent('Error message')

      const [optionA, optionB, optionC, optionD]: Array<HTMLElement> =
        Array.from(document.querySelectorAll('.dnb-checkbox'))
      expect(optionA).toHaveClass('dnb-checkbox__status--error')
      expect(optionB).toHaveClass('dnb-checkbox__status--error')
      expect(optionC).toHaveClass('dnb-checkbox__status--error')
      expect(optionD).toHaveClass('dnb-checkbox__status--error')
    })

    it('shows error style in FieldBlock', () => {
      render(
        <FieldBlock>
          <Field.ArraySelection error={new Error('Error message')}>
            <Field.Option value="A" title="Fooo!" />
            <Field.Option value="B" title="Baar!" />
            <Field.Option value="C" title="Bazz!" />
            <Field.Option value="D" title="Quxx!" />
          </Field.ArraySelection>
        </FieldBlock>
      )

      const [optionA, optionB, optionC, optionD]: Array<HTMLElement> =
        Array.from(document.querySelectorAll('.dnb-checkbox'))
      expect(optionA).toHaveClass('dnb-checkbox__status--error')
      expect(optionB).toHaveClass('dnb-checkbox__status--error')
      expect(optionC).toHaveClass('dnb-checkbox__status--error')
      expect(optionD).toHaveClass('dnb-checkbox__status--error')
    })

    it('shows and enforces schema errors for selected items', async () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler
          schema={{
            type: 'object',
            properties: {
              mySelection: {
                type: 'array',
                items: { type: 'string', enum: ['valid'] },
              },
            },
          }}
          ajvInstance={makeAjvInstance()}
          onSubmit={onSubmit}
        >
          <Field.ArraySelection path="/mySelection">
            <Field.Option value="valid" title="Valid" />
            <Field.Option value="invalid" title="Invalid" />
          </Field.ArraySelection>
        </Form.Handler>
      )

      const [valid, invalid] = Array.from(
        document.querySelectorAll('input')
      )

      await userEvent.click(invalid)
      fireEvent.submit(document.querySelector('form'))

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('must be equal to one of the allowed values')
      })
      expect(onSubmit).not.toHaveBeenCalled()

      await userEvent.click(invalid)
      await userEvent.click(valid)
      fireEvent.submit(document.querySelector('form'))

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
      })
      expect(document.querySelector('.dnb-form-status')).toBeNull()
    })

    it('removes only unavailable choices with item errors', async () => {
      const onSubmit = vi.fn()
      const onChange = vi.fn()
      const removeButton = () =>
        document.querySelector('.dnb-forms-field-array-selection button')

      render(
        <Form.Handler
          locale="en-GB"
          schema={{
            type: 'object',
            properties: {
              group: {
                type: 'object',
                properties: {
                  items: {
                    type: 'array',
                    items: { enum: ['kept', 'available', 'unlisted'] },
                  },
                },
              },
            },
          }}
          ajvInstance={makeAjvInstance()}
          defaultData={{
            group: { items: ['kept', 'removed', 'unlisted'] },
          }}
          onSubmit={onSubmit}
        >
          <Form.Section path="/group">
            <Field.ArraySelection path="/items" onChange={onChange}>
              <Field.Option value="kept">Keep</Field.Option>
              <Field.Option value="available">Available</Field.Option>
            </Field.ArraySelection>
          </Form.Section>
        </Form.Handler>
      )

      fireEvent.submit(document.querySelector('form'))
      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('must be equal to one of the allowed values')
      })
      expect(onSubmit).not.toHaveBeenCalled()

      await userEvent.click(document.querySelectorAll('input')[1])
      expect(onChange).toHaveBeenLastCalledWith(
        ['kept', 'removed', 'unlisted', 'available'],
        expect.anything()
      )

      expect(removeButton()).toHaveAccessibleName(
        'Remove unavailable choices'
      )
      await userEvent.click(removeButton())
      expect(onChange).toHaveBeenLastCalledWith(
        ['kept', 'unlisted', 'available'],
        expect.anything()
      )
      expect(removeButton()).toBeNull()
      expect(document.querySelector('input')).toHaveFocus()

      fireEvent.submit(document.querySelector('form'))
      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    })

    it('preserves a repeated choice when only one occurrence is invalid', async () => {
      render(
        <Form.Handler
          locale="en-GB"
          schema={{
            type: 'object',
            properties: {
              items: {
                type: 'array',
                minItems: 2,
                maxItems: 2,
                prefixItems: [{ enum: ['kept'] }, { enum: ['replaced'] }],
              },
            },
          }}
          ajvInstance={makeAjvInstance()}
          defaultData={{ items: ['kept', 'kept'] }}
        >
          <Field.ArraySelection path="/items" data={[]} />
        </Form.Handler>
      )

      fireEvent.submit(document.querySelector('form'))
      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('must be equal to one of the allowed values')
      })
      expect(
        document.querySelector('.dnb-forms-field-array-selection button')
      ).toBeNull()
    })

    it('removes the invalid saved choice when transformIn reorders the selection', async () => {
      const onChange = vi.fn()
      const reverse = (values: string[]) => [...values].reverse()

      render(
        <Form.Handler
          locale="en-GB"
          schema={{
            type: 'object',
            properties: {
              items: { type: 'array', items: { enum: ['kept'] } },
            },
          }}
          ajvInstance={makeAjvInstance()}
          defaultData={{ items: ['removed', 'kept'] }}
        >
          <Form.Section path="/">
            <Field.ArraySelection
              path="/items"
              data={[]}
              transformIn={reverse}
              transformOut={reverse}
              onChange={onChange}
            />
          </Form.Section>
        </Form.Handler>
      )

      fireEvent.submit(document.querySelector('form'))
      const removeButton = () =>
        document.querySelector('.dnb-forms-field-array-selection button')
      await waitFor(() => expect(removeButton()).toBeInTheDocument())
      await userEvent.click(removeButton())
      expect(onChange).toHaveBeenLastCalledWith(
        ['kept'],
        expect.anything()
      )
    })

    it('waits for options to load before removing a saved choice from an empty list', async () => {
      const onChange = vi.fn()
      const removeButton = () =>
        document.querySelector('.dnb-forms-field-array-selection button')

      function LoadOptions() {
        const { update } = Form.useData()
        return (
          <button type="button" onClick={() => update('/options', [])}>
            Load options
          </button>
        )
      }

      render(
        <Form.Handler
          locale="en-GB"
          schema={{
            type: 'object',
            properties: {
              items: { type: 'array', items: { enum: ['valid'] } },
            },
          }}
          ajvInstance={makeAjvInstance()}
          defaultData={{ items: ['removed'] }}
        >
          <Field.ArraySelection
            path="/items"
            dataPath="/options"
            emptyValue={[]}
            onChange={onChange}
          />
          <LoadOptions />
        </Form.Handler>
      )

      fireEvent.submit(document.querySelector('form'))
      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('must be equal to one of the allowed values')
      })
      expect(removeButton()).toBeNull()

      await userEvent.click(
        document.querySelector('form button[type="button"]')
      )
      expect(removeButton()).toHaveAccessibleName(
        'Remove unavailable choices'
      )
      expect(onChange).not.toHaveBeenCalled()
      await userEvent.click(removeButton())
      expect(onChange).toHaveBeenLastCalledWith([], expect.anything())
      expect(
        document.querySelector('.dnb-forms-field-array-selection')
      ).toHaveFocus()
    })

    it('keeps blocking submit for invalid items when local validation passes', async () => {
      const onSubmit = vi.fn()
      const onChangeValidator = () => undefined

      render(
        <Form.Handler
          schema={{
            type: 'object',
            properties: {
              mySelection: {
                type: 'array',
                items: { type: 'string', enum: ['valid'] },
              },
            },
          }}
          ajvInstance={makeAjvInstance()}
          onSubmit={onSubmit}
        >
          <Field.ArraySelection
            path="/mySelection"
            onChangeValidator={onChangeValidator}
          >
            <Field.Option value="invalid" title="Invalid" />
          </Field.ArraySelection>
        </Form.Handler>
      )

      await userEvent.click(document.querySelector('input'))
      fireEvent.submit(document.querySelector('form'))

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-form-status')
        ).toHaveTextContent('must be equal to one of the allowed values')
      })
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it.each(['disabled', 'readOnly'] as const)(
      'does not block submit for invalid items when %s',
      async (prop) => {
        const onSubmit = vi.fn()

        render(
          <Form.Handler
            schema={{
              type: 'object',
              properties: {
                mySelection: {
                  type: 'array',
                  items: { type: 'string', enum: ['valid'] },
                },
              },
            }}
            ajvInstance={makeAjvInstance()}
            defaultData={{ mySelection: ['invalid'] }}
            onSubmit={onSubmit}
          >
            <Field.ArraySelection
              path="/mySelection"
              {...{ [prop]: true }}
            >
              <Field.Option value="valid" title="Valid" />
              <Field.Option value="invalid" title="Invalid" />
            </Field.ArraySelection>
          </Form.Handler>
        )

        fireEvent.submit(document.querySelector('form'))

        await waitFor(() => {
          expect(onSubmit).toHaveBeenCalledTimes(1)
        })
        expect(document.querySelector('.dnb-form-status')).toBeNull()
      }
    )

    it('does not block submit for invalid items when another field later uses the path', async () => {
      const onSubmit = vi.fn()

      const Example = ({
        field,
      }: {
        field: 'arraySelection' | 'selection' | null
      }) => (
        <Form.Handler
          schema={{
            type: 'object',
            properties: {
              mySelection: {
                type: 'array',
                items: { type: 'string', enum: ['valid'] },
              },
            },
          }}
          ajvInstance={makeAjvInstance()}
          defaultData={{ mySelection: ['invalid'] }}
          onSubmit={onSubmit}
        >
          {field === 'arraySelection' && (
            <Field.ArraySelection path="/mySelection">
              <Field.Option value="valid" title="Valid" />
            </Field.ArraySelection>
          )}
          {field === 'selection' && (
            <Field.Selection path="/mySelection">
              <Field.Option value="valid" title="Valid" />
            </Field.Selection>
          )}
        </Form.Handler>
      )

      const { rerender } = render(<Example field="arraySelection" />)
      rerender(<Example field={null} />)

      // Let the unmount cleanup clear the field error of the removed field
      await act(async () => {
        await Promise.resolve()
      })
      rerender(<Example field="selection" />)

      fireEvent.submit(document.querySelector('form'))

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledTimes(1)
      })
    })

    it('should support "dataPath"', () => {
      render(
        <Form.Handler
          data={{
            myList: [
              { value: 'foo', title: 'Foo!' },
              { value: 'bar', title: 'Bar!' },
            ],
            mySelection: 'bar',
          }}
        >
          <Field.ArraySelection
            variant="checkbox"
            path="/mySelection"
            dataPath="/myList"
          >
            <Field.Option value="baz">Baz!</Field.Option>
          </Field.ArraySelection>
        </Form.Handler>
      )

      const options = Array.from(
        document.querySelectorAll('.dnb-checkbox')
      )
      expect(options).toHaveLength(3)

      const [option1, option2, option3] = options

      expect(option1).toHaveTextContent('Foo!')
      expect(option2).toHaveTextContent('Bar!')
      expect(option3).toHaveTextContent('Baz!')

      expect(option1.querySelector('input').checked).toBe(false)
      expect(option2.querySelector('input').checked).toBe(true)
      expect(option3.querySelector('input').checked).toBe(false)

      expect(option1.querySelector('input').id).toBe(
        option1.querySelector('label').getAttribute('for')
      )
      expect(option2.querySelector('input').id).toBe(
        option2.querySelector('label').getAttribute('for')
      )
      expect(option3.querySelector('input').id).toBe(
        option3.querySelector('label').getAttribute('for')
      )
      expect(option1.querySelector('input').id).not.toBe(
        option2.querySelector('label').getAttribute('for')
      )
      expect(option1.querySelector('input').id).not.toBe(
        option3.querySelector('label').getAttribute('for')
      )
    })

    it('should update options when "dataPath" data changes', async () => {
      function ChangeOptions() {
        const { update } = Form.useData()

        return (
          <button
            type="button"
            onClick={() => {
              update('/myList', [{ value: 'baz', title: 'Baz!' }])
            }}
          >
            Change options
          </button>
        )
      }

      render(
        <Form.Handler
          data={{
            myList: [{ value: 'foo', title: 'Foo!' }],
            mySelection: ['foo'],
          }}
        >
          <Field.ArraySelection
            variant="checkbox"
            path="/mySelection"
            dataPath="/myList"
          />
          <ChangeOptions />
        </Form.Handler>
      )

      expect(screen.getByText('Foo!')).toBeInTheDocument()
      expect(screen.queryByText('Baz!')).not.toBeInTheDocument()

      await userEvent.click(screen.getByText('Change options'))

      expect(screen.getByText('Baz!')).toBeInTheDocument()
      expect(screen.queryByText('Foo!')).not.toBeInTheDocument()
    })

    it('should store "displayValue" in data context', async () => {
      let dataContext = null

      render(
        <Form.Handler
          defaultData={{
            myList: [
              {
                value: 'foo',
                title: 'Foo!',
              },
              {
                value: 'bar',
                title: 'Bar!',
              },
            ],
          }}
        >
          <Field.ArraySelection
            variant="checkbox"
            path="/mySelection"
            dataPath="/myList"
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
        '/mySelection': {
          type: 'field',
        },
      })

      const checkboxes = document.querySelectorAll(
        'input[type="checkbox"]'
      )

      // Select first checkbox
      await userEvent.click(checkboxes[0])

      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/mySelection': {
          type: 'field',
          value: ['Foo!'],
        },
      })

      // Select second checkbox
      await userEvent.click(checkboxes[1])

      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/mySelection': {
          type: 'field',
          value: ['Foo!', 'Bar!'],
        },
      })

      // Deselect first checkbox
      await userEvent.click(checkboxes[0])

      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/mySelection': {
          type: 'field',
          value: ['Bar!'],
        },
      })

      // Deselect second checkbox
      await userEvent.click(checkboxes[1])

      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/mySelection': {
          type: 'field',
        },
      })
    })

    it('should show errors in separate FormStatus components', () => {
      render(
        <Field.ArraySelection
          variant="checkbox"
          required
          validateInitially
        >
          <Field.Option value="first" title="First" />
          <Field.Number
            value={1}
            exclusiveMinimum={900}
            validateInitially
          />
        </Field.ArraySelection>
      )

      expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(2)

      // The status of the selection is rendered after its contents
      const [nested, outer] = Array.from(
        document.querySelectorAll('.dnb-form-status')
      )

      expect(outer.textContent).toBe(nb.Field.errorRequired)
      expect(nested.textContent).toBe(
        nb.NumberField.errorExclusiveMinimum.replace(
          '{exclusiveMinimum}',
          '900'
        )
      )
    })

    it('should retain focus on checkbox after selecting/deselecting with keyboard', async () => {
      render(
        <Field.ArraySelection variant="checkbox">
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.Option value="option2">Option 2</Field.Option>
          <Field.Option value="option3">Option 3</Field.Option>
        </Field.ArraySelection>
      )

      const checkboxes = document.querySelectorAll(
        'input[type="checkbox"]'
      )

      // Tab to first checkbox and select it
      await userEvent.tab()
      expect(checkboxes[0]).toHaveFocus()
      expect(checkboxes[0]).not.toBeChecked()

      await userEvent.keyboard(' ')
      expect(checkboxes[0]).toBeChecked()
      expect(checkboxes[0]).toHaveFocus()

      // Deselect the first checkbox - focus should be retained
      await userEvent.keyboard(' ')
      expect(checkboxes[0]).not.toBeChecked()
      expect(checkboxes[0]).toHaveFocus()

      // Tab to second checkbox and select it
      await userEvent.tab()
      expect(checkboxes[1]).toHaveFocus()
      await userEvent.keyboard(' ')
      expect(checkboxes[1]).toBeChecked()
      expect(checkboxes[1]).toHaveFocus()

      // Tab to third checkbox
      await userEvent.tab()
      expect(checkboxes[2]).toHaveFocus()
      await userEvent.keyboard(' ')
      expect(checkboxes[2]).toBeChecked()
      expect(checkboxes[2]).toHaveFocus()
    })

    describe('ARIA', () => {
      it('should validate with ARIA rules', async () => {
        const result = render(
          <Field.ArraySelection
            label="Label"
            variant="checkbox"
            required
            validateInitially
          >
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.ArraySelection>
        )

        expect(await axeComponent(result)).toHaveNoViolations()
      })

      it('should have aria-required', () => {
        render(
          <Field.ArraySelection variant="checkbox" required>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.ArraySelection>
        )

        const [first, second] = Array.from(
          document.querySelectorAll('input')
        )
        expect(first).toHaveAttribute('aria-required', 'true')
        expect(second).toHaveAttribute('aria-required', 'true')
      })

      it('should have aria-invalid', () => {
        render(
          <Field.ArraySelection
            variant="checkbox"
            required
            validateInitially
          >
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.ArraySelection>
        )

        const [first, second] = Array.from(
          document.querySelectorAll('input')
        )
        expect(first).toHaveAttribute('aria-invalid', 'true')
        expect(second).toHaveAttribute('aria-invalid', 'true')
      })
    })

    it('should have aria-labelledby and role="group" on fieldset when label is given', () => {
      render(
        <Field.ArraySelection label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.ArraySelection>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(fieldset).toHaveAttribute('role', 'group')
      expect(legend).toHaveAttribute('id')
    })

    it('should not have fieldset when no label is given', () => {
      render(
        <Field.ArraySelection>
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.ArraySelection>
      )

      const fieldset = document.querySelector('fieldset')
      expect(fieldset).not.toBeInTheDocument()

      // Should have individual labels for checkboxes
      expect(document.querySelectorAll('label')).toHaveLength(2)
    })

    it('should validate with ARIA rules when using fieldset', async () => {
      const Comp = render(
        <Field.ArraySelection label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.ArraySelection>
      )
      expect(await axeComponent(Comp)).toHaveNoViolations()
    })

    it('should validate with ARIA rules when not using fieldset', async () => {
      const Comp = render(
        <Field.ArraySelection>
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.ArraySelection>
      )
      expect(await axeComponent(Comp)).toHaveNoViolations()
    })

    it('should keep all options checked before hydration', () => {
      const onChange = vi.fn()
      const element = (
        <Field.ArraySelection onChange={onChange}>
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
          <Field.Option value="baz">Baz</Field.Option>
        </Field.ArraySelection>
      )
      const container = document.createElement('div')
      container.innerHTML = renderToString(element)
      document.body.appendChild(container)

      const [foo, , baz] = Array.from(container.querySelectorAll('input'))
      foo.checked = true
      baz.checked = true

      let root: ReturnType<typeof hydrateRoot>
      act(() => {
        root = hydrateRoot(container, element)
      })

      expect(onChange).toHaveBeenLastCalledWith(
        ['foo', 'baz'],
        expect.anything()
      )

      act(() => root.unmount())
      container.remove()
    })
  })

  describe.each(['button', 'checkbox-button'] as const)(
    '%s',
    (testVariant) => {
      it('precede option title over children', async () => {
        render(
          <Field.ArraySelection variant={testVariant}>
            <Field.Option value="foo" title="title a">
              child a
            </Field.Option>
            <Field.Option value="bar" title="title b">
              child b
            </Field.Option>
          </Field.ArraySelection>
        )

        const options = document.querySelectorAll('.dnb-chip__text')
        expect(options[0].textContent).toBe('title a')
        expect(options[1].textContent).toBe('title b')
      })

      it(`has correct elements when "${testVariant}" is provided`, () => {
        render(
          <Field.ArraySelection variant={testVariant}>
            <Field.Option value="option1">Option 1</Field.Option>
            <Field.Option value="option2">Option 2</Field.Option>
          </Field.ArraySelection>
        )

        const [option1, option2] = Array.from(
          document.querySelectorAll('.dnb-chip input')
        )
        expect(option1).toBeInTheDocument()
        expect(option2).toBeInTheDocument()
      })

      it('should support size', () => {
        render(
          <Field.ArraySelection variant={testVariant} size="large">
            <Field.Option value="option2">Option 2</Field.Option>
          </Field.ArraySelection>
        )

        const fieldArraySelectionElement: HTMLInputElement =
          document.querySelector('.dnb-forms-field-array-selection')
        expect(fieldArraySelectionElement.classList).toContain(
          'dnb-forms-field-block--label-height-large'
        )

        const buttonElement: HTMLInputElement =
          document.querySelector('.dnb-chip input')
        expect(buttonElement.closest('.dnb-chip')).toHaveClass(
          'dnb-chip--size-large'
        )
      })

      it('should render options in nested elements', () => {
        render(
          <Field.ArraySelection variant={testVariant}>
            <div>
              <Field.Option value="option1">Option 1</Field.Option>
              <div>
                <Field.Option value="option2">Option 2</Field.Option>
              </div>
            </div>
          </Field.ArraySelection>
        )

        const [option1, option2] = Array.from(
          document.querySelectorAll('.dnb-chip input')
        )

        expect(option1).toBeInTheDocument()
        expect(option2).toBeInTheDocument()
      })

      it('should render nested fields', () => {
        render(
          <Field.ArraySelection variant={testVariant}>
            <Field.Option value="option1">Option 1</Field.Option>
            <Field.String />
            <Form.Visibility visible>
              <Field.Option value="option2">Option 2</Field.Option>
            </Form.Visibility>
          </Field.ArraySelection>
        )

        const [option1, option2, option3] = Array.from(
          document.querySelectorAll('button, input')
        )

        expect(option1).toHaveAttribute('type', 'checkbox')
        expect(option2).toHaveAttribute('type', 'text')
        expect(option3).toHaveAttribute('type', 'checkbox')
      })

      it('has error class when error prop is provided', () => {
        const errorMessage = new Error('This is what is wrong...')
        render(
          <Field.ArraySelection variant={testVariant} error={errorMessage}>
            <Field.Option value="option1">Option 1</Field.Option>
            <Field.Option value="option2">Option 2</Field.Option>
          </Field.ArraySelection>
        )

        const [option1, option2] = Array.from(
          document.querySelectorAll('.dnb-chip')
        )

        expect(option1).toHaveClass('dnb-checkbox__status--error')
        expect(option2).toHaveClass('dnb-checkbox__status--error')
      })

      it('disables all options when disabled prop is true', () => {
        render(
          <Field.ArraySelection variant={testVariant} disabled>
            <Field.Option value="option1">Option 1</Field.Option>
            <Field.Option value="option2">Option 2</Field.Option>
          </Field.ArraySelection>
        )

        const [option1, option2] = Array.from(
          document.querySelectorAll('.dnb-chip input')
        )

        expect(option1).toBeDisabled()
        expect(option2).toBeDisabled()
      })

      it('should retain focus on button after selecting/deselecting with keyboard', async () => {
        render(
          <Field.ArraySelection variant={testVariant}>
            <Field.Option value="option1">Option 1</Field.Option>
            <Field.Option value="option2">Option 2</Field.Option>
            <Field.Option value="option3">Option 3</Field.Option>
          </Field.ArraySelection>
        )

        const buttons = document.querySelectorAll('.dnb-chip input')

        // Tab to first button and select it
        await userEvent.tab()
        expect(buttons[0]).toHaveFocus()
        expect(buttons[0]).not.toBeChecked()

        await userEvent.keyboard(' ')
        expect(buttons[0]).toBeChecked()
        expect(buttons[0]).toHaveFocus()

        // Deselect the first button - focus should be retained
        await userEvent.keyboard(' ')
        expect(buttons[0]).not.toBeChecked()
        expect(buttons[0]).toHaveFocus()

        // Tab to second button and select it
        await userEvent.tab()
        expect(buttons[1]).toHaveFocus()
        await userEvent.keyboard(' ')
        expect(buttons[1]).toBeChecked()
        expect(buttons[1]).toHaveFocus()

        // Tab to third button
        await userEvent.tab()
        expect(buttons[2]).toHaveFocus()
        await userEvent.keyboard(' ')
        expect(buttons[2]).toBeChecked()
        expect(buttons[2]).toHaveFocus()
      })

      it('should render variant class', () => {
        render(
          <Field.ArraySelection variant={testVariant}>
            <Field.Option value="option1">Option 1</Field.Option>
            <Field.Option value="option2">Option 2</Field.Option>
          </Field.ArraySelection>
        )

        expect(
          document.querySelector('.dnb-forms-field-array-selection')
        ).toHaveClass('dnb-forms-field-array-selection--variant-button')
      })

      it('renders help', () => {
        render(
          <Field.ArraySelection
            variant={testVariant}
            help={{ title: 'Help title', content: 'Help content' }}
          >
            <Field.Option value="option1">Option 1</Field.Option>
            <Field.Option value="option2">Option 2</Field.Option>
          </Field.ArraySelection>
        )
        expect(document.querySelectorAll('.dnb-help-button')).toHaveLength(
          1
        )
      })

      it('renders error', () => {
        render(
          <Field.ArraySelection
            variant={testVariant}
            error={new Error('Error message')}
          >
            <Field.Option value="A" title="Fooo!" />
            <Field.Option value="B" title="Baar!" />
            <Field.Option value="C" title="Bazz!" />
            <Field.Option value="D" title="Quxx!" />
          </Field.ArraySelection>
        )

        const element = document.querySelector('.dnb-form-status')
        expect(element).toHaveTextContent('Error message')

        const [optionA, optionB, optionC, optionD]: Array<HTMLElement> =
          Array.from(document.querySelectorAll('.dnb-chip'))
        expect(optionA).toHaveClass('dnb-checkbox__status--error')
        expect(optionB).toHaveClass('dnb-checkbox__status--error')
        expect(optionC).toHaveClass('dnb-checkbox__status--error')
        expect(optionD).toHaveClass('dnb-checkbox__status--error')
      })

      it('shows error style in FieldBlock', () => {
        render(
          <FieldBlock>
            <Field.ArraySelection
              variant={testVariant}
              error={new Error('Error message')}
            >
              <Field.Option value="A" title="Fooo!" />
              <Field.Option value="B" title="Baar!" />
              <Field.Option value="C" title="Bazz!" />
              <Field.Option value="D" title="Quxx!" />
            </Field.ArraySelection>
          </FieldBlock>
        )

        const [optionA, optionB, optionC, optionD]: Array<HTMLElement> =
          Array.from(document.querySelectorAll('.dnb-chip'))
        expect(optionA).toHaveClass('dnb-checkbox__status--error')
        expect(optionB).toHaveClass('dnb-checkbox__status--error')
        expect(optionC).toHaveClass('dnb-checkbox__status--error')
        expect(optionD).toHaveClass('dnb-checkbox__status--error')
      })

      it('should support "dataPath"', () => {
        render(
          <Form.Handler
            data={{
              myList: [
                { value: 'foo', title: 'Foo!' },
                { value: 'bar', title: 'Bar!' },
              ],
              mySelection: 'bar',
            }}
          >
            <Field.ArraySelection
              variant={testVariant}
              path="/mySelection"
              dataPath="/myList"
            >
              <Field.Option value="baz">Baz!</Field.Option>
            </Field.ArraySelection>
          </Form.Handler>
        )

        const options = Array.from(
          document.querySelectorAll(
            `.dnb-forms-field-array-selection__button `
          )
        )
        expect(options).toHaveLength(3)

        const [option1, option2, option3] = options

        expect(option1).toHaveTextContent('Foo!')
        expect(option2).toHaveTextContent('Bar!')
        expect(option3).toHaveTextContent('Baz!')

        expect(option1.querySelector('.dnb-chip input')).not.toBeChecked()

        expect(option2.querySelector('.dnb-chip input')).toBeChecked()

        expect(option3.querySelector('.dnb-chip input')).not.toBeChecked()
      })

      it('displays correct error messages for minItems and maxItems', () => {
        const data = [
          { value: 'oslo', title: 'Oslo' },
          { value: 'stockholm', title: 'Stockholm' },
          { value: 'copenhagen', title: 'Copenhagen' },
          { value: 'helsinki', title: 'Helsinki' },
        ]

        render(
          <DataContext.Provider ajvInstance={makeAjvInstance()}>
            <Field.ArraySelection
              label="Select cities"
              data={data}
              schema={{
                type: 'array',
                minItems: 2,
                maxItems: 3,
              }}
              errorMessages={{
                minItems: 'You must select at least two',
                maxItems: 'You can only select up to three',
              }}
            />
          </DataContext.Provider>
        )

        // Trying to select only one item
        fireEvent.click(screen.getByText('Oslo'))
        expect(
          screen.getByText('You must select at least two')
        ).toBeInTheDocument()

        // Trying to select four items
        fireEvent.click(screen.getByText('Stockholm'))
        fireEvent.click(screen.getByText('Copenhagen'))
        fireEvent.click(screen.getByText('Helsinki'))
        expect(
          screen.getByText('You can only select up to three')
        ).toBeInTheDocument()
      })

      it('should store "displayValue" in data context', async () => {
        let dataContext = null

        render(
          <Form.Handler
            defaultData={{
              myList: [
                {
                  value: 'foo',
                  title: 'Foo!',
                },
                {
                  value: 'bar',
                  title: 'Bar!',
                },
              ],
            }}
          >
            <Field.ArraySelection
              variant={testVariant}
              path="/mySelection"
              dataPath="/myList"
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
          '/mySelection': {
            type: 'field',
          },
        })

        const buttons = document.querySelectorAll('.dnb-chip input')

        // Select first button
        await userEvent.click(buttons[0])

        expect(dataContext.fieldDisplayValueRef.current).toEqual({
          '/mySelection': {
            type: 'field',
            value: ['Foo!'],
          },
        })

        // Select second button
        await userEvent.click(buttons[1])

        expect(dataContext.fieldDisplayValueRef.current).toEqual({
          '/mySelection': {
            type: 'field',
            value: ['Foo!', 'Bar!'],
          },
        })

        // Deselect first button
        await userEvent.click(buttons[0])

        expect(dataContext.fieldDisplayValueRef.current).toEqual({
          '/mySelection': {
            type: 'field',
            value: ['Bar!'],
          },
        })

        // Deselect second button
        await userEvent.click(buttons[1])

        expect(dataContext.fieldDisplayValueRef.current).toEqual({
          '/mySelection': {
            type: 'field',
          },
        })
      })

      it('should transform submit data with "transformData" when inside Iterate', async () => {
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
              accounts: [
                {
                  arraySelection: ['bar'],
                },
              ],
            }}
          >
            <Iterate.Array path="/accounts">
              <Field.ArraySelection
                label="Foo and Bar label"
                variant={testVariant}
                itemPath="/arraySelection"
                data={[
                  {
                    value: 'foo',
                    title: 'Foo!',
                  },
                  {
                    value: 'bar',
                    title: 'Bar!',
                  },
                ]}
              />
            </Iterate.Array>
          </Form.Handler>
        )

        fireEvent.submit(document.querySelector('form'))

        expect(onSubmit).toHaveBeenCalledTimes(1)
        expect(transformedData).toEqual({
          accounts: [
            {
              arraySelection: {
                displayValue: ['Bar!'],
                label: 'Foo and Bar label',
                value: ['bar'],
              },
            },
          ],
        })

        const buttons = document.querySelectorAll('.dnb-chip input')

        // Select first option (Foo)
        await userEvent.click(buttons[0])

        fireEvent.submit(document.querySelector('form'))

        expect(onSubmit).toHaveBeenCalledTimes(2)
        expect(transformedData).toEqual({
          accounts: [
            {
              arraySelection: {
                displayValue: ['Foo!', 'Bar!'],
                label: 'Foo and Bar label',
                value: ['bar', 'foo'],
              },
            },
          ],
        })

        // Deselect first option (Foo)
        await userEvent.click(buttons[0])

        fireEvent.submit(document.querySelector('form'))

        expect(onSubmit).toHaveBeenCalledTimes(3)
        expect(transformedData).toEqual({
          accounts: [
            {
              arraySelection: {
                displayValue: ['Bar!'],
                label: 'Foo and Bar label',
                value: ['bar'],
              },
            },
          ],
        })
      })

      it('should render native checkbox inputs', () => {
        render(
          <Field.ArraySelection variant={testVariant}>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.ArraySelection>
        )

        const [first, second] = Array.from(
          document.querySelectorAll('.dnb-chip')
        )

        expect(first.querySelector('input')).toHaveAttribute(
          'type',
          'checkbox'
        )
        expect(second.querySelector('input')).toHaveAttribute(
          'type',
          'checkbox'
        )
      })

      it('should keep all options checked before hydration', () => {
        const onChange = vi.fn()
        const element = (
          <Field.ArraySelection variant={testVariant} onChange={onChange}>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
            <Field.Option value="baz">Baz</Field.Option>
          </Field.ArraySelection>
        )
        const container = document.createElement('div')
        container.innerHTML = renderToString(element)
        document.body.appendChild(container)

        const [foo, , baz] = Array.from(
          container.querySelectorAll('input')
        )
        foo.checked = true
        baz.checked = true

        let root: ReturnType<typeof hydrateRoot>
        act(() => {
          root = hydrateRoot(container, element)
        })

        expect(foo.checked).toBe(true)
        expect(baz.checked).toBe(true)
        expect(onChange).toHaveBeenLastCalledWith(
          ['foo', 'baz'],
          expect.anything()
        )

        act(() => root.unmount())
        container.remove()
      })

      describe('ARIA', () => {
        it('should validate with ARIA rules', async () => {
          const result = render(
            <Field.ArraySelection
              label="Label"
              variant={testVariant}
              required
              validateInitially
            >
              <Field.Option value="foo">Foo</Field.Option>
              <Field.Option value="bar">Bar</Field.Option>
            </Field.ArraySelection>
          )

          expect(await axeComponent(result)).toHaveNoViolations()
        })

        it('should have aria-required', () => {
          render(
            <Field.ArraySelection variant={testVariant} required>
              <Field.Option value="foo">Foo</Field.Option>
              <Field.Option value="bar">Bar</Field.Option>
            </Field.ArraySelection>
          )

          const [first, second] = Array.from(
            document.querySelectorAll('.dnb-chip input')
          )
          expect(first).toHaveAttribute('aria-required', 'true')
          expect(second).toHaveAttribute('aria-required', 'true')
        })

        it('should have aria-invalid', () => {
          render(
            <Field.ArraySelection
              variant={testVariant}
              required
              validateInitially
            >
              <Field.Option value="foo">Foo</Field.Option>
              <Field.Option value="bar">Bar</Field.Option>
            </Field.ArraySelection>
          )

          const [first, second] = Array.from(
            document.querySelectorAll('.dnb-chip input')
          )
          expect(first).toHaveAttribute('aria-invalid', 'true')
          expect(second).toHaveAttribute('aria-invalid', 'true')
        })
      })

      it('should have aria-labelledby and role="group" on fieldset when label is given', () => {
        render(
          <Field.ArraySelection label="Legend" variant={testVariant}>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.ArraySelection>
        )

        const fieldset = document.querySelector('fieldset')
        const legend = document.querySelector('legend')

        expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
        expect(fieldset).toHaveAttribute('role', 'group')
        expect(legend).toHaveAttribute('id')
      })

      it('should not have fieldset when no label is given', () => {
        render(
          <Field.ArraySelection variant={testVariant}>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.ArraySelection>
        )

        const fieldset = document.querySelector('fieldset')
        expect(fieldset).not.toBeInTheDocument()

        // Each native input has its own option label.
        expect(document.querySelectorAll('.dnb-chip label')).toHaveLength(
          2
        )
      })

      it('should validate with ARIA rules when using fieldset', async () => {
        const Comp = render(
          <Field.ArraySelection label="Legend" variant={testVariant}>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.ArraySelection>
        )
        expect(await axeComponent(Comp)).toHaveNoViolations()
      })

      it('should validate with ARIA rules when not using fieldset', async () => {
        const Comp = render(
          <Field.ArraySelection variant={testVariant}>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.ArraySelection>
        )
        expect(await axeComponent(Comp)).toHaveNoViolations()
      })
    }
  )

  describe('width', () => {
    it.each(['small', 'medium', 'large'] as const)(
      'should support width="%s" for checkbox variant',
      (width) => {
        render(
          <Field.ArraySelection width={width}>
            <Field.Option value="foo">Foo</Field.Option>
          </Field.ArraySelection>
        )

        const contents = document.querySelector(
          '.dnb-forms-field-block__contents'
        )
        expect(contents.classList).toContain(
          `dnb-forms-field-block__contents--width-${width}`
        )
      }
    )

    it.each(['small', 'medium', 'large'] as const)(
      'should support width="%s" for button variant',
      (width) => {
        render(
          <Field.ArraySelection variant="button" width={width}>
            <Field.Option value="foo">Foo</Field.Option>
          </Field.ArraySelection>
        )

        const contents = document.querySelector(
          '.dnb-forms-field-block__contents'
        )
        expect(contents.classList).toContain(
          `dnb-forms-field-block__contents--width-${width}`
        )
      }
    )

    it.each(['small', 'medium', 'large'] as const)(
      'should support width="%s" for checkbox-button variant',
      (width) => {
        render(
          <Field.ArraySelection variant="checkbox-button" width={width}>
            <Field.Option value="foo">Foo</Field.Option>
          </Field.ArraySelection>
        )

        const contents = document.querySelector(
          '.dnb-forms-field-block__contents'
        )
        expect(contents.classList).toContain(
          `dnb-forms-field-block__contents--width-${width}`
        )
      }
    )

    it('should support "stretch" width', () => {
      render(
        <Field.ArraySelection width="stretch">
          <Field.Option value="foo">Foo</Field.Option>
        </Field.ArraySelection>
      )

      const contents = document.querySelector(
        '.dnb-forms-field-block__contents'
      )
      expect(contents.classList).toContain(
        'dnb-forms-field-block__contents--width-stretch'
      )
    })

    it('should apply width-stretch class to field block when width is stretch', () => {
      render(
        <Field.ArraySelection width="stretch">
          <Field.Option value="foo">Foo</Field.Option>
        </Field.ArraySelection>
      )

      const fieldBlock = document.querySelector('.dnb-forms-field-block')
      expect(fieldBlock.classList).toContain(
        'dnb-forms-field-block--width-stretch'
      )
    })

    it('should support custom width', () => {
      render(
        <Field.ArraySelection width="4rem">
          <Field.Option value="foo">Foo</Field.Option>
        </Field.ArraySelection>
      )

      const mainElement = document.querySelector('.dnb-forms-field-block')
      const contents = mainElement.querySelector(
        '.dnb-forms-field-block__contents'
      )

      expect(contents.classList).toContain(
        'dnb-forms-field-block__contents--width-custom'
      )
      expect(mainElement).toHaveStyle(
        '--dnb-forms-field-block-content-width: 4rem;'
      )
    })

    it('should not set content width when width is false', () => {
      render(
        <Field.ArraySelection width={false}>
          <Field.Option value="foo">Foo</Field.Option>
        </Field.ArraySelection>
      )

      const contents = document.querySelector(
        '.dnb-forms-field-block__contents'
      )
      expect(contents.className).not.toMatch(
        /dnb-forms-field-block__contents--width/
      )
    })
  })

  describe('unique ids with render prop children', () => {
    it('should have unique input ids for checkbox variant when Field.Option is nested inside wrapper elements', () => {
      render(
        <Field.ArraySelection variant="checkbox" label="Label">
          {() => {
            return (
              <div>
                <div>
                  <Field.Option value="a" title="A" />
                </div>
                <div>
                  <Field.Option value="b" title="B" />
                </div>
                <div>
                  <Field.Option value="c" title="C" />
                </div>
              </div>
            )
          }}
        </Field.ArraySelection>
      )

      const inputs = document.querySelectorAll(
        '.dnb-forms-field-array-selection input'
      )
      const ids = Array.from(inputs)
        .map((el) => el.id)
        .filter(Boolean)

      // Each input should have a unique id
      const uniqueIds = new Set(ids)
      expect(uniqueIds.size).toBe(ids.length)
    })

    it('should have unique input ids for button variant when Field.Option is nested inside wrapper elements', () => {
      render(
        <Field.ArraySelection variant="button" label="Label">
          {() => {
            return (
              <div>
                <div>
                  <Field.Option value="a" title="A" />
                </div>
                <div>
                  <Field.Option value="b" title="B" />
                </div>
              </div>
            )
          }}
        </Field.ArraySelection>
      )

      const inputs = document.querySelectorAll(
        '.dnb-forms-field-array-selection input'
      )
      const ids = Array.from(inputs)
        .map((el) => el.id)
        .filter(Boolean)

      const uniqueIds = new Set(ids)
      expect(uniqueIds.size).toBe(ids.length)
    })
  })
})
