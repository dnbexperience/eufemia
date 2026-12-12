/**
 * List molecule tests.
 * Covers key variants and combinations of List.Container + List.Item.* + List.Cell.*
 * and accessibility (axe) for the most used list patterns.
 */

import type { ReactNode } from 'react'
import { useContext } from 'react'
import { fireEvent, render } from '@testing-library/react'
import List from '../List'
import Context from '../../../shared/Context'
import { axeComponent } from '../../../core/test-utils/testSetup'
import { fish_medium } from '../../../icons'

describe('List', () => {
  it.each(['Basic', 'Action', 'Accordion'] as const)(
    'inherits the container size in Item.%s and allows overrides',
    (variant) => {
      const Item = List.Item[variant]

      render(
        <List.Container size="small">
          <Item title="Inherited" />
          <Item title="Regular" size="default" />
        </List.Container>
      )

      const items = document.querySelectorAll('.dnb-list__item')

      expect(items[0]).toHaveClass('dnb-list--size-small')
      expect(items[1]).toHaveClass('dnb-list--size-default')
      expect(items[1]).not.toHaveClass('dnb-list--size-small')
      expect(items[0]).not.toHaveAttribute('size')
    }
  )

  it('allows a small item inside a regular container', () => {
    render(
      <List.Container>
        <List.Item.Basic title="Regular" />
        <List.Item.Basic title="Small" size="small" />
      </List.Container>
    )

    const items = document.querySelectorAll('.dnb-list__item')

    expect(items[0]).toHaveClass('dnb-list--size-default')
    expect(items[1]).toHaveClass('dnb-list--size-small')
  })

  it('resets the size in nested containers', () => {
    render(
      <List.Container size="small">
        <List.Item.Accordion title="Small" open>
          <List.Item.Accordion.Content>
            <List.Container>
              <List.Item.Basic title="Regular" />
            </List.Container>
          </List.Item.Accordion.Content>
        </List.Item.Accordion>
      </List.Container>
    )

    const items = document.querySelectorAll('.dnb-list__item')

    expect(items[0]).toHaveClass('dnb-list--size-small')
    expect(items[1]).toHaveClass('dnb-list--size-default')
    expect(items[1]).not.toHaveClass('dnb-list--size-small')
  })

  it('preserves the size through ScrollView', () => {
    render(
      <List.Container size="small" element="div">
        <List.ScrollView>
          <List.Item.Basic title="Small" />
          <List.Item.Basic title="Regular" size="default" />
        </List.ScrollView>
      </List.Container>
    )

    const items = document.querySelectorAll('.dnb-list__item')

    expect(items[0]).toHaveClass('dnb-list--size-small')
    expect(items[1]).toHaveClass('dnb-list--size-default')
  })

  it('renders a basic list with Container and Item.Basic and cells', () => {
    render(
      <List.Container>
        <List.Item.Basic title="Row one">
          <List.Cell.Start>Start</List.Cell.Start>
          <List.Cell.Center>Center</List.Cell.Center>
          <List.Cell.End>End</List.Cell.End>
        </List.Item.Basic>
        <List.Item.Basic title="Row two">
          <List.Cell.End>Value</List.Cell.End>
        </List.Item.Basic>
      </List.Container>
    )

    const list = document.querySelector('.dnb-list')
    const items = document.querySelectorAll('.dnb-list__item')

    expect(list).toBeInTheDocument()
    expect(list.tagName).toBe('UL')
    expect(items.length).toBe(2)
    items.forEach((item) => {
      expect(item.tagName).toBe('LI')
    })
    expect(list.textContent).toContain('Row one')
    expect(list.textContent).toContain('Row two')
    expect(list.textContent).toContain('Start')
    expect(list.textContent).toContain('Center')
    expect(list.textContent).toContain('End')
    expect(list.textContent).toContain('Value')
  })

  it('renders an action/navigate list with clickable items', () => {
    const onClick = vi.fn()

    render(
      <List.Container>
        <List.Item.Action
          icon={fish_medium}
          title="Action row"
          onClick={onClick}
        >
          <List.Cell.End>123</List.Cell.End>
        </List.Item.Action>
      </List.Container>
    )

    const list = document.querySelector('.dnb-list')
    const item = document.querySelector('.dnb-list__item')

    expect(list).toBeInTheDocument()
    expect(item).toBeInTheDocument()
    expect(list.textContent).toContain('Action row')
    expect(list.textContent).toContain('123')
  })

  it('renders an action list with href as link', () => {
    render(
      <List.Container>
        <List.Item.Action title="Link row" href="#section">
          <List.Cell.End>Value</List.Cell.End>
        </List.Item.Action>
      </List.Container>
    )

    const link = document.querySelector('a[href="#section"]')

    expect(link).toBeInTheDocument()
    expect(link.textContent).toContain('Link row')
  })

  it('renders an accordion list with header and content', () => {
    render(
      <List.Container>
        <List.Item.Accordion open icon={fish_medium} title="Accordion row">
          <List.Item.Accordion.Header>
            <List.Cell.End>Summary</List.Cell.End>
          </List.Item.Accordion.Header>
          <List.Item.Accordion.Content>
            <List.Cell.Start innerSpace>Details here</List.Cell.Start>
          </List.Item.Accordion.Content>
        </List.Item.Accordion>
      </List.Container>
    )

    const list = document.querySelector('.dnb-list')
    const item = document.querySelector('.dnb-list__item')

    expect(list).toBeInTheDocument()
    expect(item).toBeInTheDocument()
    expect(list.textContent).toContain('Accordion row')
    expect(list.textContent).toContain('Summary')
    expect(list.textContent).toContain('Details here')
  })

  it('renders a list with overline and footer cells', () => {
    render(
      <List.Container>
        <List.Item.Basic title="Item with header and footer">
          <List.Cell.Title>
            <List.Cell.Title.Overline>
              Overline cell
            </List.Cell.Title.Overline>
            Header text
          </List.Cell.Title>
          <List.Cell.Center>Body</List.Cell.Center>
          <List.Cell.Footer>Footer cell</List.Cell.Footer>
        </List.Item.Basic>
      </List.Container>
    )

    expect(document.body.textContent).toContain('Overline cell')
    expect(document.body.textContent).toContain('Body')
    expect(document.body.textContent).toContain('Footer cell')
  })

  it('renders a list with title and subline', () => {
    render(
      <List.Container>
        <List.Item.Basic title="Title text">
          <List.Cell.Title.Subline>Subline text</List.Cell.Title.Subline>
          <List.Cell.End>Value</List.Cell.End>
        </List.Item.Basic>
      </List.Container>
    )

    expect(document.body.textContent).toContain('Title text')
    expect(document.body.textContent).toContain('Subline text')
    expect(document.body.textContent).toContain('Value')
  })

  it('renders a list using List.Cell.Title directly', () => {
    render(
      <List.Container>
        <List.Item.Basic>
          <List.Cell.Title>Custom Title</List.Cell.Title>
          <List.Cell.Title.Subline>Description</List.Cell.Title.Subline>
          <List.Cell.End>123</List.Cell.End>
        </List.Item.Basic>
      </List.Container>
    )

    const title = document.querySelector('.dnb-list__item__title')

    expect(title).toBeInTheDocument()
    expect(title.textContent).toContain('Custom Title')
    expect(document.body.textContent).toContain('Description')
    expect(document.body.textContent).toContain('123')
  })

  it('renders a separated list with variant modifier', () => {
    render(
      <List.Container separated variant="basic">
        <List.Item.Basic title="One">
          <List.Cell.End>A</List.Cell.End>
        </List.Item.Basic>
        <List.Item.Basic title="Two">
          <List.Cell.End>B</List.Cell.End>
        </List.Item.Basic>
      </List.Container>
    )

    const list = document.querySelector('.dnb-list')

    expect(list.classList).toContain('dnb-list--separated')
    expect(list.classList).toContain('dnb-list--variant-basic')
  })

  it('renders a mixed list with Basic, Action and Accordion items', () => {
    render(
      <List.Container>
        <List.Item.Basic title="Basic">
          <List.Cell.End>1</List.Cell.End>
        </List.Item.Basic>
        <List.Item.Action title="Action" onClick={() => {}}>
          <List.Cell.End>2</List.Cell.End>
        </List.Item.Action>
        <List.Item.Accordion title="Accordion">
          <List.Item.Accordion.Header>
            <List.Cell.End>3</List.Cell.End>
          </List.Item.Accordion.Header>
          <List.Item.Accordion.Content>
            <List.Cell.Start innerSpace>Content</List.Cell.Start>
          </List.Item.Accordion.Content>
        </List.Item.Accordion>
      </List.Container>
    )

    const items = document.querySelectorAll('.dnb-list__item')

    expect(items.length).toBe(3)
    expect(document.body.textContent).toContain('Basic')
    expect(document.body.textContent).toContain('Action')
    expect(document.body.textContent).toContain('Accordion')
  })

  it('keeps the content of every part when skeleton changes', () => {
    const field = (name: string) => <input aria-label={name} />
    const renderList = (skeleton: boolean): ReactNode => (
      <List.Container skeleton={skeleton}>
        <List.Item.Basic>
          {field('item')}
          <List.Cell.Start>{field('start')}</List.Cell.Start>
          <List.Cell.Center>{field('center')}</List.Cell.Center>
          <List.Cell.Title>
            <List.Cell.Title.Overline>
              {field('overline')}
            </List.Cell.Title.Overline>
            {field('title')}
            <List.Cell.Title.Subline>
              {field('subline')}
            </List.Cell.Title.Subline>
          </List.Cell.Title>
          <List.Cell.End>{field('end')}</List.Cell.End>
        </List.Item.Basic>
        <List.Item.Action
          footer={<List.Cell.Footer>{field('footer')}</List.Cell.Footer>}
        >
          Action
        </List.Item.Action>
        <List.Item.Accordion open>
          <List.Item.Accordion.Header>
            {field('header')}
          </List.Item.Accordion.Header>
          <List.Item.Accordion.Content>
            {field('content')}
          </List.Item.Accordion.Content>
        </List.Item.Accordion>
      </List.Container>
    )

    const { rerender } = render(renderList(false))
    const inputs = Array.from(document.querySelectorAll('input'))
    expect(inputs).toHaveLength(10)
    inputs.forEach((input) => {
      fireEvent.change(input, { target: { value: input.ariaLabel } })
    })

    rerender(renderList(true))
    rerender(renderList(false))

    const after = Array.from(document.querySelectorAll('input'))
    after.forEach((input, index) => {
      expect(input).toBe(inputs[index])
      expect(input).toHaveValue(input.ariaLabel)
    })
  })

  it.each([
    [
      'List.Item.Basic',
      (c: ReactNode) => <List.Item.Basic>{c}</List.Item.Basic>,
    ],
    [
      'List.Cell.Start',
      (c: ReactNode) => <List.Cell.Start>{c}</List.Cell.Start>,
    ],
    [
      'List.Cell.Center',
      (c: ReactNode) => <List.Cell.Center>{c}</List.Cell.Center>,
    ],
    [
      'List.Cell.End',
      (c: ReactNode) => <List.Cell.End>{c}</List.Cell.End>,
    ],
    [
      'List.Cell.Title',
      (c: ReactNode) => <List.Cell.Title>{c}</List.Cell.Title>,
    ],
    [
      'List.Cell.Title.Overline',
      (c: ReactNode) => (
        <List.Cell.Title.Overline>{c}</List.Cell.Title.Overline>
      ),
    ],
    [
      'List.Cell.Title.Subline',
      (c: ReactNode) => (
        <List.Cell.Title.Subline>{c}</List.Cell.Title.Subline>
      ),
    ],
    [
      'List.Cell.Footer',
      (c: ReactNode) => <List.Cell.Footer>{c}</List.Cell.Footer>,
    ],
    [
      'List.Item.Accordion.Header',
      (c: ReactNode) => (
        <List.Item.Accordion>
          <List.Item.Accordion.Header>{c}</List.Item.Accordion.Header>
        </List.Item.Accordion>
      ),
    ],
    [
      'List.Item.Accordion.Content',
      (c: ReactNode) => (
        <List.Item.Accordion open>
          <List.Item.Accordion.Content>{c}</List.Item.Accordion.Content>
        </List.Item.Accordion>
      ),
    ],
  ])(
    'does not re-render the content of %s with skeleton when its parent re-renders',
    (_name, renderPart) => {
      let renders = 0
      const ReadContext = () => {
        useContext(Context)
        renders++
        return null
      }

      // The same element on every render, so it only re-renders
      // when the shared context changes
      const content = <ReadContext />
      const renderList = (className: string) => (
        <List.Container skeleton className={className}>
          {renderPart(content)}
        </List.Container>
      )

      const { rerender } = render(renderList('first'))
      expect(renders).toBe(1)

      rerender(renderList('second'))
      expect(renders).toBe(1)
    }
  )

  describe('Accessibility', () => {
    it('basic list has no axe violations', async () => {
      const { container } = render(
        <List.Container>
          <List.Item.Basic title="Row one">
            <List.Cell.Start>Start</List.Cell.Start>
            <List.Cell.Center>Center</List.Cell.Center>
            <List.Cell.End>End</List.Cell.End>
          </List.Item.Basic>
          <List.Item.Basic title="Row two">
            <List.Cell.End>Value</List.Cell.End>
          </List.Item.Basic>
        </List.Container>
      )

      expect(await axeComponent(container)).toHaveNoViolations()
    })

    it('action list (button) has no axe violations', async () => {
      const { container } = render(
        <List.Container>
          <List.Item.Action title="Click me" onClick={() => {}}>
            <List.Cell.End>123</List.Cell.End>
          </List.Item.Action>
        </List.Container>
      )

      expect(await axeComponent(container)).toHaveNoViolations()
    })

    it('action list (link) has no axe violations', async () => {
      const { container } = render(
        <List.Container>
          <List.Item.Action title="Link" href="#section">
            <List.Cell.End>Value</List.Cell.End>
          </List.Item.Action>
        </List.Container>
      )

      expect(await axeComponent(container)).toHaveNoViolations()
    })

    it('action list with inline anchor wrapper has no axe violations', async () => {
      const { container } = render(
        <List.Container>
          <List.Item.Action
            title="Link row"
            href="#section"
            target="_blank"
            rel="noopener noreferrer"
            chevronPosition="left"
          >
            <List.Cell.End>Value</List.Cell.End>
          </List.Item.Action>
        </List.Container>
      )

      expect(await axeComponent(container)).toHaveNoViolations()
    })

    it('accordion list has no axe violations', async () => {
      const { container } = render(
        <List.Container>
          <List.Item.Accordion title="Accordion">
            <List.Item.Accordion.Header>
              <List.Cell.End>Summary</List.Cell.End>
            </List.Item.Accordion.Header>
            <List.Item.Accordion.Content>
              <List.Cell.Start innerSpace>Details</List.Cell.Start>
            </List.Item.Accordion.Content>
          </List.Item.Accordion>
        </List.Container>
      )

      expect(await axeComponent(container)).toHaveNoViolations()
    })

    it('list with overline and footer cells has no axe violations', async () => {
      const { container } = render(
        <List.Container>
          <List.Item.Basic title="Item">
            <List.Cell.Title>
              <List.Cell.Title.Overline>Overline</List.Cell.Title.Overline>
              Header
            </List.Cell.Title>
            <List.Cell.Center>Body</List.Cell.Center>
            <List.Cell.Footer>Footer</List.Cell.Footer>
          </List.Item.Basic>
        </List.Container>
      )

      expect(await axeComponent(container)).toHaveNoViolations()
    })

    it('separated list has no axe violations', async () => {
      const { container } = render(
        <List.Container separated>
          <List.Item.Basic title="One">
            <List.Cell.End>A</List.Cell.End>
          </List.Item.Basic>
          <List.Item.Basic title="Two">
            <List.Cell.End>B</List.Cell.End>
          </List.Item.Basic>
        </List.Container>
      )

      expect(await axeComponent(container)).toHaveNoViolations()
    })
  })
})
