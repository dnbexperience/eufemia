/**
 * Helper tests
 *
 */

import type { RefObject } from 'react'
import { fireEvent, render } from '@testing-library/react'

import {
  extendDeep,
  defineNavigator,
  validateDOMAttributes,
  processChildren,
  dispatchCustomElementEvent,
  toPascalCase,
  toKebabCase,
  toCapitalized,
  checkIfHasScrollbar,
  detectOutsideClick,
  makeUniqueId,
  isTouchDevice,
  slugify,
  roundToNearest,
  findElementInChildren,
  convertJsxToString,
  escapeRegexChars,
  removeUndefinedProps,
  combineLabelledBy,
  combineDescribedBy,
} from '../component-helper'
import userEvent from '@testing-library/user-event'

beforeAll(() => {
  // @ts-expect-error mocking PointerEvent for touch detection
  window.PointerEvent = new CustomEvent('ontouchstart')
  Object.defineProperty(navigator, 'maxTouchPoints', {
    value: 2,
    writable: true,
    configurable: true,
  })

  vi.spyOn(global.console, 'log')
})
afterAll(() => {
  document.documentElement.removeAttribute('data-is-touch')
  window.PointerEvent = undefined
  Object.defineProperty(navigator, 'maxTouchPoints', {
    value: 0,
    writable: true,
    configurable: true,
  })
})

describe('"isTouchDevice" should', () => {
  it('return false if what-input did not run', () => {
    expect(isTouchDevice()).toBe(false)
  })
  it('return true if device is touch', () => {
    document.documentElement.setAttribute('data-whatintent', 'touch')
    expect(isTouchDevice()).toBe(true)
    document.documentElement.removeAttribute('data-whatintent')
  })
})

describe('"defineNavigator" should', () => {
  it('add "os" as an attribute to the HTML tag', () => {
    globalThis.IS_TEST = true
    defineNavigator()
    expect(document.documentElement.getAttribute('data-os')).toBe('other')
    globalThis.IS_TEST = false
  })
})

