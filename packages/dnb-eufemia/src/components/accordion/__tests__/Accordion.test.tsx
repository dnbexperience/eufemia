/**
 * Component Test
 *
 */

import { Profiler, act, useEffect, useState } from 'react'
import type { ReactElement, RefObject } from 'react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import { axeComponent, loadScss } from '../../../core/test-utils/testSetup'
import type { AccordionProps } from '../Accordion'
import Accordion from '../Accordion'
import Provider from '../../../shared/Provider'
import {
  add_medium as AddIcon,
  subtract_medium as SubtractIcon,
} from '../../../icons'
import { render, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useSharedState } from '../../../shared/helpers/useSharedState'
import { Provider as SharedProvider } from '../../../shared'
import '../../../core/vitest/mockMatchMediaSetup'

// Finish height animations right away, so results do not depend on machine speed
beforeEach(() => {
  globalThis.animationDuration = -1
})

afterEach(() => {
  globalThis.animationDuration = undefined
})

const props: AccordionProps = {
  noAnimation: true,
  title: 'title',
}

const setInputIntent = (value: 'keyboard' | 'mouse') => {
  document.documentElement.setAttribute('data-whatinput', value)
}

afterEach(() => {
  document.documentElement.removeAttribute('data-whatinput')
})

describe('Accordion component', () => {
  it('does not forward standalone Accordion.Content props to the DOM', () => {
    const consoleError = vi.spyOn(console, 'error')

    render(
      <Accordion {...props} expanded>
        <Accordion.Content noAnimation connectedTo="other">
          content
        </Accordion.Content>
      </Accordion>
    )

    expect(
      document.querySelector('.dnb-accordion__content')
    ).not.toHaveAttribute('connectedto')
    expect(consoleError).not.toHaveBeenCalled()

    consoleError.mockRestore()
  })

  it('has correct state after "click" trigger', () => {
    const { rerender } = render(<Accordion {...props} />)

    // default expanded value has to be false
    expect(
      document
        .querySelector('.dnb-accordion__header')
        .getAttribute('aria-expanded')
    ).toBe('false')
    fireEvent.click(document.querySelector('.dnb-accordion__header')) // we could send inn the event data structure like this: , { target: { expanded: true } }
    expect(
      document
        .querySelector('.dnb-accordion__header')
        .getAttribute('aria-expanded')
    ).toBe('true')
    rerender(<Accordion {...props} expanded={false} />)
    expect(
      document
        .querySelector('.dnb-accordion__header')
        .getAttribute('aria-expanded')
    ).toBe('false')
  })

  it('has "onChange" event which will trigger on click', () => {
    const myEvent = vi.fn()
    render(<Accordion {...props} onChange={myEvent} expanded={false} />)

    // first click
    fireEvent.click(document.querySelector('.dnb-accordion__header'))

    expect(myEvent.mock.calls.length).toBe(1)
    expect(myEvent.mock.calls[0][0]).toHaveProperty('expanded')
    expect(myEvent.mock.calls[0][0].expanded).toBe(true)

    // second click
    fireEvent.click(document.querySelector('.dnb-accordion__header'))
    expect(myEvent.mock.calls[1][0].expanded).toBe(false)
  })

  it('uses a p element when string content is given', () => {
    const { rerender } = render(
      <Accordion {...props} expanded>
        string content
      </Accordion>
    )

    expect(document.querySelector('.dnb-p').textContent).toBe(
      'string content'
    )

    rerender(
      <Accordion {...props} expanded>
        <span className="no-string">no string content</span>
      </Accordion>
    )

    expect(document.querySelector('.dnb-p')).toBeFalsy()
    expect(document.querySelector('.no-string').textContent).toBe(
      'no string content'
    )
  })

  it('has a disabled attribute, once we set disabled to true', () => {
    const { rerender } = render(<Accordion {...props} />)

    rerender(<Accordion {...props} disabled={true} />)
    expect(
      document.querySelector('.dnb-accordion__header')
    ).toHaveAttribute('disabled')
  })

  it('has correct classes when noAnimation', () => {
    render(<Accordion noAnimation />)

    expect(document.querySelector('.dnb-accordion__header')).toHaveClass(
      'dnb-accordion__header--no-animation'
    )
  })

  it('supports an icon for expanded state', () => {
    render(
      <Accordion
        {...props}
        icon={{
          closed: AddIcon,
          expanded: SubtractIcon,
        }}
      />
    )

    const { container: c1 } = render(<AddIcon />)
    const { container: c2 } = render(<SubtractIcon />)

    expect(document.querySelector('.dnb-accordion svg').outerHTML).toBe(
      c1.innerHTML
    )

    fireEvent.click(document.querySelector('.dnb-accordion__header'))

    expect(document.querySelector('.dnb-accordion svg').outerHTML).toBe(
      c2.innerHTML
    )
  })

  it('supports default outlined variant', () => {
    render(<Accordion />)
    expect(document.querySelector('.dnb-accordion').classList).toContain(
      'dnb-accordion__variant--outlined'
    )
  })

  it('supports plain variant', () => {
    render(<Accordion {...props} variant="plain" />)
    expect(document.querySelector('.dnb-accordion').classList).toContain(
      'dnb-accordion__variant--plain'
    )
  })

  it('should have hidden content when "keepInDOM" is true but closed', () => {
    render(<Accordion {...props} keepInDOM={true} />)

    expect(document.querySelector('.dnb-accordion__content')).toHaveClass(
      'dnb-height-animation--hidden'
    )
    expect(
      document.querySelector('.dnb-accordion__content')
    ).toHaveAttribute('aria-hidden', 'true')

    fireEvent.click(document.querySelector('.dnb-accordion__header'))

    expect(document.querySelector('.dnb-accordion__content')).toHaveClass(
      'dnb-height-animation--is-in-dom'
    )
    expect(
      document.querySelector('.dnb-accordion__content')
    ).toHaveAttribute('aria-hidden', 'false')
  })

  it('should only set aria-controls when the content is in the DOM', () => {
    render(
      <Accordion {...props} id="accordion-id">
        content
      </Accordion>
    )

    const header = document.querySelector('.dnb-accordion__header')

    expect(document.getElementById('accordion-id-content')).toBeNull()
    expect(header).not.toHaveAttribute('aria-controls')

    fireEvent.click(header)

    expect(document.getElementById('accordion-id-content')).toBeTruthy()
    expect(header).toHaveAttribute('aria-controls', 'accordion-id-content')

    fireEvent.click(header)

    expect(document.getElementById('accordion-id-content')).toBeNull()
    expect(header).not.toHaveAttribute('aria-controls')
  })

  it('should set aria-controls on a closed accordion when "keepInDOM" is true', () => {
    render(
      <Accordion {...props} id="accordion-id" keepInDOM>
        content
      </Accordion>
    )

    expect(document.getElementById('accordion-id-content')).toBeTruthy()
    expect(
      document.querySelector('.dnb-accordion__header')
    ).toHaveAttribute('aria-controls', 'accordion-id-content')
  })

  it('should set aria-controls on a closed accordion when "openOnFind" is true', () => {
    render(
      <Accordion {...props} id="accordion-id" openOnFind>
        content
      </Accordion>
    )

    expect(document.getElementById('accordion-id-content')).toBeTruthy()
    expect(
      document.querySelector('.dnb-accordion__header')
    ).toHaveAttribute('aria-controls', 'accordion-id-content')
  })

  it('should set aria-controls on a closed accordion when "preventRerender" is true', () => {
    render(
      <Accordion {...props} id="accordion-id" preventRerender>
        content
      </Accordion>
    )

    expect(document.getElementById('accordion-id-content')).toBeTruthy()
    expect(
      document.querySelector('.dnb-accordion__header')
    ).toHaveAttribute('aria-controls', 'accordion-id-content')
  })

  it('should validate with ARIA rules', async () => {
    const Comp = render(<Accordion {...props} />)

    expect(await axeComponent(Comp)).toHaveNoViolations()
  })
})

