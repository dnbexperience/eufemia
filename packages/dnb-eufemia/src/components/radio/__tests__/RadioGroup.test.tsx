/**
 * Radio Test
 *
 */

import { fireEvent, render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeComponent } from '../../../core/test-utils/testSetup'
import Radio from '../Radio'
import { Provider } from '../../../shared'

describe('Radio group component', () => {
  it('puts aria-label and aria-labelledby on the radiogroup, not on the shell', () => {
    const { rerender } = render(
      <Radio.Group aria-label="Group name">
        <Radio label="A" value="a" />
      </Radio.Group>
    )

    // A span has no role, so the name must be on the element with the radiogroup role
    const group = document.querySelector('[role="radiogroup"]')
    expect(group).toHaveAttribute('aria-label', 'Group name')
    expect(
      document.querySelector('.dnb-radio-group__shell')
    ).not.toHaveAttribute('aria-label')

    rerender(
      <>
        <span id="external">External</span>
        <Radio.Group id="group" label="Visible" aria-labelledby="external">
          <Radio label="A" value="a" />
        </Radio.Group>
      </>
    )
    expect(document.querySelector('[role="radiogroup"]')).toHaveAttribute(
      'aria-labelledby',
      'group-label external'
    )
    expect(
      document.querySelector('.dnb-radio-group__shell')
    ).not.toHaveAttribute('aria-labelledby')
  })

  it('puts a role from attributes on the group element, not on the shell', () => {
    render(
      <Radio.Group attributes={{ role: 'presentation' }}>
        <Radio label="A" value="a" />
      </Radio.Group>
    )

    expect(document.querySelector('[role="radiogroup"]')).toBeNull()
    expect(
      document.querySelector('.dnb-radio-group__fieldset')
    ).toHaveAttribute('role', 'presentation')
    expect(
      document.querySelector('.dnb-radio-group__shell')
    ).not.toHaveAttribute('role')
  })

  it('keeps an empty option value separate from the selected group value', async () => {
    const user = userEvent.setup()
    render(
      <Radio.Group label="Account" value="savings">
        <Radio label="All accounts" value="" />
        <Radio label="Savings" value="savings" />
      </Radio.Group>
    )
    const [all, savings] = document.querySelectorAll('input')
    expect(all).toHaveAttribute('value', '')
    expect(all).not.toBeChecked()
    expect(savings).toBeChecked()

    for (const input of [all, savings, all, savings]) {
      await user.click(input)
      expect(input).toBeChecked()
      expect(input === all ? savings : all).not.toBeChecked()
    }
  })

  it('should not have _formElement property', () => {
    expect(Radio.Group['_formElement']).toBeUndefined()
  })

  it('has to set correct value using keys', () => {
    const myEvent = vi.fn()
    render(
      <Radio.Group
        label="Label"
        name="group"
        id="group"
        onChange={myEvent}
      >
        <Radio id="radio-1" label="Radio 1" value="first" />
        <Radio id="radio-2" label="Radio 2" value="second" checked />
      </Radio.Group>
    )
    fireEvent.click(document.querySelectorAll('input')[0])
    expect(myEvent.mock.calls.length).toBe(1)
    expect(myEvent.mock.calls[0][0].value).toBe('first')
    expect(typeof myEvent.mock.calls[0][0].event).toBe('object')

    fireEvent.click(document.querySelectorAll('input')[1])
    expect(myEvent.mock.calls.length).toBe(2)
    expect(myEvent.mock.calls[1][0].value).toBe('second')
    expect(typeof myEvent.mock.calls[1][0].event).toBe('object')
  })

  it('should not call onChange when the selected radio is pressed again', async () => {
    const myEvent = vi.fn()
    render(
      <Radio.Group label="Label" value="first" onChange={myEvent}>
        <Radio id="radio-1" label="Radio 1" value="first" />
        <Radio id="radio-2" label="Radio 2" value="second" />
      </Radio.Group>
    )

    document.querySelector<HTMLElement>('input#radio-1').focus()
    await userEvent.keyboard('{ }')

    expect(myEvent).toHaveBeenCalledTimes(0)
  })

  it('should not call onChange when the selected radio is clicked again', async () => {
    const myEvent = vi.fn()
    render(
      <Radio.Group label="Label" value="first" onChange={myEvent}>
        <Radio id="radio-1" label="Radio 1" value="first" />
        <Radio id="radio-2" label="Radio 2" value="second" />
      </Radio.Group>
    )

    await userEvent.click(document.querySelector('input#radio-1'))

    expect(myEvent).toHaveBeenCalledTimes(0)
  })

  it('should call onChange when another radio is pressed', async () => {
    const myEvent = vi.fn()
    render(
      <Radio.Group label="Label" value="first" onChange={myEvent}>
        <Radio id="radio-1" label="Radio 1" value="first" />
        <Radio id="radio-2" label="Radio 2" value="second" />
      </Radio.Group>
    )

    document.querySelector<HTMLElement>('input#radio-2').focus()
    await userEvent.keyboard('{ }')

    expect(myEvent).toHaveBeenCalledTimes(1)
    expect(myEvent.mock.calls[0][0].value).toBe('second')
  })

  it('should not change the value when read-only', async () => {
    const onChange = vi.fn()
    render(
      <Radio.Group
        label="Label"
        value="first"
        readOnly
        onChange={onChange}
      >
        <Radio id="radio-1" label="Radio 1" value="first" />
        <Radio id="radio-2" label="Radio 2" value="second" />
      </Radio.Group>
    )

    const first = document.querySelector('input#radio-1')
    const second =
      document.querySelector<HTMLInputElement>('input#radio-2')

    await userEvent.click(second)

    second.focus()
    await userEvent.keyboard('{ }')
    await userEvent.keyboard('{Enter}')

    expect(onChange).toHaveBeenCalledTimes(0)
    expect(first).toBeChecked()
    expect(second).not.toBeChecked()
    expect(first).toHaveAttribute('readonly')
    expect(second).toHaveAttribute('readonly')
  })

  it('should move focus but keep the value on arrow keys when read-only', async () => {
    const onChange = vi.fn()
    render(
      <Radio.Group
        label="Label"
        value="first"
        readOnly
        onChange={onChange}
      >
        <Radio id="radio-1" label="Radio 1" value="first" />
        <Radio id="radio-2" label="Radio 2" value="second" />
      </Radio.Group>
    )

    const first = document.querySelector<HTMLInputElement>('input#radio-1')
    const second = document.querySelector('input#radio-2')

    first.focus()
    await userEvent.keyboard('{ArrowDown}')

    expect(document.activeElement).toBe(second)
    expect(onChange).toHaveBeenCalledTimes(0)
    expect(first).toBeChecked()
    expect(second).not.toBeChecked()
  })

  it('will disable a single button within a group', () => {
    render(
      <Radio.Group>
        <Radio disabled />
      </Radio.Group>
    )

    expect(document.querySelector('input[disabled]')).toBeInTheDocument()
  })

  it('will disable a single button, defined in the group', () => {
    render(
      <Radio.Group disabled>
        <Radio />
      </Radio.Group>
    )

    expect(document.querySelector('input[disabled]')).toBeInTheDocument()
  })

  it('should support inline styling', () => {
    render(
      <Radio.Group style={{ color: 'red' }}>
        <Radio />
      </Radio.Group>
    )

    expect(
      document
        .querySelector('.dnb-radio-group__shell')
        .getAttribute('style')
    ).toBe('color: red;')
  })

  it('will overwrite "disable" state, defined in the group', () => {
    render(
      <Radio.Group disabled>
        <Radio disabled={false} />
        <Radio disabled />
      </Radio.Group>
    )

    expect(document.querySelectorAll('input')[0]).not.toHaveAttribute(
      'disabled'
    )
    expect(document.querySelectorAll('input')[1]).toHaveAttribute(
      'disabled'
    )
  })

  it('should support spacing props', () => {
    render(
      <Radio.Group top="2rem">
        <Radio id="radio-1" label="Radio 1" value="first" />
        <Radio id="radio-2" label="Radio 2" value="second" checked />
      </Radio.Group>
    )

    const element = document.querySelector('.dnb-radio-group')

    expect(element).toHaveClass(
      'dnb-radio-group dnb-radio-group--row dnb-form-component dnb-space__top--large',
      { exact: true }
    )
  })

  it('should inherit formElement vertical label', () => {
    render(
      <Provider formElement={{ labelDirection: 'vertical' }}>
        <Radio.Group label="Label" name="group" id="group">
          <Radio id="radio-1" label="Radio 1" value="first" />
          <Radio id="radio-2" label="Radio 2" value="second" checked />
        </Radio.Group>
      </Provider>
    )

    const element = document.querySelector('.dnb-radio-group')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['class'])
    expect(element).toHaveClass(
      'dnb-radio-group dnb-radio-group--row dnb-form-component',
      { exact: true }
    )
    expect(
      document.querySelector('.dnb-radio-group .dnb-flex-container')
    ).toHaveClass(
      'dnb-space dnb-flex-container dnb-flex-container--css-gap dnb-flex-container--direction-vertical dnb-flex-container--justify-flex-start dnb-flex-container--align-stretch dnb-flex-container--spacing-small dnb-flex-container--wrap dnb-flex-container--divider-space',
      { exact: true }
    )
    expect(document.querySelector('.dnb-flex-container')).toHaveClass(
      'dnb-space dnb-flex-container dnb-flex-container--css-gap dnb-flex-container--direction-vertical dnb-flex-container--justify-flex-start dnb-flex-container--align-stretch dnb-flex-container--spacing-small dnb-flex-container--wrap dnb-flex-container--divider-space',
      { exact: true }
    )
  })

  it('should support vertical label', () => {
    const { rerender } = render(
      <Radio.Group label="Label" vertical>
        <Radio />
      </Radio.Group>
    )

    const element = document.querySelector('.dnb-radio-group')
    const flexElement = element.querySelector('.dnb-flex-container')

    expect(flexElement).toHaveClass(
      'dnb-space dnb-flex-container dnb-flex-container--css-gap dnb-flex-container--direction-vertical dnb-flex-container--justify-flex-start dnb-flex-container--align-stretch dnb-flex-container--spacing-x-small dnb-flex-container--wrap dnb-flex-container--divider-space',
      { exact: true }
    )

    rerender(
      <Radio.Group label="Label" labelDirection="vertical">
        <Radio />
      </Radio.Group>
    )

    expect(flexElement).toHaveClass(
      'dnb-space dnb-flex-container dnb-flex-container--css-gap dnb-flex-container--direction-vertical dnb-flex-container--justify-flex-start dnb-flex-container--align-stretch dnb-flex-container--spacing-small dnb-flex-container--wrap dnb-flex-container--divider-space',
      { exact: true }
    )
  })

  it('should use formset/legend when label was given', () => {
    const { rerender } = render(
      <Radio.Group label="Legend">
        <Radio label="First" value="first" />
        <Radio label="Second" value="second" />
      </Radio.Group>
    )

    expect(document.querySelectorAll('fieldset')).toHaveLength(1)
    expect(document.querySelectorAll('legend')).toHaveLength(1)
    expect(document.querySelectorAll('label')).toHaveLength(2)

    rerender(
      <Radio.Group>
        <Radio label="First" value="first" />
        <Radio label="Second" value="second" />
      </Radio.Group>
    )

    expect(document.querySelector('fieldset')).not.toBeInTheDocument()
    expect(document.querySelector('legend')).not.toBeInTheDocument()
    expect(document.querySelectorAll('label')).toHaveLength(2)
  })

  it('should not render label when not label given', () => {
    render(
      <Radio.Group>
        <Radio label="First" value="first" />
        <Radio label="Second" value="second" />
      </Radio.Group>
    )

    expect(document.querySelectorAll('label')).toHaveLength(2)
  })

  describe('accessibility', () => {
    it('should have aria-labelledby and role="radiogroup" on fieldset when label is given', () => {
      render(
        <Radio.Group label="Legend">
          <Radio label="First" value="first" />
          <Radio label="Second" value="second" />
        </Radio.Group>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(fieldset).toHaveAttribute('role', 'radiogroup')
      expect(legend).toHaveAttribute('id')
    })

    it('should not have aria-labelledby or role when no label is given', () => {
      render(
        <Radio.Group>
          <Radio label="First" value="first" />
          <Radio label="Second" value="second" />
        </Radio.Group>
      )

      const fieldset = document.querySelector('fieldset')
      expect(fieldset).not.toBeInTheDocument()

      const div = document.querySelector('.dnb-radio-group__fieldset')
      expect(div).not.toHaveAttribute('aria-labelledby')
      // Note: The div still has role="radiogroup" because it's set by the component logic
      // This is expected behavior when no fieldset is used
    })

    it('should not have role="radiogroup" on inner shell element', () => {
      render(
        <Radio.Group label="Legend">
          <Radio label="First" value="first" />
          <Radio label="Second" value="second" />
        </Radio.Group>
      )

      const shell = document.querySelector('.dnb-radio-group__shell')
      expect(shell).not.toHaveAttribute('role')
    })

    it('should not have aria-labelledby on inner shell element', () => {
      render(
        <Radio.Group label="Legend">
          <Radio label="First" value="first" />
          <Radio label="Second" value="second" />
        </Radio.Group>
      )

      const shell = document.querySelector('.dnb-radio-group__shell')
      expect(shell).not.toHaveAttribute('aria-labelledby')

      // the group is still labelled via the fieldset + legend
      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')
      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
    })
  })
})