describe('"detectOutsideClick" should', () => {
  vi.spyOn(
    document.documentElement,
    'clientWidth',
    'get'
  ).mockImplementation(() => 200)
  vi.spyOn(
    document.documentElement,
    'clientHeight',
    'get'
  ).mockImplementation(() => 200)

  it('detect a click outside of our scope element', () => {
    const inside = document.createElement('BUTTON')
    const outside = document.createElement('DIV')
    outside.appendChild(inside)
    document.body.appendChild(outside)

    const onSuccess = vi.fn()
    const outsideClick = detectOutsideClick(inside, onSuccess)
    const event = new MouseEvent('mousedown', { bubbles: true })

    document.documentElement.dispatchEvent(event) // count
    document.body.dispatchEvent(event) // count
    outside.dispatchEvent(event) // count
    inside.dispatchEvent(event) // ignore
    expect(onSuccess).toHaveBeenCalledTimes(3)

    outsideClick.remove()
    outside.dispatchEvent(event)
    expect(onSuccess).toHaveBeenCalledTimes(3)

    outside.remove()
  })

  it('count a press on a scrollable element, but not on its scrollbar or the page scrollbar', () => {
    const inside = document.createElement('BUTTON')
    const scrollable = document.createElement('DIV')
    document.body.append(inside, scrollable)

    // A scroll box with a 15 px vertical scrollbar
    scrollable.style.overflowX = 'auto'
    scrollable.style.overflowY = 'scroll'
    const geometry = {
      scrollHeight: 400,
      offsetWidth: 300,
      offsetHeight: 150,
      clientWidth: 285,
      clientHeight: 150,
    }
    for (const [key, value] of Object.entries(geometry)) {
      Object.defineProperty(scrollable, key, { configurable: true, value })
    }

    const press = (target: Element, init: Record<string, number>) => {
      const event = new MouseEvent('mousedown', {
        bubbles: true,
        clientX: init.clientX,
      })
      Object.defineProperty(event, 'offsetX', { value: init.offsetX ?? 0 })
      target.dispatchEvent(event)
    }

    const onSuccess = vi.fn()
    const outsideClick = detectOutsideClick(inside, onSuccess)

    press(scrollable, { offsetX: 290 }) // its scrollbar
    press(document.documentElement, { clientX: 250 }) // the page scrollbar, over 200 clientWidth
    expect(onSuccess).toHaveBeenCalledTimes(0)

    press(scrollable, { offsetX: 10 })
    press(document.documentElement, { clientX: 100 })
    expect(onSuccess).toHaveBeenCalledTimes(2)

    outsideClick.remove()
    inside.remove()
    scrollable.remove()
  })

  it('count an included key release that moves the focus to a scrollable element', () => {
    const inside = document.createElement('BUTTON')
    const scrollable = document.createElement('DIV')
    document.body.append(inside, scrollable)

    scrollable.style.overflow = 'auto'
    Object.defineProperty(scrollable, 'scrollHeight', { value: 400 })
    Object.defineProperty(scrollable, 'offsetHeight', { value: 150 })

    const onSuccess = vi.fn()
    const outsideClick = detectOutsideClick(inside, onSuccess, {
      includedKeys: ['Tab'],
    })

    fireEvent.keyUp(scrollable, { key: 'Tab' })
    expect(onSuccess).toHaveBeenCalledTimes(1)

    outsideClick.remove()
    inside.remove()
    scrollable.remove()
  })

  it('detect a click outside when an ancestor of the target stops the propagation', () => {
    const inside = document.createElement('BUTTON')
    const outside = document.createElement('DIV')
    const target = document.createElement('SPAN')
    outside.appendChild(target)
    document.body.appendChild(inside)
    document.body.appendChild(outside)
    outside.addEventListener('mousedown', (event) =>
      event.stopPropagation()
    )

    const onSuccess = vi.fn()
    const outsideClick = detectOutsideClick(inside, onSuccess)

    target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    expect(onSuccess).toHaveBeenCalledTimes(1)

    outsideClick.remove()

    target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    expect(onSuccess).toHaveBeenCalledTimes(1)

    inside.remove()
    outside.remove()
  })

  it('detect a mousedown and an included key release on the document and body', () => {
    const inside = document.createElement('BUTTON')
    document.body.appendChild(inside)

    const onSuccess = vi.fn()
    const outsideClick = detectOutsideClick(inside, onSuccess, {
      includedKeys: ['Tab'],
    })

    fireEvent.mouseDown(document)
    fireEvent.keyUp(document, { key: 'Tab' })
    fireEvent.keyUp(document.body, { key: 'Tab' })
    fireEvent.keyUp(inside, { key: 'Tab' })

    expect(onSuccess).toHaveBeenCalledTimes(3)

    outsideClick.remove()
    inside.remove()
  })

  it('should keep listening for included key releases on window', () => {
    const inside = document.createElement('BUTTON')
    document.body.appendChild(inside)

    const onSuccess = vi.fn()
    const outsideClick = detectOutsideClick(inside, onSuccess, {
      includedKeys: ['Tab'],
    })

    expect(typeof outsideClick.handleClickOutside).toBe('function')
    expect(typeof outsideClick.keyupCallback).toBe('function')

    fireEvent.keyUp(window, { key: 'Tab' })

    expect(onSuccess).toHaveBeenCalledTimes(1)

    outsideClick.remove()

    expect(outsideClick.handleClickOutside).toBeNull()
    expect(outsideClick.keyupCallback).toBeNull()

    inside.remove()
  })

  it('should support react refs as ignore element', async () => {
    // Set PointerEvent to undefined to prevent the await keyword from failing this test
    // Is there perhaps a better way to handle this?
    window.PointerEvent = undefined

    const ignoreElementRef: RefObject<HTMLDivElement | null> = {
      current: null,
    }
    const wrapperElementRef: RefObject<HTMLDivElement | null> = {
      current: null,
    }
    const onSuccess = vi.fn()

    const Component = () => {
      detectOutsideClick(
        ignoreElementRef as unknown as HTMLElement,
        onSuccess
      )
      return (
        <div ref={wrapperElementRef}>
          <div ref={ignoreElementRef} />
        </div>
      )
    }

    render(<Component />)

    await userEvent.click(ignoreElementRef.current!)
    expect(onSuccess).toHaveBeenCalledTimes(0)

    await userEvent.click(wrapperElementRef.current!)
    expect(onSuccess).toHaveBeenCalledTimes(1)

    await userEvent.click(ignoreElementRef.current!)
    expect(onSuccess).toHaveBeenCalledTimes(1)

    await userEvent.click(wrapperElementRef.current!)
    expect(onSuccess).toHaveBeenCalledTimes(2)
  })

  it('should not throw an error when "ignoreElementRef" is undefined', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})

    window.PointerEvent = undefined
    const ignoreElementRef = undefined

    const MockComponent = () => {
      // @ts-expect-error testing undefined ignoreElementRef
      detectOutsideClick(ignoreElementRef)
      return null
    }

    render(<MockComponent />)

    await userEvent.click(document.body)

    expect(log).toHaveBeenCalledTimes(0)
    log.mockRestore()
  })
})

