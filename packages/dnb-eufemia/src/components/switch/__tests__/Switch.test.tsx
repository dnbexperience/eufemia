/**
 * Switch Test
 *
 */

import { cleanup, fireEvent, render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Activity, StrictMode, act, useRef, useState } from 'react'
import type { ReactElement, RefObject } from 'react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import { axeComponent, loadScss } from '../../../core/test-utils/testSetup'
import type { SwitchProps } from '../Switch'
import Switch from '../Switch'
import { Provider } from '../../../shared'

const props: SwitchProps = {
  title: 'title',
  label: 'label',
}

describe('Switch component', () => {
  it('has correct state after "change" trigger', () => {
    const { rerender } = render(<Switch {...props} />)
    // default checked value has to be false
    expect(document.querySelector('input').checked).toBe(false)

    fireEvent.click(document.querySelector('input')) // we could send inn the event data structure like this: , { target: { checked: true } }
    expect(document.querySelector('input').checked).toBe(true)

    fireEvent.click(document.querySelector('input'))
    expect(document.querySelector('input').checked).toBe(false)

    // also check if getDerivedStateFromProps sets the state as expected
    rerender(<Switch {...props} checked={true} />)
    fireEvent.click(document.querySelector('input'))
    expect(document.querySelector('input').checked).toBe(false)

    const value = 'new value'
    rerender(<Switch {...props} checked={false} value={value} />)
    fireEvent.click(document.querySelector('input'))
    expect(document.querySelector('input').value).toBe(value)
  })

  it('has "onChange" event which will trigger on an input change', () => {
    const myEvent = vi.fn()

    render(<Switch onChange={myEvent} checked={false} />)

    fireEvent.click(document.querySelector('input'))

    expect(myEvent.mock.calls.length).toBe(1)
    expect(myEvent.mock.calls[0][0]).toHaveProperty('checked')
    expect(myEvent.mock.calls[0][0].checked).toBe(true)
  })

  it('does handle controlled vs uncontrolled state properly', () => {
    const ControlledVsUncontrolled = () => {
      const [checked, setChecked] = useState(true)
      const [random, setRandom] = useState(null)

      return (
        <>
          <Switch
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

    const TestStates = (Comp) => {
      render(Comp)

      // re-render + default state is true
      fireEvent.click(document.querySelector('button#set-state'))
      expect(document.querySelector('input').checked).toBe(true)

      // change it to false
      fireEvent.click(document.querySelector('input'))
      expect(document.querySelector('input').checked).toBe(false)

      // set it to true
      fireEvent.click(document.querySelector('button#set-state'))
      expect(document.querySelector('input').checked).toBe(true)

      // reset it with undefined to false
      fireEvent.click(document.querySelector('button#reset-undefined'))
      expect(document.querySelector('input').checked).toBe(false)

      // set it to true + reset it with null to false
      fireEvent.click(document.querySelector('button#set-state'))
      fireEvent.click(document.querySelector('button#reset-null'))
      expect(document.querySelector('input').checked).toBe(false)

      // re-render + still false
      fireEvent.click(document.querySelector('button#rerender'))
      expect(document.querySelector('input').checked).toBe(false)

      cleanup()
    }

    TestStates(<ControlledVsUncontrolled />)
    TestStates(
      <StrictMode>
        <ControlledVsUncontrolled />
      </StrictMode>
    )
  })

  it('has a disabled attribute, once we set disabled to true', () => {
    const { rerender } = render(<Switch />)
    rerender(<Switch disabled={true} />)
    expect(document.querySelector('input[disabled]')).toBeInTheDocument()
  })

  it('renders the selected check icon', () => {
    render(<Switch checked />)

    expect(
      document.querySelector('.dnb-switch__button svg')
    ).toBeInTheDocument()
  })

  it('uses dark surface styling from Theme context', () => {
    render(
      <Provider theme={{ surface: 'dark' }}>
        <Switch />
      </Provider>
    )

    expect(document.querySelector('.dnb-switch')).toHaveClass(
      'dnb-switch--surface-dark'
    )
  })

  it('should support spacing props', () => {
    render(<Switch top="2rem" />)

    const element = document.querySelector('.dnb-switch')

    expect(element).toHaveClass(
      'dnb-switch dnb-switch--label-position-right dnb-form-component dnb-space__top--large',
      { exact: true }
    )
  })

  it('should inherit formElement vertical label', () => {
    render(
      <Provider formElement={{ labelDirection: 'vertical' }}>
        <Switch label="Label" />
      </Provider>
    )

    const element = document.querySelector('.dnb-switch')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )
    const inputElement = document.querySelector('.dnb-switch input')
    const inputAttributes = Array.from(inputElement.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['class'])
    expect(inputAttributes).toEqual([
      'id',
      'role',
      'aria-checked',
      'class',
      'type',
      'value',
      'name',
    ])
    expect(element).toHaveClass(
      'dnb-switch dnb-switch--label-position-right dnb-form-component',
      { exact: true }
    )
    expect(inputElement).toHaveClass('dnb-switch__input', {
      exact: true,
    })
  })

  it('should validate with ARIA rules', async () => {
    const Comp = render(<Switch {...props} />)
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })

  it('connects the status message to the input via aria-describedby', () => {
    render(<Switch {...props} status="switch error" />)

    const input = document.querySelector('input')
    const describedBy = input.getAttribute('aria-describedby')

    expect(describedBy).toBeTruthy()

    // The referenced element must exist and contain the status text
    const statusText = document.getElementById(describedBy)
    expect(statusText).toBeInTheDocument()
    expect(statusText).toHaveTextContent('switch error')
    expect(statusText).toHaveClass('dnb-form-status__text')
  })

  it('sets aria-invalid when status is an error', () => {
    const { rerender } = render(<Switch {...props} status="status" />)
    expect(document.querySelector('input')).toHaveAttribute(
      'aria-invalid',
      'true'
    )

    rerender(<Switch {...props} status="status" statusState="warning" />)
    expect(document.querySelector('input')).not.toHaveAttribute(
      'aria-invalid'
    )
  })

  it('does not set aria-describedby when no status is given', () => {
    render(<Switch {...props} />)

    const input = document.querySelector('input')
    expect(input).not.toHaveAttribute('aria-describedby')
  })

  it('should validate with ARIA rules when a status is set', async () => {
    const Comp = render(<Switch {...props} status="switch error" />)
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })

  it('gets valid ref element', () => {
    let ref: RefObject<HTMLInputElement>

    function MockComponent() {
      ref = useRef<HTMLInputElement | null>(null)
      return <Switch {...props} ref={ref} />
    }

    render(<MockComponent />)

    expect(ref.current.classList).toContain('dnb-switch__input')
  })

  it('gets valid element when ref is function', () => {
    const ref: RefObject<HTMLInputElement | null> = { current: null }

    const refFn = (elem: HTMLInputElement) => {
      ref.current = elem
    }

    render(<Switch id="unique" ref={refFn} />)

    expect(ref.current.getAttribute('id')).toBe('unique')
    expect(ref.current.classList).toContain('dnb-switch__input')
  })

  it('should not visually flip when preventDefault is called in onClick', () => {
    const onChange = vi.fn()

    const Controlled = () => {
      const [checked, setChecked] = useState(false)

      return (
        <Switch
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

    // Click should be prevented — state stays false
    fireEvent.click(input)
    expect(input.getAttribute('aria-checked')).toBe('false')
    expect(onChange).not.toHaveBeenCalled()

    // Click again — still prevented, still false
    fireEvent.click(input)
    expect(input.getAttribute('aria-checked')).toBe('false')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('should allow normal toggling when preventDefault is not called in onClick', () => {
    const onChange = vi.fn()

    const Controlled = () => {
      const [checked, setChecked] = useState(false)

      return (
        <Switch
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

    fireEvent.click(input)
    expect(input.getAttribute('aria-checked')).toBe('true')
    expect(onChange).toHaveBeenCalledWith(true)
  })

  describe('Enter', () => {
    const Controlled = ({
      onClick,
    }: {
      onClick: SwitchProps['onClick']
    }) => {
      const [checked, setChecked] = useState(false)

      return (
        <Switch
          checked={checked}
          onChange={({ checked }) => setChecked(checked)}
          onClick={onClick}
        />
      )
    }

    // The numpad Enter key has the same key, but another code
    it.each([
      { keyName: 'Enter', code: 'Enter' },
      { keyName: 'numpad Enter', code: 'NumpadEnter' },
    ])('should toggle on $keyName and call onClick', ({ code }) => {
      const onClick = vi.fn()
      render(<Controlled onClick={onClick} />)

      const input = document.querySelector('input')
      fireEvent.keyDown(input, { key: 'Enter', code })

      expect(input.checked).toBe(true)
      expect(input).toHaveAttribute('aria-checked', 'true')
      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it.each([
      { keyName: 'Enter', key: '{Enter}' },
      { keyName: 'Space', key: ' ' },
    ])(
      'should not toggle on $keyName when preventDefault is called in onClick',
      async ({ key }) => {
        const onClick = vi.fn(({ preventDefault }) => preventDefault())
        render(<Controlled onClick={onClick} />)

        const input = document.querySelector('input')
        input.focus()
        await userEvent.keyboard(key)

        // Enter must follow the same rules as Space and a click
        expect(onClick).toHaveBeenCalledTimes(1)
        expect(input.checked).toBe(false)
        expect(input).toHaveAttribute('aria-checked', 'false')
      }
    )

    // One key press must not change the switch and send the form at once.
    // Enter never submits the form, also when the switch does not change.
    it.each([{ readOnly: false }, { readOnly: true }])(
      'should not submit the form on Enter when readOnly is $readOnly',
      async ({ readOnly }) => {
        const onSubmit = vi.fn((event) => event.preventDefault())
        const onChange = vi.fn()
        render(
          <form onSubmit={onSubmit}>
            <Switch readOnly={readOnly} onChange={onChange} />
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
  })

  it('should call onKeyDown given as a property', () => {
    const onKeyDown = vi.fn()
    const onChange = vi.fn()
    render(<Switch onKeyDown={onKeyDown} onChange={onChange} />)

    fireEvent.keyDown(document.querySelector('input'), {
      key: 'Enter',
      code: 'Enter',
    })

    expect(onKeyDown).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('should not toggle on Enter when onKeyDown prevents default', () => {
    const onChange = vi.fn()
    render(
      <Switch
        onKeyDown={(event) => event.preventDefault()}
        onChange={onChange}
      />
    )

    fireEvent.keyDown(document.querySelector('input'), {
      key: 'Enter',
      code: 'Enter',
    })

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
      render(<Switch readOnly checked={checked} onChange={onChange} />)

      const input = document.querySelector('input')
      input.focus()
      await userEvent.keyboard(key)

      // Enter must follow the same readOnly rule as Space (#9754)
      expect(input.checked).toBe(checked)
      expect(input).toHaveAttribute('aria-checked', String(checked))
      expect(onChange).toHaveBeenCalledTimes(0)
    }
  )

  it('should call onKeyUp given as a property', () => {
    const onKeyUp = vi.fn()
    render(<Switch onKeyUp={onKeyUp} />)

    fireEvent.keyUp(document.querySelector('input'), { code: 'Enter' })

    expect(onKeyUp).toHaveBeenCalledTimes(1)
  })
})

describe('Switch with server-rendered markup', () => {
  // The user changes the switch before the JavaScript has loaded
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
      <Switch label="Label" onChange={onChange} />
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
      <Switch label="Label" onChange={onChange} />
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
      <Switch label="Label" readOnly onChange={onChange} />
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
      <Switch label="Label" onClick={onClick} onChange={onChange} />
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

  it('should undo a change made before hydration when onClick calls preventDefault', () => {
    const onClick = vi.fn(({ preventDefault }) => preventDefault())
    const onChange = vi.fn()
    const { input, unmount } = hydrateAfterChange(
      <Switch label="Label" onClick={onClick} onChange={onChange} />
    )

    expect(input.checked).toBe(false)
    expect(input.getAttribute('aria-checked')).toBe('false')
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenLastCalledWith(
      expect.objectContaining({ checked: false })
    )
    expect(onChange).not.toHaveBeenCalled()

    // One more vetoed click after hydration
    fireEvent.click(input)

    expect(input.checked).toBe(false)
    expect(input.getAttribute('aria-checked')).toBe('false')
    expect(onClick).toHaveBeenCalledTimes(2)
    expect(onClick).toHaveBeenLastCalledWith(
      expect.objectContaining({ checked: false })
    )
    expect(onChange).not.toHaveBeenCalled()

    unmount()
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
      <Switch label="Label" onClick={onClick} onChange={onChange} />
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
      <Switch label="Label" onClick={onClick} onChange={onChange} />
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
      <Switch label="Label" onClick={onClick} />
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
      <Switch label="Label" onClick={onClick} />
    )

    fireEvent.click(input)

    expect(onClick).toHaveBeenCalledTimes(2)
    for (const [args] of onClick.mock.calls) {
      expect(args.type).toBe('click')
      expect(args.timeStamp).toEqual(expect.any(Number))
      expect(args.nativeEvent).toBe(args.event.nativeEvent)
      expect(args.isDefaultPrevented()).toBe(false)
      expect(args.isPropagationStopped()).toBe(false)
    }

    unmount()
  })

  it('should not report a change when hidden content with a changed checked prop is shown again', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Activity mode="visible">
        <Switch label="Label" checked={false} onChange={onChange} />
      </Activity>
    )

    rerender(
      <Activity mode="hidden">
        <Switch label="Label" checked onChange={onChange} />
      </Activity>
    )
    rerender(
      <Activity mode="visible">
        <Switch label="Label" checked onChange={onChange} />
      </Activity>
    )

    expect(document.querySelector('input').checked).toBe(true)
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('Switch scss', () => {
  it('shows the knob in forced colors mode', () => {
    const css = loadScss(require.resolve('../style/dnb-switch.scss'))

    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-switch__button \{\s*outline: 0\.125rem solid transparent;\s*outline-offset: calc\(0\.125rem \* -1\);/
    )
  })

  it('shows disabled switches with the disabled text color in forced colors mode', () => {
    const css = loadScss(require.resolve('../style/dnb-switch.scss'))

    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-switch:not\(\.dnb-skeleton\) \.dnb-switch__input\[disabled\] ~ \.dnb-switch__background,\s*\.dnb-switch:not\(\.dnb-skeleton\) \.dnb-switch__input\[disabled\]:checked ~ \.dnb-switch__background \{\s*border-color: GrayText;\s*\}\s*\.dnb-switch:not\(\.dnb-skeleton\) \.dnb-switch__input\[disabled\] ~ \.dnb-switch__button,\s*\.dnb-switch:not\(\.dnb-skeleton\) \.dnb-switch__input\[disabled\]:checked ~ \.dnb-switch__button \{\s*color: GrayText;\s*outline-color: GrayText;/
    )
  })

  it('should match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })
})