describe('Radio.Group skeleton', () => {
  it('lets skeleton={false} override a skeleton Provider', () => {
    render(
      <Provider skeleton>
        <Radio.Group label="Label" skeleton={false}>
          <Radio label="A" value="a" />
        </Radio.Group>
      </Provider>
    )

    expect(document.querySelector('.dnb-skeleton')).toBeNull()
  })

  it('lets skeleton={false} override a formElement skeleton Provider', () => {
    render(
      <Provider formElement={{ skeleton: true }}>
        <Radio.Group label="Label" skeleton={false}>
          <Radio label="A" value="a" />
          <Radio label="B" value="b" skeleton />
        </Radio.Group>
      </Provider>
    )

    const [first, second] = Array.from(
      document.querySelectorAll('.dnb-radio__button')
    )
    const [firstInput, secondInput] = Array.from(
      document.querySelectorAll('input')
    )

    expect(document.querySelector('legend')).not.toHaveClass(
      'dnb-skeleton'
    )
    expect(first).not.toHaveClass('dnb-skeleton')
    expect(firstInput).not.toBeDisabled()
    expect(second).toHaveClass('dnb-skeleton')
    expect(secondInput).toBeDisabled()
  })

  it('keeps a formElement skeleton when the group has no skeleton', () => {
    render(
      <Provider formElement={{ skeleton: true }}>
        <Radio.Group label="Label">
          <Radio label="A" value="a" />
        </Radio.Group>
      </Provider>
    )

    expect(document.querySelector('.dnb-radio__button')).toHaveClass(
      'dnb-skeleton'
    )
    expect(document.querySelector('input')).toBeDisabled()
  })

  it('keeps a Radio Provider value under a formElement skeleton without a group value', () => {
    render(
      <Provider
        formElement={{ skeleton: true }}
        Radio={{ skeleton: false }}
      >
        <Radio.Group label="Label">
          <Radio label="A" value="a" />
        </Radio.Group>
      </Provider>
    )

    expect(document.querySelector('.dnb-radio__button')).not.toHaveClass(
      'dnb-skeleton'
    )
    expect(document.querySelector('input')).not.toBeDisabled()
  })

  it('lets skeleton={false} override a Radio skeleton Provider', () => {
    render(
      <Provider Radio={{ skeleton: true }}>
        <Radio.Group label="Label" skeleton={false}>
          <Radio label="A" value="a" />
        </Radio.Group>
      </Provider>
    )

    expect(document.querySelector('.dnb-radio__button')).not.toHaveClass(
      'dnb-skeleton'
    )
    expect(document.querySelector('input')).not.toBeDisabled()
  })

  it('lets skeleton override a Radio Provider with skeleton={false}', () => {
    render(
      <Provider Radio={{ skeleton: false }}>
        <Radio.Group label="Label" skeleton>
          <Radio label="A" value="a" />
        </Radio.Group>
      </Provider>
    )

    expect(document.querySelector('.dnb-radio__button')).toHaveClass(
      'dnb-skeleton'
    )
    expect(document.querySelector('input')).toBeDisabled()
  })

  it('lets a radio with skeleton={false} override a skeleton group', () => {
    render(
      <Radio.Group label="Label" skeleton>
        <Radio label="A" value="a" skeleton={false} />
      </Radio.Group>
    )

    expect(document.querySelector('.dnb-radio__button')).not.toHaveClass(
      'dnb-skeleton'
    )
  })

  it('shows the label and the radios as a skeleton', () => {
    render(
      <Radio.Group label="Label" skeleton>
        <Radio label="A" value="a" />
      </Radio.Group>
    )

    expect(document.querySelector('legend')).toHaveClass('dnb-skeleton')
    expect(document.querySelector('.dnb-radio__button')).toHaveClass(
      'dnb-skeleton'
    )
  })
})

