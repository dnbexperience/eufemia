import { StrictMode, useState } from 'react'
import { renderToString } from 'react-dom/server'
import { axeComponent } from '../../../../../core/test-utils/testSetup'
import {
  act,
  screen,
  render,
  within,
  waitFor,
  fireEvent,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DataContext from '../../../DataContext/Context'
import DrawerListProvider from '../../../../../fragments/drawer-list/DrawerListProvider'
import { createDrawerListVirtualization } from '../../../../../fragments/drawer-list/Virtualization'
import { makeOptions } from '../Selection'
import type { FieldSelectionProps } from '../Selection'
import { Field, Form } from '../../..'
import nbNO from '../../../constants/locales/nb-NO'
const nb = nbNO['nb-NO']

describe('Selection', () => {
  it.each(['button', 'radio-button', 'radio'] as const)(
    'keeps one radiogroup for a single %s option without a field label',
    (variant) => {
      render(
        <Field.Selection variant={variant}>
          <Field.Option value="foo">Foo</Field.Option>
        </Field.Selection>
      )

      expect(
        document.querySelectorAll('[role="radiogroup"]')
      ).toHaveLength(1)
    }
  )

  it('lets the radios of the radio variant belong to the field radiogroup', () => {
    render(
      <Field.Selection variant="radio" label="Label">
        <Field.Option value="foo">Foo</Field.Option>
        <Field.Option value="bar">Bar</Field.Option>
      </Field.Selection>
    )

    const radiogroups = document.querySelectorAll('[role="radiogroup"]')
    expect(radiogroups).toHaveLength(1)
    expect(radiogroups[0].tagName).toBe('FIELDSET')
    expect(radiogroups[0]).toHaveAccessibleName('Label')
  })

  describe('autoSelectSingleOption', () => {
    it('selects and stores the only option when enabled', async () => {
      const onChange = vi.fn()

      render(
        <Form.Handler onChange={onChange}>
          <Field.Selection
            path="/selection"
            autoSelectSingleOption
            data={[{ value: 'foo', title: 'Foo' }]}
          />
        </Form.Handler>
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('Foo')
        expect(onChange).toHaveBeenLastCalledWith(
          { selection: 'foo' },
          expect.anything()
        )
      })
    })

    it.each([undefined, false])('is opt-in (%s)', async (enabled) => {
      const onChange = vi.fn()

      render(
        <Field.Selection
          autoSelectSingleOption={enabled}
          data={[{ value: 'foo', title: 'Foo' }]}
          onChange={onChange}
        />
      )

      await act(async () => Promise.resolve())

      expect(onChange).not.toHaveBeenCalled()
      expect(
        document.querySelector('.dnb-dropdown__text__inner')
      ).not.toHaveTextContent('Foo')
    })

    it.each<FieldSelectionProps['variant']>([
      'dropdown',
      'autocomplete',
      'radio',
      'button',
      'radio-button',
    ])('supports the %s variant with children', async (variant) => {
      const onChange = vi.fn()

      render(
        <Field.Selection
          variant={variant}
          autoSelectSingleOption
          onChange={onChange}
        >
          <Field.Option value="foo">Foo</Field.Option>
        </Field.Selection>
      )

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(1)
        expect(onChange).toHaveBeenLastCalledWith('foo', expect.anything())

        const selected =
          variant === 'autocomplete'
            ? document.querySelector('input')?.value === 'Foo'
            : variant === 'radio'
              ? document.querySelector('input')?.checked
              : variant === 'dropdown'
                ? document.querySelector('.dnb-dropdown__text__inner')
                    ?.textContent === 'Foo'
                : document
                    .querySelector('[role="radio"]')
                    ?.getAttribute('aria-checked') === 'true'

        expect(selected).toBe(true)
      })
    })

    it.each([
      { data: [] },
      {
        data: [
          { value: 'foo', title: 'Foo' },
          { value: 'bar', title: 'Bar' },
        ],
      },
      { data: [{ value: '', title: 'Choose' }] },
    ])(
      'does not select when there is no sole option (%j)',
      async ({ data }) => {
        const onChange = vi.fn()

        render(
          <Field.Selection
            autoSelectSingleOption
            data={data}
            onChange={onChange}
          />
        )

        await act(async () => Promise.resolve())

        expect(onChange).not.toHaveBeenCalled()
      }
    )

    it('counts options from data and children together', async () => {
      const onChange = vi.fn()

      render(
        <Field.Selection
          autoSelectSingleOption
          data={[{ value: 'foo', title: 'Foo' }]}
          onChange={onChange}
        >
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      await act(async () => Promise.resolve())

      expect(onChange).not.toHaveBeenCalled()
    })

    it('ignores disabled and empty options and preserves numeric zero', async () => {
      const onChange = vi.fn()

      render(
        <Field.Selection
          autoSelectSingleOption
          onChange={onChange}
          emptyValue="empty"
          data={[
            { value: '', title: 'Choose' },
            { value: 'empty', title: 'None' },
            { value: 'bar', title: 'Bar', disabled: true },
            { value: 0, title: 'Zero' },
          ]}
        />
      )

      await waitFor(() => {
        expect(onChange).toHaveBeenLastCalledWith(0, expect.anything())
        expect(
          document.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('Zero')
      })
    })

    it('does not select a disabled option', async () => {
      const onChange = vi.fn()

      render(
        <Field.Selection autoSelectSingleOption onChange={onChange}>
          <Field.Option value="foo" disabled>
            Foo
          </Field.Option>
        </Field.Selection>
      )

      await act(async () => Promise.resolve())

      expect(onChange).not.toHaveBeenCalled()
    })

    it('does not select while the field is disabled', async () => {
      const onChange = vi.fn()
      const data = [{ value: 'foo', title: 'Foo' }]
      const { rerender } = render(
        <Field.Selection
          autoSelectSingleOption
          disabled
          data={data}
          onChange={onChange}
        />
      )

      await act(async () => Promise.resolve())

      expect(onChange).not.toHaveBeenCalled()

      rerender(
        <Field.Selection
          autoSelectSingleOption
          data={data}
          onChange={onChange}
        />
      )

      await waitFor(() => {
        expect(onChange).toHaveBeenLastCalledWith('foo', expect.anything())
      })
    })

    it('respects autocomplete preventSelection', async () => {
      const onChange = vi.fn()

      render(
        <Field.Selection
          variant="autocomplete"
          autoSelectSingleOption
          data={[{ value: 'foo', title: 'Foo' }]}
          autocompleteProps={{ preventSelection: true }}
          onChange={onChange}
        />
      )

      await act(async () => Promise.resolve())

      expect(onChange).not.toHaveBeenCalled()
    })

    it.each(['value', 'defaultValue'])(
      'does not overwrite an existing %s',
      async (property) => {
        const onChange = vi.fn()

        render(
          <Field.Selection
            {...{ [property]: 'bar' }}
            autoSelectSingleOption
            data={[{ value: 'foo', title: 'Foo' }]}
            onChange={onChange}
          />
        )

        await act(async () => Promise.resolve())

        expect(onChange).not.toHaveBeenCalled()
      }
    )

    it('does not overwrite saved form data', async () => {
      const onChange = vi.fn()

      render(
        <Form.Handler defaultData={{ selection: 'bar' }}>
          <Field.Selection
            path="/selection"
            autoSelectSingleOption
            data={[{ value: 'foo', title: 'Foo' }]}
            onChange={onChange}
          />
        </Form.Handler>
      )

      await act(async () => Promise.resolve())

      expect(onChange).not.toHaveBeenCalled()
    })

    it('selects when dynamically supplied options become a single option', async () => {
      const onChange = vi.fn()
      const { rerender } = render(
        <Field.Selection
          autoSelectSingleOption
          data={[]}
          onChange={onChange}
        />
      )

      await act(async () => Promise.resolve())

      expect(onChange).not.toHaveBeenCalled()

      rerender(
        <Field.Selection
          autoSelectSingleOption
          data={[
            { value: 'foo', title: 'Foo' },
            { value: 'bar', title: 'Bar' },
          ]}
          onChange={onChange}
        />
      )

      await act(async () => Promise.resolve())

      expect(onChange).not.toHaveBeenCalled()

      rerender(
        <Field.Selection
          autoSelectSingleOption
          data={[{ value: 'foo', title: 'Foo' }]}
          onChange={onChange}
        />
      )

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(1)
        expect(onChange).toHaveBeenLastCalledWith('foo', expect.anything())
      })
    })

    it('cancels selection when the option list changes before it runs', async () => {
      const onChange = vi.fn()
      const { rerender } = render(
        <Field.Selection
          autoSelectSingleOption
          data={[{ value: 'foo', title: 'Foo' }]}
          onChange={onChange}
        />
      )

      rerender(
        <Field.Selection
          autoSelectSingleOption
          data={[
            { value: 'foo', title: 'Foo' },
            { value: 'bar', title: 'Bar' },
          ]}
          onChange={onChange}
        />
      )

      await act(async () => Promise.resolve())

      expect(onChange).not.toHaveBeenCalled()
    })

    it('keeps the selection when more options become available', async () => {
      const onChange = vi.fn()
      const { rerender } = render(
        <Field.Selection
          autoSelectSingleOption
          data={[{ value: 'foo', title: 'Foo' }]}
          onChange={onChange}
        />
      )

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(1)
      })

      rerender(
        <Field.Selection
          autoSelectSingleOption
          data={[
            { value: 'foo', title: 'Foo' },
            { value: 'bar', title: 'Bar' },
          ]}
          onChange={onChange}
        />
      )

      await act(async () => Promise.resolve())

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(
        document.querySelector('.dnb-dropdown__text__inner')
      ).toHaveTextContent('Foo')
    })

    it('supports render prop children without counting source data twice', async () => {
      const onChange = vi.fn()

      render(
        <Field.Selection
          autoSelectSingleOption
          data={[{ value: 'foo', title: 'Foo' }]}
          onChange={onChange}
        >
          {({ options }) =>
            options.map((option) => (
              <Field.Option key={option.value} {...option} />
            ))
          }
        </Field.Selection>
      )

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(1)
        expect(onChange).toHaveBeenLastCalledWith('foo', expect.anything())
      })
    })

    it('supports nested radio options', async () => {
      const onChange = vi.fn()

      render(
        <Field.Selection
          variant="radio"
          autoSelectSingleOption
          onChange={onChange}
        >
          <div>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar" disabled>
              Bar
            </Field.Option>
          </div>
        </Field.Selection>
      )

      await waitFor(() => {
        expect(onChange).toHaveBeenLastCalledWith('foo', expect.anything())
      })
    })

    it('only notifies once under StrictMode', async () => {
      const onChange = vi.fn()

      render(
        <StrictMode>
          <Field.Selection
            autoSelectSingleOption
            data={[{ value: 'foo', title: 'Foo' }]}
            onChange={onChange}
          />
        </StrictMode>
      )

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(1)
        expect(
          document.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('Foo')
      })
    })

    it('updates form data for dynamic dataPath options and after clearing the value', async () => {
      const onChange = vi.fn()
      const Controls = () => {
        const { data, update } = Form.useData<{
          options: FieldSelectionProps['data']
          selection?: FieldSelectionProps['value']
        }>()

        return (
          <>
            <button
              type="button"
              id="load-options"
              onClick={() => {
                update('/options', [{ value: 'foo', title: 'Foo' }])
              }}
            >
              Load options
            </button>
            <button
              type="button"
              id="clear-selection"
              onClick={() => {
                update('/selection', undefined)
              }}
            >
              Clear selection
            </button>
            <output>{data.selection}</output>
          </>
        )
      }

      render(
        <Form.Handler defaultData={{ options: [] }}>
          <Field.Selection
            path="/selection"
            dataPath="/options"
            autoSelectSingleOption
            onChange={onChange}
          />
          <Controls />
        </Form.Handler>
      )

      expect(onChange).not.toHaveBeenCalled()

      await userEvent.click(document.querySelector('#load-options'))

      await waitFor(() => {
        expect(document.querySelector('output')).toHaveTextContent('foo')
        expect(onChange).toHaveBeenCalledTimes(1)
      })

      await userEvent.click(document.querySelector('#clear-selection'))

      await waitFor(() => {
        expect(document.querySelector('output')).toHaveTextContent('foo')
        expect(onChange).toHaveBeenCalledTimes(2)
      })
    })

    it('validates and submits the selected value', async () => {
      const onSubmit = vi.fn()

      render(
        <Form.Handler onSubmit={onSubmit}>
          <Field.Selection
            path="/selection"
            autoSelectSingleOption
            required
            data={[{ value: 'foo', title: 'Foo' }]}
          />
          <button type="submit">Submit</button>
        </Form.Handler>
      )

      await waitFor(() => {
        expect(
          document.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('Foo')
      })

      await userEvent.click(
        document.querySelector('button[type="submit"]')
      )

      expect(onSubmit).toHaveBeenLastCalledWith(
        { selection: 'foo' },
        expect.anything()
      )
    })

    it('does not select during server rendering and selects after hydration', async () => {
      const onChange = vi.fn()
      const element = (
        <Field.Selection
          autoSelectSingleOption
          data={[{ value: 'foo', title: 'Foo' }]}
          onChange={onChange}
        />
      )
      const container = document.createElement('div')
      container.innerHTML = renderToString(element)
      document.body.appendChild(container)

      expect(onChange).not.toHaveBeenCalled()
      expect(
        container.querySelector('.dnb-dropdown__text__inner')
      ).not.toHaveTextContent('Foo')

      render(element, { container, hydrate: true })

      await waitFor(() => {
        expect(onChange).toHaveBeenCalledTimes(1)
        expect(
          container.querySelector('.dnb-dropdown__text__inner')
        ).toHaveTextContent('Foo')
      })
    })
  })

  it('forwards the virtualized list driver to dropdown and autocomplete variants', async () => {
    const listDriver = createDrawerListVirtualization({ overscan: 1 })
    const data = Array.from({ length: 100 }, (_, index) => ({
      value: String(index),
      title: `Item ${index}`,
    }))
    const { rerender } = render(
      <Field.Selection
        variant="dropdown"
        data={data}
        listDriver={listDriver}
        dropdownProps={{ noAnimation: true }}
      />
    )

    await userEvent.click(screen.getByRole('combobox'))
    expect(screen.getAllByRole('option').length).toBeLessThan(data.length)

    rerender(
      <Field.Selection
        variant="autocomplete"
        data={data}
        listDriver={listDriver}
        autocompleteProps={{
          open: true,
          noAnimation: true,
          skipPortal: true,
        }}
      />
    )

    expect(screen.getAllByRole('option').length).toBeLessThan(data.length)
  })

  it('renders selected option', () => {
    render(
      <Field.Selection value="bar">
        <Field.Option value="foo">Foo</Field.Option>
        <Field.Option value="bar">Bar</Field.Option>
      </Field.Selection>
    )
    expect(screen.queryAllByRole('combobox').length).toEqual(1)
    expect(screen.getByText('Bar')).toBeInTheDocument()
    expect(screen.queryAllByRole('option').length).toEqual(0)
    expect(screen.queryByText('Foo')).not.toBeInTheDocument()
  })

  it('renders selected option with a text property', () => {
    render(
      <Field.Selection value="bar">
        <Field.Option value="foo" title="Foo!" text="Text" />
        <Field.Option value="bar" title="Bar!" text="Text" />
      </Field.Selection>
    )
    expect(
      document.querySelector('.dnb-dropdown__text__inner')
    ).toHaveTextContent('Bar! Text')
  })

  it.each(['radio', 'button', 'radio-button'] as const)(
    'names the %s group, not each option, with aria-label',
    (variant) => {
      const { rerender } = render(
        <Field.Selection variant={variant} aria-label="Account type">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const radiogroup = document.querySelector('[role="radiogroup"]')
      const options = radiogroup.querySelectorAll('input')
      expect(radiogroup).toHaveAccessibleName('Account type')
      expect(options[0]).toHaveAccessibleName('Foo')
      expect(options[1]).toHaveAccessibleName('Bar')

      rerender(
        <>
          <span id="external">External</span>
          <Field.Selection variant={variant} aria-labelledby="external">
            <Field.Option value="foo">Foo</Field.Option>
          </Field.Selection>
        </>
      )

      expect(
        document.querySelector('[role="radiogroup"]')
      ).toHaveAccessibleName('External')
      expect(document.querySelector('input')).toHaveAccessibleName('Foo')
    }
  )

  it('adds aria-labelledby to the visible label in the group name', () => {
    render(
      <>
        <span id="hint">Hint</span>
        <Field.Selection
          variant="radio"
          label="Account type"
          aria-labelledby="hint"
        >
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      </>
    )

    expect(document.querySelector('fieldset')).toHaveAccessibleName(
      'Account type Hint'
    )
  })

  describe('transformSelection', () => {
    it('renders selected option with the "transformSelection" return', () => {
      render(
        <Field.Selection
          value="bar"
          transformSelection={(item) => item.title}
        >
          <Field.Option value="foo" title="Foo!" text="Text" />
          <Field.Option value="bar" title="Bar!" text="Text" />
        </Field.Selection>
      )
      expect(
        document.querySelector('.dnb-dropdown__text__inner').textContent
      ).toBe('Bar!')
    })

    it('renders selected option with the "transformSelection" return using "children"', () => {
      render(
        <Field.Selection
          value="bar"
          transformSelection={(item) => item.children}
        >
          <Field.Option value="foo" text="Text">
            Foo!
          </Field.Option>
          <Field.Option value="bar" text="Text">
            Bar!
          </Field.Option>
        </Field.Selection>
      )
      expect(
        document.querySelector('.dnb-dropdown__text__inner').textContent
      ).toBe('Bar!')
    })

    it('renders selected data context with the "transformSelection" return', () => {
      render(
        <Form.Handler
          defaultData={{
            mySelection: 'bar',
            myList: [
              {
                value: 'foo',
                title: 'Foo!',
                text: 'Text',
              },
              {
                value: 'bar',
                title: 'Bar!',
                text: 'Text',
              },
            ],
          }}
        >
          <Field.Selection
            path="/mySelection"
            dataPath="/myList"
            transformSelection={(item) => item.title}
          >
            <Field.Option value="foo" title="Foo" text="Text" />
            <Field.Option value="bar" title="Bar" text="Text" />
          </Field.Selection>
        </Form.Handler>
      )
      expect(
        document.querySelector('.dnb-dropdown__text__inner').textContent
      ).toBe('Bar!')
    })
  })

  it('renders selected option with number values', () => {
    render(
      <Field.Selection value="20">
        <Field.Option value="10" title="Ten" />
        <Field.Option value="20" title="Twenty" />
        <Field.Option value="30" title="Thirty" />
      </Field.Selection>
    )
    expect(screen.getByText('Twenty')).toBeInTheDocument()
    expect(screen.queryByText('Ten')).not.toBeInTheDocument()
    expect(screen.queryByText('Thirty')).not.toBeInTheDocument()
  })

  it('should change option based on external value change', async () => {
    const { rerender } = render(
      <Field.Selection value="bar">
        <Field.Option value="foo">Foo</Field.Option>
        <Field.Option value="bar">Bar</Field.Option>
      </Field.Selection>
    )

    const btn1 = screen.getByRole('combobox')
    expect(within(btn1).getByText('Bar')).toBeInTheDocument()
    expect(within(btn1).queryByText('Foo')).not.toBeInTheDocument()

    // This should re-render the mounted Selection-component with a new value-prop
    rerender(
      <Field.Selection value="foo">
        <Field.Option value="foo">Foo</Field.Option>
        <Field.Option value="bar">Bar</Field.Option>
      </Field.Selection>
    )

    // The selected button should now show the other option based on the value-prop change
    const btn2 = screen.getByRole('combobox')
    expect(within(btn2).getByText('Foo')).toBeInTheDocument()
    expect(within(btn2).queryByText('Bar')).not.toBeInTheDocument()
  })

  it('renders given options', async () => {
    render(
      <Field.Selection value="bar">
        <Field.Option value="one">One</Field.Option>
        <Field.Option value="two">Two</Field.Option>
        <Field.Option value="three">Three o'clock</Field.Option>
        <Field.Option value="four">Four o'clock rock</Field.Option>
      </Field.Selection>
    )

    const selectionButton = screen.getByRole('combobox')
    await userEvent.click(selectionButton)

    expect(screen.getAllByRole('option').length).toEqual(4)
    expect(screen.getByText('One')).toBeInTheDocument()
    expect(screen.getByText('Two')).toBeInTheDocument()
    expect(screen.getByText("Three o'clock")).toBeInTheDocument()
    expect(screen.getByText("Four o'clock rock")).toBeInTheDocument()
  })

  it('renders placeholder', () => {
    render(
      <Field.Selection placeholder="Select something">
        <Field.Option value="foo">Foo</Field.Option>
        <Field.Option value="bar">Bar</Field.Option>
      </Field.Selection>
    )
    // getByText instead of getByPlaceholderText since eufemia adds placeholder as tag, not placeholder-attribute
    expect(screen.getByText('Select something')).toBeInTheDocument()
  })

  it('supports render prop children with options from dataPath in dropdown', async () => {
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
        <Field.Selection dataPath="/myList">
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
        </Field.Selection>
      </Form.Handler>
    )

    await userEvent.click(screen.getByRole('combobox'))

    await waitFor(() => {
      const options = Array.from(
        document.querySelectorAll('[role="option"]')
      )

      expect(options).toHaveLength(2)
      expect(options[0]).toHaveTextContent('Foo! 100')
      expect(options[1]).toHaveTextContent('Bar! 200')
    })

    expect(receivedOptions).toEqual([
      { value: 'foo', title: 'Foo!', amount: 100 },
      { value: 'bar', title: 'Bar!', amount: 200 },
    ])
  })
})

