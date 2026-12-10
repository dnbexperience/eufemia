/**
 * Checkbox Test
 *
 */

import { Activity, act, useRef, useState } from 'react'
import type { ReactElement, RefObject } from 'react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import {
  render,
  screen,
  cleanup,
  fireEvent,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeComponent, loadScss } from '../../../core/test-utils/testSetup'
import type { CheckboxProps } from '../Checkbox'
import Checkbox from '../Checkbox'
import { Provider } from '../../../shared'

const props: CheckboxProps = {
  label: 'checkbox',
}

describe('Checkbox component', () => {
  it('has correct state after "change" trigger', () => {
    const { rerender } = render(<Checkbox {...props} />)

    // default checked value has to be false
    expect(
      (screen.getByRole('checkbox') as HTMLInputElement).checked
    ).toBe(false)

    screen.getByRole('checkbox').click()
    expect(
      (screen.getByRole('checkbox') as HTMLInputElement).checked
    ).toBe(true)

    screen.getByRole('checkbox').click()
    expect(
      (screen.getByRole('checkbox') as HTMLInputElement).checked
    ).toBe(false)

    // also check if getDerivedStateFromProps sets the state as expected
    rerender(<Checkbox {...props} checked={true} />)

    expect(
      (screen.getByRole('checkbox') as HTMLInputElement).checked
    ).toBe(true)

    const value = 'new value'
    rerender(<Checkbox {...props} checked={true} value={value} />)
    expect((screen.getByRole('checkbox') as HTMLInputElement).value).toBe(
      value
    )
  })

  it('should return "checked" and "event" from onChange event', async () => {
    const onChange = vi.fn()
    render(<Checkbox onChange={onChange} value="foo" />)

    const checkbox = document.querySelector('input')
    await userEvent.click(checkbox)

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        checked: true,
        event: expect.objectContaining({
          target: expect.objectContaining({ value: 'foo' }),
        }),
      })
    )
  })

  it('calls focus with preventScroll when clicking', async () => {
    render(<Checkbox {...props} />)

    const checkbox = screen.getByRole('checkbox') as HTMLInputElement
    const focusSpy = vi.spyOn(checkbox, 'focus')

    await userEvent.click(checkbox)

    // Wait for the focus to be called (it happens after state update)
    await waitFor(() => {
      expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true })
    })

    focusSpy.mockRestore()
  })

  it('should not change the state when calling preventDefault on the onClick event when default value is true', async () => {
    const onClick = vi.fn((event) => {
      event.preventDefault()
    })
    const onChange = vi.fn()

    render(
      <Checkbox checked={false} onClick={onClick} onChange={onChange} />
    )

    const checkbox = document.querySelector('input')
    expect(checkbox.checked).toBe(false)

    await userEvent.click(checkbox)

    expect(checkbox.checked).toBe(false)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenLastCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({
          checked: false,
        }),
      })
    )

    await userEvent.click(checkbox)

    expect(checkbox.checked).toBe(false)
    expect(onClick).toHaveBeenCalledTimes(2)
    expect(onClick).toHaveBeenLastCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({
          checked: false,
        }),
      })
    )

    userEvent.type(checkbox, '{Space}')

    expect(checkbox.checked).toBe(false)
    expect(onClick).toHaveBeenCalledTimes(2)
    expect(onClick).toHaveBeenLastCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({
          checked: false,
        }),
      })
    )

    userEvent.type(checkbox, '{Space}')

    expect(checkbox.checked).toBe(false)
    expect(onClick).toHaveBeenCalledTimes(2)
    expect(onClick).toHaveBeenLastCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({
          checked: false,
        }),
      })
    )

    expect(onChange).toHaveBeenCalledTimes(0)
  })

  it('should not change the state when calling preventDefault on the onClick event', async () => {
    const onClick = vi.fn((event) => {
      event.preventDefault()
    })
    const onChange = vi.fn()

    render(<Checkbox onClick={onClick} onChange={onChange} />)

    const checkbox = document.querySelector('input')
    expect(checkbox.checked).toBe(false)

    await userEvent.click(checkbox)

    expect(checkbox.checked).toBe(false)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenLastCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({
          checked: false,
        }),
      })
    )

    await userEvent.click(checkbox)

    expect(checkbox.checked).toBe(false)
    expect(onClick).toHaveBeenCalledTimes(2)
    expect(onClick).toHaveBeenLastCalledWith(
      expect.objectContaining({
        target: expect.objectContaining({
          checked: false,
        }),
      })
    )

    expect(onChange).toHaveBeenCalledTimes(0)
  })

  it('should not change the state when readOnly is true', async () => {
    render(<Checkbox readOnly />)

    const checkbox = document.querySelector('input')
    expect(checkbox.checked).toBe(false)

    await userEvent.click(checkbox)

    expect(checkbox.checked).toBe(false)

    await userEvent.click(checkbox)

    expect(checkbox.checked).toBe(false)

    fireEvent.change(checkbox, { target: { checked: true } })

    // We can't prevent the change when using fireEvent.change
    expect(checkbox.checked).toBe(true)
  })

  it('should not visually flip when custom preventDefault is called in onClick', async () => {
    const onChange = vi.fn()

    const Controlled = () => {
      const [checked, setChecked] = useState(false)

      return (
        <Checkbox
          checked={checked}
          onChange={({ checked }) => {
            onChange(checked)
            setChecked(checked)
          }}
          onClick={({ preventDefault }) => {
            preventDefault()
          }}
        />
      )
    }

    render(<Controlled />)

    const input = document.querySelector('input')

    await userEvent.click(input)
    expect(input.checked).toBe(false)
    expect(onChange).not.toHaveBeenCalled()

    await userEvent.click(input)
    expect(input.checked).toBe(false)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('should allow normal toggling when custom preventDefault is not called in onClick', async () => {
    const onChange = vi.fn()

    const Controlled = () => {
      const [checked, setChecked] = useState(false)

      return (
        <Checkbox
          checked={checked}
          onChange={({ checked }) => {
            onChange(checked)
            setChecked(checked)
          }}
          onClick={() => {
            // onClick present but not calling preventDefault
          }}
        />
      )
    }

    render(<Controlled />)

    const input = document.querySelector('input')

    await userEvent.click(input)
    expect(input.checked).toBe(true)
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('has "onChange" event which will trigger on an input change', () => {
    const myEvent = vi.fn()
    render(<Checkbox onChange={myEvent} checked={false} />)
    screen.getByRole('checkbox').click()

    expect(myEvent.mock.calls.length).toBe(1)
    expect(myEvent.mock.calls[0][0]).toHaveProperty('checked')
    expect(myEvent.mock.calls[0][0].checked).toBe(true)
  })

  it('renders the check mark with a 1.5px stroke', () => {
    render(<Checkbox checked />)

    // The 16-unit viewBox renders at 12px, so 2 units give a 1.5px stroke
    const path = document.querySelector('.dnb-checkbox__gfx path')
    expect(path).toHaveAttribute('d', 'M1 10L5 14L15 2')
    expect(path).toHaveAttribute('stroke-width', '2')
  })

  it('renders the large check mark at the Figma size', () => {
    render(<Checkbox size="large" checked />)

    // 16.8x14.4px, centered in the 24px icon of the 32px box
    const path = document.querySelector('.dnb-checkbox__gfx path')
    expect(path).toHaveAttribute('d', 'M3.6 14.4L8.4 19.2L20.4 4.8')
    expect(path).toHaveAttribute('stroke-width', '1.5')
  })

  describe('controlled vs uncontrolled', () => {
    const ControlledVsUncontrolled = () => {
      const [checked, setChecked] = useState(true)
      const [random, setRandom] = useState(null)

      return (
        <>
          <Checkbox
            checked={checked}
            onChange={({ checked }) => setChecked(checked)}
          />
          <button id="set-state" onClick={() => setChecked(true)} />
          <button
            id="reset-undefined"
            onClick={() => setChecked(undefined)}
          />
          <button id="reset-null" onClick={() => setChecked(null)} />
          <button id="rerender" onClick={() => setRandom(Math.random())} />
          <code>{JSON.stringify({ checked, random })}</code>
        </>
      )
    }

    it('handles re-render + default state', () => {
      render(<ControlledVsUncontrolled />)

      fireEvent.click(document.querySelector('button#rerender'))
      expect(document.querySelector('input').checked).toBe(true)
      cleanup()
    })

    it('changes to false', () => {
      render(<ControlledVsUncontrolled />)

      fireEvent.click(document.querySelector('input'))
      expect(document.querySelector('input').checked).toBe(false)
      cleanup()
    })

    it('handles set it to true', () => {
      render(<ControlledVsUncontrolled />)

      fireEvent.click(document.querySelector('input'))
      fireEvent.click(document.querySelector('button#set-state'))
      expect(document.querySelector('input').checked).toBe(true)
      cleanup()
    })
    it('handles reset it with undefined to false', () => {
      render(<ControlledVsUncontrolled />)

      fireEvent.click(document.querySelector('button#reset-undefined'))

      expect(document.querySelector('input').checked).toBe(false)

      cleanup()
    })
    it('handles set to true + reset it with null to false', () => {
      render(<ControlledVsUncontrolled />)

      fireEvent.click(document.querySelector('button#set-state'))
      fireEvent.click(document.querySelector('button#reset-null'))

      expect(document.querySelector('input').checked).toBe(false)

      cleanup()
    })

    it('handles re-render + still false', async () => {
      render(<ControlledVsUncontrolled />)

      userEvent.click(document.querySelector('button#rerender'))

      waitFor(() => {
        expect(document.querySelector('input').checked).toBe(false)
      })

      cleanup()
    })
  })

  it('has a disabled attribute, once we set disabled to true', () => {
    render(<Checkbox disabled={true} />)

    expect(
      (screen.getByRole('checkbox') as HTMLInputElement).disabled
    ).toBe(true)
  })

  it('gives the label the {id}-label id by default', () => {
    render(<Checkbox id="checkbox" label="Label" />)

    expect(document.querySelector('label')).toHaveAttribute(
      'id',
      'checkbox-label'
    )
  })

  it('uses labelId as the id of the label', () => {
    render(<Checkbox id="checkbox" label="Label" labelId="custom-label" />)

    const label = document.querySelector('label')
    expect(label).toHaveAttribute('id', 'custom-label')
    expect(label).toHaveAttribute('for', 'checkbox')
    expect(document.querySelector('input')).not.toHaveAttribute('labelId')
    expect(document.querySelector('input')).not.toHaveAttribute('labelid')
  })

  it('sets aria-invalid when status is an error', () => {
    const { rerender } = render(<Checkbox status="status" />)
    expect(document.querySelector('input')).toHaveAttribute(
      'aria-invalid',
      'true'
    )

    rerender(<Checkbox status="status" statusState="warning" />)
    expect(document.querySelector('input')).not.toHaveAttribute(
      'aria-invalid'
    )
  })

  it('uses dark surface styling from Theme context', () => {
    render(
      <Provider theme={{ surface: 'dark' }}>
        <Checkbox disabled />
      </Provider>
    )

    expect(document.querySelector('.dnb-checkbox')).toHaveClass(
      'dnb-checkbox--surface-dark'
    )
  })

  it('should support spacing props', () => {
    render(<Checkbox top="2rem" />)

    const element = document.querySelector('.dnb-checkbox')

    expect(element).toHaveClass(
      'dnb-checkbox dnb-form-component dnb-space__top--large',
      { exact: true }
    )
  })

  it('should inherit formElement vertical label', () => {
    render(
      <Provider
        formElement={{ labelDirection: 'vertical', disabled: true }}
      >
        <Checkbox label="Label" />
      </Provider>
    )

    const element = document.querySelector('.dnb-checkbox')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )
    const inputElement = document.querySelector('.dnb-checkbox input')
    const inputAttributes = Array.from(inputElement.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['class'])
    expect(inputAttributes).toEqual([
      'id',
      'class',
      'disabled',
      'aria-disabled',
      'type',
      'value',
      'name',
    ])
    expect(element).toHaveClass(
      'dnb-checkbox dnb-form-component dnb-checkbox--label-position-right',
      { exact: true }
    )
    expect(inputElement).toHaveClass('dnb-checkbox__input', {
      exact: true,
    })
  })

  it('should not show a skeleton when the Provider only sets other Checkbox props', () => {
    render(
      <Provider Checkbox={{ size: 'large' }}>
        <Checkbox label="Label" />
      </Provider>
    )

    const element = document.querySelector('.dnb-checkbox')
    expect(element).toHaveClass('dnb-checkbox--large')
    expect(element).not.toHaveClass('dnb-skeleton')
    expect(document.querySelector('input')).not.toBeDisabled()
  })

  it('should show a skeleton from the Provider skeleton property', () => {
    render(
      <Provider skeleton>
        <Checkbox label="Label" />
      </Provider>
    )

    expect(document.querySelector('.dnb-checkbox')).toHaveClass(
      'dnb-skeleton'
    )
    expect(document.querySelector('input')).toBeDisabled()
  })

  it('should show a skeleton from the Provider Checkbox skeleton property', () => {
    render(
      <Provider Checkbox={{ skeleton: true }}>
        <Checkbox label="Label" />
      </Provider>
    )

    expect(document.querySelector('.dnb-checkbox')).toHaveClass(
      'dnb-skeleton'
    )
    expect(document.querySelector('input')).toBeDisabled()
  })

  it('should let the Provider Checkbox properties override formElement', () => {
    render(
      <Provider
        formElement={{ skeleton: true, disabled: true }}
        Checkbox={{ skeleton: false, disabled: false }}
      >
        <Checkbox label="Label" />
      </Provider>
    )

    expect(document.querySelector('.dnb-checkbox')).not.toHaveClass(
      'dnb-skeleton'
    )
    expect(document.querySelector('input')).not.toBeDisabled()
  })

  it('should validate with ARIA rules', async () => {
    const Comp = render(<Checkbox {...props} />)
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })

  it('gets valid ref element', () => {
    let ref: RefObject<HTMLInputElement>

    function MockComponent() {
      ref = useRef<HTMLInputElement | null>(null)
      return <Checkbox id="unique" ref={ref} />
    }

    render(<MockComponent />)

    expect(ref.current.getAttribute('id')).toBe('unique')
    expect(ref.current.classList).toContain('dnb-checkbox__input')
    expect(ref.current.tagName).toBe('INPUT')
  })

  it('gets valid element when ref is function', () => {
    const ref: RefObject<HTMLInputElement | null> = { current: null }

    const refFn = (elem: HTMLInputElement) => {
      ref.current = elem
    }

    render(<Checkbox id="unique" ref={refFn} />)

    expect(ref.current.getAttribute('id')).toBe('unique')
    expect(ref.current.classList).toContain('dnb-checkbox__input')
    expect(ref.current.tagName).toBe('INPUT')
  })

  it('should use span element if defined', () => {
    render(<Checkbox element="span" />)
    expect(document.querySelector('.dnb-checkbox__input').tagName).toBe(
      'SPAN'
    )
    expect(
      document.querySelector('.dnb-checkbox__input').getAttribute('type')
    ).toBe('checkbox')
  })
  describe('Indeterminate state', () => {
    it('renders indeterminate state', () => {
      render(<Checkbox indeterminate />)

      expect(
        document.querySelector('.dnb-checkbox__indeterminate')
      ).toBeInTheDocument()
    })

    it('changes to no longer indeterminate when clicking indeterminate state', () => {
      const mockOnChange = vi.fn()
      render(<Checkbox indeterminate onChange={mockOnChange} />)

      screen.getByRole('checkbox').click()

      expect(mockOnChange).toHaveBeenCalledWith(
        expect.not.objectContaining({ indeterminate: true })
      )

      expect(screen.getByRole('checkbox')).not.toHaveClass(
        '.dnb-checkbox__indeterminate'
      )
    })

    it('sets the input indeterminate when setting indeterminate true', () => {
      render(<Checkbox indeterminate />)

      expect(
        (screen.getByRole('checkbox') as HTMLInputElement).indeterminate
      ).toBe(true)
    })

    it('sets the input indeterminate to false when clicking an indeterminate checkbox', () => {
      render(<Checkbox indeterminate />)

      screen.getByRole('checkbox').click()

      expect(
        (screen.getByRole('checkbox') as HTMLInputElement).indeterminate
      ).toBe(false)
    })
  })

  // The numpad Enter key has the same key, but another code
  it.each([
    { keyName: 'Enter', code: 'Enter' },
    { keyName: 'numpad Enter', code: 'NumpadEnter' },
  ])('should toggle on $keyName and call onClick', ({ code }) => {
    const onClick = vi.fn()
    const onChange = vi.fn()
    render(<Checkbox onClick={onClick} onChange={onChange} />)

    const input = document.querySelector('input')
    fireEvent.keyDown(input, { key: 'Enter', code })

    expect(input.checked).toBe(true)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ checked: true })
    )
  })

  it('should not toggle on Enter when onClick calls preventDefault', async () => {
    const onChange = vi.fn()
    render(
      <Checkbox
        onClick={({ preventDefault }) => preventDefault()}
        onChange={onChange}
      />
    )

    const input = document.querySelector('input')
    input.focus()
    await userEvent.keyboard('{Enter}')

    expect(input.checked).toBe(false)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('sets the input indeterminate to false on Enter, as a click does', () => {
    render(<Checkbox indeterminate />)

    const input = document.querySelector('input')
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' })

    expect(input.checked).toBe(true)
    expect(input.indeterminate).toBe(false)
  })

  // One key press must not change the checkbox and send the form at once.
  // Enter never submits the form, also when the checkbox does not change.
  it.each([{ readOnly: false }, { readOnly: true }])(
    'should not submit the form on Enter when readOnly is $readOnly',
    async ({ readOnly }) => {
      const onSubmit = vi.fn((event) => event.preventDefault())
      const onChange = vi.fn()
      render(
        <form onSubmit={onSubmit}>
          <Checkbox readOnly={readOnly} onChange={onChange} />
          <button type="submit">Submit</button>
        </form>
      )

      const input = document.querySelector('input')
      input.focus()
      await userEvent.keyboard('{Enter}')

      expect(onChange).toHaveBeenCalledTimes(readOnly ? 0 : 1)
      expect(onSubmit).not.toHaveBeenCalled()

      // Control: the form can be submitted
      await userEvent.click(document.querySelector('button'))
      expect(onSubmit).toHaveBeenCalledTimes(1)
    }
  )

  it('should call onKeyDown given as a property', () => {
    const onKeyDown = vi.fn()
    const onChange = vi.fn()
    render(<Checkbox onKeyDown={onKeyDown} onChange={onChange} />)

    fireEvent.keyDown(document.querySelector('input'), { key: 'Enter' })

    expect(onKeyDown).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('should not toggle on Enter when onKeyDown prevents default', () => {
    const onChange = vi.fn()
    render(
      <Checkbox
        onKeyDown={(event) => event.preventDefault()}
        onChange={onChange}
      />
    )

    fireEvent.keyDown(document.querySelector('input'), { key: 'Enter' })

    expect(onChange).toHaveBeenCalledTimes(0)
  })

  it.each([
    { checked: false, keyName: 'Enter', key: '{Enter}' },
    { checked: true, keyName: 'Enter', key: '{Enter}' },
    { checked: false, keyName: 'Space', key: ' ' },
    { checked: true, keyName: 'Space', key: ' ' },
  ])(
    'should not toggle on $keyName when readOnly and checked is $checked',
    async ({ checked, key }) => {
      const onChange = vi.fn()
      render(<Checkbox readOnly checked={checked} onChange={onChange} />)

      const input = document.querySelector('input')
      input.focus()
      await userEvent.keyboard(key)

      // Enter clicks the input, so readOnly blocks it as it blocks Space (#9754)
      expect(input.checked).toBe(checked)
      expect(onChange).toHaveBeenCalledTimes(0)
    }
  )

  it('should call onKeyUp given as a property', () => {
    const onKeyUp = vi.fn()
    render(<Checkbox onKeyUp={onKeyUp} />)

    fireEvent.keyUp(document.querySelector('input'), { key: 'Enter' })

    expect(onKeyUp).toHaveBeenCalledTimes(1)
  })
})

describe('Checkbox with server-rendered markup', () => {
  // The user changes the checkbox before the JavaScript has loaded
  const hydrateAfterChange = (element: ReactElement) => {
    const container = document.createElement('div')
    container.innerHTML = renderToString(element)
    document.body.appendChild(container)
    container.querySelector('input').checked = true

    let root: ReturnType<typeof hydrateRoot>
    act(() => {
      root = hydrateRoot(container, element)
    })

    return {
      input: container.querySelector('input'),
      unmount: () => {
        act(() => root.unmount())
        container.remove()
      },
    }
  }

  it('should report a change made before hydration', () => {
    const onChange = vi.fn()
    const { input, unmount } = hydrateAfterChange(
      <Checkbox label="Label" onChange={onChange} />
    )

    expect(input.checked).toBe(true)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ checked: true })
    )

    fireEvent.click(input)

    expect(input.checked).toBe(false)
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ checked: false })
    )

    unmount()
  })

  it('should give the change handler the input as currentTarget', () => {
    const onChange = vi.fn(({ event }) => event.currentTarget.checked)
    const { input, unmount } = hydrateAfterChange(
      <Checkbox label="Label" onChange={onChange} />
    )

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].event.target).toBe(input)
    expect(onChange.mock.calls[0][0].event.currentTarget).toBe(input)
    expect(onChange.mock.results[0]).toEqual({
      type: 'return',
      value: true,
    })

    unmount()
  })

  it('should undo a change made before hydration when readOnly', () => {
    const onChange = vi.fn()
    const { input, unmount } = hydrateAfterChange(
      <Checkbox label="Label" readOnly onChange={onChange} />
    )

    expect(input.checked).toBe(false)
    expect(onChange).not.toHaveBeenCalled()

    unmount()
  })

  it('should call onClick before it reports a change made before hydration', () => {
    const calls: string[] = []
    const onClick = vi.fn(({ event }) => {
      calls.push('onClick')
      return event.target
    })
    const onChange = vi.fn(() => calls.push('onChange'))
    const { input, unmount } = hydrateAfterChange(
      <Checkbox label="Label" onClick={onClick} onChange={onChange} />
    )

    expect(input.checked).toBe(true)
    expect(calls).toEqual(['onClick', 'onChange'])
    expect(onClick).toHaveBeenLastCalledWith(
      expect.objectContaining({ checked: false, target: input })
    )
    expect(onClick.mock.results[0]).toEqual({
      type: 'return',
      value: input,
    })
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ checked: true })
    )

    unmount()
  })

  it('should undo a change made before hydration when onClick calls preventDefault', async () => {
    const onClick = vi.fn(({ preventDefault }) => preventDefault())
    const onChange = vi.fn()
    const { input, unmount } = hydrateAfterChange(
      <Checkbox label="Label" onClick={onClick} onChange={onChange} />
    )

    expect(input.checked).toBe(false)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenLastCalledWith(
      expect.objectContaining({ checked: false })
    )
    expect(onChange).not.toHaveBeenCalled()

    // One more vetoed click after hydration
    await userEvent.click(input)

    expect(input.checked).toBe(false)
    expect(onClick).toHaveBeenCalledTimes(2)
    expect(onClick).toHaveBeenLastCalledWith(
      expect.objectContaining({ checked: false })
    )
    expect(onChange).not.toHaveBeenCalled()

    unmount()
  })

  it('should not report a change on mount when rendered as a non-input element', () => {
    const onClick = vi.fn()
    const onChange = vi.fn()
    render(
      <Checkbox
        label="Label"
        element="span"
        onClick={onClick}
        onChange={onChange}
      />
    )

    expect(onClick).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('should give the handlers events with nativeEvent and persist', () => {
    const onClick = vi.fn(({ event }) => {
      event.persist()
      return event.nativeEvent.type
    })
    const onChange = vi.fn(({ event }) => {
      event.persist()
      return event.nativeEvent.type
    })
    const { unmount } = hydrateAfterChange(
      <Checkbox label="Label" onClick={onClick} onChange={onChange} />
    )

    expect(onClick.mock.results[0]).toEqual({
      type: 'return',
      value: 'click',
    })
    expect(onChange.mock.results[0]).toEqual({
      type: 'return',
      value: 'change',
    })

    unmount()
  })

  it('should give the handlers events with isDefaultPrevented and isPropagationStopped', () => {
    const onClick = vi.fn(({ event }) => [
      event.isDefaultPrevented(),
      event.isPropagationStopped(),
    ])
    const onChange = vi.fn(({ event }) => {
      event.stopPropagation()
      return [event.isDefaultPrevented(), event.isPropagationStopped()]
    })
    const { unmount } = hydrateAfterChange(
      <Checkbox label="Label" onClick={onClick} onChange={onChange} />
    )

    expect(onClick.mock.results[0]).toEqual({
      type: 'return',
      value: [false, false],
    })
    expect(onChange.mock.results[0]).toEqual({
      type: 'return',
      value: [false, true],
    })

    unmount()
  })

  it('should mark the click event as default prevented when onClick calls preventDefault', () => {
    const onClick = vi.fn(({ event, preventDefault }) => {
      preventDefault()
      return event.isDefaultPrevented()
    })
    const { input, unmount } = hydrateAfterChange(
      <Checkbox label="Label" onClick={onClick} />
    )

    expect(input.checked).toBe(false)
    expect(onClick.mock.results[0]).toEqual({
      type: 'return',
      value: true,
    })

    unmount()
  })

  it('should give onClick the click event fields at the top level, like a click after hydration', () => {
    const onClick = vi.fn()
    const { input, unmount } = hydrateAfterChange(
      <Checkbox label="Label" onClick={onClick} />
    )

    fireEvent.click(input)

    expect(onClick).toHaveBeenCalledTimes(2)
    for (const [args] of onClick.mock.calls) {
      expect(args.type).toBe('click')
      expect(args.timeStamp).toEqual(expect.any(Number))
      expect(args.nativeEvent).toBe(args.event.nativeEvent)
      expect(args.isDefaultPrevented()).toBe(false)
      expect(args.isPropagationStopped()).toBe(false)
      expect(args.button).toBe(0)
      expect(args.shiftKey).toBe(false)
      expect(args.getModifierState('Shift')).toBe(false)
    }

    unmount()
  })

  it('should let onClick veto a primary button click, before and after hydration', async () => {
    const onClick = vi.fn(({ button, preventDefault }) => {
      if (button === 0) {
        preventDefault()
      }
    })
    const onChange = vi.fn()
    const { input, unmount } = hydrateAfterChange(
      <Checkbox label="Label" onClick={onClick} onChange={onChange} />
    )

    expect(input.checked).toBe(false)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onChange).not.toHaveBeenCalled()

    await userEvent.click(input)

    expect(input.checked).toBe(false)
    expect(onClick).toHaveBeenCalledTimes(2)
    expect(onChange).not.toHaveBeenCalled()

    unmount()
  })

  it('should not report a change when hidden content with a changed checked prop is shown again', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Activity mode="visible">
        <Checkbox label="Label" checked={false} onChange={onChange} />
      </Activity>
    )

    rerender(
      <Activity mode="hidden">
        <Checkbox label="Label" checked onChange={onChange} />
      </Activity>
    )
    rerender(
      <Activity mode="visible">
        <Checkbox label="Label" checked onChange={onChange} />
      </Activity>
    )

    expect(document.querySelector('input').checked).toBe(true)
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('Checkbox scss', () => {
  it('shows the box and the marks in forced colors mode', () => {
    const css = loadScss(require.resolve('../style/dnb-checkbox.scss'))

    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-checkbox__button \{\s*outline: var\(--checkbox-border-width, var\(--checkbox-border-width--default\)\) solid transparent;/
    )
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-checkbox__gfx \{\s*forced-color-adjust: auto;/
    )
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-checkbox__input ~ \.dnb-checkbox__indeterminate \{\s*background-color: CanvasText !important;/
    )
  })

  it('shows disabled checkboxes with the disabled text color in forced colors mode', () => {
    const css = loadScss(require.resolve('../style/dnb-checkbox.scss'))

    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-checkbox__input\[disabled\] ~ \.dnb-checkbox__button \{\s*outline-color: GrayText;/
    )
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-checkbox__input\[disabled\]:checked ~ \.dnb-checkbox__gfx,\s*\.dnb-checkbox__input\[disabled\]\[data-checked=['"]?true['"]?\] ~ \.dnb-checkbox__gfx \{\s*color: GrayText;/
    )
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-checkbox__input\[disabled\]:indeterminate ~ \.dnb-checkbox__indeterminate \{\s*background-color: GrayText !important;/
    )
  })

  it('should match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })
})