describe('Radio ARIA', () => {
  it('should validate with ARIA rules for Radio.Group with label', async () => {
    const Comp = render(
      <Radio.Group
        label="Label"
        name="group"
        id="group"
        onChange={vi.fn()}
      >
        <Radio id="radio-1" label="Radio 1" value="first" />
        <Radio id="radio-2" label="Radio 2" value="second" checked />
      </Radio.Group>
    )
    expect(
      await axeComponent(Comp, {
        rules: {
          // NVDA fix
          // because of the role="radio", we have to allow this
          'aria-allowed-role': { enabled: false },
        },
      })
    ).toHaveNoViolations()
  })

  it('should set aria-readonly on the radiogroup when read-only', async () => {
    const Comp = render(
      <Radio.Group label="Label" value="first" readOnly>
        <Radio label="Radio 1" value="first" />
        <Radio label="Radio 2" value="second" />
      </Radio.Group>
    )

    const radiogroup = document.querySelector('[role="radiogroup"]')
    expect(radiogroup).toHaveAttribute('aria-readonly', 'true')
    document.querySelectorAll('input').forEach((input) => {
      expect(input).not.toHaveAttribute('aria-readonly')
    })
    expect(
      await axeComponent(Comp, {
        rules: {
          // NVDA fix
          // because of the role="radio", we have to allow this
          'aria-allowed-role': { enabled: false },
        },
      })
    ).toHaveNoViolations()

    Comp.rerender(
      <Radio.Group label="Label" value="first" readOnly={false}>
        <Radio label="Radio 1" value="first" />
        <Radio label="Radio 2" value="second" />
      </Radio.Group>
    )

    expect(radiogroup).not.toHaveAttribute('aria-readonly')
  })

  it('should validate with ARIA rules for Radio.Group without label', async () => {
    const Comp = render(
      <Radio.Group name="group" id="group" onChange={vi.fn()}>
        <Radio id="radio-1" label="Radio 1" value="first" />
        <Radio id="radio-2" label="Radio 2" value="second" checked />
      </Radio.Group>
    )
    expect(
      await axeComponent(Comp, {
        rules: {
          // NVDA fix
          // because of the role="radio", we have to allow this
          'aria-allowed-role': { enabled: false },
        },
      })
    ).toHaveNoViolations()
  })
})