describe('"checkIfHasScrollbar" should', () => {
  it('detect if an element has a scrollbar', () => {
    // create some DOM elements
    const inside = document.createElement('BUTTON')
    const outside = document.createElement('DIV')
    const wrapperWithScrollbar = document.createElement('DIV')
    outside.appendChild(inside)
    wrapperWithScrollbar.appendChild(outside)
    document.body.appendChild(wrapperWithScrollbar)

    // give the scroll wrapper some styles and mock the offset- and scroll width
    wrapperWithScrollbar.style = 'overflow: auto scroll;'

    const changeProperty = (prop, value) => {
      Object.defineProperty(wrapperWithScrollbar, prop, {
        configurable: true,
        value,
      })
    }

    changeProperty('scrollWidth', 200)
    changeProperty('offsetWidth', 100)
    expect(checkIfHasScrollbar(wrapperWithScrollbar)).toBe(true)

    changeProperty('scrollWidth', 100)
    changeProperty('offsetWidth', 200)
    expect(checkIfHasScrollbar(wrapperWithScrollbar)).toBe(false)

    changeProperty('scrollWidth', undefined)
    changeProperty('offsetWidth', undefined)

    changeProperty('scrollHeight', 200)
    changeProperty('offsetHeight', 100)
    expect(checkIfHasScrollbar(wrapperWithScrollbar)).toBe(true)

    changeProperty('scrollHeight', 100)
    changeProperty('offsetHeight', 200)
    expect(checkIfHasScrollbar(wrapperWithScrollbar)).toBe(false)
  })
})

describe('"validateDOMAttributes" should', () => {
  it('work fine', () => {
    const props = {}
    const params = {}
    const res = validateDOMAttributes(props, params)
    expect(params).toEqual(res)
  })

  it('has equal object after sending an object as prop.attributes', () => {
    const attr = { foo: 'bar' }
    const props = { attributes: attr }
    const params = {}
    const res = validateDOMAttributes(props, params)
    expect(res).toEqual(attr)
  })

  it('"disabled" property should be removed once its value is null', () => {
    const props = {}
    const res1 = validateDOMAttributes(
      props,
      Object.assign({}, { disabled: null })
    )
    expect(res1).not.toHaveProperty('disabled')
    const res2 = validateDOMAttributes(
      props,
      Object.assign({}, { disabled: 'disabled' })
    )
    expect(res2).toHaveProperty('disabled')
  })

  it('pass through rest attributes', () => {
    const props = {}
    const params = { 'aria-hidden': true }
    const res = validateDOMAttributes(props, params)
    expect(res).toHaveProperty('aria-hidden')
  })

  it('remove the vertical form element property', () => {
    const res = validateDOMAttributes(
      {},
      { vertical: true, role: 'group' }
    )
    expect(res).not.toHaveProperty('vertical')
    expect(res).toHaveProperty('role', 'group')
  })

  it('remove values with null', () => {
    const props = {}
    const params = { 'aria-hidden': null }
    const res = validateDOMAttributes(props, params)
    expect(res).not.toHaveProperty('aria-hidden')
  })

  it('remove attributes with invalid names', () => {
    const props = {}
    const params = { aria_hidden: 'true' }
    const res = validateDOMAttributes(props, params)
    expect(res).not.toHaveProperty('aria_hidden')
  })

  it('function props should not be returned as long as they don\'t are "onClick"', () => {
    const props = {
      onClick: () => {},
    }
    const params = {
      onChange: () => {},
      something: () => {},
    }
    const res = validateDOMAttributes(props, params)
    expect(res).toHaveProperty('onChange')
    expect(res).not.toHaveProperty('something')
  })

  it('should preserve function ref props', () => {
    const props = {}
    const refFn = () => {}
    const params = { ref: refFn }
    const res = validateDOMAttributes(props, params)
    expect(res).toHaveProperty('ref')
    expect(res.ref).toBe(refFn)
  })

  it('should prevent prototype pollution via attributes', () => {
    const props = {
      attributes: {
        __proto__: { polluted: 'value' },
        constructor: { polluted: 'value' },
        prototype: { polluted: 'value' },
        safeKey: 'safeValue',
      },
    }
    const params = {}
    const res = validateDOMAttributes(props, params)

    // Should include safe attributes
    expect(res).toHaveProperty('safeKey', 'safeValue')

    // Should not include dangerous prototype-polluting keys as own properties
    expect(Object.prototype.hasOwnProperty.call(res, '__proto__')).toBe(
      false
    )
    expect(Object.prototype.hasOwnProperty.call(res, 'constructor')).toBe(
      false
    )
    expect(Object.prototype.hasOwnProperty.call(res, 'prototype')).toBe(
      false
    )

    // Verify that Object.prototype was not polluted
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()

    // Verify that the result object itself was not polluted
    expect(res.polluted).toBeUndefined()
  })
})