describe('Accordion custom header', () => {
  it('keeps the icon on the left when it comes before the title', () => {
    render(
      <Accordion noAnimation>
        <Accordion.Header>
          <Accordion.Header.Icon />
          <Accordion.Header.Title>Title</Accordion.Header.Title>
        </Accordion.Header>
        <Accordion.Content>Content</Accordion.Content>
      </Accordion>
    )

    const header = document.querySelector('.dnb-accordion__header')
    const icon = header.querySelector('.dnb-accordion__header__icon')
    const title = header.querySelector('.dnb-accordion__header__title')

    expect(header).not.toHaveClass('dnb-accordion__header--icon-right')
    expect(
      icon.compareDocumentPosition(title) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  it('places the icon on the right when it comes after the title', () => {
    render(
      <Accordion noAnimation>
        <Accordion.Header>
          <Accordion.Header.Title>Title</Accordion.Header.Title>
          <Accordion.Header.Icon />
        </Accordion.Header>
        <Accordion.Content>Content</Accordion.Content>
      </Accordion>
    )

    const header = document.querySelector('.dnb-accordion__header')
    const icon = header.querySelector('.dnb-accordion__header__icon')
    const title = header.querySelector('.dnb-accordion__header__title')

    expect(header).toHaveClass('dnb-accordion__header--icon-right')
    expect(
      title.compareDocumentPosition(icon) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  it('keeps a custom container before the title', () => {
    render(
      <Accordion noAnimation>
        <Accordion.Header>
          <Accordion.Header.Container>Left</Accordion.Header.Container>
          <Accordion.Header.Title>Title</Accordion.Header.Title>
        </Accordion.Header>
        <Accordion.Content>Content</Accordion.Content>
      </Accordion>
    )

    const header = document.querySelector('.dnb-accordion__header')
    const container = header.querySelector(
      '.dnb-accordion__header__container'
    )
    const title = header.querySelector('.dnb-accordion__header__title')

    expect(
      container.compareDocumentPosition(title) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  it('renders several custom elements of the same type', () => {
    render(
      <Accordion noAnimation>
        <Accordion.Header>
          <Accordion.Header.Title>Title</Accordion.Header.Title>
          <span className="first">New</span>
          <span className="second">3 unread</span>
        </Accordion.Header>
        <Accordion.Content>Content</Accordion.Content>
      </Accordion>
    )

    const header = document.querySelector('.dnb-accordion__header')

    expect(header.querySelector('.first')).toHaveTextContent('New')
    expect(header.querySelector('.second')).toHaveTextContent('3 unread')
  })
})

describe('Accordion openOnFind', () => {
  it('should not render closed content when "openOnFind" is not set', () => {
    render(
      <Accordion {...props}>
        <span className="content">findable content</span>
      </Accordion>
    )

    expect(
      document.querySelector('.dnb-accordion__content')
    ).not.toBeInTheDocument()
  })

  it('should keep closed content findable with "hidden=until-found"', () => {
    render(
      <Accordion {...props} openOnFind>
        <span className="content">findable content</span>
      </Accordion>
    )

    const content = document.querySelector('.dnb-accordion__content')

    expect(content).toBeInTheDocument()
    expect(document.querySelector('.content')).toBeInTheDocument()
    expect(content).toHaveAttribute('hidden', 'until-found')
  })

  it('should expand when the "beforematch" event is dispatched', () => {
    render(
      <Accordion {...props} openOnFind>
        <span className="content">findable content</span>
      </Accordion>
    )

    const header = document.querySelector('.dnb-accordion__header')
    const content = document.querySelector('.dnb-accordion__content')

    expect(header).toHaveAttribute('aria-expanded', 'false')
    expect(content).toHaveAttribute('hidden', 'until-found')

    act(() => {
      content.dispatchEvent(new Event('beforematch'))
    })

    expect(header).toHaveAttribute('aria-expanded', 'true')
    expect(content).not.toHaveAttribute('hidden')
  })

  it('should call "onChange" with expanded true when "beforematch" fires', () => {
    const onChange = vi.fn()
    render(
      <Accordion {...props} openOnFind onChange={onChange}>
        <span className="content">findable content</span>
      </Accordion>
    )

    const content = document.querySelector('.dnb-accordion__content')

    act(() => {
      content.dispatchEvent(new Event('beforematch'))
    })

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ expanded: true })
    )

    const { event } = onChange.mock.calls[0][0]
    expect(event).toBeInstanceOf(Event)
    expect(event.type).toBe('beforematch')
  })

  it('should not trigger a change on "beforematch" when already expanded', () => {
    const onChange = vi.fn()
    render(
      <Accordion {...props} openOnFind expanded onChange={onChange}>
        <span className="content">findable content</span>
      </Accordion>
    )

    const content = document.querySelector('.dnb-accordion__content')

    act(() => {
      content.dispatchEvent(new Event('beforematch'))
    })

    expect(onChange).not.toHaveBeenCalled()
    expect(
      document.querySelector('.dnb-accordion__header')
    ).toHaveAttribute('aria-expanded', 'true')
  })

  it('should not listen for "beforematch" when "openOnFind" is false', () => {
    const onChange = vi.fn()
    render(
      <Accordion
        {...props}
        keepInDOM
        openOnFind={false}
        onChange={onChange}
      >
        <span className="content">findable content</span>
      </Accordion>
    )

    const content = document.querySelector('.dnb-accordion__content')

    act(() => {
      content.dispatchEvent(new Event('beforematch'))
    })

    expect(onChange).not.toHaveBeenCalled()
    expect(
      document.querySelector('.dnb-accordion__header')
    ).toHaveAttribute('aria-expanded', 'false')
  })

  it('should default openOnFind to true when keepInDOM is true', () => {
    render(
      <Accordion {...props} keepInDOM>
        <span className="content">findable content</span>
      </Accordion>
    )

    expect(
      document.querySelector('.dnb-height-animation')
    ).toHaveAttribute('hidden', 'until-found')
  })

  it('should render findable content when preventRerender is set', () => {
    render(
      <Accordion {...props} openOnFind preventRerender>
        <span className="content">findable content</span>
      </Accordion>
    )

    expect(document.querySelector('.content')).toBeInTheDocument()
  })
})

describe('Accordion store API', () => {
  it('will save and read the states for a single accordion', () => {
    const inst = Accordion.Store('accordion-id')

    inst.saveState(true)
    expect(inst.getState()).toBe(true)
    expect(inst.getData()).toMatchObject({ expanded: true })

    inst.saveState(false)
    expect(inst.getState()).toBe(false)
    expect(inst.getData()).toMatchObject({ expanded: false })

    inst.flush()
    expect(inst.getState()).toBe(null)
    expect(inst.getData()).toBe(null)
  })

  it('will save and read the states for an accordion group', () => {
    const inst = Accordion.Group.Store('group-id')

    inst.saveState(true, 'remembered-state-2')
    expect(inst.getState('remembered-state-2')).toBe(true)
    expect(inst.getData()).toMatchObject({ id: 'remembered-state-2' })

    inst.saveState(false, 'remembered-state-2', { force: true })
    expect(inst.getState('remembered-state-2')).toBe(false)
    expect(inst.getData()).toMatchObject({ id: null })

    inst.flush('remembered-state-2')
    expect(inst.getState('remembered-state-2')).toBe(null)
    expect(inst.getData()).toBe(null)
  })
})

describe('Accordion group component', () => {
  it('has to inherit expanded from group', () => {
    render(
      <Accordion.Group expanded id="group">
        <Accordion id="accordion-1" title="Accordion 1">
          Accordion 1
        </Accordion>
        <Accordion id="accordion-2" title="Accordion 2" expanded={false}>
          Accordion 2
        </Accordion>
      </Accordion.Group>
    )

    expect(
      document.querySelector('#accordion-1 .dnb-accordion__content')
    ).toBeInTheDocument()
    expect(
      document.querySelector('#accordion-2 .dnb-accordion__content')
    ).toBeFalsy()
  })

  it('has "onChange" event which will trigger on a button click', () => {
    const myEvent = vi.fn()
    render(
      <Accordion.Group
        id="group"
        onChange={myEvent}
        value="second"
        data-prop="group-value"
      >
        <Accordion id="accordion-1" value="first" data-prop="value-1" />
        <Accordion id="accordion-2" value="second" data-prop="value-2" />
      </Accordion.Group>
    )

    fireEvent.click(
      document.querySelector('#accordion-1 .dnb-accordion__header')
    )
    expect(myEvent).toHaveBeenCalled()
    expect(myEvent.mock.calls[0][0].id).toBe('accordion-1')
    expect(myEvent.mock.calls[0][0].expanded).toBe(true)
    expect(myEvent.mock.calls.length).toBe(1)

    fireEvent.click(
      document.querySelector('#accordion-2 .dnb-accordion__header')
    )
    expect(myEvent.mock.calls[1][0].id).toBe('accordion-2')
    expect(myEvent.mock.calls[1][0].expanded).toBe(true)

    fireEvent.click(
      document.querySelector('#accordion-1 .dnb-accordion__header')
    )
    expect(myEvent.mock.calls[2][0].expanded).toBe(true)
  })

  it('should close all accordions inside a group with collapseAllHandleRef', () => {
    const collapseAll: RefObject<(() => void) | null> = {
      current: null,
    }

    render(
      <Accordion.Group
        expanded
        allowCloseAll
        collapseAllHandleRef={collapseAll}
      >
        <Accordion>
          <Accordion.Header>Accordion title 1</Accordion.Header>
          <Accordion.Content>
            Sociis sapien sociosqu vel sollicitudin accumsan laoreet
            gravida himenaeos nostra mollis volutpat bibendum convallis cum
            condimentum dictumst blandit rutrum vehicula
          </Accordion.Content>
        </Accordion>
        <Accordion>
          <Accordion.Header>Accordion title 2</Accordion.Header>
          <Accordion.Content>
            Nec sit mattis natoque interdum sagittis cubilia nibh nullam
            etiam
          </Accordion.Content>
        </Accordion>
        <Accordion>
          <Accordion.Header>Accordion title 2</Accordion.Header>
          <Accordion.Content>
            Nec sit mattis natoque interdum sagittis cubilia nibh nullam
            etiam
          </Accordion.Content>
        </Accordion>
      </Accordion.Group>
    )

    const [first, second, third] = Array.from(
      document.querySelectorAll('.dnb-accordion')
    )

    expect(first).toHaveClass('dnb-accordion--expanded')
    expect(second).toHaveClass('dnb-accordion--expanded')
    expect(third).toHaveClass('dnb-accordion--expanded')

    act(collapseAll.current)

    expect(first).not.toHaveClass('dnb-accordion--expanded')
    expect(second).not.toHaveClass('dnb-accordion--expanded')
    expect(third).not.toHaveClass('dnb-accordion--expanded')
  })

  it('should not render Accordion props as DOM attributes', () => {
    render(
      <Accordion.Group
        id="group"
        variant="filled"
        description="Description"
        leftComponent="Left"
        icon="bell"
        element="span"
        heading
        headingLevel={3}
        expandedSsr
        preventRerenderConditional
        skeleton
        data-prop="group-value"
      >
        <Accordion title="Title">Content</Accordion>
      </Accordion.Group>
    )

    const shell = document.querySelector('.dnb-accordion-group__shell')
    expect(shell.getAttributeNames().sort()).toEqual([
      'class',
      'data-prop',
      'id',
      'role',
    ])

    const accordion = document.querySelector('.dnb-accordion')
    expect(accordion).toHaveClass('dnb-accordion__variant--filled')
    expect(
      accordion.querySelector('.dnb-accordion__header__description')
    ).toHaveTextContent('Description')
  })
})

describe('Accordion container component', () => {
  const DidRender = ({ id }: { id: string }) => {
    const [mounted, setMounted] = useState(false)
    useEffect(() => {
      setMounted(true)
    }, [])
    return <div id={id}>{String(mounted)}</div>
  }

  const Increment = () => {
    const [count, setCount] = useState(1)
    return (
      <button id="increment" onClick={() => setCount((s) => s + 1)}>
        {count}
      </button>
    )
  }

  const Container = (props) => {
    return (
      <>
        <Increment />
        <Accordion.Group
          id="container"
          singleContainer
          preventRerender
          rememberState
          noAnimation
          {...props}
        >
          <Accordion id="accordion-1" title="Accordion 1">
            Accordion 1
            <DidRender id="mounted-1" />
          </Accordion>
          <Accordion id="accordion-2" title="Accordion 2" expanded={true}>
            Accordion 2
            <DidRender id="mounted-2" />
          </Accordion>
          <Accordion id="accordion-3" title="Accordion 3">
            Accordion 3
            <DidRender id="mounted-3" />
          </Accordion>
        </Accordion.Group>
      </>
    )
  }

  it('has only to render the expanded accordion content', () => {
    render(<Container />)

    expect(document.querySelector('button#increment').textContent).toBe(
      '1'
    )

    fireEvent.click(document.querySelector('button#increment'))
    expect(document.querySelector('button#increment').textContent).toBe(
      '2'
    )

    expect(document.querySelector('div#mounted-1')).toBeFalsy()
    expect(document.querySelector('div#mounted-2').textContent).toBe(
      'true'
    )
    expect(document.querySelector('div#mounted-3')).toBeFalsy()
    expect(
      document
        .querySelector('#accordion-2 .dnb-accordion__header')
        .getAttribute('aria-expanded')
    ).toBe('true')

    fireEvent.click(
      document.querySelector('#accordion-1 .dnb-accordion__header')
    )

    fireEvent.click(document.querySelector('button#increment'))
    expect(document.querySelector('button#increment').textContent).toBe(
      '3'
    )

    expect(document.querySelector('div#mounted-1').textContent).toBe(
      'true'
    )
    expect(document.querySelector('div#mounted-2').textContent).toBe(
      'true'
    )
    expect(document.querySelector('div#mounted-3')).toBeFalsy()

    fireEvent.click(
      document.querySelector('#accordion-2 .dnb-accordion__header')
    )

    fireEvent.click(document.querySelector('button#increment'))
    expect(document.querySelector('button#increment').textContent).toBe(
      '4'
    )

    expect(document.querySelector('div#mounted-3')).toBeFalsy()

    fireEvent.click(
      document.querySelector('#accordion-3 .dnb-accordion__header')
    )

    fireEvent.click(document.querySelector('button#increment'))
    expect(document.querySelector('button#increment').textContent).toBe(
      '5'
    )

    expect(document.querySelector('div#mounted-3').textContent).toBe(
      'true'
    )
  })

  it('will set minHeight', async () => {
    const contentRef: RefObject<HTMLElement | null> = {
      current: null,
    }

    render(<Container contentRef={contentRef} />)

    const contentElem = contentRef.current

    vi.spyOn(contentElem, 'offsetHeight', 'get').mockReturnValue(48)
    vi.spyOn(contentElem, 'offsetTop', 'get').mockReturnValue(48)

    fireEvent.click(
      document.querySelector('#accordion-1 .dnb-accordion__header')
    )

    expect(
      document
        .querySelector('.dnb-accordion-group--single-container')
        .getAttribute('style')
    ).toBe('transition-duration: 1ms; min-height: 6rem;')
  })

  it('should allow all accordions inside a group to be expanded at the same time', async () => {
    render(
      <Accordion.Group expandBehavior="multiple">
        <Accordion>
          <Accordion.Header>Accordion title 1</Accordion.Header>
          <Accordion.Content>
            Sociis sapien sociosqu vel sollicitudin accumsan laoreet
            gravida himenaeos nostra mollis volutpat bibendum convallis cum
            condimentum dictumst blandit rutrum vehicula
          </Accordion.Content>
        </Accordion>
        <Accordion>
          <Accordion.Header>Accordion title 2</Accordion.Header>
          <Accordion.Content>
            Nec sit mattis natoque interdum sagittis cubilia nibh nullam
            etiam
          </Accordion.Content>
        </Accordion>
        <Accordion>
          <Accordion.Header>Accordion title 3</Accordion.Header>
          <Accordion.Content>
            Nec sit mattis natoque interdum sagittis cubilia nibh nullam
            etiam
          </Accordion.Content>
        </Accordion>
      </Accordion.Group>
    )

    const [first, second, third] = Array.from(
      document.querySelectorAll('.dnb-accordion__header')
    )

    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(second).toHaveAttribute('aria-expanded', 'false')
    expect(third).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(first)
    expect(first).toHaveAttribute('aria-expanded', 'true')
    expect(second).toHaveAttribute('aria-expanded', 'false')
    expect(third).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(second)
    expect(first).toHaveAttribute('aria-expanded', 'true')
    expect(second).toHaveAttribute('aria-expanded', 'true')
    expect(third).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(third)
    expect(first).toHaveAttribute('aria-expanded', 'true')
    expect(second).toHaveAttribute('aria-expanded', 'true')
    expect(third).toHaveAttribute('aria-expanded', 'true')
  })
})

describe('Accordion tertiary variant', () => {
  it('opens matching content when openOnFind is set', () => {
    const onChange = vi.fn()
    render(
      <Accordion
        variant="tertiary"
        title="Toggle"
        openOnFind
        onChange={onChange}
      >
        <p>Findable content</p>
      </Accordion>
    )

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    const animation = document.querySelector('.dnb-height-animation')

    expect(animation).toHaveAttribute('hidden', 'until-found')

    act(() => {
      animation.dispatchEvent(new Event('beforematch'))
    })

    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(animation).not.toHaveAttribute('hidden')
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ expanded: true })
    )
  })

  it('renders a tertiary button with chevron icon', () => {
    render(
      <Accordion variant="tertiary" title="Toggle" noAnimation>
        <p>Content</p>
      </Accordion>
    )

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    expect(button).toBeTruthy()
    expect(button.textContent).toContain('Toggle')
    expect(button.classList.contains('dnb-button--tertiary')).toBe(true)

    const icon = button.querySelector('.dnb-icon')
    expect(icon).toBeTruthy()
  })

  it('starts collapsed by default', () => {
    render(
      <Accordion variant="tertiary" title="Toggle" noAnimation>
        <p>Content</p>
      </Accordion>
    )

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(document.querySelector('.dnb-accordion--expanded')).toBeFalsy()
  })

  it('starts expanded when expanded prop is true', () => {
    render(
      <Accordion variant="tertiary" title="Toggle" expanded noAnimation>
        <p>Content</p>
      </Accordion>
    )

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(document.querySelector('.dnb-accordion--expanded')).toBeTruthy()
  })

  it('reacts to expanded prop changes', () => {
    const { rerender } = render(
      <Accordion variant="tertiary" title="Toggle" noAnimation>
        <p>Content</p>
      </Accordion>
    )

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    expect(button.getAttribute('aria-expanded')).toBe('false')

    rerender(
      <Accordion variant="tertiary" title="Toggle" expanded noAnimation>
        <p>Content</p>
      </Accordion>
    )
    expect(button.getAttribute('aria-expanded')).toBe('true')

    rerender(
      <Accordion
        variant="tertiary"
        title="Toggle"
        expanded={false}
        noAnimation
      >
        <p>Content</p>
      </Accordion>
    )
    expect(button.getAttribute('aria-expanded')).toBe('false')
  })

  it('toggles on click', () => {
    render(
      <Accordion variant="tertiary" title="Toggle" noAnimation>
        <p>Content</p>
      </Accordion>
    )

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )

    fireEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(document.querySelector('.dnb-accordion--expanded')).toBeTruthy()

    fireEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(document.querySelector('.dnb-accordion--expanded')).toBeFalsy()
  })

  it('calls onChange on click', () => {
    const onChange = vi.fn()
    render(
      <Accordion
        variant="tertiary"
        title="Toggle"
        noAnimation
        onChange={onChange}
      >
        <p>Content</p>
      </Accordion>
    )

    fireEvent.click(
      document.querySelector('.dnb-accordion__tertiary-button')
    )

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ expanded: true })
    )
  })

  it('has correct aria-controls linking button to content', () => {
    render(
      <Accordion
        variant="tertiary"
        title="Toggle"
        id="my-accordion"
        noAnimation
      >
        <p>Content</p>
      </Accordion>
    )

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    const controlledId = button.getAttribute('aria-controls')
    expect(controlledId).toBe('my-accordion-content')

    const content = document.getElementById(controlledId)
    expect(content).toBeTruthy()
  })

  it('is disabled when disabled prop is set', () => {
    render(
      <Accordion variant="tertiary" title="Toggle" disabled noAnimation>
        <p>Content</p>
      </Accordion>
    )

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    expect(button).toHaveAttribute('disabled')
  })

  it('can be controlled externally via useSharedState', () => {
    function ExternalControl() {
      const { set } = useSharedState('shared-accordion', {
        expanded: false,
      })
      return (
        <button
          data-testid="external"
          onClick={() => set({ expanded: true })}
        >
          Open
        </button>
      )
    }

    render(
      <>
        <ExternalControl />
        <Accordion
          variant="tertiary"
          title="Toggle"
          id="shared-accordion"
          noAnimation
        >
          <p>Content</p>
        </Accordion>
      </>
    )

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    expect(button.getAttribute('aria-expanded')).toBe('false')

    fireEvent.click(document.querySelector('[data-testid="external"]'))
    expect(button.getAttribute('aria-expanded')).toBe('true')
  })

  it('has correct variant class', () => {
    render(
      <Accordion variant="tertiary" title="Toggle" noAnimation>
        <p>Content</p>
      </Accordion>
    )

    expect(
      document.querySelector('.dnb-accordion__variant--tertiary')
    ).toBeTruthy()
  })

  it('renders button-only when no children are provided', () => {
    render(
      <Accordion
        variant="tertiary"
        title="Toggle"
        id="btn-only"
        noAnimation
      />
    )

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    expect(button).toBeTruthy()
    expect(
      document.querySelector('.dnb-accordion__tertiary-content')
    ).toBeFalsy()
    expect(button.getAttribute('aria-controls')).toBe('btn-only-content')
  })

  it('renders button-only tertiary accordion with an inline wrapper', () => {
    render(
      <p>
        Text{' '}
        <Accordion
          variant="tertiary"
          title="Toggle"
          id="inline-wrapper"
          noAnimation
        />{' '}
        text
      </p>
    )

    const wrapper = document.querySelector(
      '.dnb-accordion__variant--tertiary'
    )

    expect(wrapper?.tagName).toBe('SPAN')
  })

  it('connects button and separate Accordion.Content via shared id', () => {
    render(
      <>
        <Accordion
          variant="tertiary"
          title="Toggle"
          id="split-test"
          noAnimation
        />
        <Accordion.Content connectedTo="split-test">
          <p>Remote content</p>
        </Accordion.Content>
      </>
    )

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    const content = document.querySelector(
      '.dnb-accordion__tertiary-content'
    )

    expect(button).toBeTruthy()
    expect(content).toBeTruthy()
    expect(content.textContent).toBe('')

    // Initially collapsed
    expect(button.getAttribute('aria-expanded')).toBe('false')

    // Click expands the remote content
    fireEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(
      content.querySelector('.dnb-height-animation--is-in-dom')
    ).toBeTruthy()
    expect(content.textContent).toContain('Remote content')

    // Click collapses again
    fireEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('false')
  })

  it('supports deprecated id prop as fallback for connectedTo', () => {
    render(
      <>
        <Accordion
          variant="tertiary"
          title="Toggle"
          id="deprecated-id-test"
          noAnimation
        />
        <Accordion.Content id="deprecated-id-test">
          <p>Remote content</p>
        </Accordion.Content>
      </>
    )

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )

    fireEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('true')
  })

  it('does not focus content on pointer click', () => {
    render(
      <Accordion variant="tertiary" title="Toggle" noAnimation>
        <p>Content</p>
      </Accordion>
    )

    expect(
      document
        .querySelector('.dnb-accordion__tertiary-content')
        .classList.contains('dnb-tab-focus')
    ).toBe(true)

    setInputIntent('mouse')

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )

    fireEvent.mouseDown(button)
    fireEvent.click(button, { detail: 1 })

    const content = document.querySelector(
      '.dnb-accordion__tertiary-content'
    )
    expect(document.activeElement).not.toBe(content)
  })

  it('focuses content on keyboard or screen reader activation', () => {
    render(
      <Accordion variant="tertiary" title="Toggle" noAnimation>
        <p>Content</p>
      </Accordion>
    )

    setInputIntent('keyboard')

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )

    fireEvent.click(button, { detail: 0 })

    const content = document.querySelector(
      '.dnb-accordion__tertiary-content'
    )
    expect(document.activeElement).toBe(content)
  })

  it('does not focus content when closing via keyboard', () => {
    render(
      <Accordion variant="tertiary" title="Toggle" noAnimation>
        <p>Content</p>
      </Accordion>
    )

    setInputIntent('keyboard')

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    ) as HTMLElement

    // Open
    fireEvent.click(button, { detail: 0 })

    const content = document.querySelector(
      '.dnb-accordion__tertiary-content'
    ) as HTMLElement
    expect(document.activeElement).toBe(content)

    // Move focus back to button before closing
    button.focus()

    // Close
    fireEvent.click(button, { detail: 0 })

    expect(document.activeElement).not.toBe(content)
  })

  it('does not focus content when expanded programmatically', () => {
    const { rerender } = render(
      <Accordion variant="tertiary" title="Toggle" noAnimation>
        <p>Content</p>
      </Accordion>
    )

    rerender(
      <Accordion variant="tertiary" title="Toggle" expanded noAnimation>
        <p>Content</p>
      </Accordion>
    )

    const content = document.querySelector(
      '.dnb-accordion__tertiary-content'
    )
    expect(document.activeElement).not.toBe(content)
  })

  it('does not focus standalone content on pointer click', () => {
    render(
      <>
        <Accordion
          variant="tertiary"
          title="Toggle"
          id="focus-split-mouse"
          noAnimation
        />
        <Accordion.Content connectedTo="focus-split-mouse" title="Details">
          <p>Remote content</p>
        </Accordion.Content>
      </>
    )

    setInputIntent('mouse')

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )

    fireEvent.mouseDown(button)
    fireEvent.click(button, { detail: 1 })

    const content = document.getElementById('focus-split-mouse-content')
    expect(document.activeElement).not.toBe(content)
  })

  it('focuses standalone content on keyboard or screen reader activation', () => {
    render(
      <>
        <Accordion
          variant="tertiary"
          title="Toggle"
          id="focus-split"
          noAnimation
        />
        <Accordion.Content connectedTo="focus-split" title="Details">
          <p>Remote content</p>
        </Accordion.Content>
      </>
    )

    expect(
      document
        .getElementById('focus-split-content')
        .classList.contains('dnb-tab-focus')
    ).toBe(true)

    setInputIntent('keyboard')

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )

    fireEvent.click(button, { detail: 0 })

    const content = document.getElementById('focus-split-content')
    expect(document.activeElement).toBe(content)
    expect(content.getAttribute('aria-label')).toBe('Details')
  })

  it('should have no accessibility violations', async () => {
    const { container } = render(
      <Accordion variant="tertiary" title="Toggle" noAnimation>
        <p>Content</p>
      </Accordion>
    )

    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('should have no accessibility violations in split placement', async () => {
    const { container } = render(
      <>
        <Accordion
          variant="tertiary"
          title="Toggle"
          id="axe-split"
          noAnimation
        />
        <Accordion.Content connectedTo="axe-split">
          <p>Content</p>
        </Accordion.Content>
      </>
    )

    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('renders standalone Accordion.Content as a section element', () => {
    render(
      <>
        <Accordion
          variant="tertiary"
          title="Toggle"
          id="section-test"
          noAnimation
        />
        <Accordion.Content connectedTo="section-test" title="Details">
          <p>Content</p>
        </Accordion.Content>
      </>
    )

    const section = document.querySelector(
      '.dnb-accordion__tertiary-content'
    )
    expect(section.tagName).toBe('SECTION')
    expect(section.getAttribute('title')).toBe('Details')
    expect(section.getAttribute('aria-label')).toBe('Details')
  })

  it('keeps standalone Accordion.Content wrapper in the DOM by default', () => {
    render(
      <>
        <Accordion
          variant="tertiary"
          title="Toggle"
          id="default-keep-test"
          noAnimation
        />
        <Accordion.Content connectedTo="default-keep-test">
          <p>Content</p>
        </Accordion.Content>
      </>
    )

    const content = document.getElementById('default-keep-test-content')

    expect(content).toBeTruthy()
    expect(content.textContent).toBe('')
    expect(content.getAttribute('aria-hidden')).toBe('true')
  })

  it('supports keepInDOM=false on standalone Accordion.Content', () => {
    render(
      <>
        <Accordion
          variant="tertiary"
          title="Toggle"
          id="keep-test"
          noAnimation
        />
        <Accordion.Content connectedTo="keep-test" keepInDOM={false}>
          <p>Content</p>
        </Accordion.Content>
      </>
    )

    const content = document.getElementById('keep-test-content')

    expect(content).toBeTruthy()
    expect(content.textContent).toBe('')
  })

  it('supports keepInDOM=true on standalone Accordion.Content', () => {
    render(
      <>
        <Accordion
          variant="tertiary"
          title="Toggle"
          id="keep-in-dom-test"
          noAnimation
        />
        <Accordion.Content connectedTo="keep-in-dom-test" keepInDOM>
          <p>Content</p>
        </Accordion.Content>
      </>
    )

    expect(
      document.getElementById('keep-in-dom-test-content').textContent
    ).toContain('Content')
  })

  it('opens matching standalone Accordion.Content', () => {
    render(
      <>
        <Accordion
          variant="tertiary"
          title="Toggle"
          id="find-standalone"
        />
        <Accordion.Content connectedTo="find-standalone" openOnFind>
          <p>Findable content</p>
        </Accordion.Content>
      </>
    )

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )
    const animation = document.querySelector('.dnb-height-animation')

    expect(animation).toHaveAttribute('hidden', 'until-found')

    act(() => {
      animation.dispatchEvent(new Event('beforematch'))
    })

    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(animation).not.toHaveAttribute('hidden')
  })

  it('supports noAnimation on standalone Accordion.Content', () => {
    render(
      <>
        <Accordion
          variant="tertiary"
          title="Toggle"
          id="no-animation-test"
        />
        <Accordion.Content connectedTo="no-animation-test" noAnimation>
          <p>Content</p>
        </Accordion.Content>
      </>
    )

    fireEvent.click(
      document.querySelector('.dnb-accordion__tertiary-button'),
      { detail: 0 }
    )

    expect(
      document
        .querySelector(
          '.dnb-accordion__tertiary-content .dnb-height-animation'
        )
        .classList.contains('dnb-height-animation--parallax')
    ).toBe(false)
  })

  it('supports function children on standalone Accordion.Content', () => {
    render(
      <>
        <Accordion
          variant="tertiary"
          title="Toggle"
          id="function-child-test"
          noAnimation
        />
        <Accordion.Content connectedTo="function-child-test">
          {() => <p>Content</p>}
        </Accordion.Content>
      </>
    )

    const button = document.querySelector(
      '.dnb-accordion__tertiary-button'
    )

    fireEvent.click(button, { detail: 0 })

    expect(
      document.getElementById('function-child-test-content').textContent
    ).toContain('Content')
  })

  it('supports spacing props on standalone Accordion.Content', () => {
    render(
      <>
        <Accordion variant="tertiary" title="Toggle" id="spacing-test" />
        <Accordion.Content connectedTo="spacing-test" top="large">
          <p>Content</p>
        </Accordion.Content>
      </>
    )

    const content = document.querySelector(
      '.dnb-accordion__tertiary-content'
    )
    expect(content).toHaveClass('dnb-space__top--large')
  })
})

describe('Accordion with server-rendered markup', () => {
  const hydrate = (element: ReactElement) => {
    const windowDescriptor = Object.getOwnPropertyDescriptor(
      globalThis,
      'window'
    )
    let html: string

    try {
      delete globalThis.window
      html = renderToString(element)
    } finally {
      Object.defineProperty(globalThis, 'window', windowDescriptor)
    }

    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)

    const recoverableErrors = []
    let root: ReturnType<typeof hydrateRoot>
    act(() => {
      root = hydrateRoot(container, element, {
        onRecoverableError: (error) => recoverableErrors.push(error),
      })
    })

    const unmount = () => {
      act(() => root.unmount())
      container.remove()
    }

    return {
      html,
      accordion: container.querySelector('.dnb-accordion'),
      recoverableErrors,
      unmount,
    }
  }

  it('should hydrate expandedSsr and collapse afterwards', () => {
    const { html, accordion, recoverableErrors, unmount } = hydrate(
      <Accordion expandedSsr id="expanded-ssr" title="Title">
        Content
      </Accordion>
    )

    expect(html).toContain('dnb-accordion--expanded')
    expect(html).toContain('Content')
    expect(recoverableErrors).toEqual([])
    expect(accordion).not.toHaveClass('dnb-accordion--expanded')

    unmount()
  })

  it('should hydrate a remembered expanded state and expand afterwards', () => {
    localStorage.setItem(
      'dnb-accordion-remembered',
      JSON.stringify({ expanded: true })
    )

    const { html, accordion, recoverableErrors, unmount } = hydrate(
      <Accordion rememberState id="remembered" title="Title">
        Content
      </Accordion>
    )

    expect(html).not.toContain('dnb-accordion--expanded')
    expect(recoverableErrors).toEqual([])
    expect(accordion).toHaveClass('dnb-accordion--expanded')

    unmount()
    localStorage.removeItem('dnb-accordion-remembered')
  })

  it('should not render more often while hydrating than in a client render, without expandedSsr or rememberState', () => {
    const clientRenders = vi.fn()
    const { unmount: unmountClient } = render(
      <Profiler id="client" onRender={clientRenders}>
        <Accordion title="Title">Content</Accordion>
      </Profiler>
    )
    unmountClient()

    const hydrationRenders = vi.fn()
    const { recoverableErrors, unmount } = hydrate(
      <Profiler id="hydration" onRender={hydrationRenders}>
        <Accordion title="Title">Content</Accordion>
      </Profiler>
    )

    expect(recoverableErrors).toEqual([])
    expect(hydrationRenders).toHaveBeenCalledTimes(
      clientRenders.mock.calls.length
    )

    unmount()
  })
})