describe('variants', () => {
  describe('radio', () => {
    it('should support size', () => {
      render(
        <Field.Selection value="bar" size="large" variant="radio">
          <Field.Option value="bar" title="Bar!" text="Text" />
        </Field.Selection>
      )

      const fieldRadioElement: HTMLInputElement = document.querySelector(
        '.dnb-forms-field-selection__variant--radio'
      )
      expect(fieldRadioElement.classList).toContain(
        'dnb-forms-field-block--label-height-large'
      )

      const radioElement: HTMLInputElement =
        document.querySelector('.dnb-radio')
      expect(radioElement.classList).toContain('dnb-radio--large')
    })

    it('should reset value when undefined was given', async () => {
      const { rerender } = render(
        <Form.Handler>
          <Field.Selection path="/selection" variant="radio">
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        </Form.Handler>
      )

      const radioButtons = screen.queryAllByRole('radio')
      expect(radioButtons[0]).not.toBeChecked()
      expect(radioButtons[1]).not.toBeChecked()

      await userEvent.click(radioButtons[0])

      expect(radioButtons[0]).toBeChecked()
      expect(radioButtons[1]).not.toBeChecked()

      await userEvent.click(radioButtons[1])

      expect(radioButtons[0]).not.toBeChecked()
      expect(radioButtons[1]).toBeChecked()

      rerender(
        <Form.Handler
          data={{
            selection: undefined,
          }}
        >
          <Field.Selection path="/selection" variant="radio">
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        </Form.Handler>
      )

      expect(radioButtons[0]).not.toBeChecked()
      expect(radioButtons[1]).not.toBeChecked()
    })

    it('renders selected option', () => {
      render(
        <Field.Selection variant="radio" value="bar">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )
      const radioButtons = screen.queryAllByRole('radio')
      expect(radioButtons.length).toEqual(2)
      expect(radioButtons[0]).not.toBeChecked()
      expect(radioButtons[1]).toBeChecked()
    })

    it('precede option title over children', async () => {
      render(
        <Field.Selection variant="radio">
          <Field.Option value="foo" title="title a">
            child a
          </Field.Option>
          <Field.Option value="bar" title="title b">
            child b
          </Field.Option>
        </Field.Selection>
      )

      const options = document.querySelectorAll('.dnb-radio')

      expect(options[0].textContent).toBe('title a')
      expect(options[1].textContent).toBe('title b')
    })

    it('supports render prop children with current value', async () => {
      function Component() {
        const [value, setValue] = useState('foo')

        return (
          <Field.Selection
            variant="radio"
            value={value}
            onChange={(nextValue) => {
              setValue(String(nextValue ?? ''))
            }}
          >
            {({ value }) => {
              return (
                <>
                  <Field.Option
                    value="foo"
                    title={value === 'foo' ? 'Foo selected' : 'Foo'}
                  />
                  <Field.Option
                    value="bar"
                    title={value === 'bar' ? 'Bar selected' : 'Bar'}
                  />
                </>
              )
            }}
          </Field.Selection>
        )
      }

      render(<Component />)

      let options = document.querySelectorAll('.dnb-radio')
      expect(options[0].textContent).toBe('Foo selected')
      expect(options[1].textContent).toBe('Bar')

      await userEvent.click(document.querySelectorAll('input')[1])

      options = document.querySelectorAll('.dnb-radio')
      expect(options[0].textContent).toBe('Foo')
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
          <Field.Selection variant="radio" dataPath="/myList">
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
          </Field.Selection>
        </Form.Handler>
      )

      const options = Array.from(document.querySelectorAll('.dnb-radio'))

      expect(options).toHaveLength(2)
      expect(options[0]).toHaveTextContent('Foo! 100')
      expect(options[1]).toHaveTextContent('Bar! 200')

      expect(receivedOptions).toEqual([
        { value: 'foo', title: 'Foo!', amount: 100 },
        { value: 'bar', title: 'Bar!', amount: 200 },
      ])
    })

    it('renders help', () => {
      render(
        <Field.Selection variant="radio">
          <Field.Option
            value="foo"
            help={{ title: 'Help title', content: 'Help content' }}
          >
            Foo
          </Field.Option>
          <Field.Option
            value="bar"
            help={{ title: 'Help title', content: 'Help content' }}
          >
            Bar
          </Field.Option>
        </Field.Selection>
      )
      expect(document.querySelectorAll('.dnb-help-button')).toHaveLength(2)
      const [first, second] = Array.from(
        document.querySelectorAll('input')
      )
      expect(first).toHaveAttribute(
        'aria-describedby',
        expect.stringContaining('-suffix')
      )
      expect(second).toHaveAttribute(
        'aria-describedby',
        expect.stringContaining('-suffix')
      )
    })

    it('keeps the option help button enabled when Form.Handler is disabled', () => {
      render(
        <Form.Handler disabled>
          <Field.Selection variant="radio">
            <Field.Option
              value="foo"
              help={{ title: 'Help title', content: 'Help content' }}
            >
              Foo
            </Field.Option>
          </Field.Selection>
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
        <Field.Selection variant="radio">
          <Field.Option
            value="foo"
            help={{
              title: <CustomTitle />,
              content: 'Help content',
            }}
          >
            Foo
          </Field.Option>
        </Field.Selection>
      )

      const button = document.querySelector('.dnb-help-button')
      expect(button).toHaveAttribute('aria-label', 'Hjelpetekst')

      fireEvent.click(document.querySelector('button.dnb-modal__trigger'))

      const dialogContent = document.querySelector('.dnb-modal__content')
      expect(dialogContent).toHaveTextContent('Help content')
    })

    it('renders help with convertible JSX title', () => {
      render(
        <Field.Selection variant="radio">
          <Field.Option
            value="foo"
            help={{
              title: <>Translatable title</>,
              content: 'Help content',
            }}
          >
            Foo
          </Field.Option>
        </Field.Selection>
      )

      const button = document.querySelector('.dnb-help-button')
      expect(button).toHaveAttribute('aria-label', 'Translatable title')

      fireEvent.click(document.querySelector('button.dnb-modal__trigger'))

      const dialogContent = document.querySelector('.dnb-modal__content')
      expect(dialogContent).toHaveTextContent('Help content')
    })

    it('should disable options', () => {
      render(
        <Field.Selection variant="radio" disabled>
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )
      const radioButtons = screen.queryAllByRole('radio')
      expect(radioButtons[0]).toBeDisabled()
      expect(radioButtons[1]).toBeDisabled()
    })

    it('should render options in nested elements', () => {
      render(
        <Field.Selection variant="radio">
          <div>
            <Field.Option value="option1">Option 1</Field.Option>
            <div>
              <Field.Option value="option2">Option 2</Field.Option>
            </div>
          </div>
        </Field.Selection>
      )

      const [option1, option2] = Array.from(
        document.querySelectorAll('input')
      )

      expect(option1).toBeInTheDocument()
      expect(option2).toBeInTheDocument()
    })

    it('should render nested fields', () => {
      render(
        <Field.Selection variant="radio">
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.String />
          <Form.Visibility visible>
            <Field.Option value="option2">Option 2</Field.Option>
          </Form.Visibility>
        </Field.Selection>
      )

      const [option1, option2, option3] = Array.from(
        document.querySelectorAll('input')
      )

      expect(option1).toHaveAttribute('type', 'radio')
      expect(option2).toHaveAttribute('type', 'text')
      expect(option3).toHaveAttribute('type', 'radio')
    })

    it('renders update selected option based on external value change', () => {
      const { rerender } = render(
        <Field.Selection variant="radio" value="bar">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )
      rerender(
        <Field.Selection variant="radio" value="foo">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const radioButtons = screen.queryAllByRole('radio')
      expect(radioButtons.length).toEqual(2)
      expect(radioButtons[0]).toBeChecked()
      expect(radioButtons[1]).not.toBeChecked()
    })

    it('should support selected value from "path"', async () => {
      const onChange = vi.fn()

      render(
        <Form.Handler
          defaultData={{
            mySelection: 'foo',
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
          <Field.Selection
            variant="radio"
            path="/mySelection"
            dataPath="/myList"
            onChange={onChange}
          />
        </Form.Handler>
      )

      const options = Array.from(document.querySelectorAll('.dnb-radio'))
      expect(options).toHaveLength(2)

      const [option1, option2] = options

      expect(option1).toHaveTextContent('Foo!')
      expect(option2).toHaveTextContent('Bar!')

      expect(option1.querySelector('input')).toBeChecked()
      expect(option2.querySelector('input')).not.toBeChecked()

      await userEvent.click(option2.querySelector('input'))

      expect(option1.querySelector('input')).not.toBeChecked()
      expect(option2.querySelector('input')).toBeChecked()

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenLastCalledWith('bar', expect.anything())
    })

    it('should support "dataPath"', () => {
      render(
        <Form.Handler
          data={{
            myList: [
              { value: 'foo', title: 'Foo!', text: 'Text' },
              { value: 'bar', title: 'Bar!', text: 'Text' },
            ],
            mySelection: 'bar',
          }}
        >
          <Field.Selection
            variant="radio"
            path="/mySelection"
            dataPath="/myList"
          >
            <Field.Option value="baz">Baz!</Field.Option>
          </Field.Selection>
        </Form.Handler>
      )

      const options = Array.from(document.querySelectorAll('.dnb-radio'))
      expect(options).toHaveLength(3)

      const [option1, option2, option3] = options

      expect(option1).toHaveTextContent('Foo!')
      expect(option2).toHaveTextContent('Bar!')
      expect(option3).toHaveTextContent('Baz!')

      expect(option1.querySelector('input')).toHaveAttribute(
        'aria-checked',
        'false'
      )
      expect(option2.querySelector('input')).toHaveAttribute(
        'aria-checked',
        'true'
      )
      expect(option3.querySelector('input')).toHaveAttribute(
        'aria-checked',
        'false'
      )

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
      const ChangeOptions = () => {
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
            mySelection: 'foo',
          }}
        >
          <Field.Selection
            variant="radio"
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

    it('should support "dataPath" with title and text property', async () => {
      render(
        <Form.Handler
          data={{
            myList: [
              { value: 'foo', title: 'Foo!', text: 'Text' },
              { value: 'bar', title: 'Bar!', text: 'Text' },
            ],
            mySelection: 'bar',
          }}
        >
          <Field.Selection
            variant="dropdown"
            path="/mySelection"
            dataPath="/myList"
          >
            <Field.Option value="baz">Baz!</Field.Option>
          </Field.Selection>
        </Form.Handler>
      )

      expect(
        document.querySelector('.dnb-dropdown__text__inner')
      ).toHaveTextContent('Bar! Text')

      await userEvent.click(
        document.querySelector('.dnb-dropdown__trigger')
      )

      await waitFor(() => {
        const options = document.querySelectorAll('[role="option"]')
        expect(options[0]).toHaveTextContent('Foo!')
        expect(options[1]).toHaveTextContent('Bar!')
      })
    })

    it('should support keyboard navigation to select an option', async () => {
      render(
        <Field.Selection variant="radio" value="bar">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
          <Field.Option value="baz">Baz</Field.Option>
        </Field.Selection>
      )

      const radioButtons = screen.queryAllByRole('radio')

      expect(radioButtons.length).toEqual(3)
      expect(radioButtons[0]).not.toBeChecked()
      expect(radioButtons[1]).toBeChecked()
      expect(radioButtons[2]).not.toBeChecked()

      await userEvent.tab()
      await userEvent.keyboard('{ArrowDown}')
      expect(radioButtons[0]).not.toBeChecked()
      expect(radioButtons[1]).not.toBeChecked()
      expect(radioButtons[2]).toBeChecked()

      await userEvent.keyboard('{ArrowDown}')
      expect(radioButtons[0]).toBeChecked()
      expect(radioButtons[1]).not.toBeChecked()
      expect(radioButtons[2]).not.toBeChecked()

      await userEvent.keyboard('{ArrowDown}')
      expect(radioButtons[0]).not.toBeChecked()
      expect(radioButtons[1]).toBeChecked()
      expect(radioButtons[2]).not.toBeChecked()

      await userEvent.keyboard('{ArrowUp}')
      expect(radioButtons[0]).toBeChecked()
      expect(radioButtons[1]).not.toBeChecked()
      expect(radioButtons[2]).not.toBeChecked()

      await userEvent.keyboard('{ArrowUp}')
      expect(radioButtons[0]).not.toBeChecked()
      expect(radioButtons[1]).not.toBeChecked()
      expect(radioButtons[2]).toBeChecked()

      await userEvent.keyboard('{ArrowUp}')
      expect(radioButtons[0]).not.toBeChecked()
      expect(radioButtons[1]).toBeChecked()
      expect(radioButtons[2]).not.toBeChecked()
    })

    it('should support selecting first option by enter key, using keyboard navigation', async () => {
      render(
        <Field.Selection variant="radio">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
          <Field.Option value="baz">Baz</Field.Option>
        </Field.Selection>
      )

      const radioButtons = screen.queryAllByRole('radio')

      expect(radioButtons.length).toEqual(3)
      expect(radioButtons[0]).not.toBeChecked()
      expect(radioButtons[1]).not.toBeChecked()
      expect(radioButtons[2]).not.toBeChecked()

      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      expect(radioButtons[0]).toBeChecked()
      expect(radioButtons[1]).not.toBeChecked()
      expect(radioButtons[2]).not.toBeChecked()
    })

    it('should support selecting first option by space key, using keyboard navigation', async () => {
      render(
        <Field.Selection variant="radio">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
          <Field.Option value="baz">Baz</Field.Option>
        </Field.Selection>
      )

      const radioButtons = screen.queryAllByRole('radio')

      expect(radioButtons.length).toEqual(3)
      expect(radioButtons[0]).not.toBeChecked()
      expect(radioButtons[1]).not.toBeChecked()
      expect(radioButtons[2]).not.toBeChecked()

      await userEvent.tab()
      await userEvent.keyboard(' ')
      expect(radioButtons[0]).toBeChecked()
      expect(radioButtons[1]).not.toBeChecked()
      expect(radioButtons[2]).not.toBeChecked()
    })

    it('should store "displayValue" in data context', async () => {
      let dataContext = null

      render(
        <Form.Handler
          defaultData={{
            mySelection: 'foo',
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
          <Field.Selection
            variant="radio"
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
          value: 'Foo!',
        },
      })

      await userEvent.tab()
      await userEvent.keyboard('{ArrowDown}')

      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/mySelection': {
          type: 'field',
          value: 'Bar!',
        },
      })
    })

    it('should support inline styling using Field.Option', () => {
      render(
        <Field.Selection variant="radio">
          <Field.Option value="foo" style={{ color: 'red' }}>
            Foo
          </Field.Option>
        </Field.Selection>
      )

      const option = document.querySelector('[role="radio"]')
      expect(option.getAttribute('style')).toBe('color: red;')
    })

    it('should support inline styling using data', () => {
      render(
        <Field.Selection
          variant="radio"
          data={[
            {
              title: 'Foo',
              value: 'foo',
              style: { color: 'red' },
            },
          ]}
        />
      )

      const option = document.querySelector('[role="radio"]')
      expect(option.getAttribute('style')).toBe('color: red;')
    })

    describe('ARIA', () => {
      it('should validate with ARIA rules', async () => {
        const result = render(
          <Field.Selection
            label="Label"
            variant="radio"
            required
            validateInitially
          >
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        expect(await axeComponent(result)).toHaveNoViolations()
      })

      it('should have aria-required', () => {
        render(
          <Field.Selection variant="radio" value="bar" required>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        const [first, second] = Array.from(
          document.querySelectorAll('input')
        )
        expect(first).toHaveAttribute('aria-required', 'true')
        expect(second).toHaveAttribute('aria-required', 'true')
      })

      it('should have aria-invalid', () => {
        render(
          <Field.Selection variant="radio" required validateInitially>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        const [first, second] = Array.from(
          document.querySelectorAll('input')
        )
        expect(first).toHaveAttribute('aria-invalid', 'true')
        expect(second).toHaveAttribute('aria-invalid', 'true')
      })
    })

    it('should have aria-labelledby and role="radiogroup" on fieldset when label is given', () => {
      render(
        <Field.Selection variant="radio" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(fieldset).toHaveAttribute('role', 'radiogroup')
      expect(legend).toHaveAttribute('id')
    })

    it('should not have fieldset when only one option is given', () => {
      render(
        <Field.Selection variant="radio" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
        </Field.Selection>
      )

      const fieldset = document.querySelector('fieldset')
      expect(fieldset).not.toBeInTheDocument()

      const label = document.querySelector('label')
      expect(label).toBeInTheDocument()
      expect(label).toHaveAttribute('for')
    })

    it('should have correct aria-labelledby when fieldset is created by multiple options', () => {
      render(
        <Field.Selection variant="radio" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
          <Field.Option value="baz">Baz</Field.Option>
        </Field.Selection>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(fieldset).toHaveAttribute('role', 'radiogroup')
      expect(legend).toHaveAttribute('id')
    })

    it('should validate with ARIA rules when using fieldset', async () => {
      const Comp = render(
        <Field.Selection variant="radio" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )
      expect(await axeComponent(Comp)).toHaveNoViolations()
    })

    it('should validate with ARIA rules when not using fieldset', async () => {
      const Comp = render(
        <Field.Selection variant="radio" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
        </Field.Selection>
      )
      expect(await axeComponent(Comp)).toHaveNoViolations()
    })

    it('should use fieldset and legend when render prop children are used', () => {
      render(
        <Field.Selection
          variant="radio"
          label="Legend"
          data={[
            { value: 'foo', title: 'Foo' },
            { value: 'bar', title: 'Bar' },
          ]}
        >
          {({ value: selectedValue, options = [] }) => {
            return (
              <div>
                {options.map(({ value, title }) => (
                  <Field.Option key={value} value={value} title={title} />
                ))}
              </div>
            )
          }}
        </Field.Selection>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(fieldset).toBeInTheDocument()
      expect(fieldset).toHaveAttribute('role', 'radiogroup')
      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(legend).toHaveTextContent('Legend')
    })
  })

  describe('button', () => {
    it('should support size', () => {
      render(
        <Field.Selection value="bar" size="large" variant="button">
          <Field.Option value="bar" title="Bar!" text="Text" />
        </Field.Selection>
      )

      const fieldButtonElement: HTMLInputElement = document.querySelector(
        '.dnb-forms-field-selection__variant--button'
      )
      expect(fieldButtonElement.classList).toContain(
        'dnb-forms-field-block--label-height-large'
      )

      const buttonElement: HTMLInputElement =
        document.querySelector('.dnb-chip input')
      expect(buttonElement.closest('.dnb-chip')).toHaveClass(
        'dnb-chip--size-large'
      )
    })

    it('has no selected value by default', () => {
      render(
        <Field.Selection variant="button">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const buttons = document.querySelectorAll('.dnb-chip input')
      expect(buttons.length).toEqual(2)
      expect(buttons[0].getAttribute('aria-checked')).toBe('false')
      expect(buttons[1].getAttribute('aria-checked')).toBe('false')
    })

    it('has radio roles', () => {
      render(
        <Field.Selection variant="button" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      expect(
        document.querySelectorAll('[role="radiogroup"]')
      ).toHaveLength(1)
      expect(document.querySelector('fieldset')).toHaveAccessibleName(
        'Legend'
      )
      expect(document.querySelector('fieldset')).toHaveAttribute(
        'role',
        'radiogroup'
      )

      expect(
        document.querySelector('.dnb-chip input').getAttribute('type')
      ).toBe('radio')
    })

    it('renders help', () => {
      render(
        <Field.Selection variant="button">
          <Field.Option
            value="foo"
            help={{ title: 'Help title', content: 'Help content' }}
          >
            Foo
          </Field.Option>
          <Field.Option
            value="bar"
            help={{ title: 'Help title', content: 'Help content' }}
          >
            Bar
          </Field.Option>
        </Field.Selection>
      )
      expect(document.querySelectorAll('.dnb-help-button')).toHaveLength(2)
      const [first, second] = Array.from(
        document.querySelectorAll('.dnb-chip')
      )
      expect(first.querySelector('.dnb-chip input')).toHaveAttribute(
        'aria-describedby',
        expect.stringContaining('-suffix')
      )
      expect(second.querySelector('.dnb-chip input')).toHaveAttribute(
        'aria-describedby',
        expect.stringContaining('-suffix')
      )
    })

    it('should disable options', () => {
      render(
        <Field.Selection variant="button" disabled>
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )
      const buttons = document.querySelectorAll('.dnb-chip input')
      expect(buttons[0]).toBeDisabled()
      expect(buttons[1]).toBeDisabled()
    })

    it('renders selected option', () => {
      render(
        <Field.Selection variant="button" value="bar">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const buttons = document.querySelectorAll('.dnb-chip input')
      expect(buttons.length).toEqual(2)
      expect(buttons[0].getAttribute('aria-checked')).toBe('false')
      expect(buttons[1].getAttribute('aria-checked')).toBe('true')
    })

    it('should render options in nested elements', () => {
      render(
        <Field.Selection variant="button">
          <div>
            <Field.Option value="option1">Option 1</Field.Option>
            <div>
              <Field.Option value="option2">Option 2</Field.Option>
            </div>
          </div>
        </Field.Selection>
      )

      const [option1, option2] = Array.from(
        document.querySelectorAll('.dnb-chip input')
      )

      expect(option1).toBeInTheDocument()
      expect(option2).toBeInTheDocument()
    })

    it('should render nested fields', () => {
      render(
        <Field.Selection variant="button">
          <Field.Option value="option1">Option 1</Field.Option>
          <Field.String />
          <Form.Visibility visible>
            <Field.Option value="option2">Option 2</Field.Option>
          </Form.Visibility>
        </Field.Selection>
      )

      const [option1, option2, option3] = Array.from(
        document.querySelectorAll('button, input')
      )

      expect(option1).toHaveAttribute('type', 'radio')
      expect(option2).toHaveAttribute('type', 'text')
      expect(option3).toHaveAttribute('type', 'radio')
    })

    it('renders fieldset/legend if more than two options are given', () => {
      const { rerender } = render(
        <Field.Selection variant="button" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      expect(document.querySelectorAll('fieldset')).toHaveLength(1)
      expect(document.querySelectorAll('legend')).toHaveLength(1)
      expect(document.querySelectorAll('.dnb-chip label')).toHaveLength(2)

      rerender(
        <Field.Selection variant="button" label="Label">
          <Field.Option value="foo">Foo</Field.Option>
        </Field.Selection>
      )

      expect(document.querySelectorAll('fieldset')).toHaveLength(0)
      expect(document.querySelectorAll('legend')).toHaveLength(0)
      expect(document.querySelectorAll('label')).toHaveLength(2)
      expect(document.querySelector('label')).toHaveAttribute('for')
      expect(document.querySelector('label').getAttribute('for')).toBe(
        document.querySelector('.dnb-chip input').getAttribute('id')
      )
    })

    it('renders update selected option based on external value change', () => {
      const { rerender } = render(
        <Field.Selection variant="button" value="bar">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      rerender(
        <Field.Selection variant="button" value="foo">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const buttons = document.querySelectorAll('.dnb-chip input')
      expect(buttons.length).toEqual(2)
      expect(buttons[0].getAttribute('aria-checked')).toBe('true')
      expect(buttons[1].getAttribute('aria-checked')).toBe('false')
    })

    it('should support selected value from "path"', async () => {
      const onChange = vi.fn()

      render(
        <Form.Handler
          defaultData={{
            mySelection: 'foo',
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
          <Field.Selection
            variant="button"
            path="/mySelection"
            dataPath="/myList"
            onChange={onChange}
          />
        </Form.Handler>
      )

      const options = Array.from(
        document.querySelectorAll('.dnb-chip input')
      )
      expect(options).toHaveLength(2)

      const [option1, option2] = options

      expect(option1.closest('.dnb-chip')).toHaveTextContent('Foo!')
      expect(option2.closest('.dnb-chip')).toHaveTextContent('Bar!')

      expect(option1).toBeChecked()
      expect(option2).not.toBeChecked()

      await userEvent.click(option2)

      {
        const [option1, option2] = Array.from(
          document.querySelectorAll('.dnb-chip input')
        )
        expect(option1).not.toBeChecked()
        expect(option2).toBeChecked()
      }

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenLastCalledWith('bar', expect.anything())
    })

    it('should support "dataPath"', () => {
      render(
        <Form.Handler
          data={{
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
          <Field.Selection variant="button" dataPath="/myList">
            <Field.Option value="baz">Baz!</Field.Option>
          </Field.Selection>
        </Form.Handler>
      )

      const options = Array.from(
        document.querySelectorAll('.dnb-chip input')
      )
      expect(options).toHaveLength(3)

      const [option1, option2, option3] = options

      expect(option1.closest('.dnb-chip')).toHaveTextContent('Foo!')
      expect(option2.closest('.dnb-chip')).toHaveTextContent('Bar!')
      expect(option3.closest('.dnb-chip')).toHaveTextContent('Baz!')

      expect(option1).not.toBeChecked()
      expect(option2).not.toBeChecked()
      expect(option3).not.toBeChecked()
    })

    it('should store "displayValue" in data context', async () => {
      let dataContext = null

      render(
        <Form.Handler
          defaultData={{
            mySelection: 'foo',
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
          <Field.Selection
            variant="button"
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
          value: 'Foo!',
        },
      })

      await userEvent.click(
        document.querySelectorAll('.dnb-chip input')[1]
      )

      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/mySelection': {
          type: 'field',
          value: 'Bar!',
        },
      })
    })

    it('should support inline styling using Field.Option', () => {
      render(
        <Field.Selection variant="button">
          <Field.Option value="foo" style={{ color: 'red' }}>
            Foo
          </Field.Option>
        </Field.Selection>
      )

      const option = document.querySelector('.dnb-chip input')
      expect(option.getAttribute('style')).toBe('color: red;')
    })

    it('should support inline styling using data', () => {
      render(
        <Field.Selection
          variant="button"
          data={[
            {
              title: 'Foo',
              value: 'foo',
              style: { color: 'red' },
            },
          ]}
        />
      )

      const option = document.querySelector('.dnb-chip input')
      expect(option.getAttribute('style')).toBe('color: red;')
    })

    describe('ARIA', () => {
      it('should validate with ARIA rules', async () => {
        const result = render(
          <Field.Selection
            label="Label"
            variant="button"
            required
            validateInitially
          >
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        expect(await axeComponent(result)).toHaveNoViolations()
      })

      it('should have aria-required', () => {
        render(
          <Field.Selection variant="button" value="bar" required>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        const [first, second] = Array.from(
          document.querySelectorAll('.dnb-chip input')
        )
        expect(first).toHaveAttribute('aria-required', 'true')
        expect(second).toHaveAttribute('aria-required', 'true')
      })

      it('should have aria-invalid', () => {
        render(
          <Field.Selection variant="button" required validateInitially>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        const [first, second] = Array.from(
          document.querySelectorAll('.dnb-chip input')
        )
        expect(first).toHaveAttribute('aria-invalid', 'true')
        expect(second).toHaveAttribute('aria-invalid', 'true')
      })
    })

    it('should have aria-labelledby and role="radiogroup" on fieldset when label is given', () => {
      render(
        <Field.Selection variant="button" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(fieldset).toHaveAttribute('role', 'radiogroup')
      expect(legend).toHaveAttribute('id')
    })

    it('should not have fieldset when only one option is given', () => {
      render(
        <Field.Selection variant="button" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
        </Field.Selection>
      )

      const fieldset = document.querySelector('fieldset')
      expect(fieldset).not.toBeInTheDocument()

      const label = document.querySelector('label')
      expect(label).toBeInTheDocument()
      expect(label).toHaveAttribute('for')
    })

    it('should have correct aria-labelledby when fieldset is created by multiple options', () => {
      render(
        <Field.Selection variant="button" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
          <Field.Option value="baz">Baz</Field.Option>
        </Field.Selection>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(fieldset).toHaveAttribute('role', 'radiogroup')
      expect(legend).toHaveAttribute('id')
    })

    it('should validate with ARIA rules when using fieldset', async () => {
      const Comp = render(
        <Field.Selection variant="button" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )
      expect(await axeComponent(Comp)).toHaveNoViolations()
    })

    it('should validate with ARIA rules when not using fieldset', async () => {
      const Comp = render(
        <Field.Selection variant="button" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
        </Field.Selection>
      )
      expect(await axeComponent(Comp)).toHaveNoViolations()
    })
  })

  describe('radio-button', () => {
    it('should support size', () => {
      render(
        <Field.Selection value="bar" size="large" variant="radio-button">
          <Field.Option value="bar" title="Bar!" text="Text" />
        </Field.Selection>
      )

      const fieldElement: HTMLInputElement = document.querySelector(
        '.dnb-forms-field-selection__variant--radio-button'
      )
      expect(fieldElement.classList).toContain(
        'dnb-forms-field-block--label-height-large'
      )

      const buttonElement: HTMLInputElement =
        document.querySelector('.dnb-chip input')
      expect(buttonElement.closest('.dnb-chip')).toHaveClass(
        'dnb-chip--size-large'
      )
    })

    it('renders radio-styled chips', () => {
      render(
        <Field.Selection variant="radio-button">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      expect(
        document.querySelectorAll('.dnb-chip input[type="radio"]')
      ).toHaveLength(2)
      expect(document.querySelectorAll('.dnb-radio-group')).toHaveLength(0)
    })

    it('has radio roles', () => {
      render(
        <Field.Selection variant="radio-button" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      expect(document.querySelector('fieldset')).toHaveAttribute(
        'role',
        'radiogroup'
      )

      expect(
        document.querySelector('.dnb-chip input').getAttribute('type')
      ).toBe('radio')
    })

    it('has no selected value by default', () => {
      render(
        <Field.Selection variant="radio-button">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const buttons = document.querySelectorAll('.dnb-chip input')
      expect(buttons.length).toEqual(2)
      expect(buttons[0].getAttribute('aria-checked')).toBe('false')
      expect(buttons[1].getAttribute('aria-checked')).toBe('false')
    })

    it('renders selected option', () => {
      render(
        <Field.Selection variant="radio-button" value="bar">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const buttons = document.querySelectorAll('.dnb-chip input')
      expect(buttons[0].getAttribute('aria-checked')).toBe('false')
      expect(buttons[1].getAttribute('aria-checked')).toBe('true')
    })

    it('calls onChange when an option is selected', async () => {
      const onChange = vi.fn()

      render(
        <Field.Selection variant="radio-button" onChange={onChange}>
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const buttons = document.querySelectorAll('.dnb-chip input')
      await userEvent.click(buttons[1])

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenLastCalledWith('bar', expect.anything())
    })

    it('should disable options', () => {
      render(
        <Field.Selection variant="radio-button" disabled>
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )
      const buttons = document.querySelectorAll('.dnb-chip input')
      expect(buttons[0]).toBeDisabled()
      expect(buttons[1]).toBeDisabled()
    })

    it('renders help', () => {
      render(
        <Field.Selection variant="radio-button">
          <Field.Option
            value="foo"
            help={{ title: 'Help title', content: 'Help content' }}
          >
            Foo
          </Field.Option>
          <Field.Option
            value="bar"
            help={{ title: 'Help title', content: 'Help content' }}
          >
            Bar
          </Field.Option>
        </Field.Selection>
      )
      expect(document.querySelectorAll('.dnb-help-button')).toHaveLength(2)
    })

    it('renders error', () => {
      render(
        <Field.Selection
          variant="radio-button"
          error={new Error('This is what went wrong')}
        >
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const [first, second] = Array.from(
        document.querySelectorAll('.dnb-chip')
      )
      expect(first).toHaveClass('dnb-radio__status--error')
      expect(second).toHaveClass('dnb-radio__status--error')
    })

    it('supports data property', () => {
      render(
        <Field.Selection
          variant="radio-button"
          data={[
            { title: 'One', value: 'one' },
            { title: 'Two', value: 'two' },
          ]}
        />
      )

      const buttons = document.querySelectorAll('.dnb-chip input')
      expect(buttons).toHaveLength(2)
      expect(buttons[0].closest('.dnb-chip')).toHaveTextContent('One')
      expect(buttons[1].closest('.dnb-chip')).toHaveTextContent('Two')
    })

    describe('ARIA', () => {
      it('should validate with ARIA rules', async () => {
        const result = render(
          <Field.Selection
            label="Label"
            variant="radio-button"
            required
            validateInitially
          >
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        expect(await axeComponent(result)).toHaveNoViolations()
      })

      it('should have aria-required', () => {
        render(
          <Field.Selection variant="radio-button" value="bar" required>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        const [first, second] = Array.from(
          document.querySelectorAll('.dnb-chip input')
        )
        expect(first).toHaveAttribute('aria-required', 'true')
        expect(second).toHaveAttribute('aria-required', 'true')
      })

      it('should have aria-invalid', () => {
        render(
          <Field.Selection
            variant="radio-button"
            required
            validateInitially
          >
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        const [first, second] = Array.from(
          document.querySelectorAll('.dnb-chip input')
        )
        expect(first).toHaveAttribute('aria-invalid', 'true')
        expect(second).toHaveAttribute('aria-invalid', 'true')
      })
    })
  })

  describe('dropdown', () => {
    const openDropdown = async () => {
      await userEvent.click(
        document.querySelector('.dnb-dropdown__trigger')
      )
    }

    it('should support size', () => {
      render(
        <Field.Selection value="bar" size="large" variant="dropdown">
          <Field.Option value="foo" title="Foo!" text="Text" />
          <Field.Option value="bar" title="Bar!" text="Text" />
        </Field.Selection>
      )

      const fieldDropdownElement: HTMLInputElement =
        document.querySelector(
          '.dnb-forms-field-selection__variant--dropdown'
        )
      expect(fieldDropdownElement.classList).toContain(
        'dnb-forms-field-block--label-height-large'
      )

      const dropdownElement: HTMLInputElement =
        document.querySelector('.dnb-dropdown')
      expect(dropdownElement.classList).toContain('dnb-dropdown--large')
    })

    it('should label the list with the field label', async () => {
      render(
        <Field.Selection label="Label" variant="dropdown">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      await openDropdown()

      expect(
        document.querySelector('.dnb-drawer-list__options')
      ).toHaveAttribute(
        'aria-labelledby',
        document.querySelector('.dnb-forms-field-block__label').id
      )
    })

    it('has no selected value by default', async () => {
      render(
        <Field.Selection variant="dropdown">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      await openDropdown()

      await waitFor(() => {
        const options = document.querySelectorAll('[role="option"]')
        expect(options.length).toEqual(2)
        expect(options[0].getAttribute('aria-selected')).toBe('false')
        expect(options[1].getAttribute('aria-selected')).toBe('false')

        expect(options[0].getAttribute('aria-current')).toBe(null)
        expect(options[1].getAttribute('aria-current')).toBe(null)
      })
    })

    it('precede option title over children', async () => {
      render(
        <Field.Selection variant="dropdown">
          <Field.Option value="foo" title="title a">
            child a
          </Field.Option>
          <Field.Option value="bar" title="title b">
            child b
          </Field.Option>
        </Field.Selection>
      )

      await openDropdown()

      const options = document.querySelectorAll('[role="option"]')

      expect(options[0].textContent).toBe('title a')
      expect(options[1].textContent).toBe('title b')
    })

    it('renders help', () => {
      render(
        <Field.Selection
          variant="dropdown"
          help={{ title: 'Help title', content: 'Help content' }}
        >
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )
      expect(document.querySelectorAll('.dnb-help-button')).toHaveLength(1)
      expect(
        document.querySelector('.dnb-dropdown__trigger')
      ).toHaveAttribute('aria-describedby')
    })

    describe('dropdownProps', () => {
      it('should support tabIndex', () => {
        render(
          <Field.Selection
            value="bar"
            size="large"
            variant="dropdown"
            dropdownProps={{ tabIndex: 1 }}
          >
            <Field.Option value="foo" title="Foo!" text="Text" />
            <Field.Option value="bar" title="Bar!" text="Text" />
          </Field.Selection>
        )

        const input = document.querySelector('button')

        expect(input).toHaveAttribute('tabindex', '1')
      })
    })

    it('should disable dropdown', () => {
      render(
        <Field.Selection variant="dropdown" disabled>
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      expect(
        document.querySelector('.dnb-dropdown__trigger')
      ).toBeDisabled()
    })

    it('renders selected option', async () => {
      render(
        <Field.Selection variant="dropdown" value="bar">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      await openDropdown()

      const options = document.querySelectorAll('[role="option"]')
      expect(options.length).toEqual(2)
      expect(options[0].getAttribute('aria-selected')).toBe('false')
      expect(options[1].getAttribute('aria-selected')).toBe('true')

      expect(options[0].getAttribute('aria-current')).toBe(null)
      expect(options[1].getAttribute('aria-current')).toBe('true')
    })

    it('renders update selected option based on external value change', async () => {
      const { rerender } = render(
        <Field.Selection variant="dropdown" value="bar">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      rerender(
        <Field.Selection variant="dropdown" value="foo">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      await openDropdown()

      const options = document.querySelectorAll('[role="option"]')
      expect(options.length).toEqual(2)
      expect(options[0].getAttribute('aria-selected')).toBe('true')
      expect(options[1].getAttribute('aria-selected')).toBe('false')

      expect(options[0].getAttribute('aria-current')).toBe('true')
      expect(options[1].getAttribute('aria-current')).toBe(null)
    })

    it('renders only options with a value', async () => {
      const { rerender } = render(
        <Field.Selection variant="dropdown" value="bar">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
          {null}
        </Field.Selection>
      )

      await openDropdown()

      expect(document.querySelectorAll('[role="option"]')).toHaveLength(2)

      rerender(
        <Field.Selection variant="dropdown" value="foo">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
          content without a key
        </Field.Selection>
      )

      expect(document.querySelectorAll('[role="option"]')).toHaveLength(3)
      expect(
        document.querySelectorAll('[role="option"]')[2]
      ).toHaveTextContent('content without a key')
    })

    it('should accept props in "dropdownProps', () => {
      render(
        <Field.Selection
          variant="dropdown"
          value="bar"
          dropdownProps={{
            labelDirection: 'vertical',
          }}
        >
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      expect(document.querySelector('.dnb-dropdown')).toHaveClass(
        'dnb-dropdown--vertical'
      )
    })

    it('should support data prop', async () => {
      render(
        <Field.Selection
          variant="dropdown"
          value="foo"
          data={[
            {
              title: 'Foo!',
              value: 'foo',
            },
            {
              title: 'Bar!',
              value: 'bar',
            },
          ]}
        />
      )

      const title = document.querySelector('.dnb-dropdown')
      expect(title).toHaveTextContent('Foo!')

      await openDropdown()

      const options = Array.from(
        document.querySelectorAll('[role="option"]')
      )
      const [option1, option2] = options

      expect(options).toHaveLength(2)

      expect(option1).toHaveTextContent('Foo!')
      expect(option2).toHaveTextContent('Bar!')

      expect(option1).toHaveAttribute('aria-selected', 'true')
      expect(option2).toHaveAttribute('aria-selected', 'false')

      expect(option1).toHaveAttribute('aria-current', 'true')
      expect(option2).not.toHaveAttribute('aria-current')
    })

    it('should support selected value from "path"', async () => {
      render(
        <Form.Handler
          defaultData={{
            mySelection: 'foo',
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
          <Field.Selection
            variant="dropdown"
            path="/mySelection"
            dataPath="/myList"
          />
        </Form.Handler>
      )

      await openDropdown()

      const options = Array.from(
        document.querySelectorAll('[role="option"]')
      )
      const [option1, option2] = options

      expect(options).toHaveLength(2)

      expect(option1).toHaveTextContent('Foo!')
      expect(option2).toHaveTextContent('Bar!')

      expect(option1).toHaveAttribute('aria-selected', 'true')
      expect(option2).toHaveAttribute('aria-selected', 'false')

      expect(option1).toHaveAttribute('aria-current', 'true')
      expect(option2).not.toHaveAttribute('aria-current')
    })

    it('should support "dataPath"', async () => {
      render(
        <Form.Handler
          data={{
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
          <Field.Selection variant="dropdown" dataPath="/myList">
            <Field.Option value="baz">Baz!</Field.Option>
          </Field.Selection>
        </Form.Handler>
      )

      await openDropdown()

      const options = Array.from(
        document.querySelectorAll('[role="option"]')
      )

      expect(options).toHaveLength(3)

      const [option1, option2, option3] = options

      expect(option1).toHaveTextContent('Foo!')
      expect(option2).toHaveTextContent('Bar!')
      expect(option3).toHaveTextContent('Baz!')

      expect(option1).toHaveAttribute('aria-selected', 'false')
      expect(option2).toHaveAttribute('aria-selected', 'false')
      expect(option3).toHaveAttribute('aria-selected', 'false')

      expect(option1).not.toHaveAttribute('aria-current')
      expect(option2).not.toHaveAttribute('aria-current')
      expect(option3).not.toHaveAttribute('aria-current')
    })

    it('should store "displayValue" in data context', async () => {
      let dataContext = null

      render(
        <Form.Handler
          defaultData={{
            mySelection: 'foo',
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
          <Field.Selection
            variant="dropdown"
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
          value: 'Foo!',
        },
      })

      // Open like user would do, but without a delay
      DrawerListProvider['blurDelay'] = 0
      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      await userEvent.keyboard('{ArrowDown}')
      await userEvent.keyboard('{Enter}')
      DrawerListProvider['blurDelay'] = 201

      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/mySelection': {
          type: 'field',
          value: 'Bar!',
        },
      })
    })

    it('should support inline styling using Field.Option', async () => {
      render(
        <Field.Selection variant="dropdown">
          <Field.Option value="foo" style={{ color: 'red' }}>
            Foo
          </Field.Option>
        </Field.Selection>
      )

      await openDropdown()

      const option = document.querySelector('[role="option"]')
      expect(option.getAttribute('style')).toBe('color: red;')
    })

    it('should support inline styling using data', async () => {
      render(
        <Field.Selection
          variant="dropdown"
          data={[
            {
              title: 'Foo',
              value: 'foo',
              style: { color: 'red' },
            },
          ]}
        />
      )

      await openDropdown()

      await waitFor(() => {
        const option = document.querySelector('[role="option"]')
        expect(option.getAttribute('style')).toBe('color: red;')
      })
    })

    describe('ARIA', () => {
      it('should validate with ARIA rules', async () => {
        const result = render(
          <Field.Selection
            label="Label"
            variant="dropdown"
            required
            validateInitially
            dropdownProps={{ skipPortal: true }}
          >
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        await openDropdown()

        // Wait for the list to finish opening
        const triggerId = document.querySelector(
          '.dnb-dropdown__trigger'
        ).id
        await waitFor(() => {
          expect(document.documentElement).toHaveAttribute(
            'data-dnb-drawer-list-active',
            triggerId
          )
        })

        expect(await axeComponent(result)).toHaveNoViolations()
      })

      it('should have aria-required', async () => {
        render(
          <Field.Selection variant="dropdown" value="bar" required>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        const button = document.querySelector('button')

        await openDropdown()

        expect(button).toHaveAttribute('aria-required', 'true')
      })

      it('should have aria-invalid', async () => {
        render(
          <Field.Selection variant="dropdown" required validateInitially>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        await openDropdown()

        const buttonElement = document.querySelector('button')
        expect(buttonElement).toHaveAttribute('aria-invalid', 'true')
      })
    })

    it('should not use fieldset for dropdown variant', () => {
      render(
        <Field.Selection variant="dropdown" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const fieldset = document.querySelector('fieldset')
      expect(fieldset).not.toBeInTheDocument()

      const label = document.querySelector('label')
      expect(label).toBeInTheDocument()
    })

    it('should validate with ARIA rules for dropdown variant', async () => {
      const Comp = render(
        <Field.Selection variant="dropdown" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )
      expect(await axeComponent(Comp)).toHaveNoViolations()
    })
  })

  describe('autocomplete', () => {
    const openAutocomplete = async () => {
      await userEvent.click(document.querySelector('.dnb-input__input'))
    }

    it('should support size', () => {
      render(
        <Field.Selection value="bar" size="large" variant="autocomplete">
          <Field.Option value="foo" title="Foo!" text="Text" />
          <Field.Option value="bar" title="Bar!" text="Text" />
        </Field.Selection>
      )

      const fieldAutocompleteElement: HTMLInputElement =
        document.querySelector(
          '.dnb-forms-field-selection__variant--autocomplete'
        )
      expect(fieldAutocompleteElement.classList).toContain(
        'dnb-forms-field-block--label-height-large'
      )

      const autocompleteElement: HTMLInputElement = document.querySelector(
        '.dnb-autocomplete'
      )
      expect(autocompleteElement.classList).toContain(
        'dnb-autocomplete--large'
      )
    })

    it('should select whole input value on click', async () => {
      render(
        <Field.Selection value="bar" size="large" variant="autocomplete">
          <Field.Option value="foo" title="Foo!" text="Text" />
          <Field.Option value="bar" title="Bar!" text="Text" />
        </Field.Selection>
      )

      const autocompleteElement: HTMLInputElement = document.querySelector(
        '.dnb-autocomplete input'
      )

      await userEvent.click(autocompleteElement)

      await waitFor(() => {
        expect(autocompleteElement.selectionStart).toBe(0)
        expect(autocompleteElement.selectionEnd).toBe(9)
      })
    })

    it('has no selected value by default', async () => {
      render(
        <Field.Selection variant="autocomplete">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      await openAutocomplete()

      await waitFor(() => {
        const options = document.querySelectorAll('[role="option"]')
        expect(options.length).toEqual(2)
        expect(options[0].getAttribute('aria-selected')).toBe('false')
        expect(options[1].getAttribute('aria-selected')).toBe('false')

        expect(options[0].getAttribute('aria-current')).toBe(null)
        expect(options[1].getAttribute('aria-current')).toBe(null)
      })
    })

    it('renders help', () => {
      render(
        <Field.Selection
          variant="autocomplete"
          help={{ title: 'Help title', content: 'Help content' }}
        >
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )
      expect(document.querySelectorAll('.dnb-help-button')).toHaveLength(1)
      expect(document.querySelector('input')).toHaveAttribute(
        'aria-describedby'
      )
    })

    it('should support extra props in data (e.g. searchContent)', async () => {
      render(
        <Field.Selection
          variant="autocomplete"
          data={[
            {
              value: 'foo',
              title: 'Foo!',
              text: 'Text',
              searchContent: ['Foo!', 'extra search value'],
            },
          ]}
        />
      )

      // Should be found when searching by extra search content
      const input = document.querySelector('.dnb-input__input')
      await userEvent.type(input, 'extra search value')
      await waitFor(() => {
        expect(
          document.querySelectorAll('li.dnb-drawer-list__option')
        ).toHaveLength(1)
        expect(
          document.querySelector('[role="option"]')
        ).toHaveTextContent('Foo!')
      })

      // But not found when searching by display content only (searchContent takes precedence)
      await userEvent.clear(input as HTMLInputElement)
      await userEvent.type(input, 'invalid')
      await waitFor(() => {
        const first = document.querySelector('li.dnb-drawer-list__option')
        expect(first?.textContent).toBe('Ingen alternativer')
      })
    })

    describe('autocompleteProps', () => {
      it('should support autoComplete (HTML attribute)', () => {
        render(
          <Field.Selection
            value="bar"
            size="large"
            variant="autocomplete"
            autocompleteProps={{ autoComplete: 'language' }}
          >
            <Field.Option value="foo" title="Foo!" text="Text" />
            <Field.Option value="bar" title="Bar!" text="Text" />
          </Field.Selection>
        )

        const input = document.querySelector('input')

        expect(input).toHaveAttribute('autocomplete', 'language')
      })

      it('should support showClearButton', () => {
        render(
          <Field.Selection
            value="bar"
            size="large"
            variant="autocomplete"
            autocompleteProps={{
              showClearButton: true,
            }}
          >
            <Field.Option value="foo" title="Foo!" text="Text" />
            <Field.Option value="bar" title="Bar!" text="Text" />
          </Field.Selection>
        )

        expect(
          document.querySelector('.dnb-input__clear-button')
        ).toBeInTheDocument()
      })
    })

    it('should support "onType"', async () => {
      const onType = vi.fn()

      render(
        <Field.Selection
          variant="autocomplete"
          autocompleteProps={{
            onType,
          }}
        >
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const input = document.querySelector('input')
      await userEvent.type(input, 'foo')

      expect(onType).toHaveBeenCalledTimes(3)
      expect(onType).toHaveBeenLastCalledWith(
        expect.objectContaining({
          updateData: expect.any(Function),
          dataContext: expect.any(Object),
          value: 'foo',
        })
      )

      await userEvent.type(input, '{Backspace>3}')

      expect(onType).toHaveBeenCalledTimes(6)
      expect(onType).toHaveBeenLastCalledWith(
        expect.objectContaining({
          updateData: expect.any(Function),
          dataContext: expect.any(Object),
          value: undefined,
        })
      )
    })

    it('should support "onType" with empty value', async () => {
      const onType = vi.fn()

      render(
        <Field.Selection
          variant="autocomplete"
          autocompleteProps={{
            onType,
          }}
          emptyValue="empty"
        >
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const input = document.querySelector('input')
      await userEvent.type(input, 'foo')

      expect(onType).toHaveBeenCalledTimes(3)
      expect(onType).toHaveBeenLastCalledWith(
        expect.objectContaining({
          updateData: expect.any(Function),
          dataContext: expect.any(Object),
          value: 'foo',
        })
      )

      await userEvent.type(input, '{Backspace>3}')

      expect(onType).toHaveBeenCalledTimes(6)
      expect(onType).toHaveBeenLastCalledWith(
        expect.objectContaining({
          updateData: expect.any(Function),
          dataContext: expect.any(Object),
          value: 'empty',
        })
      )
    })

    it('should support "preventSelection"', async () => {
      const onChange = vi.fn()

      render(
        <Field.Selection
          variant="autocomplete"
          autocompleteProps={{
            preventSelection: true,
          }}
          onChange={onChange}
        >
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const input = document.querySelector('input')
      await userEvent.type(input, 'foo')

      expect(input).toHaveValue('foo')

      await waitFor(() => {
        const options = document.querySelectorAll('[role="option"]')
        expect(options[0]).toHaveTextContent('Foo')
        expect(options[1]).toHaveTextContent('Vis alt')
      })

      await userEvent.click(
        document.querySelectorAll('[role="option"]')[0]
      )

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenLastCalledWith('foo', expect.anything())
      expect(
        document.querySelector('.dnb-drawer-list__option--selected')
      ).not.toBeInTheDocument()
      expect(input).toHaveValue('foo')

      await userEvent.click(input)

      expect(
        document.querySelector('.dnb-drawer-list__option--selected')
      ).not.toBeInTheDocument()
      expect(input).toHaveValue('foo')

      await waitFor(() => {
        const options = document.querySelectorAll('[role="option"]')
        expect(options[0]).toHaveTextContent('Foo')
        expect(options[1]).toHaveTextContent('Vis alt')
      })

      expect(onChange).toHaveBeenCalledTimes(1)
    })

    describe('mode="async"', { retry: 3 }, () => {
      it('should open DrawerList when focused and data is set with updateData', async () => {
        const onType = vi.fn(({ updateData }) => {
          updateData([
            {
              selectedKey: 'foo',
              content: 'Foo',
            },
            {
              selectedKey: 'bar',
              content: 'Bar',
            },
          ])
        })

        render(
          <Field.Selection
            variant="autocomplete"
            autocompleteProps={{
              mode: 'async',
              onType,
            }}
          />
        )

        const input = document.querySelector('input')
        await userEvent.type(input, 'foo')

        await waitFor(() => {
          const options = document.querySelectorAll('[role="option"]')
          expect(options[0]).toHaveTextContent('Foo')
          expect(options[1]).toHaveTextContent('Vis alt')
          expect(input).toHaveValue('foo')
        })

        await userEvent.click(
          document.querySelectorAll('[role="option"]')[0]
        )

        await waitFor(() => {
          expect(input).toHaveValue('Foo')
        })

        await userEvent.click(input)

        await waitFor(() => {
          const options = document.querySelectorAll('[role="option"]')
          expect(options[0]).toHaveTextContent('Foo')
          expect(options[1]).toHaveTextContent('Bar')
          expect(input).toHaveValue('Foo')
        })
      })
    })

    it('should disable autocomplete', () => {
      render(
        <Field.Selection variant="autocomplete" disabled>
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      expect(document.querySelector('input')).toBeDisabled()
    })

    it('renders selected option', async () => {
      render(
        <Field.Selection variant="autocomplete" value="bar">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      await openAutocomplete()

      await waitFor(() => {
        const options = document.querySelectorAll('[role="option"]')
        expect(options.length).toEqual(2)
        expect(options[0].getAttribute('aria-selected')).toBe('false')
        expect(options[1].getAttribute('aria-selected')).toBe('true')

        expect(options[0].getAttribute('aria-current')).toBe(null)
        expect(options[1].getAttribute('aria-current')).toBe('true')
      })
    })

    it('renders update selected option based on external value change', async () => {
      const { rerender } = render(
        <Field.Selection variant="autocomplete" value="bar">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      rerender(
        <Field.Selection variant="autocomplete" value="foo">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      await openAutocomplete()

      await waitFor(() => {
        const options = document.querySelectorAll('[role="option"]')
        expect(options.length).toEqual(2)
        expect(options[0].getAttribute('aria-selected')).toBe('true')
        expect(options[1].getAttribute('aria-selected')).toBe('false')

        expect(options[0].getAttribute('aria-current')).toBe('true')
        expect(options[1].getAttribute('aria-current')).toBe(null)
      })
    })

    it('renders only options with a value', async () => {
      const { rerender } = render(
        <Field.Selection variant="autocomplete" value="bar">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
          {null}
        </Field.Selection>
      )

      await openAutocomplete()

      await waitFor(() => {
        expect(document.querySelectorAll('[role="option"]')).toHaveLength(
          2
        )
      })

      rerender(
        <Field.Selection variant="autocomplete" value="foo">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
          content without a key
        </Field.Selection>
      )

      expect(document.querySelectorAll('[role="option"]')).toHaveLength(3)
      expect(
        document.querySelectorAll('[role="option"]')[2]
      ).toHaveTextContent('content without a key')
    })

    it('should accept props in "autocompleteProps', () => {
      render(
        <Field.Selection
          variant="autocomplete"
          value="bar"
          autocompleteProps={{
            showSubmitButton: true,
            submitButtonTitle: 'Custom title',
          }}
        >
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      expect(document.querySelector('button')).toHaveAttribute(
        'aria-label',
        'Custom title'
      )
    })

    it('should support data prop', async () => {
      render(
        <Field.Selection
          variant="autocomplete"
          value="foo"
          data={[
            {
              title: 'Foo!',
              value: 'foo',
            },
            {
              title: 'Bar!',
              value: 'bar',
            },
          ]}
        />
      )

      const input = document.querySelector('input')
      expect(input).toHaveValue('Foo!')

      await openAutocomplete()

      await waitFor(() => {
        expect(document.querySelectorAll('[role="option"]')).toHaveLength(
          2
        )
      })

      const options = Array.from(
        document.querySelectorAll('[role="option"]')
      )
      const [option1, option2] = options

      expect(option1).toHaveTextContent('Foo!')
      expect(option2).toHaveTextContent('Bar!')

      expect(option1).toHaveAttribute('aria-selected', 'true')
      expect(option2).toHaveAttribute('aria-selected', 'false')

      expect(option1).toHaveAttribute('aria-current', 'true')
      expect(option2).not.toHaveAttribute('aria-current')
    })

    it('should support selected value from "path"', async () => {
      render(
        <Form.Handler
          defaultData={{
            mySelection: 'foo',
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
          <Field.Selection
            variant="autocomplete"
            path="/mySelection"
            dataPath="/myList"
          />
        </Form.Handler>
      )

      await openAutocomplete()

      await waitFor(() => {
        expect(document.querySelectorAll('[role="option"]')).toHaveLength(
          2
        )
      })

      const options = Array.from(
        document.querySelectorAll('[role="option"]')
      )
      const [option1, option2] = options
      expect(option1).toHaveTextContent('Foo!')
      expect(option2).toHaveTextContent('Bar!')

      expect(option1).toHaveAttribute('aria-selected', 'true')
      expect(option2).toHaveAttribute('aria-selected', 'false')

      expect(option1).toHaveAttribute('aria-current', 'true')
      expect(option2).not.toHaveAttribute('aria-current')
    })

    it('should support "dataPath"', async () => {
      render(
        <Form.Handler
          data={{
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
          <Field.Selection variant="autocomplete" dataPath="/myList">
            <Field.Option value="baz">Baz!</Field.Option>
          </Field.Selection>
        </Form.Handler>
      )

      await openAutocomplete()

      await waitFor(() => {
        expect(document.querySelectorAll('[role="option"]')).toHaveLength(
          3
        )
      })

      const options = Array.from(
        document.querySelectorAll('[role="option"]')
      )
      const [option1, option2, option3] = options

      expect(option1).toHaveTextContent('Foo!')
      expect(option2).toHaveTextContent('Bar!')
      expect(option3).toHaveTextContent('Baz!')

      expect(option1).toHaveAttribute('aria-selected', 'false')
      expect(option2).toHaveAttribute('aria-selected', 'false')
      expect(option3).toHaveAttribute('aria-selected', 'false')

      expect(option1).not.toHaveAttribute('aria-current')
      expect(option2).not.toHaveAttribute('aria-current')
      expect(option3).not.toHaveAttribute('aria-current')
    })

    it('should store "displayValue" in data context', async () => {
      let dataContext = null

      render(
        <Form.Handler
          defaultData={{
            mySelection: 'foo',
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
          <Field.Selection
            variant="autocomplete"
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
          value: 'Foo!',
        },
      })

      // Open like user would do, but without a delay
      DrawerListProvider['blurDelay'] = 0
      await userEvent.tab()
      await userEvent.keyboard('{Enter}')
      await userEvent.keyboard('{ArrowDown}')
      await userEvent.keyboard('{Enter}')
      DrawerListProvider['blurDelay'] = 201

      expect(dataContext.fieldDisplayValueRef.current).toEqual({
        '/mySelection': {
          type: 'field',
          value: 'Bar!',
        },
      })
    })

    it('should support inline styling using Field.Option', async () => {
      render(
        <Field.Selection variant="autocomplete">
          <Field.Option value="foo" style={{ color: 'red' }}>
            Foo
          </Field.Option>
        </Field.Selection>
      )

      await openAutocomplete()

      const option = document.querySelector('[role="option"]')
      expect(option.getAttribute('style')).toBe('color: red;')
    })

    it('should support inline styling using data', async () => {
      render(
        <Field.Selection
          variant="autocomplete"
          data={[
            {
              title: 'Foo',
              value: 'foo',
              style: { color: 'red' },
            },
          ]}
        />
      )

      await openAutocomplete()
      await waitFor(() => {
        const option = document.querySelector('[role="option"]')
        expect(option.getAttribute('style')).toBe('color: red;')
      })
    })

    describe('ARIA', () => {
      it('should validate with ARIA rules', async () => {
        const result = render(
          <Field.Selection
            label="Label"
            variant="autocomplete"
            required
            validateInitially
            autocompleteProps={{
              open: true,
              noAnimation: true,
              skipPortal: true,
            }}
          >
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        // Wait for the live region to announce the options and clear again
        await waitFor(() => {
          expect(document.body).toHaveTextContent('2 alternativer')
        })
        await waitFor(() => {
          expect(document.body).not.toHaveTextContent('2 alternativer')
        })

        expect(await axeComponent(result)).toHaveNoViolations()
      })

      it('should have aria-required', async () => {
        render(
          <Field.Selection variant="autocomplete" value="bar" required>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        const button = document.querySelector('input')

        await openAutocomplete()

        expect(button).toHaveAttribute('aria-required', 'true')
      })

      it('should have aria-invalid', async () => {
        render(
          <Field.Selection
            variant="autocomplete"
            required
            validateInitially
          >
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )

        await openAutocomplete()

        const buttonElement = document.querySelector('input')
        expect(buttonElement).toHaveAttribute('aria-invalid', 'true')
      })
    })

    it('should not use fieldset for autocomplete variant', () => {
      render(
        <Field.Selection variant="autocomplete" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )

      const fieldset = document.querySelector('fieldset')
      expect(fieldset).not.toBeInTheDocument()

      const label = document.querySelector('label')
      expect(label).toBeInTheDocument()
    })

    it('should validate with ARIA rules for autocomplete variant', async () => {
      const Comp = render(
        <Field.Selection variant="autocomplete" label="Legend">
          <Field.Option value="foo">Foo</Field.Option>
          <Field.Option value="bar">Bar</Field.Option>
        </Field.Selection>
      )
      expect(await axeComponent(Comp)).toHaveNoViolations()
    })
  })
})

describe('event handlers', () => {
  it('calls onChange when selecting a different options', async () => {
    const onChange = vi.fn()
    render(
      <Field.Selection
        value="bar"
        onChange={onChange}
        dropdownProps={{ noAnimation: true }}
      >
        <Field.Option value="foo">Foo</Field.Option>
        <Field.Option value="bar">Bar</Field.Option>
      </Field.Selection>
    )

    const selectionButton = screen.getByRole('combobox')
    await userEvent.click(selectionButton)

    await waitFor(async () => {
      const option1 = screen.getByText('Foo')
      await userEvent.click(option1)
    })

    expect(onChange.mock.calls).toHaveLength(1)
    expect(onChange.mock.calls[0][0]).toEqual('foo')

    await waitFor(async () => {
      await userEvent.click(selectionButton)
      const option2 = screen.getByText('Bar')
      await userEvent.click(option2)
    })

    expect(onChange.mock.calls).toHaveLength(2)
    expect(onChange.mock.calls[0][0]).toEqual('foo')
    expect(onChange.mock.calls[1][0]).toEqual('bar')
  })

  it('calls onFocus when opening the dropdown with selected value as argument', async () => {
    const onFocus = vi.fn()
    render(
      <Field.Selection
        value="bar"
        onFocus={onFocus}
        dropdownProps={{ noAnimation: true }}
      >
        <Field.Option value="foo">Foo</Field.Option>
        <Field.Option value="bar">Bar</Field.Option>
      </Field.Selection>
    )

    const selectionButton = screen.getByRole('combobox')
    await userEvent.click(selectionButton)

    await waitFor(() => {
      expect(onFocus.mock.calls).toHaveLength(1)
      expect(onFocus.mock.calls[0][0]).toEqual('bar')
    })
  })

  it('calls onBlur when selecting the options so the dropdown closes with selected value as argument', async () => {
    const onBlur = vi.fn()
    render(
      <Field.Selection
        value="bar"
        onBlur={onBlur}
        dropdownProps={{ noAnimation: true }}
      >
        <Field.Option value="foo">Foo</Field.Option>
        <Field.Option value="bar">Bar</Field.Option>
      </Field.Selection>
    )

    const selectionButton = screen.getByRole('combobox')
    await userEvent.click(selectionButton)

    await waitFor(async () => {
      const option1 = screen.getByText('Foo')
      await userEvent.click(option1)
    })

    expect(onBlur.mock.calls).toHaveLength(1)
    expect(onBlur.mock.calls[0][0]).toEqual('foo')
  })
})

describe('validation and error handling', () => {
  describe('required', () => {
    describe('validation based on required-prop', () => {
      it('should show error for empty value', async () => {
        render(
          <Field.Selection required validateInitially>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )
        const selectionButton = screen.getByRole('combobox')
        await userEvent.click(selectionButton)

        expect(screen.getByRole('alert')).toBeInTheDocument()
      })

      it('should not show error when value is not empty', async () => {
        render(
          <Field.Selection required>
            <Field.Option value="foo">Foo</Field.Option>
            <Field.Option value="bar">Bar</Field.Option>
          </Field.Selection>
        )
        const selectionButton = screen.getByRole('combobox')
        await userEvent.click(selectionButton)

        await waitFor(async () => {
          const option1 = screen.getByText('Foo')
          await userEvent.click(option1)
        })

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
    })
  })

  it('shows error border', () => {
    const { rerender } = render(
      <Field.Selection error={new Error('This is what went wrong')}>
        <Field.Option value="foo">Foo</Field.Option>
        <Field.Option value="bar">Bar</Field.Option>
      </Field.Selection>
    )
    const dropdown = document.querySelector('.dnb-dropdown')
    expect(dropdown.className).toContain('dnb-dropdown__status--error')

    rerender(
      <Field.Selection
        variant="radio"
        error={new Error('This is what went wrong')}
      >
        <Field.Option value="foo">Foo</Field.Option>
        <Field.Option value="bar">Bar</Field.Option>
      </Field.Selection>
    )

    const radio = document.querySelector('.dnb-radio')
    expect(radio.className).toContain('dnb-radio__status--error')

    rerender(
      <Field.Selection
        variant="button"
        error={new Error('This is what went wrong')}
      >
        <Field.Option value="foo">Foo</Field.Option>
        <Field.Option value="bar">Bar</Field.Option>
      </Field.Selection>
    )

    const button = document.querySelector('.dnb-chip')
    expect(button.className).toContain('dnb-radio__status--error')
  })

  it('shows error in individual button item', () => {
    render(
      <Field.Selection variant="button">
        <Field.Option
          value="foo"
          error={new Error('This is what went wrong')}
        >
          Foo
        </Field.Option>
        <Field.Option value="bar">Bar</Field.Option>
      </Field.Selection>
    )
    const [first, second] = Array.from(
      document.querySelectorAll('.dnb-chip')
    )
    expect(first.className).toContain('dnb-radio__status--error')
    expect(second.className).not.toContain('dnb-radio__status--error')
  })

  it('should show error under the nested field', () => {
    render(
      <Field.Selection variant="radio" validateInitially>
        <Field.Option value="first" title="First" />
        <Field.Number value={1} exclusiveMinimum={900} validateInitially />
      </Field.Selection>
    )

    expect(document.querySelectorAll('.dnb-form-status')).toHaveLength(1)
    expect(document.querySelector('.dnb-form-status').textContent).toBe(
      nb.NumberField.errorExclusiveMinimum.replace(
        '{exclusiveMinimum}',
        '900'
      )
    )
  })

  it('should show errors in separate FormStatus components', () => {
    render(
      <Field.Selection variant="radio" required validateInitially>
        <Field.Option value="first" title="First" />
        <Field.Number value={1} exclusiveMinimum={900} validateInitially />
      </Field.Selection>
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
})

describe('makeOptions', () => {
  it('should render with props', () => {
    const result = makeOptions([
      <Field.Option key="a" value="foo" title="Foo!" />,
      <Field.Option key="b" value="bar" title="Baar!" />,
    ])

    expect(result).toEqual([
      { selectedKey: 'foo', content: 'Foo!' },
      { selectedKey: 'bar', content: 'Baar!' },
    ])
  })

  it('should render "Untitled" when no title is given', () => {
    const result = makeOptions(<Field.Option />)

    expect(result).toEqual([
      { content: <em>Untitled</em>, selectedKey: '' },
    ])
  })

  it('title can be given by children', () => {
    const result = makeOptions(
      <Field.Option value="foo">Foo</Field.Option>
    )

    expect(result).toEqual([{ content: 'Foo', selectedKey: 'foo' }])
  })

  it('should support extra text in title', () => {
    const result = makeOptions(
      <Field.Option value="foo" text="Text">
        Foo
      </Field.Option>
    )

    expect(result).toEqual([
      { content: ['Foo', 'Text'], selectedKey: 'foo' },
    ])
  })
})

describe('Selection width', () => {
  it('should default to "large" width', () => {
    render(
      <Field.Selection>
        <Field.Option value="foo">Foo</Field.Option>
      </Field.Selection>
    )

    const contents = document.querySelector(
      '.dnb-forms-field-block__contents'
    )
    expect(contents.classList).toContain(
      'dnb-forms-field-block__contents--width-large'
    )
  })

  it.each(['small', 'medium', 'large'] as const)(
    'should support width="%s" for dropdown variant',
    (width) => {
      render(
        <Field.Selection width={width}>
          <Field.Option value="foo">Foo</Field.Option>
        </Field.Selection>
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
    'should support width="%s" for autocomplete variant',
    (width) => {
      render(
        <Field.Selection variant="autocomplete" width={width}>
          <Field.Option value="foo">Foo</Field.Option>
        </Field.Selection>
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
    'should support width="%s" for radio variant',
    (width) => {
      render(
        <Field.Selection variant="radio" width={width}>
          <Field.Option value="foo">Foo</Field.Option>
        </Field.Selection>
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
        <Field.Selection variant="button" width={width}>
          <Field.Option value="foo">Foo</Field.Option>
        </Field.Selection>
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
      <Field.Selection width="stretch">
        <Field.Option value="foo">Foo</Field.Option>
      </Field.Selection>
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
      <Field.Selection width="stretch">
        <Field.Option value="foo">Foo</Field.Option>
      </Field.Selection>
    )

    const fieldBlock = document.querySelector('.dnb-forms-field-block')
    expect(fieldBlock.classList).toContain(
      'dnb-forms-field-block--width-stretch'
    )
  })

  it('should apply width-stretch class to field block for radio variant', () => {
    render(
      <Field.Selection variant="radio" width="stretch">
        <Field.Option value="foo">Foo</Field.Option>
      </Field.Selection>
    )

    const fieldBlock = document.querySelector('.dnb-forms-field-block')
    expect(fieldBlock.classList).toContain(
      'dnb-forms-field-block--width-stretch'
    )
  })

  it('should support custom width', () => {
    render(
      <Field.Selection width="4rem">
        <Field.Option value="foo">Foo</Field.Option>
      </Field.Selection>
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
      <Field.Selection width={false}>
        <Field.Option value="foo">Foo</Field.Option>
      </Field.Selection>
    )

    const contents = document.querySelector(
      '.dnb-forms-field-block__contents'
    )
    expect(contents.className).not.toMatch(
      /dnb-forms-field-block__contents--width/
    )
  })

  describe('unique ids with render prop children', () => {
    it('should have unique input ids for radio variant when Field.Option is nested inside wrapper elements', () => {
      render(
        <Field.Selection variant="radio" label="Label">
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
        </Field.Selection>
      )

      const inputs = document.querySelectorAll(
        '.dnb-forms-field-selection input'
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
        <Field.Selection variant="button" label="Label">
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
        </Field.Selection>
      )

      const inputs = document.querySelectorAll(
        '.dnb-forms-field-selection input'
      )
      const ids = Array.from(inputs)
        .map((el) => el.id)
        .filter(Boolean)

      const uniqueIds = new Set(ids)
      expect(uniqueIds.size).toBe(ids.length)
    })
  })
})

describe('className', () => {
  describe.each([
    'dropdown',
    'autocomplete',
    'radio',
    'button',
    'radio-button',
  ] as const)('variant: %s', (variant) => {
    it.each([1, 2])(
      'should set className only on the field block (options: %s)',
      (count) => {
        render(
          <Field.Selection
            variant={variant}
            label="Label"
            className="custom-class"
          >
            <Field.Option value="a" title="A" />
            {count > 1 && <Field.Option value="b" title="B" />}
          </Field.Selection>
        )

        const elements = document.querySelectorAll('.custom-class')
        expect(elements).toHaveLength(1)
        expect(elements[0]).toHaveClass(
          'dnb-forms-field-block',
          'dnb-forms-field-selection',
          `dnb-forms-field-selection__variant--${variant}`
        )
        expect(
          document.querySelectorAll('.dnb-forms-field-selection')
        ).toHaveLength(1)
      }
    )
  })
})