describe('"processChildren" should', () => {
  it('return a joined string if we send in a children property with an array', () => {
    const children = ['foo', 'bar', 123]
    const props = { children }
    const res = processChildren(props)
    expect(res).toMatch(children.join(''))
  })

  it('return a joined string if we send in a children property with as a function returning an array', () => {
    const children = ['foo', 'bar', 123]
    const props = { children: () => children }
    const res = processChildren(props)
    expect(res).toMatch(children.join(''))
  })

  it('return a joined string, even with only one child', () => {
    const children = ['foo']
    const props = { children }
    const res = processChildren(props)
    expect(res).toMatch(children.join(''))
  })
})

describe('"extendDeep" should', () => {
  it('keep the object reference', () => {
    const object1 = { key: null }
    const object2 = { key: 'value' }
    expect(extendDeep(object1, object2)).toBe(object1)
  })

  it('extend an object and have correct object shape', () => {
    expect(extendDeep({ key: null }, { key: 'value' })).toEqual({
      key: 'value',
    })
    expect(extendDeep({ key: 'value' }, { key: null })).toEqual({
      key: null,
    })
  })

  it('extend an object recursively and have correct object shape', () => {
    expect(
      extendDeep({ key1: { key2: null } }, { key1: { key2: 'value' } })
    ).toEqual({
      key1: { key2: 'value' },
    })
    expect(
      extendDeep({ key1: { key2: 'value' } }, { key1: { key2: null } })
    ).toEqual({
      key1: { key2: null },
    })
    expect(
      extendDeep(
        { key1: { key2: 'value' } },
        { key1: { key2: null, foo: 'bar' } }
      )
    ).toEqual({
      key1: { key2: null, foo: 'bar' },
    })
  })

  it('should ensure that the prototype is not polluted', () => {
    const target = {}
    const source = {
      __proto__: {
        pollute: 'polluted',
      },
    }

    extendDeep(target, source)

    expect((target as Record<string, unknown>).pollute).toBeUndefined()
  })
})

describe('"dispatchCustomElementEvent" should', () => {
  it('emit camel case events', () => {
    const myEvent = vi.fn()
    const instance = {
      props: {
        myEvent,
      },
    }

    const eventObject = {}

    dispatchCustomElementEvent(instance, 'myEvent', eventObject)
    expect(myEvent).toHaveBeenCalledTimes(1)
  })

  it('emit an event and return its event properties, including custom properties', () => {
    const myEvent = vi.fn()
    const instance = {
      props: {
        myEvent,
      },
    }

    const event = new KeyboardEvent('keydown', { key: 'Enter' })
    const data = { foo: 'bar' }
    const eventObject = { event, data }
    dispatchCustomElementEvent(instance, 'myEvent', eventObject)

    expect(myEvent).toHaveBeenCalledTimes(1)

    const eventResult = {
      data: {
        foo: 'bar',
      },
      event,
      isTrusted: false,
    }
    expect(myEvent).toHaveBeenCalledWith(eventResult)
  })
})