describe('Accordion.Group skeleton', () => {
  it('lets skeleton={false} override a skeleton Provider', () => {
    render(
      <SharedProvider skeleton>
        <Accordion.Group skeleton={false}>
          <Accordion title="Title" />
        </Accordion.Group>
      </SharedProvider>
    )

    expect(
      document.querySelector('.dnb-accordion__header')
    ).not.toHaveClass('dnb-skeleton')
  })

  it('shows its accordions as a skeleton', () => {
    render(
      <Accordion.Group skeleton>
        <Accordion title="Title" />
      </Accordion.Group>
    )

    expect(document.querySelector('.dnb-accordion__header')).toHaveClass(
      'dnb-skeleton'
    )
  })
})

describe('Accordion scss', () => {
  it('has to match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })
})

describe('Accordion skeleton', () => {
  it('lets skeleton={false} override a skeleton Provider', () => {
    render(
      <Provider skeleton>
        <Accordion skeleton={false} title="Title" />
      </Provider>
    )

    expect(document.querySelector('.dnb-skeleton')).toBeNull()
  })

  it('inherits the skeleton from the Provider', () => {
    render(
      <Provider skeleton>
        <Accordion title="Title" />
      </Provider>
    )

    expect(
      document.querySelector('.dnb-accordion__header__icon .dnb-icon')
    ).toHaveClass('dnb-skeleton')
  })
})
