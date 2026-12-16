/**
 * Textarea Test
 *
 */

import { fireEvent, render, waitFor } from '@testing-library/react'
import { useRef, useState } from 'react'
import type { RefObject } from 'react'
import { axeComponent, loadScss } from '../../../core/test-utils/testSetup'
import type { TextareaProps } from '../Textarea'
import Textarea from '../Textarea'
import userEvent from '@testing-library/user-event'
import { Provider } from '../../../shared'
import enGB from '../../../shared/locales/en-GB'
import nbNO from '../../../shared/locales/nb-NO'
import { setResizeObserver } from '../../scroll-view/__tests__/shared-mocks/ResizeObserver'

const gb = enGB['en-GB']
const nb = nbNO['nb-NO']

const props: TextareaProps = {
  id: 'textarea',
  label: null,
  status: null, // to make sure we don't get aria-details
  textareaElement: null,
  disabled: false,
}

describe('Textarea component', () => {
  it('has correct state after "focus" trigger', () => {
    render(
      <Textarea {...props} value={null}>
        {null}
      </Textarea>
    )
    fireEvent.focus(document.querySelector('textarea'))

    expect(document.querySelector('.dnb-textarea').classList).toContain(
      'dnb-textarea--focus'
    )
  })

  it('does not forward textareaState to the DOM', () => {
    render(<Textarea {...props} textareaState="focus" />)

    expect(document.querySelector('textarea')).not.toHaveAttribute(
      'textareastate'
    )
    expect(document.querySelector('.dnb-textarea')).toHaveClass(
      'dnb-textarea--focus'
    )
  })

  it('has correct state after "change" trigger', () => {
    render(
      <Textarea {...props} value={null}>
        {null}
      </Textarea>
    )
    expect(
      document.querySelector('.dnb-textarea').classList
    ).not.toContain('dnb-textarea--has-content')

    const value = 'new value'

    fireEvent.change(document.querySelector('textarea'), {
      target: { value },
    })

    expect(document.querySelector('.dnb-textarea').classList).toContain(
      'dnb-textarea--has-content'
    )
    expect(document.querySelector('textarea').value).toBe(value)
  })

  // // make sure getDerivedStateFromProps works
  it('has correct state after changing "value" prop (set by getDerivedStateFromProps)', () => {
    const { rerender } = render(
      <Textarea {...props} value={null}>
        {null}
      </Textarea>
    )
    const initValue = 'new prop value'
    const emptyValue = null

    rerender(
      <Textarea {...props} value={initValue}>
        {null}
      </Textarea>
    )
    expect(document.querySelector('textarea').value).toBe(initValue)

    rerender(
      <Textarea {...props} value={emptyValue}>
        {null}
      </Textarea>
    )
    expect(document.querySelector('textarea').value).toBe('')
  })

  it('events gets emitted correctly: "onChange" and "onKeyDown"', async () => {
    const initValue = 'init value'
    const newValue = 'new value'

    const onChange = vi.fn()
    const onKeyDown = vi.fn() // additional native event test

    render(
      <Textarea
        {...props}
        value={initValue}
        onChange={onChange}
        onKeyDown={onKeyDown} // additional native event test
      />
    )

    expect(document.querySelector('textarea').value).toBe(initValue)
    userEvent.type(document.querySelector('textarea'), newValue)
    await waitFor(() => {
      expect(onChange.mock.calls.length).toBe(9)
      expect(document.querySelector('textarea').value).toBe(
        initValue + newValue
      )
    })

    // additional native event test
    fireEvent.keyDown(document.querySelector('textarea'), {
      key: 'Space',
    })
    await waitFor(() => {
      expect(onKeyDown.mock.calls.length).toBe(10)
      expect(onKeyDown.mock.calls[0][0].rows).toBe(1)
    })
  })

  it('supports null as value', () => {
    render(<Textarea {...props} value={null} />)

    expect(document.querySelector('textarea').value).toBe('')
  })

  it('has correct state after setting "value" prop using placeholder (set by getDerivedStateFromProps)', () => {
    const { rerender } = render(<Textarea placeholder="Placeholder" />)

    const newValue = 'new value'
    const emptyValue = null
    const zeroValue = '0'

    rerender(<Textarea value={newValue} />)
    expect(document.querySelector('textarea').value).toBe(newValue)

    rerender(<Textarea value={emptyValue} />)
    expect(document.querySelector('textarea').value).toBe('')

    rerender(<Textarea value={zeroValue} />)
    expect(document.querySelector('textarea').value).toBe(
      String(zeroValue)
    )
  })

  it('placeholder prop should accept React Element', () => {
    const Placeholder = ({ children }) => <span>{children}</span>

    const { rerender } = render(
      <Textarea placeholder={<Placeholder>Placeholder</Placeholder>} />
    )

    expect(
      document.querySelector('textarea').getAttribute('aria-placeholder')
    ).toContain('Placeholder')
    expect(
      document.querySelector('.dnb-textarea__placeholder')
    ).toHaveTextContent('Placeholder')

    rerender(
      <Textarea
        placeholder={<Placeholder>Placeholder-text</Placeholder>}
      />
    )

    expect(
      document.querySelector('textarea').getAttribute('aria-placeholder')
    ).toContain('Placeholder-text')
    expect(
      document.querySelector('.dnb-textarea__placeholder')
    ).toHaveTextContent('Placeholder-text')

    rerender(
      <Textarea id="unique" placeholder={undefined} label={undefined} />
    )

    expect(document.querySelector('textarea')).not.toHaveAttribute(
      'aria-placeholder'
    )
    expect(document.querySelector('.dnb-textarea__placeholder')).toBeNull()
  })

  it('uses children as the value', () => {
    render(<Textarea>children</Textarea>)
    expect(document.querySelector('textarea').value).toBe('children')
  })

  it('has correct size attribute (chars length) on textarea by using spread props', () => {
    render(<Textarea {...({ size: 2 } as Record<string, unknown>)} />)
    expect(document.querySelector('textarea').getAttribute('size')).toBe(
      '2'
    )
  })

  it('has correct attributes on textarea by using spread props', () => {
    render(<Textarea {...({ wrap: 'hard' } as Record<string, unknown>)} />)
    expect(document.querySelector('textarea').getAttribute('wrap')).toBe(
      'hard'
    )
  })

  it('has to have a prop value like value', () => {
    const { rerender } = render(
      <Textarea {...props} value={null}>
        {null}
      </Textarea>
    )
    const value = 'new value'
    rerender(
      <Textarea {...props} value={value}>
        {null}
      </Textarea>
    )
    expect(document.querySelector('textarea').value).toBe(value)
  })

  it('has to have a label value as defined in the prop', () => {
    render(<Textarea {...props} label="label" />)
    expect(document.querySelector('label').textContent).toBe('label')
  })

  it('has to have a status value as defined in the prop', () => {
    render(<Textarea {...props} status="status" statusState="error" />)
    expect(
      document.querySelector('.dnb-form-status__text').textContent
    ).toBe('status')
  })

  it('sets aria-invalid when status is an error', () => {
    const { rerender } = render(<Textarea status="status" />)
    expect(document.querySelector('textarea')).toHaveAttribute(
      'aria-invalid',
      'true'
    )

    rerender(<Textarea status="status" statusState="warning" />)
    expect(document.querySelector('textarea')).not.toHaveAttribute(
      'aria-invalid'
    )
  })

  it('has a disabled attribute, once we set disabled to true', () => {
    const { rerender } = render(<Textarea />)
    rerender(<Textarea disabled={true} />)
    expect(document.querySelector('textarea')).toHaveAttribute('disabled')
    expect(document.querySelector('.dnb-textarea')).toHaveClass(
      'dnb-textarea--disabled'
    )
  })

  it('should accept props like autoResize via provider', () => {
    render(
      <Provider Textarea={{ autoResize: true }}>
        <Textarea />
      </Provider>
    )
    expect(document.querySelector('.dnb-textarea')).toHaveClass(
      'dnb-textarea__autoresize'
    )
  })

  it('resizes when the text size changes', async () => {
    const { ResizeObserver } = globalThis
    const observe = vi.fn()
    let notify: ResizeObserverCallback
    setResizeObserver({ init: (callback) => (notify = callback), observe })

    render(<Textarea rows={1} autoResize autoResizeMaxRows={6} />)
    globalThis.ResizeObserver = ResizeObserver

    const elem = document.querySelector('textarea')
    const typographyProbe = document.querySelector(
      '.dnb-textarea__typography-probe'
    )

    expect(observe).toHaveBeenCalledWith(typographyProbe)

    const style = { lineHeight: String(1.5 * 16) } as CSSStyleDeclaration
    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => 1.5 * 16 * 4
    )

    // E.g. the user changes the text size, which wraps the text into more rows
    notify(
      [{ target: typographyProbe } as unknown as ResizeObserverEntry],
      null
    )

    await waitFor(() => {
      expect(elem.style.height).toBe('96px')
    })
  })

  it('resizes when autoResize is enabled after mount', () => {
    const { rerender } = render(<Textarea rows={1} value="one" />)

    const elem = document.querySelector('textarea')
    const style = { lineHeight: String(1.5 * 16) } as CSSStyleDeclaration

    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => 1.5 * 16 * 4
    )

    rerender(<Textarea rows={1} value="one" autoResize />)

    expect(elem.style.height).toBe('96px')
  })

  it('measures once when autoResize is enabled after a value from outside', () => {
    const { rerender } = render(<Textarea rows={1} value="one" />)

    const elem = document.querySelector('textarea')
    const style = { lineHeight: String(1.5 * 16) } as CSSStyleDeclaration

    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => 1.5 * 16 * 4
    )

    rerender(<Textarea rows={1} value="two" />)

    const setHeight = vi.spyOn(elem.style, 'height', 'set')
    rerender(<Textarea rows={1} value="two" autoResize />)

    // Each measure resets the height before it reads the content height
    expect(setHeight.mock.calls).toEqual([['auto'], ['96px']])
  })

  it('resizes when autoResizeMaxRows is changed', () => {
    const { rerender } = render(
      <Textarea rows={1} autoResize autoResizeMaxRows={2} />
    )

    const elem = document.querySelector('textarea')
    const style = { lineHeight: String(1.5 * 16) } as CSSStyleDeclaration

    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => 1.5 * 16 * 4
    )

    rerender(<Textarea rows={1} autoResize autoResizeMaxRows={4} />)

    expect(elem.style.height).toBe('96px')
  })

  it('stops observing when autoResize is disabled', () => {
    const { ResizeObserver } = globalThis
    const disconnect = vi.fn()
    setResizeObserver({ disconnect })

    const { rerender } = render(<Textarea rows={1} autoResize />)

    expect(disconnect).not.toHaveBeenCalled()

    rerender(<Textarea rows={1} autoResize={false} />)
    globalThis.ResizeObserver = ResizeObserver

    expect(disconnect).toHaveBeenCalledTimes(1)
  })

  it('returns to its rows height when autoResize is disabled', () => {
    const { rerender } = render(<Textarea rows={1} autoResize />)

    const elem = document.querySelector('textarea')
    const style = { lineHeight: String(1.5 * 16) } as CSSStyleDeclaration

    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => 1.5 * 16 * 4
    )

    rerender(<Textarea rows={2} autoResize />)
    expect(elem.style.height).toBe('96px')

    rerender(<Textarea rows={2} autoResize={false} />)
    expect(elem.style.height).toBe('')
  })

  it('returns to its rows height from a height the browser rounds', () => {
    const { rerender } = render(
      <Textarea rows={1} autoResize autoResizeMaxRows={3} />
    )

    const elem = document.querySelector('textarea')
    const lineHeight = 1.65 * 16
    const style = { lineHeight: String(lineHeight) } as CSSStyleDeclaration
    let height = ''

    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)
    // Browsers store 79.19999999999999px as 79.2px
    Object.defineProperty(elem.style, 'height', {
      configurable: true,
      get: () => height,
      set: (value: string) => {
        const px = parseFloat(value)
        height = isNaN(px) ? value : `${Math.round(px * 1e4) / 1e4}px`
      },
    })
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => lineHeight * 5
    )

    rerender(<Textarea rows={2} autoResize autoResizeMaxRows={3} />)
    expect(elem.style.height).toBe('79.2px')

    rerender(
      <Textarea rows={2} autoResize={false} autoResizeMaxRows={3} />
    )
    expect(elem.style.height).toBe('')
  })

  it('keeps a user-defined height when autoResize is disabled', () => {
    const { rerender } = render(<Textarea rows={1} autoResize />)

    const elem = document.querySelector('textarea')
    elem.style.height = '240px'

    rerender(<Textarea rows={1} autoResize={false} />)
    expect(elem.style.height).toBe('240px')
  })

  it('keeps a user-defined height after typing when autoResize is disabled', async () => {
    const { rerender } = render(<Textarea rows={1} autoResize />)

    const elem = document.querySelector('textarea')
    const style = { lineHeight: String(1.5 * 16) } as CSSStyleDeclaration

    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => 1.5 * 16
    )

    elem.style.height = '240px'
    await userEvent.type(elem, 'a')
    expect(elem.style.height).toBe('240px')

    rerender(<Textarea rows={1} autoResize={false} />)
    expect(elem.style.height).toBe('240px')
  })

  it('preserves the shell height while measuring auto resize and restores its styles', async () => {
    render(<Textarea autoResize value="A multiline draft" />)
    const elem = document.querySelector('textarea')
    const shell = elem.parentElement
    vi.spyOn(shell, 'getBoundingClientRect').mockReturnValue({
      height: 96,
    } as DOMRect)
    shell.style.minHeight = '20px'
    const heights: string[] = []
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(() => {
      heights.push(shell.style.minHeight)
      return 96
    })
    await userEvent.type(elem, 'a')
    expect(heights).toContain('96px')
    expect(shell.style.minHeight).toBe('20px')
    expect(elem.style.alignSelf).toBe('')
  })

  it('will correctly auto resize if prop autoResize is used', async () => {
    render(<Textarea rows={1} autoResize={true} autoResizeMaxRows={4} />)

    const elem = document.querySelector('textarea')

    const style = {
      lineHeight: String(1.5 * 16),
    } as CSSStyleDeclaration

    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)

    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => 1.5 * 16
    )
    await userEvent.type(elem, 'a')
    expect(elem.style.height).toBe('24px')

    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => 1.5 * 32
    )
    await userEvent.type(elem, 'a')
    expect(elem.style.height).toBe('48px')

    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => 1.5 * 2000
    )
    await userEvent.type(elem, 'a')
    expect(elem.style.height).toBe('96px')
  })

  it('grows to a second row when the lines are shorter than the line-height', async () => {
    const onChange = vi.fn()
    render(<Textarea rows={1} autoResize onChange={onChange} />)

    const elem = document.querySelector('textarea')

    // Safari on iOS: a 25.5px line-height, but lines rendered 25px tall
    const style = { lineHeight: '25.5px' } as CSSStyleDeclaration
    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)

    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(() => 25)
    await userEvent.type(elem, 'a')
    expect(elem.style.height).toBe('25px')

    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(() => 50)
    await userEvent.type(elem, 'a')
    expect(elem.style.height).toBe('50px')
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ rows: 2 })
    )
  })

  it('shrinks when content is removed', async () => {
    render(<Textarea rows={1} autoResize autoResizeMaxRows={4} />)

    const elem = document.querySelector('textarea')
    const style = { lineHeight: String(1.5 * 16) } as CSSStyleDeclaration
    let contentHeight = 1.5 * 16 * 4

    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)
    // Like browsers, never report less than the set height
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(() =>
      Math.max(parseFloat(elem.style.height) || 0, contentHeight)
    )

    await userEvent.type(elem, 'a')
    expect(elem.style.height).toBe('96px')

    contentHeight = 1.5 * 16
    await userEvent.type(elem, '{backspace}')

    expect(elem.style.height).toBe('24px')
  })

  it('shrinks from a maximum height the browser rounds', async () => {
    render(<Textarea rows={1} autoResize autoResizeMaxRows={3} />)

    const elem = document.querySelector('textarea')
    const lineHeight = 1.65 * 16
    const style = { lineHeight: String(lineHeight) } as CSSStyleDeclaration
    let contentHeight = lineHeight * 5
    let height = ''

    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)
    // Browsers store 79.19999999999999px as 79.2px
    Object.defineProperty(elem.style, 'height', {
      configurable: true,
      get: () => height,
      set: (value: string) => {
        const px = parseFloat(value)
        height = isNaN(px) ? value : `${Math.round(px * 1e4) / 1e4}px`
      },
    })
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(() =>
      Math.max(parseFloat(elem.style.height) || 0, contentHeight)
    )

    await userEvent.type(elem, 'a')
    expect(elem.style.height).toBe('79.2px')

    contentHeight = lineHeight
    await userEvent.type(elem, '{backspace}')

    expect(elem.style.height).toBe('26.4px')
  })

  it('preserves a user-defined height while auto resizing', async () => {
    render(<Textarea rows={1} autoResize autoResizeMaxRows={4} />)

    const elem = document.querySelector('textarea')
    const style = { lineHeight: String(1.5 * 16) } as CSSStyleDeclaration

    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => 1.5 * 32
    )

    await userEvent.type(elem, 'a')
    expect(elem.style.height).toBe('48px')

    elem.style.height = '240px'
    await userEvent.type(elem, 'a')

    expect(elem.style.height).toBe('240px')
    expect(document.querySelector('.dnb-textarea')).not.toHaveClass(
      'dnb-textarea__no-resize'
    )
  })

  it('preserves the scroll position while auto resizing', async () => {
    render(<Textarea rows={1} autoResize autoResizeMaxRows={4} />)

    const elem = document.querySelector('textarea')
    const setScrollTop = vi.fn()
    const style = { lineHeight: String(1.5 * 16) } as CSSStyleDeclaration

    Object.defineProperty(elem, 'scrollTop', {
      configurable: true,
      get: () => 42,
      set: setScrollTop,
    })
    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => 1.5 * 2000
    )

    await userEvent.type(elem, 'a')

    expect(setScrollTop).toHaveBeenCalledWith(42)
  })

  it('resizes when the value is changed from outside', () => {
    const { rerender } = render(
      <Textarea rows={1} autoResize autoResizeMaxRows={6} value="one" />
    )

    const elem = document.querySelector('textarea')
    const style = { lineHeight: String(1.5 * 16) } as CSSStyleDeclaration

    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => elem.value.split('\n').length * 1.5 * 16
    )

    rerender(
      <Textarea
        rows={1}
        autoResize
        autoResizeMaxRows={6}
        value={'1\n2\n3\n4\n5'}
      />
    )

    expect(elem.style.height).toBe('120px')
  })

  it('shrinks when the value is cleared from outside', () => {
    const { rerender } = render(
      <Textarea
        rows={1}
        autoResize
        autoResizeMaxRows={6}
        value={'1\n2\n3\n4\n5'}
      />
    )

    const elem = document.querySelector('textarea')
    const style = { lineHeight: String(1.5 * 16) } as CSSStyleDeclaration

    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => elem.value.split('\n').length * 1.5 * 16
    )

    // E.g. the form is reset
    rerender(
      <Textarea rows={1} autoResize autoResizeMaxRows={6} value="" />
    )

    expect(elem.style.height).toBe('24px')
  })

  it('supports hiding the resize handle', async () => {
    render(<Textarea rows={1} autoResize hideResizeHandle />)

    const elem = document.querySelector('textarea')
    const style = { lineHeight: String(1.5 * 16) } as CSSStyleDeclaration

    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => style)
    vi.spyOn(elem, 'scrollHeight', 'get').mockImplementation(
      () => 1.5 * 32
    )

    await userEvent.type(elem, 'a')
    elem.style.height = '240px'
    await userEvent.type(elem, 'a')

    expect(elem.style.height).toBe('48px')
    expect(document.querySelector('.dnb-textarea')).toHaveClass(
      'dnb-textarea__no-resize'
    )
  })

  it('should support spacing props', () => {
    render(<Textarea top="2rem" />)

    const element = document.querySelector('.dnb-textarea')

    expect(element).toHaveClass(
      'dnb-textarea dnb-textarea--virgin dnb-form-component dnb-textarea--vertical dnb-space__top--large',
      { exact: true }
    )
  })

  it('should inherit formElement vertical label', () => {
    render(
      <Provider formElement={{ labelDirection: 'vertical' }}>
        <Textarea label="Label" />
      </Provider>
    )

    const element = document.querySelector('.dnb-textarea')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['class'])
    expect(element).toHaveClass(
      'dnb-textarea dnb-textarea--virgin dnb-form-component dnb-textarea--vertical',
      { exact: true }
    )
  })

  it('should validate with ARIA rules as a textarea with a label', async () => {
    const Comp = render(
      <>
        <label htmlFor="textarea">text</label>
        <Textarea {...props} id="textarea" value="some value" />
      </>
    )

    expect(await axeComponent(Comp)).toHaveNoViolations()
  })

  it('gets valid ref element', () => {
    let ref: RefObject<HTMLTextAreaElement>

    function MockComponent() {
      ref = useRef(null)
      return <Textarea {...props} ref={ref} />
    }

    render(<MockComponent />)

    // ref should be the DOM element, not a class instance
    const textarea = document.querySelector('.dnb-textarea__textarea')
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement)
    expect(ref.current).toBe(textarea)
    expect(ref.current.tagName).toBe('TEXTAREA')
  })

  it('gets valid element when ref is function', () => {
    const refFn = vi.fn()

    render(<Textarea id="unique" ref={refFn} />)

    // ref callback receives the DOM element
    expect(refFn).toHaveBeenCalledTimes(1)
    const textarea = document.querySelector('#unique')
    expect(refFn).toHaveBeenCalledWith(textarea)
    expect(textarea.classList).toContain('dnb-textarea__textarea')
    expect(textarea.tagName).toBe('TEXTAREA')
  })

  it('should support align property', () => {
    render(<Textarea align="right" />)

    expect(document.querySelector('.dnb-textarea')).toHaveClass(
      'dnb-textarea__align--right'
    )
  })

  it('should support size property', () => {
    const { rerender } = render(
      <Provider>
        <Textarea size="medium" />
      </Provider>
    )

    expect(document.querySelector('.dnb-textarea')).toHaveClass(
      'dnb-textarea__size--medium'
    )

    rerender(
      <Provider>
        <Textarea size="large" />
      </Provider>
    )

    expect(document.querySelector('.dnb-textarea')).toHaveClass(
      'dnb-textarea__size--large'
    )

    rerender(
      <Provider Textarea={{ size: 'medium' }}>
        <Textarea />
      </Provider>
    )

    expect(document.querySelector('.dnb-textarea')).toHaveClass(
      'dnb-textarea__size--medium'
    )
  })

  it('should render characterCounter', async () => {
    const { rerender } = render(
      <Textarea characterCounter={{ max: 8 }} value="foo" />
    )

    const counter = document.querySelector('.dnb-text-counter')
    const textarea = document.querySelector('textarea')
    const ariaLive = document.querySelector('.dnb-aria-live')

    expect(counter).toHaveTextContent(
      nb.TextCounter.characterDown
        .replace('%count', '5')
        .replace('%max', '8')
    )
    expect(ariaLive).toHaveTextContent('')

    await userEvent.type(textarea, 'bar')

    expect(counter).toHaveTextContent(
      nb.TextCounter.characterDown
        .replace('%count', '2')
        .replace('%max', '8')
    )
    expect(ariaLive).toHaveTextContent(
      nb.TextCounter.characterDown
        .replace('%count', '2')
        .replace('%max', '8')
    )

    rerender(
      <Textarea characterCounter={{ max: 8 }} value="foo" lang="en-GB" />
    )

    expect(counter).toHaveTextContent(
      gb.TextCounter.characterDown
        .replace('%count', '2')
        .replace('%max', '8')
    )

    await userEvent.type(textarea, 'baz')

    expect(ariaLive).toHaveTextContent(
      gb.TextCounter.characterExceeded
        .replace('%count', '1')
        .replace('%max', '8')
    )

    rerender(
      <Textarea
        characterCounter={{ max: 8, variant: 'down' }}
        value="foo"
        lang="en-GB"
      />
    )

    expect(counter).toHaveTextContent(
      gb.TextCounter.characterExceeded
        .replace('%count', '1')
        .replace('%max', '8')
    )

    rerender(
      <Textarea
        characterCounter={{ max: 8, variant: 'up' }}
        value="foo"
        lang="en-GB"
      />
    )

    expect(counter).toHaveTextContent(
      gb.TextCounter.characterExceeded
        .replace('%count', '1')
        .replace('%max', '8')
    )
  })

  it('should disable characterCounter when it is null', () => {
    const { rerender } = render(
      <Textarea characterCounter={{ max: 2 }} value="foo" />
    )

    expect(document.querySelector('.dnb-text-counter')).toBeInTheDocument()
    expect(document.querySelector('.dnb-textarea')).toHaveClass(
      'dnb-textarea__status--error'
    )

    rerender(<Textarea characterCounter={null} value="foo" />)

    expect(document.querySelector('.dnb-text-counter')).toBeNull()
    expect(document.querySelector('.dnb-textarea')).not.toHaveClass(
      'dnb-textarea__status--error'
    )
    expect(document.querySelector('textarea')).not.toHaveAttribute(
      'aria-invalid'
    )
    expect(document.querySelector('textarea')).not.toHaveAttribute(
      'aria-describedby'
    )
  })

  it('should show the error state when characterCounter is exceeded', async () => {
    render(<Textarea characterCounter={4} value="foo" lang="en-GB" />)

    const element = document.querySelector('.dnb-textarea')
    const textarea = document.querySelector('textarea')

    expect(element).not.toHaveClass('dnb-textarea__status--error')
    expect(textarea).not.toHaveAttribute('aria-invalid')
    expect(textarea).not.toHaveAttribute('aria-describedby')

    await userEvent.type(textarea, 'bar')

    expect(element).toHaveClass('dnb-textarea__status--error')
    expect(textarea).toHaveAttribute('aria-invalid', 'true')

    const counter = document.querySelector('.dnb-text-counter')
    expect(textarea).toHaveAttribute(
      'aria-describedby',
      counter.id + '-message'
    )
    expect(counter).toHaveTextContent(
      gb.TextCounter.characterExceeded
        .replace('%count', '2')
        .replace('%max', '4')
    )

    await userEvent.type(textarea, '{Backspace}{Backspace}')

    expect(element).not.toHaveClass('dnb-textarea__status--error')
    expect(textarea).not.toHaveAttribute('aria-invalid')
    expect(textarea).not.toHaveAttribute('aria-describedby')
  })

  it('should describe the textarea with the counter message only, not with its live region', async () => {
    render(<Textarea characterCounter={4} value="foo" lang="en-GB" />)

    const textarea = document.querySelector('textarea')
    await userEvent.type(textarea, 'bar')

    const description = document.getElementById(
      textarea.getAttribute('aria-describedby')
    )
    expect(description).toBeInTheDocument()
    expect(description.querySelector('[aria-live]')).toBeNull()
    expect(description.textContent).toBe(
      gb.TextCounter.characterExceeded
        .replace('%count', '2')
        .replace('%max', '4')
    )
  })

  it('should link an exceeded counter that has a custom id', () => {
    render(
      <Textarea
        id="textarea-id"
        characterCounter={{ max: 2, id: 'custom-counter' }}
        value="foo"
      />
    )

    const textarea = document.querySelector('textarea')
    const counter = document.querySelector('.dnb-text-counter')

    expect(counter.id).toBe('custom-counter')

    const description = document.getElementById(
      textarea.getAttribute('aria-describedby')
    )
    expect(description).toBeInTheDocument()
    expect(counter).toContainElement(description)
  })

  it('should let an error status take precedence over an exceeded characterCounter', () => {
    render(
      <Textarea
        id="textarea"
        characterCounter={{ max: 2 }}
        value="foo"
        status="Message to the user"
      />
    )

    const element = document.querySelector('.dnb-textarea')
    const textarea = document.querySelector('textarea')

    expect(element).toHaveClass('dnb-textarea__status--error')
    expect(textarea).toHaveAttribute('aria-invalid', 'true')
    // Only the status message describes the error, not the counter too
    expect(textarea).toHaveAttribute('aria-describedby', 'textarea-status')
  })

  it('should show the error state of an exceeded characterCounter when status is false', () => {
    const { rerender } = render(
      <Textarea
        id="textarea"
        characterCounter={{ max: 2 }}
        value="foo"
        status={false}
      />
    )

    const element = document.querySelector('.dnb-textarea')
    const textarea = document.querySelector('textarea')

    expect(element).toHaveClass('dnb-textarea__status--error')
    expect(textarea).toHaveAttribute('aria-invalid', 'true')
    expect(textarea).toHaveAttribute(
      'aria-describedby',
      'textarea-counter-message'
    )

    // Back within the limit, the default state returns
    rerender(
      <Textarea
        id="textarea"
        characterCounter={{ max: 2 }}
        value="fo"
        status={false}
      />
    )

    expect(element).not.toHaveClass('dnb-textarea__status--error')
    expect(textarea).not.toHaveAttribute('aria-invalid')
    expect(textarea).not.toHaveAttribute('aria-describedby')
  })

  it('should show the error state of an exceeded characterCounter together with own validation', () => {
    // Own validation, like "the message must not be empty" on send
    const MockComponent = () => {
      const [value, setValue] = useState('')
      const [submitted, setSubmitted] = useState(false)
      const isEmpty = value.length === 0

      return (
        <>
          <Textarea
            id="textarea"
            characterCounter={5}
            value={value}
            onChange={({ value }) => setValue(value)}
            status={submitted && isEmpty && 'Write a message'}
          />
          <button onClick={() => setSubmitted(true)}>Send</button>
        </>
      )
    }

    render(<MockComponent />)

    const element = document.querySelector('.dnb-textarea')
    const textarea = document.querySelector('textarea')

    fireEvent.click(document.querySelector('button'))

    expect(element).toHaveClass('dnb-textarea__status--error')
    expect(textarea).toHaveAttribute('aria-describedby', 'textarea-status')

    fireEvent.change(textarea, { target: { value: 'Hello' } })

    expect(element).not.toHaveClass('dnb-textarea__status--error')
    expect(textarea).not.toHaveAttribute('aria-invalid')

    fireEvent.change(textarea, { target: { value: 'Hello!' } })

    expect(element).toHaveClass('dnb-textarea__status--error')
    expect(textarea).toHaveAttribute('aria-invalid', 'true')
    expect(textarea).toHaveAttribute(
      'aria-describedby',
      'textarea-counter-message'
    )
  })

  it.each(['warning', 'information', 'success', 'marketing'] as const)(
    'should show the error state of an exceeded characterCounter together with statusState="%s"',
    (statusState) => {
      render(
        <Textarea
          id="textarea"
          characterCounter={{ max: 2 }}
          value="foo"
          status="Message to the user"
          statusState={statusState}
        />
      )

      const element = document.querySelector('.dnb-textarea')
      const textarea = document.querySelector('textarea')

      expect(element).toHaveClass('dnb-textarea__status--error')
      expect(element).not.toHaveClass(
        `dnb-textarea__status--${statusState}`
      )
      expect(textarea).toHaveAttribute('aria-invalid', 'true')
      // Both the status message and the counter message describe the field
      expect(textarea).toHaveAttribute(
        'aria-describedby',
        'textarea-status textarea-counter-message'
      )
      expect(
        document.querySelector(`.dnb-form-status--${statusState}`)
      ).toBeInTheDocument()
    }
  )

  it('supports inline styling', () => {
    render(<Textarea style={{ color: 'red' }} />)
    expect(document.querySelector('textarea').getAttribute('style')).toBe(
      'color: red;'
    )
  })
})

describe('Textarea scss', () => {
  it('shows the border and the focus ring in forced colors mode', () => {
    const css = loadScss(require.resolve('../style/dnb-textarea.scss'))

    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-textarea__state \{\s*outline: var\(--textarea-border-width, var\(--textarea-border-width--default\)\) solid transparent;/
    )
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-textarea__textarea:not\(\[disabled\]\):not\(\.dnb-textarea--disabled\):focus ~ \.dnb-textarea__state \{\s*outline: var\(--focus-ring-width\) solid transparent;/
    )
    // The textarea element also has the input border class
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-textarea__textarea\.dnb-input__border,\s*\.dnb-textarea__textarea\.dnb-input__border:focus-within \{\s*outline: none;/
    )
  })

  it('shows disabled textareas with the disabled text color in forced colors mode', () => {
    const css = loadScss(require.resolve('../style/dnb-textarea.scss'))

    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-textarea--disabled \.dnb-textarea__state \{\s*outline-color: GrayText;/
    )
  })

  it('has to match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })
})