describe('"findElementInChildren" should', () => {
  it('find nested React elements', () => {
    const h1 = <h1>find this</h1>
    const Heading = () => h1
    const children = (
      <div>
        <Heading />
        <span>
          <h2>and this</h2>
        </span>
      </div>
    )

    const HeadingElement = findElementInChildren(children, (cur) => {
      return cur.type === Heading
    })
    expect(HeadingElement.type).toBe(Heading)

    const h2Element = findElementInChildren(children, (cur) => {
      return cur.type === 'h2'
    })
    expect(h2Element.type).toBe('h2')
  })
})

describe('"toPascalCase" should', () => {
  it('transform a snake case event name to a React event case', () => {
    expect(toPascalCase('my_component')).toBe('MyComponent')
  })
})

describe('"toKebabCase" should', () => {
  it('transform a camel case event name to kebab case', () => {
    expect(toKebabCase('MyEventIsLong')).toBe('my-event-is-long')
  })
})

describe('"toCapitalized" should', () => {
  let replaceSpy: import('vitest').MockInstance
  beforeEach(() => {
    replaceSpy = vi.spyOn(String.prototype, 'replace')
  })
  afterEach(() => {
    replaceSpy.mockRestore()
  })

  it('capitalize the first letter of every word', () => {
    expect(toCapitalized('first word æøå')).toBe('First Word Æøå')
  })
  it('capitalize the first letter of every word even if there is a space', () => {
    expect(toCapitalized(' first word  æøå')).toBe(' First Word  Æøå')
  })
  it('capitalize the first letter after a dash', () => {
    expect(toCapitalized('first-word')).toBe('First-Word')
  })
  it('capitalize supports non string values', () => {
    expect(toCapitalized(undefined)).toBeUndefined()
  })
  it('should not use replace with lookbehind regexp to support older browsers', () => {
    replaceSpy.mockImplementationOnce(() => 'First Word')
    expect(String.prototype.replace).toHaveBeenCalledTimes(0)
    expect(toCapitalized('first word')).toBe('First Word')
    expect(String(replaceSpy.mock.calls?.[0]?.[0])).not.toContain('?<=')
    expect(replaceSpy).toHaveBeenCalledTimes(0)
  })
})

describe('"makeUniqueId" should', () => {
  it('have prepended "id-" by default', () => {
    expect(makeUniqueId()).toEqual(
      expect.stringMatching(/^id-[a-z0-9]{8}/g)
    )
  })

  it('make unique ids', () => {
    const ids = {}
    for (let i = 1, l = 10; i <= l; ++i) {
      ids[makeUniqueId()] = i
    }

    const flatten = Object.values(ids)
    expect(flatten.length).toBe(10)
    expect(flatten[flatten.length - 1]).toBe(10)
  })

  it('have a prepended string', () => {
    expect(makeUniqueId('string-', 10)).toEqual(
      expect.stringMatching(/^string-[a-z0-9]{10}/g)
    )
  })
})

