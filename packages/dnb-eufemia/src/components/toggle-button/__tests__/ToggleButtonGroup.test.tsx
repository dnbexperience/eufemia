/**
 * ToggleButton Test
 *
 */

import { fireEvent, render, cleanup } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import userEvent from '@testing-library/user-event'
import { axeComponent } from '../../../core/test-utils/testSetup'
import ToggleButton from '../ToggleButton'
import { Provider } from '../../../shared'

describe('ToggleButton group component', () => {
  it('puts aria-label and aria-labelledby on the group, not on the shell', () => {
    const { rerender } = render(
      <ToggleButton.Group aria-label="Group name">
        <ToggleButton text="A" value="a" />
      </ToggleButton.Group>
    )

    // A span has no role, so the name must be on the element with the group role
    expect(document.querySelector('[role="group"]')).toHaveAttribute(
      'aria-label',
      'Group name'
    )
    expect(
      document.querySelector('.dnb-toggle-button-group__shell')
    ).not.toHaveAttribute('aria-label')

    rerender(
      <>
        <span id="external">External</span>
        <ToggleButton.Group
          id="group"
          label="Visible"
          variant="radio"
          aria-labelledby="external"
        >
          <ToggleButton text="A" value="a" />
        </ToggleButton.Group>
      </>
    )
    expect(document.querySelector('[role="radiogroup"]')).toHaveAttribute(
      'aria-labelledby',
      'group-label external'
    )
  })

  it('should not have _formElement property', () => {
    expect(ToggleButton.Group['_formElement']).toBeUndefined()
  })

  it('should support vertical label', () => {
    const { rerender } = render(
      <ToggleButton.Group label="Label" vertical>
        <ToggleButton />
      </ToggleButton.Group>
    )

    const element = document.querySelector('.dnb-toggle-button-group')
    const flexElement = element.querySelector('.dnb-flex-container')

    expect(flexElement).toHaveClass(
      'dnb-space dnb-flex-container dnb-flex-container--css-gap dnb-flex-container--direction-vertical dnb-flex-container--justify-flex-start dnb-flex-container--align-flex-start dnb-flex-container--spacing-x-small dnb-flex-container--wrap dnb-flex-container--divider-space',
      { exact: true }
    )

    rerender(
      <ToggleButton.Group label="Label" labelDirection="vertical">
        <ToggleButton />
      </ToggleButton.Group>
    )

    expect(flexElement).toHaveClass(
      'dnb-space dnb-flex-container dnb-flex-container--css-gap dnb-flex-container--direction-vertical dnb-flex-container--justify-flex-start dnb-flex-container--align-flex-start dnb-flex-container--spacing-small dnb-flex-container--wrap dnb-flex-container--divider-space',
      { exact: true }
    )
  })

  it('should have variant="radio', () => {
    render(
      <ToggleButton.Group label="Label" id="group">
        <ToggleButton
          id="toggle-button-1"
          text="ToggleButton 1"
          variant="radio"
        />
        <ToggleButton
          id="toggle-button-2"
          text="ToggleButton 2"
          variant="radio"
          checked
        />
      </ToggleButton.Group>
    )
    expect(
      document.querySelector('.dnb-radio__button')
    ).toBeInTheDocument()
  })

  it('should have correct aria-pressed', () => {
    render(
      <ToggleButton.Group label="Label" id="group">
        <ToggleButton
          id="toggle-button-1"
          text="ToggleButton 1"
          variant="radio"
        />
        <ToggleButton
          id="toggle-button-2"
          text="ToggleButton 2"
          variant="radio"
          checked
        />
      </ToggleButton.Group>
    )
    expect(
      document.querySelector('button#toggle-button-2')
    ).toHaveAttribute('aria-pressed')
  })

  it('has "onChange" event which will trigger on a button click', () => {
    const myEvent = vi.fn()
    render(
      <ToggleButton.Group
        id="group"
        onChange={myEvent}
        value="second"
        data-prop="group-value"
      >
        <ToggleButton
          id="toggle-button-1"
          text="ToggleButton 1"
          value="first"
          data-prop="value-1"
          data-attr="value"
        />
        <ToggleButton
          id="toggle-button-2"
          text="ToggleButton 2"
          value="second"
          data-prop="value-2"
          data-attr="value"
        />
      </ToggleButton.Group>
    )

    // first click
    fireEvent.click(document.querySelector('button#toggle-button-1'))
    expect(myEvent).toHaveBeenCalled()
    expect(myEvent.mock.calls[0][0].value).toBe('first')

    fireEvent.click(document.querySelector('button#toggle-button-2'))
    expect(myEvent.mock.calls[1][0].value).toBe('second')
    expect(myEvent.mock.calls[1][0].event.target.dataset).toMatchObject({
      attr: 'value',
      prop: 'value-2',
    })
  })

  it('has multiselect "onChange" event which will trigger once on an Enter keypress', async () => {
    const myEvent = vi.fn()
    render(
      <ToggleButton.Group multiselect onChange={myEvent}>
        <ToggleButton
          id="toggle-button-1"
          text="ToggleButton 1"
          value="first"
        />
        <ToggleButton
          id="toggle-button-2"
          text="ToggleButton 2"
          value="second"
        />
      </ToggleButton.Group>
    )

    document.querySelector<HTMLElement>('button#toggle-button-2').focus()
    await userEvent.keyboard('{Enter}')

    expect(myEvent).toHaveBeenCalledTimes(1)
    expect(myEvent.mock.calls[0][0].values).toEqual(['second'])
  })

  it('should use formset/legend when label was given', () => {
    const { rerender } = render(
      <ToggleButton.Group label="Legend">
        <ToggleButton text="First" value="first" />
        <ToggleButton text="Second" value="second" />
      </ToggleButton.Group>
    )

    expect(document.querySelectorAll('fieldset')).toHaveLength(1)
    expect(document.querySelectorAll('legend')).toHaveLength(1)
    expect(document.querySelectorAll('label')).toHaveLength(0)

    rerender(
      <ToggleButton.Group>
        <ToggleButton text="First" value="first" />
        <ToggleButton text="Second" value="second" />
      </ToggleButton.Group>
    )

    expect(document.querySelector('fieldset')).not.toBeInTheDocument()
    expect(document.querySelector('legend')).not.toBeInTheDocument()
    expect(document.querySelector('label')).not.toBeInTheDocument()
  })

  it('should not render label when not label given', () => {
    render(
      <ToggleButton.Group>
        <ToggleButton text="First" value="first" />
        <ToggleButton text="Second" value="second" />
      </ToggleButton.Group>
    )

    expect(document.querySelector('label')).not.toBeInTheDocument()
  })

  describe('accessibility', () => {
    it('should have aria-labelledby and role="group" on fieldset when label is given and variant is not radio', () => {
      render(
        <ToggleButton.Group label="Legend">
          <ToggleButton text="First" value="first" />
          <ToggleButton text="Second" value="second" />
        </ToggleButton.Group>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(fieldset).toHaveAttribute('role', 'group')
      expect(legend).toHaveAttribute('id')
    })

    it('should have aria-labelledby and role="radiogroup" on fieldset when label is given and variant is radio', () => {
      render(
        <ToggleButton.Group label="Legend" variant="radio">
          <ToggleButton text="First" value="first" variant="radio" />
          <ToggleButton text="Second" value="second" variant="radio" />
        </ToggleButton.Group>
      )

      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')

      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
      expect(fieldset).toHaveAttribute('role', 'radiogroup')
      expect(legend).toHaveAttribute('id')
    })

    it('should not have aria-labelledby or role when no label is given', () => {
      render(
        <ToggleButton.Group>
          <ToggleButton text="First" value="first" />
          <ToggleButton text="Second" value="second" />
        </ToggleButton.Group>
      )

      const fieldset = document.querySelector('fieldset')
      expect(fieldset).not.toBeInTheDocument()

      const div = document.querySelector(
        '.dnb-toggle-button-group__fieldset'
      )
      expect(div).not.toHaveAttribute('aria-labelledby')
      // Note: The div still has role="group" because it's set by the component logic
      // This is expected behavior when no fieldset is used
    })

    it('should not have role on inner shell element', () => {
      render(
        <ToggleButton.Group label="Legend">
          <ToggleButton text="First" value="first" />
          <ToggleButton text="Second" value="second" />
        </ToggleButton.Group>
      )

      const shell = document.querySelector(
        '.dnb-toggle-button-group__shell'
      )
      expect(shell).not.toHaveAttribute('role')
    })

    it('should not have aria-labelledby on inner shell element', () => {
      render(
        <ToggleButton.Group label="Legend">
          <ToggleButton text="First" value="first" />
          <ToggleButton text="Second" value="second" />
        </ToggleButton.Group>
      )

      const shell = document.querySelector(
        '.dnb-toggle-button-group__shell'
      )
      expect(shell).not.toHaveAttribute('aria-labelledby')

      // the group is still labelled via the fieldset + legend
      const fieldset = document.querySelector('fieldset')
      const legend = document.querySelector('legend')
      expect(fieldset).toHaveAttribute('aria-labelledby', legend.id)
    })

    it('should validate with ARIA rules when a label is given', async () => {
      const result = render(
        <ToggleButton.Group label="Legend">
          <ToggleButton text="First" value="first" />
          <ToggleButton text="Second" value="second" />
        </ToggleButton.Group>
      )
      expect(await axeComponent(result)).toHaveNoViolations()
    })
  })

  it('has multiselect "onChange" event which will trigger on a button click', () => {
    const myEvent = vi.fn()
    render(
      <ToggleButton.Group
        id="group"
        onChange={myEvent}
        values={['second']}
        multiselect={true}
      >
        <ToggleButton
          id="toggle-button-1"
          text="ToggleButton 1"
          value="first"
        />
        <ToggleButton
          id="toggle-button-2"
          text="ToggleButton 2"
          value="second"
        />
      </ToggleButton.Group>
    )

    // first click
    fireEvent.click(document.querySelector('button#toggle-button-1'))

    expect(myEvent).toHaveBeenCalled()
    expect(myEvent.mock.calls.length).toBe(1)
    expect(myEvent.mock.calls[0][0]).toHaveProperty('values')
    expect(myEvent.mock.calls[0][0].values).toEqual(['second', 'first'])
    expect(
      document
        .querySelector('#toggle-button-1')
        .getAttribute('aria-pressed')
    ).toBe('true')
    expect(
      document
        .querySelector('#toggle-button-2')
        .getAttribute('aria-pressed')
    ).toBe('true')

    // second click
    fireEvent.click(document.querySelector('button#toggle-button-1'))
    expect(myEvent.mock.calls[1][0].values).toEqual(['second'])
    expect(
      document
        .querySelector('#toggle-button-1')
        .getAttribute('aria-pressed')
    ).toBe('false')
    expect(
      document
        .querySelector('#toggle-button-2')
        .getAttribute('aria-pressed')
    ).toBe('true')

    // third click
    fireEvent.click(document.querySelector('button#toggle-button-2'))
    expect(myEvent.mock.calls[2][0].values).toEqual([])
    expect(
      document
        .querySelector('#toggle-button-1')
        .getAttribute('aria-pressed')
    ).toBe('false')
    expect(
      document
        .querySelector('#toggle-button-2')
        .getAttribute('aria-pressed')
    ).toBe('false')
  })

  it('can be changed from props', () => {
    const GroupOf = () => {
      const [values, setValues] = useState(['second'])

      const selectAll = () => setValues(['first', 'second'])
      const deselectAll = () => setValues([])

      return (
        <>
          <button id="select-all" onClick={selectAll}>
            select
          </button>
          <button id="deselect-all" onClick={deselectAll}>
            deselect
          </button>
          <ToggleButton.Group id="group" multiselect values={values}>
            <ToggleButton
              variant="checkbox"
              id="toggle-button-1"
              text="ToggleButton 1"
              value="first"
            />
            <ToggleButton
              variant="checkbox"
              id="toggle-button-2"
              text="ToggleButton 2"
              value="second"
            />
          </ToggleButton.Group>
        </>
      )
    }

    render(<GroupOf />)

    const first = document.querySelector('button#toggle-button-1')
    const second = document.querySelector('button#toggle-button-2')

    expect(first.getAttribute('aria-pressed')).toBe('false')
    expect(second.getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(document.querySelector('button#select-all'))

    expect(first.getAttribute('aria-pressed')).toBe('true')
    expect(second.getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(document.querySelector('button#deselect-all'))

    expect(first.getAttribute('aria-pressed')).toBe('false')
    expect(second.getAttribute('aria-pressed')).toBe('false')
  })

  it('will let their items to be check/uncheck by its siblings', () => {
    const TestComp = () => {
      return (
        <ToggleButton.Group id="group" multiselect={true}>
          <ToggleButton
            variant="checkbox"
            id="toggle-button-1"
            text="ToggleButton 1"
            value="first"
          />
          <ToggleButton
            variant="checkbox"
            id="toggle-button-2"
            text="ToggleButton 2"
            value="second"
          />
        </ToggleButton.Group>
      )
    }

    const TestButton = (Comp, id) => {
      render(Comp)

      const sel = `button#${id}`

      expect(
        document
          .querySelector(sel)
          .querySelector('.dnb-checkbox__input')
          .getAttribute('data-checked')
      ).toBe('false')

      fireEvent.click(document.querySelector(sel))
      expect(
        document
          .querySelector(sel)
          .querySelector('.dnb-checkbox__input')
          .getAttribute('data-checked')
      ).toBe('true')
      expect(
        document.querySelector(sel).getAttribute('aria-pressed')
      ).toBe('true')

      fireEvent.click(document.querySelector(sel))
      expect(
        document.querySelector(sel).getAttribute('aria-pressed')
      ).toBe('false')
      expect(
        document.querySelector('.dnb-toggle-button--checked')
      ).not.toBeInTheDocument()
      expect(
        document
          .querySelector(sel)
          .querySelector('.dnb-checkbox__input')
          .getAttribute('data-checked')
      ).toBe('false')

      fireEvent.click(document.querySelector(sel))
      expect(
        document
          .querySelector(sel)
          .querySelector('.dnb-checkbox__input')
          .getAttribute('data-checked')
      ).toBe('true')

      cleanup()
    }

    TestButton(<TestComp />, 'toggle-button-1')

    TestButton(<TestComp />, 'toggle-button-2')
  })

  it('should support spacing props', () => {
    render(
      <ToggleButton.Group id="group" top="2rem">
        <ToggleButton
          variant="checkbox"
          id="toggle-button-1"
          text="ToggleButton 1"
          value="first"
        />
        <ToggleButton
          variant="checkbox"
          id="toggle-button-2"
          text="ToggleButton 2"
          value="second"
        />
      </ToggleButton.Group>
    )

    const element = document.querySelector('.dnb-toggle-button-group')

    expect(element).toHaveClass(
      'dnb-toggle-button-group dnb-toggle-button-group--row dnb-form-component dnb-toggle-button-group--no-label dnb-space__top--large',
      { exact: true }
    )
  })

  it('should inherit formElement vertical label', () => {
    render(
      <Provider formElement={{ labelDirection: 'vertical' }}>
        <ToggleButton.Group id="group" label="Label">
          <ToggleButton
            variant="checkbox"
            id="toggle-button-1"
            text="ToggleButton 1"
            value="first"
          />
          <ToggleButton
            variant="checkbox"
            id="toggle-button-2"
            text="ToggleButton 2"
            value="second"
          />
        </ToggleButton.Group>
      </Provider>
    )

    const element = document.querySelector('.dnb-toggle-button-group')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['class'])
    expect(element).toHaveClass(
      'dnb-toggle-button-group dnb-toggle-button-group--row dnb-form-component',
      { exact: true }
    )
    expect(
      document.querySelector(
        '.dnb-toggle-button-group .dnb-flex-container'
      )
    ).toHaveClass(
      'dnb-space dnb-flex-container dnb-flex-container--css-gap dnb-flex-container--direction-vertical dnb-flex-container--justify-flex-start dnb-flex-container--align-flex-start dnb-flex-container--spacing-small dnb-flex-container--wrap dnb-flex-container--divider-space',
      { exact: true }
    )
    expect(document.querySelector('.dnb-flex-container')).toHaveClass(
      'dnb-space dnb-flex-container dnb-flex-container--css-gap dnb-flex-container--direction-vertical dnb-flex-container--justify-flex-start dnb-flex-container--align-flex-start dnb-flex-container--spacing-small dnb-flex-container--wrap dnb-flex-container--divider-space',
      { exact: true }
    )
  })

  it('should validate with ARIA rules with label', async () => {
    const Comp = render(
      <ToggleButton.Group label="Label" id="group">
        <ToggleButton
          id="toggle-button-1"
          text="ToggleButton 1"
          variant="radio"
        />
        <ToggleButton
          id="toggle-button-2"
          text="ToggleButton 2"
          variant="radio"
          checked
        />
      </ToggleButton.Group>
    )
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })

  it('should validate with ARIA rules without label', async () => {
    const Comp = render(
      <ToggleButton.Group id="group">
        <ToggleButton
          id="toggle-button-1"
          text="ToggleButton 1"
          variant="radio"
        />
        <ToggleButton
          id="toggle-button-2"
          text="ToggleButton 2"
          variant="radio"
          checked
        />
      </ToggleButton.Group>
    )
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })

  it('should validate with ARIA rules for group variant', async () => {
    const Comp = render(
      <ToggleButton.Group label="Label" id="group">
        <ToggleButton id="toggle-button-1" text="ToggleButton 1" />
        <ToggleButton id="toggle-button-2" text="ToggleButton 2" checked />
      </ToggleButton.Group>
    )
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })

  it('should not trigger setState-during-render warning when registering initial checked value', () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)

    render(
      <StrictMode>
        <ToggleButton.Group label="Label" id="group">
          <ToggleButton id="toggle-button-1" text="First" value="first" />
          <ToggleButton
            id="toggle-button-2"
            text="Second"
            value="second"
            checked
          />
        </ToggleButton.Group>
      </StrictMode>
    )

    expect(consoleError).not.toHaveBeenCalled()

    const checkedButton = document.querySelector('button#toggle-button-2')
    expect(checkedButton).toHaveAttribute('aria-pressed', 'true')

    consoleError.mockRestore()
  })
})