describe('"combineLabelledBy"/"combineDescribedBy" should', () => {
  it('combine string ids into a space-separated string', () => {
    expect(combineLabelledBy('a', 'b', 'c')).toBe('a b c')
    expect(combineDescribedBy('a', 'b')).toBe('a b')
  })

  it('extract the id from objects using the aria key', () => {
    expect(
      combineLabelledBy({ 'aria-labelledby': 'from-object' }, 'extra')
    ).toBe('from-object extra')
    expect(
      combineDescribedBy({ 'aria-describedby': 'from-object' }, 'extra')
    ).toBe('from-object extra')
  })

  it('flatten arrays of ids', () => {
    expect(combineLabelledBy(['a', 'b'], 'c')).toBe('a b c')
  })

  it('deduplicate repeated ids', () => {
    expect(combineLabelledBy('a', 'a', 'b')).toBe('a b')
    expect(
      combineLabelledBy(
        { 'aria-labelledby': 'shared' },
        { 'aria-labelledby': 'shared' }
      )
    ).toBe('shared')
    expect(combineDescribedBy(['a', 'a'], 'a')).toBe('a')
  })

  it('deduplicate ids within space-separated strings', () => {
    expect(combineDescribedBy({ 'aria-describedby': 'a b' }, 'a')).toBe(
      'a b'
    )
    expect(combineLabelledBy('a b c', 'b', 'd')).toBe('a b c d')
  })

  it('ignore nullish and non-string values', () => {
    expect(combineLabelledBy('a', null, undefined, false, 'b')).toBe('a b')
    expect(combineLabelledBy({ 'aria-labelledby': undefined }, 'b')).toBe(
      'b'
    )
  })

  it('return undefined when nothing resolves to a string', () => {
    expect(combineLabelledBy()).toBeUndefined()
    expect(combineLabelledBy(null, undefined)).toBeUndefined()
    expect(
      combineDescribedBy({ 'aria-describedby': undefined })
    ).toBeUndefined()
  })
})

describe('"slugify" should', () => {
  it('have a correctly slugified string', () => {
    expect(slugify('What ever !#.- 0123')).toEqual('what-ever-0123')
  })
  it('also if we send in only a number a correctly slugified string', () => {
    expect(slugify(123)).toEqual('123')
  })
  it('or other types', () => {
    expect(slugify({ foo: 'bar' })).toEqual('object-object')
  })
})

describe('"roundToNearest" should', () => {
  it('round to 8 if under is given', () => {
    expect(roundToNearest(7, 8)).toEqual(8)
  })
  it('round to 8 if over is given', () => {
    expect(roundToNearest(9, 8)).toEqual(8)
  })
  it('round to 16 if too much over is given', () => {
    expect(roundToNearest(13, 8)).toEqual(16)
  })
  it('round to 16 if under is given', () => {
    expect(roundToNearest(9, 16)).toEqual(16)
  })
  it('round to 16 if over is given', () => {
    expect(roundToNearest(20, 16)).toEqual(16)
  })
  it('round to 0 if too much under is given', () => {
    expect(roundToNearest(7, 16)).toEqual(0)
  })
})

describe('"convertJsxToString" should', () => {
  it('extracts content from components inside array', () => {
    const Component = () => 'not reachable'
    const Content = [
      <div key="a">reachable A</div>,
      <Component key="x" />,
      <div key="b">reachable B</div>,
    ]
    expect(convertJsxToString(Content, '|')).toBe(
      'reachable A|reachable B'
    )
  })

  it('handle whitespace situations', () => {
    const Component = () => 'not reachable'
    const Content = [
      <div key="a"> reachable A</div>,
      <Component key="x" />,
      <div key="b"> </div>,
      <div key="c"> reachable B</div>,
    ]
    expect(convertJsxToString(Content, ' ')).toBe(
      'reachable A reachable B'
    )
  })

  it('keep the spaces between inline elements', () => {
    const Content = (
      <>
        Read <strong>this</strong> and the <a href="/">terms</a>.
      </>
    )
    expect(convertJsxToString(Content)).toBe('Read this and the terms.')
  })

  it('not add double spaces around content without text', () => {
    const Icon = () => null
    const Content = (
      <>
        Open <Icon /> menu {false} now
      </>
    )
    expect(convertJsxToString(Content)).toBe('Open menu now')
  })
})

describe('"escapeRegexChars" should', () => {
  const text = '-\\{}()*+?.,^$|#'

  it('escape regex chars', () => {
    expect(escapeRegexChars(text)).toBe(
      '\\-\\\\\\{\\}\\(\\)\\*\\+\\?\\.\\,\\^\\$\\|\\#'
    )
  })
})

describe('"removeUndefinedProps" should', () => {
  const object = {
    foo: undefined,
    bar: null,
    baz: undefined,
    qux: null,
    quux: undefined,
  }

  it('remove undefined props', () => {
    expect(removeUndefinedProps(object)).toEqual({
      bar: null,
      baz: undefined,
      qux: null,
      quux: undefined,
    })
  })

  it('remove support undefined as data', () => {
    expect(removeUndefinedProps(undefined)).toBeUndefined()
  })
})