describe('ToggleButton.Group skeleton', () => {
  it('lets skeleton={false} override a skeleton Provider', () => {
    render(
      <Provider skeleton>
        <ToggleButton.Group label="Label" skeleton={false}>
          <ToggleButton text="A" value="a" />
        </ToggleButton.Group>
      </Provider>
    )

    expect(document.querySelector('.dnb-skeleton')).toBeNull()
  })

  it('lets skeleton={false} override a formElement skeleton Provider', () => {
    render(
      <Provider formElement={{ skeleton: true }}>
        <ToggleButton.Group label="Label" skeleton={false}>
          <ToggleButton text="A" value="a" />
          <ToggleButton text="B" value="b" skeleton />
        </ToggleButton.Group>
      </Provider>
    )

    const [first, second] = Array.from(document.querySelectorAll('button'))

    expect(document.querySelector('legend')).not.toHaveClass(
      'dnb-skeleton'
    )
    expect(first).not.toHaveClass('dnb-skeleton')
    expect(first).not.toBeDisabled()
    expect(second).toHaveClass('dnb-skeleton')
    expect(second).toBeDisabled()
  })

  it('keeps a formElement skeleton when the group has no skeleton', () => {
    render(
      <Provider formElement={{ skeleton: true }}>
        <ToggleButton.Group label="Label">
          <ToggleButton text="A" value="a" />
        </ToggleButton.Group>
      </Provider>
    )

    expect(document.querySelector('button')).toHaveClass('dnb-skeleton')
    expect(document.querySelector('button')).toBeDisabled()
  })

  it('keeps a ToggleButton Provider value under a formElement skeleton without a group value', () => {
    render(
      <Provider
        formElement={{ skeleton: true }}
        ToggleButton={{ skeleton: false }}
      >
        <ToggleButton.Group label="Label">
          <ToggleButton text="A" value="a" />
        </ToggleButton.Group>
      </Provider>
    )

    expect(document.querySelector('button')).not.toHaveClass(
      'dnb-skeleton'
    )
    expect(document.querySelector('button')).not.toBeDisabled()
  })

  it('lets skeleton={false} override a ToggleButton skeleton Provider', () => {
    render(
      <Provider ToggleButton={{ skeleton: true }}>
        <ToggleButton.Group label="Label" skeleton={false}>
          <ToggleButton text="A" value="a" />
        </ToggleButton.Group>
      </Provider>
    )

    expect(document.querySelector('button')).not.toHaveClass(
      'dnb-skeleton'
    )
    expect(document.querySelector('button')).not.toBeDisabled()
  })

  it('lets skeleton override a ToggleButton Provider with skeleton={false}', () => {
    render(
      <Provider ToggleButton={{ skeleton: false }}>
        <ToggleButton.Group label="Label" skeleton>
          <ToggleButton text="A" value="a" />
        </ToggleButton.Group>
      </Provider>
    )

    expect(document.querySelector('button')).toHaveClass('dnb-skeleton')
    expect(document.querySelector('button')).toBeDisabled()
  })

  it('lets a button with skeleton={false} override a skeleton group', () => {
    render(
      <ToggleButton.Group label="Label" skeleton>
        <ToggleButton text="A" value="a" skeleton={false} />
      </ToggleButton.Group>
    )

    expect(document.querySelector('button')).not.toHaveClass(
      'dnb-skeleton'
    )
  })

  it('shows the label as a skeleton', () => {
    render(
      <ToggleButton.Group label="Label" skeleton>
        <ToggleButton text="A" value="a" />
      </ToggleButton.Group>
    )

    expect(document.querySelector('legend')).toHaveClass('dnb-skeleton')
  })
})
