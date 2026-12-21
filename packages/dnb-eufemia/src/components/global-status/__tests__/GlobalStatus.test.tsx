/**
 * GlobalStatus Test
 *
 */

import { useMemo, useState } from 'react'
import type { PropsWithChildren, ReactNode, Ref } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import {
  axeComponent,
  loadScss,
  wait,
} from '../../../core/test-utils/testSetup'
import { clickLink } from '../../../core/test-utils/clickLink'
import type { GlobalStatusProps } from '../GlobalStatus'
import GlobalStatus from '../GlobalStatus'
import { GlobalStatusInterceptor } from '../GlobalStatusController'
import Switch from '../../switch/Switch'
import Autocomplete from '../../autocomplete/Autocomplete'
import Button from '../../button/Button'
import Input from '../../input/Input'
import { act, fireEvent, render, waitFor } from '@testing-library/react'
import { Provider } from '../../../shared'
import { P } from '../../../elements'
import { Icon } from '../../../components'
import {
  initializeTestSetup,
  simulateAnimationEnd,
} from '../../height-animation/__tests__/HeightAnimationUtils'
import { confetti_medium as ConfettiIcon } from '../../../icons'
import { Form } from '../../../extensions/forms'

const text = 'text'
const items = [
  { id: 'id-1', text: 'item #1' },
  { id: 'id-2', text: 'item #2' },
]
const show = true
const autoScroll = false

const props: GlobalStatusProps = {
  show,
  autoScroll,
  items,
  text,
}

// To be able to test the height animation / cached content
initializeTestSetup()

beforeEach(() => {
  window.scrollTo = vi.fn()
})

describe('GlobalStatus component', () => {
  it('should have a text value as defined in the prop', () => {
    render(<GlobalStatus {...props} />)
    expect(
      document
        .querySelector('div.dnb-global-status__message')
        .querySelectorAll('.dnb-p')[0].textContent
    ).toBe(props.text)
  })

  it('should have list items as defined in the prop', () => {
    render(<GlobalStatus {...props} />)
    expect(document.querySelector('.dnb-ul').textContent).toBe(
      props.items
        .map((item) => (typeof item === 'string' ? item : item.text))
        .join('')
    )
  })

  it('keeps the close button enabled inside Form.Handler disabled', () => {
    render(
      <Form.Handler disabled>
        <GlobalStatus show noAnimation text="Status" />
      </Form.Handler>
    )

    expect(
      document.querySelector('button.dnb-global-status__close-button')
    ).toBeEnabled()
  })

  it('title should have role of paragraph', () => {
    const { rerender } = render(
      <Provider locale="en-GB">
        <GlobalStatus {...props} />
      </Provider>
    )
    const element = document.querySelector('.dnb-global-status__title')
    expect(element.tagName).toContain('DIV')
    expect(element).toHaveAttribute('role', 'paragraph')

    expect(element.textContent).toContain('An error has occurred')
    expect(element.textContent).toContain('Close')
    expect(element).toHaveAttribute('lang', 'en-GB')

    rerender(
      <Provider locale="nb-NO">
        <GlobalStatus {...props} />
      </Provider>
    )

    expect(element.textContent).toContain('En feil har skjedd')
    expect(element.textContent).toContain('Lukk')
    expect(element).toHaveAttribute('lang', 'nb-NO')

    rerender(
      <Provider locale="nb-NO">
        <GlobalStatus {...props} title={<P>Custom title</P>} />
      </Provider>
    )

    expect(element.textContent).toContain('Custom title')
    expect(element).not.toHaveAttribute('role', 'paragraph')
  })

  it('should update the title and text when the props change', async () => {
    const { rerender } = render(
      <GlobalStatus
        id="prop-updates"
        show
        noAnimation
        autoScroll={false}
        title="Initial title"
        text="Initial text"
      />
    )

    const title = () =>
      document.querySelector('.dnb-global-status__title').textContent
    const message = () =>
      document.querySelector('.dnb-global-status__message').textContent

    expect(title()).toContain('Initial title')
    expect(message()).toContain('Initial text')

    rerender(
      <GlobalStatus
        id="prop-updates"
        show
        noAnimation
        autoScroll={false}
        title="New title"
        text="New text"
      />
    )

    await waitFor(() => {
      expect(title()).toContain('New title')
      expect(message()).toContain('New text')
    })
    expect(title()).not.toContain('Initial title')
    expect(
      document.querySelector('.dnb-global-status__shell')
    ).toBeInTheDocument()
  })

  it('should update the close button, icon and className when the props change', async () => {
    const props = {
      id: 'prop-updates-close-button',
      show: true,
      noAnimation: true,
      autoScroll: false,
      title: 'Title',
    }
    const { rerender } = render(
      <GlobalStatus
        {...props}
        hideCloseButton
        icon={null}
        className="initial-class"
      />
    )

    const closeButton = () =>
      document.querySelector('.dnb-global-status__close-button')
    const icon = () =>
      document.querySelector('.dnb-global-status__icon .dnb-icon')
    const wrapper = () =>
      document.querySelector('.dnb-global-status__wrapper')

    expect(closeButton()).not.toBeInTheDocument()
    expect(icon()).not.toBeInTheDocument()
    expect(wrapper()).toHaveClass('initial-class')

    rerender(
      <GlobalStatus
        {...props}
        hideCloseButton={false}
        closeText="Close now"
        icon="info"
        className="new-class"
      />
    )

    await waitFor(() => {
      expect(closeButton()).toBeInTheDocument()
    })
    expect(closeButton().textContent).toBe('Close now')
    expect(icon()).toBeInTheDocument()
    expect(wrapper()).toHaveClass('new-class')
    expect(wrapper()).not.toHaveClass('initial-class')

    rerender(
      <GlobalStatus
        {...props}
        hideCloseButton
        closeText="Close now"
        icon="info"
        className="new-class"
      />
    )

    await waitFor(() => {
      expect(closeButton()).not.toBeInTheDocument()
    })

    // A removed prop falls back to its default again
    rerender(<GlobalStatus {...props} />)

    await waitFor(() => {
      expect(closeButton()).toBeInTheDocument()
    })
    expect(closeButton().textContent).toBe('Lukk')
    expect(wrapper()).not.toHaveClass('new-class')
  })

  it('should update statusAnchorText and attributes when the props change', async () => {
    const props = {
      id: 'prop-updates-other',
      show: true,
      noAnimation: true,
      autoScroll: false,
      state: 'information' as const,
      items: [
        {
          text: 'Item',
          statusAnchorUrl: '#item',
          statusAnchorLabel: 'field',
        },
      ],
    }
    const { rerender } = render(
      <GlobalStatus
        {...props}
        statusAnchorText="Initial %s"
        data-testid="initial"
      />
    )

    const anchor = () =>
      document.querySelector('.dnb-global-status a').textContent

    expect(anchor()).toBe('Initial field')

    rerender(
      <GlobalStatus
        {...props}
        statusAnchorText="New %s"
        data-testid="new"
      />
    )

    await waitFor(() => {
      expect(anchor()).toBe('New field')
    })
    expect(document.querySelector('.dnb-global-status')).toHaveAttribute(
      'data-testid',
      'new'
    )
  })

  it('should keep changed items when the title changes', async () => {
    const { rerender } = render(
      <GlobalStatus
        id="prop-updates-items"
        show
        noAnimation
        autoScroll={false}
        title="1 error"
        items={['First error']}
      />
    )

    rerender(
      <GlobalStatus
        id="prop-updates-items"
        show
        noAnimation
        autoScroll={false}
        title="2 errors"
        items={['First error', 'Second error']}
      />
    )

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__title').textContent
      ).toContain('2 errors')
    })
    expect(
      Array.from(document.querySelectorAll('.dnb-ul li')).map(
        (li) => li.textContent
      )
    ).toEqual(['First error', 'Second error'])
  })

  it('should move an updated form field message to the end of the list', async () => {
    const Fields = ({ statusA }: { statusA: string }) => (
      <>
        <GlobalStatus
          id="field-order"
          show
          noAnimation
          autoScroll={false}
        />
        <Input
          id="field-a"
          label="A"
          status={statusA}
          globalStatus={{ id: 'field-order' }}
        />
        <Input
          id="field-b"
          label="B"
          status="Error B"
          globalStatus={{ id: 'field-order' }}
        />
      </>
    )

    const { rerender } = render(<Fields statusA="Error A" />)

    const items = () =>
      Array.from(
        document.querySelectorAll('#field-order .dnb-ul li .dnb-p')
      ).map((element) => element.textContent)

    await waitFor(() => {
      expect(items()).toEqual(['Error A', 'Error B'])
    })

    rerender(<Fields statusA="Error A changed" />)

    await waitFor(() => {
      expect(items()).toEqual(['Error B', 'Error A changed'])
    })
  })

  it('should keep a title added with GlobalStatus.Add when the own title changes', async () => {
    const { rerender } = render(
      <GlobalStatus
        id="prop-updates-add"
        show
        noAnimation
        autoScroll={false}
        title="Own title"
      />
    )

    render(
      <GlobalStatus.Add
        id="prop-updates-add"
        statusId="added-status"
        title="Added title"
        text="Added text"
      />
    )

    const title = () =>
      document.querySelector('.dnb-global-status__title').textContent

    await waitFor(() => {
      expect(title()).toContain('Added title')
    })

    rerender(
      <GlobalStatus
        id="prop-updates-add"
        show
        noAnimation
        autoScroll={false}
        title="Changed own title"
      />
    )

    await wait(10)

    expect(title()).toContain('Added title')
  })

  it('should keep inline title content together in one element', () => {
    render(
      <GlobalStatus
        show
        noAnimation
        title={
          <>
            Read <strong>this</strong> and the <a href="/">terms</a>.
          </>
        }
      />
    )

    const title = document.querySelector('.dnb-global-status__title')
    const titleContent = Array.from(title.childNodes).filter(
      (node) =>
        !(node as Element).matches?.(
          '.dnb-global-status__icon, .dnb-global-status__close-button'
        )
    )

    expect(titleContent).toHaveLength(1)
    expect(titleContent[0].textContent).toBe('Read this and the terms.')
  })

  it('should keep inline text content together in one element', () => {
    render(
      <GlobalStatus
        show
        noAnimation
        title="Title"
        text={
          <>
            Read <strong>this</strong> and the <a href="/">terms</a>.
          </>
        }
        items={['Item']}
      />
    )

    const content = document.querySelector(
      '.dnb-global-status__message__content'
    )
    const textContent = Array.from(content.childNodes).filter(
      (node) => !(node as Element).matches?.('.dnb-ul')
    )

    expect(textContent).toHaveLength(1)
    expect(textContent[0].textContent).toBe('Read this and the terms.')
  })

  describe('after the user closes it', () => {
    const App = ({
      id,
      count,
      text = 'Added item',
      onClose,
    }: {
      id: string
      count: number
      text?: string
      onClose?: () => void
    }) => (
      <>
        <GlobalStatus
          id={id}
          show="auto"
          noAnimation
          autoScroll={false}
          data-count={count}
        />
        <GlobalStatus.Add
          id={id}
          statusId="reopen-add"
          title="Added title"
          items={[{ text }]}
          onClose={onClose}
        />
      </>
    )

    const content = () =>
      document.querySelector('.dnb-global-status__message__content')

    const close = async () => {
      await waitFor(() => {
        expect(content()).toBeInTheDocument()
      })

      fireEvent.click(
        document.querySelector('button.dnb-global-status__close-button')
      )

      await waitFor(() => {
        expect(content()).not.toBeInTheDocument()
      })
    }

    it('should stay closed when a GlobalStatus.Add with unchanged inline props renders again', async () => {
      const { rerender } = render(<App id="reopen-unchanged" count={1} />)

      await close()

      rerender(<App id="reopen-unchanged" count={2} />)
      rerender(<App id="reopen-unchanged" count={3} />)

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20))
      })

      expect(content()).not.toBeInTheDocument()
    })

    it('should open again when the content of a GlobalStatus.Add changes', async () => {
      const { rerender } = render(
        <App id="reopen-changed" count={1} text="Item A" />
      )

      await close()

      rerender(<App id="reopen-changed" count={2} text="Item B" />)

      await waitFor(() => {
        expect(content()).toBeInTheDocument()
      })
      expect(content().textContent).toContain('Item B')
    })

    it('should stay closed when only inline event callbacks change', async () => {
      const calls: number[] = []
      const { rerender } = render(
        <App
          id="reopen-callbacks"
          count={1}
          onClose={() => calls.push(1)}
        />
      )

      await close()

      rerender(
        <App
          id="reopen-callbacks"
          count={2}
          onClose={() => calls.push(2)}
        />
      )
      rerender(
        <App
          id="reopen-callbacks"
          count={3}
          onClose={() => calls.push(3)}
        />
      )

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20))
      })

      expect(content()).not.toBeInTheDocument()
      expect(calls).toEqual([1])
    })

    it('should call the latest inline onClose', async () => {
      const calls: number[] = []
      const { rerender } = render(
        <App
          id="latest-on-close"
          count={1}
          onClose={() => calls.push(1)}
        />
      )

      rerender(
        <App
          id="latest-on-close"
          count={2}
          onClose={() => calls.push(2)}
        />
      )

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20))
      })

      await close()

      await waitFor(() => {
        expect(calls).toEqual([2])
      })
    })

    describe('with items the caller keeps between renders', () => {
      const HOISTED_ITEMS = [{ text: 'Hoisted item' }]
      const HOISTED_ITEM = { text: 'Hoisted single item' }

      const StableApp = ({
        id,
        count,
        items,
        item,
      }: {
        id: string
        count: number
        items?: { text: string }[]
        item?: { text: string }
      }) => (
        <>
          <GlobalStatus
            id={id}
            show="auto"
            noAnimation
            autoScroll={false}
            data-count={count}
          />
          <GlobalStatus.Add
            id={id}
            statusId="reopen-stable"
            title="Added title"
            items={items}
            item={item}
            onClose={() => null}
          />
        </>
      )

      const MemoApp = ({ id, count }: { id: string; count: number }) => {
        const items = useMemo(() => [{ text: 'Memo item' }], [])
        return <StableApp id={id} count={count} items={items} />
      }

      const settle = async () => {
        await act(async () => {
          await new Promise((resolve) => setTimeout(resolve, 20))
        })
      }

      it('should stay closed with hoisted items and an inline onClose', async () => {
        const { rerender } = render(
          <StableApp id="reopen-hoisted" count={1} items={HOISTED_ITEMS} />
        )

        await close()

        rerender(
          <StableApp id="reopen-hoisted" count={2} items={HOISTED_ITEMS} />
        )
        await settle()

        expect(content()).not.toBeInTheDocument()
        expect(HOISTED_ITEMS).toEqual([{ text: 'Hoisted item' }])
      })

      it('should stay closed with a hoisted item and an inline onClose', async () => {
        const { rerender } = render(
          <StableApp
            id="reopen-hoisted-item"
            count={1}
            item={HOISTED_ITEM}
          />
        )

        await close()

        rerender(
          <StableApp
            id="reopen-hoisted-item"
            count={2}
            item={HOISTED_ITEM}
          />
        )
        await settle()

        expect(content()).not.toBeInTheDocument()
        expect(HOISTED_ITEM).toEqual({ text: 'Hoisted single item' })
      })

      it('should stay closed with memoized items and an inline onClose', async () => {
        const { rerender } = render(<MemoApp id="reopen-memo" count={1} />)

        await close()

        rerender(<MemoApp id="reopen-memo" count={2} />)
        await settle()

        expect(content()).not.toBeInTheDocument()
      })
    })
  })

  it('should have correct attributes like "aria-live"', async () => {
    const { rerender } = render(<GlobalStatus autoScroll={false} />)
    expect(document.querySelector('[aria-live]')).toBeInTheDocument()

    rerender(<GlobalStatus autoScroll={false} show={true} />)

    expect(
      document.querySelector('[aria-live="assertive"]')
    ).toBeInTheDocument()

    rerender(<GlobalStatus autoScroll={false} show={false} />)

    expect(
      document.querySelector('.dnb-global-status__wrapper')
    ).toHaveAttribute('aria-live', 'off')
  })

  it('should keep a changed title and Add content when a GlobalStatus.Add with inline props renders again', async () => {
    const App = ({ title }: { title: string }) => (
      <>
        <GlobalStatus
          id="inline-add"
          show
          noAnimation
          autoScroll={false}
          title={title}
        />
        <GlobalStatus.Add
          id="inline-add"
          statusId="inline-add-item"
          items={[
            { text: `Added item for ${title}`, itemId: 'added-item' },
          ]}
        />
      </>
    )

    const { rerender } = render(<App title="First title" />)

    const title = () =>
      document.querySelector('.dnb-global-status__title').textContent
    const item = () =>
      document.querySelector('.dnb-global-status li').textContent

    await waitFor(() => {
      expect(
        document.querySelectorAll('.dnb-global-status li')
      ).toHaveLength(1)
    })
    expect(title()).toContain('First title')
    expect(item()).toContain('Added item for First title')

    rerender(<App title="Second title" />)

    await waitFor(() => {
      expect(title()).toContain('Second title')
    })

    // Wait for the buffered update of GlobalStatus.Add as well
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
    })

    expect(title()).toContain('Second title')
    expect(item()).toContain('Added item for Second title')
    expect(
      document.querySelectorAll('.dnb-global-status li')
    ).toHaveLength(1)
  })

  it('should have correct content after a controller add', () => {
    const startupText = 'text'
    const newText = 'new text'

    render(
      <>
        <GlobalStatus
          autoScroll={false}
          id="custom-status-update"
          text={startupText}
          items={['item#1']}
        />
        <GlobalStatus.Add
          id="custom-status-update"
          statusId="status-update-1"
          text="will be overwritten"
          item={{ text: 'item#2' }}
          onClose={vi.fn()}
        />
        <GlobalStatus.Add
          id="custom-status-update"
          statusId="status-update-1"
          text={newText}
          item={{ text: 'item#3' }}
          onClose={vi.fn()}
        />
      </>
    )

    expect(
      document.querySelector(
        'div.dnb-global-status__message__content > .dnb-p'
      ).textContent
    ).toBe(newText)

    expect(
      document.querySelector(
        'div.dnb-global-status__message__content > .dnb-ul'
      ).textContent
    ).toBe('item#1item#3')

    expect(
      document.querySelectorAll(
        'div.dnb-global-status__message p.dnb-p'
      )[0].textContent
    ).toBe(newText)
  })

  it('should have correct content after a controller update', () => {
    const startupText = 'text'
    const startupItems = ['Item1', 'Item2']
    const newText = 'new text'
    const newItems = ['Item3', 'Item4']

    render(<GlobalStatus autoScroll={false} id="custom-status-update" />)

    render(
      <GlobalStatus.Add
        id="custom-status-update"
        statusId="status-update-1"
        text={startupText}
        items={startupItems}
        onClose={vi.fn()}
      />
    )

    const ulItems = document.querySelectorAll('ul.dnb-ul li')
    expect(ulItems[0].textContent).toBe('Item1')
    expect(ulItems[1].textContent).toBe('Item2')
    expect(
      document.querySelectorAll(
        'div.dnb-global-status__message p.dnb-p'
      )[0].textContent
    ).toBe(startupText)

    render(
      <GlobalStatus.Add
        id="custom-status-update"
        statusId="status-update-1"
        text={newText}
        items={newItems}
        onClose={vi.fn()}
      />
    )

    const newUlItems = document.querySelectorAll('ul.dnb-ul li')
    expect(newUlItems[0].textContent).toBe('Item3')
    expect(newUlItems[1].textContent).toBe('Item4')
    expect(
      document.querySelectorAll(
        'div.dnb-global-status__message p.dnb-p'
      )[0].textContent
    ).toBe(newText)

    render(
      <GlobalStatus.Remove
        id="custom-status-update"
        statusId="status-update-1"
        bufferDelay={0}
      />
    )

    expect(
      document.querySelector('div.dnb-global-status__message')
    ).not.toBeInTheDocument()
  })

  it('should have correct content after a controller remove', async () => {
    const startupText = 'text'
    const startupItems = ['Item1', 'Item2']
    const newText = 'new text'
    const newItems = ['Item3', 'Item4']

    render(<GlobalStatus autoScroll={false} id="custom-status-remove" />)

    expect(document.querySelector('.dnb-global-status').innerHTML).toBe('')

    render(
      <GlobalStatus.Add
        id="custom-status-remove"
        statusId="status-remove-1"
        text={startupText}
        items={startupItems}
        onClose={vi.fn()}
      />
    )

    const ulItems = document.querySelectorAll('ul.dnb-ul li')
    expect(ulItems[0].textContent).toBe('Item1')
    expect(ulItems[1].textContent).toBe('Item2')
    expect(
      document.querySelectorAll(
        'div.dnb-global-status__message p.dnb-p'
      )[0].textContent
    ).toBe(startupText)
    expect(
      document.querySelector('div.dnb-global-status__message')
    ).toBeInTheDocument()

    render(
      <GlobalStatus.Add
        id="custom-status-remove"
        statusId="status-remove-2"
        text={newText}
        items={newItems}
        onClose={vi.fn()}
      />
    )

    const newUlItems = document.querySelectorAll('ul.dnb-ul li')
    expect(newUlItems[2].textContent).toBe('Item3')
    expect(newUlItems[3].textContent).toBe('Item4')
    expect(
      document.querySelectorAll(
        'div.dnb-global-status__message p.dnb-p'
      )[0].textContent
    ).toBe(newText)
    expect(
      document.querySelectorAll('div.dnb-global-status__message p.dnb-p')
    ).toHaveLength(5)

    render(
      <GlobalStatus.Remove
        id="custom-status-remove"
        statusId="status-remove-1"
        bufferDelay={0}
      />
    )

    const removedUlItems = document.querySelectorAll('ul.dnb-ul li')
    expect(removedUlItems[0].textContent).toBe('Item3')
    expect(removedUlItems[1].textContent).toBe('Item4')
    expect(removedUlItems[2]).toBeFalsy()
    expect(removedUlItems[3]).toBeFalsy()
    expect(
      document.querySelectorAll(
        'div.dnb-global-status__message p.dnb-p'
      )[0].textContent
    ).toBe(newText)
    expect(
      document.querySelectorAll('div.dnb-global-status__message p.dnb-p')
    ).toHaveLength(3)

    render(
      <GlobalStatus.Remove
        id="custom-status-remove"
        statusId="status-remove-2"
        bufferDelay={0}
      />
    )

    expect(
      document.querySelector('div.dnb-global-status__message')
    ).not.toBeInTheDocument()
  })

  it('should handle delayed interactions', async () => {
    const FormField1 = () => {
      const [status, setStatus] = useState(null)
      return (
        <Switch
          id="switch-1"
          status={status}
          statusNoAnimation={true}
          onChange={({ checked }) => {
            setStatus(checked ? 'error-message-1' : null)
          }}
        />
      )
    }

    const FormField2 = () => {
      const [status, setStatus] = useState(null)
      return (
        <Switch
          id="switch-2"
          status={status}
          statusNoAnimation={true}
          onChange={({ checked }) => {
            setStatus(checked ? 'error-message-2' : null)
          }}
        />
      )
    }

    const FormField3 = () => {
      const [status, setStatus] = useState(null)
      return (
        <Autocomplete
          id="autocomplete-3"
          status={status}
          statusNoAnimation={true}
          onFocus={() => {
            setStatus('error-message-3')
          }}
          onBlur={() => {
            setStatus(null)
          }}
        />
      )
    }

    render(
      <>
        <GlobalStatus id="my-form" autoScroll={false} />
        <Form.Handler globalStatusId="my-form">
          <FormField1 />
          <FormField2 />
          <FormField3 />
        </Form.Handler>
      </>
    )

    const getInput = (selector: string) =>
      document.querySelector(selector) as HTMLInputElement
    const clickInput = (selector: string) =>
      fireEvent.click(getInput(selector))
    const focusInput = (selector: string) =>
      fireEvent.focus(getInput(selector))
    const blurInput = (selector: string) =>
      fireEvent.blur(getInput(selector))
    const getFormStatusTexts = () =>
      Array.from(document.querySelectorAll('.dnb-form-status__text')).map(
        (element) => element.textContent
      )
    const getGlobalStatusTexts = () =>
      Array.from(
        document.querySelectorAll('.dnb-global-status__message p')
      ).map((element) => element.textContent)

    clickInput('input#switch-1')
    clickInput('input#switch-2')
    focusInput('input#autocomplete-3')

    await waitFor(() => {
      expect(getFormStatusTexts()).toEqual([
        'error-message-1',
        'error-message-2',
        'error-message-3',
      ])
    })

    await waitFor(() => {
      expect(getGlobalStatusTexts()).toEqual([
        'error-message-1',
        'error-message-2',
        'error-message-3',
      ])
    })

    clickInput('input#switch-1')
    clickInput('input#switch-2')
    blurInput('input#autocomplete-3')

    await waitFor(() => {
      expect(getFormStatusTexts()).toEqual([])
      expect(getGlobalStatusTexts()).toEqual([])
    })

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__shell')
      ).toHaveTextContent('En feil har skjedd')
    })

    simulateAnimationEnd()

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__shell')
      ).toBeNull()
    })
  })

  it('should scroll to GlobalStatus', async () => {
    const scrollTo = vi.fn()
    vi.spyOn(window, 'scrollTo').mockImplementation(scrollTo)
    const offsetTop = 1000

    const ToggleStatus = () => {
      const [status, setStatus] = useState(null)

      return (
        <Switch
          id="switch"
          status={status}
          statusNoAnimation={true}
          globalStatus={{ id: 'scroll-to-test' }}
          onChange={({ checked }) => {
            setStatus(checked ? 'error-message' : null)
          }}
        />
      )
    }
    render(
      <>
        <GlobalStatus id="scroll-to-test" />
        <ToggleStatus />
      </>
    )

    Object.defineProperty(
      document.querySelector('.dnb-global-status__wrapper') as HTMLElement,
      'scrollIntoView',
      {
        configurable: true,
        value: undefined,
      }
    )

    // Open
    fireEvent.click(document.querySelector('input#switch'))

    await waitFor(() => {
      expect(scrollTo).toHaveBeenCalledTimes(1)
    })
    expect(scrollTo).toHaveBeenCalledWith({
      behavior: 'smooth',
      top: 0,
    })

    vi.spyOn(
      document.querySelector('.dnb-global-status__wrapper') as HTMLElement,
      'offsetTop',
      'get'
    ).mockImplementation(() => offsetTop)

    // Close
    fireEvent.click(document.querySelector('input#switch'))
    await waitFor(() => {
      expect(scrollTo).toHaveBeenCalledTimes(1)
    })

    // Open
    fireEvent.click(document.querySelector('input#switch'))
    await waitFor(() => {
      expect(scrollTo).toHaveBeenCalledTimes(2)
    })
    expect(scrollTo).toHaveBeenCalledWith({
      behavior: 'smooth',
      top: offsetTop,
    })
  })

  it('should not scroll when autoScroll is false', async () => {
    const scrollTo = vi.fn()
    vi.spyOn(window, 'scrollTo').mockImplementation(scrollTo)

    const ToggleStatus = () => {
      const [status, setStatus] = useState(null)

      return (
        <Switch
          id="switch-no-scroll"
          status={status}
          statusNoAnimation={true}
          globalStatus={{ id: 'no-scroll-test' }}
          onChange={({ checked }) => {
            setStatus(checked ? 'error-message' : null)
          }}
        />
      )
    }

    render(
      <>
        <GlobalStatus id="no-scroll-test" autoScroll={false} />
        <ToggleStatus />
      </>
    )

    fireEvent.click(document.querySelector('input#switch-no-scroll'))

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__message p')
      ).toHaveTextContent('error-message')
    })

    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('should scroll when autoScroll is true (default)', async () => {
    const scrollTo = vi.fn()
    vi.spyOn(window, 'scrollTo').mockImplementation(scrollTo)

    const ToggleStatus = () => {
      const [status, setStatus] = useState(null)

      return (
        <Switch
          id="switch-scroll"
          status={status}
          statusNoAnimation={true}
          globalStatus={{ id: 'scroll-test' }}
          onChange={({ checked }) => {
            setStatus(checked ? 'error-message' : null)
          }}
        />
      )
    }

    render(
      <>
        <GlobalStatus id="scroll-test" />
        <ToggleStatus />
      </>
    )

    fireEvent.click(document.querySelector('input#switch-scroll'))

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__message p')
      ).toHaveTextContent('error-message')
    })

    await waitFor(() => {
      expect(scrollTo).toHaveBeenCalled()
    })
  })

  it('should close when esc key is pressed', async () => {
    const onClose = vi.fn()
    const onHide = vi.fn()

    const ToggleStatus = () => {
      const [status, setStatus] = useState(null)

      return (
        <Switch
          id="switch"
          status={status}
          statusNoAnimation={true}
          globalStatus={{ id: 'esc-test' }}
          onChange={({ checked }) => {
            setStatus(checked ? 'error-message' : null)
          }}
        />
      )
    }
    render(
      <>
        <GlobalStatus
          id="esc-test"
          autoScroll={false}
          onHide={onHide}
          onClose={onClose}
        />
        <ToggleStatus />
      </>
    )

    // Open
    fireEvent.click(document.querySelector('input#switch'))

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__shell')
      ).toBeInTheDocument()
    })

    expect(onClose).toHaveBeenCalledTimes(0)

    // Close with key
    keydown('Escape')

    await waitFor(() => {
      expect(onHide).toHaveBeenCalledTimes(1)
    })

    simulateAnimationEnd(
      document.querySelector('.dnb-global-status__shell')
    )

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1)
    })
  })

  it('should close when escape key name is pressed', async () => {
    const onClose = vi.fn()
    const onHide = vi.fn()

    const ToggleStatus = () => {
      const [status, setStatus] = useState(null)

      return (
        <Switch
          id="switch-escape-key"
          status={status}
          statusNoAnimation={true}
          globalStatus={{ id: 'escape-name-test' }}
          onChange={({ checked }) => {
            setStatus(checked ? 'error-message' : null)
          }}
        />
      )
    }

    render(
      <>
        <GlobalStatus
          id="escape-name-test"
          autoScroll={false}
          onHide={onHide}
          onClose={onClose}
        />
        <ToggleStatus />
      </>
    )

    fireEvent.click(document.querySelector('input#switch-escape-key'))

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__shell')
      ).toBeInTheDocument()
    })

    expect(onClose).toHaveBeenCalledTimes(0)

    keydown('Escape')

    await waitFor(() => {
      expect(onHide).toHaveBeenCalledTimes(1)
    })

    simulateAnimationEnd(
      document.querySelector('.dnb-global-status__shell')
    )

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1)
    })
  })

  it('should have height of auto value', async () => {
    const ToggleStatus = () => {
      const [status, setStatus] = useState(null)

      return (
        <Switch
          id="switch"
          status={status}
          statusNoAnimation={true}
          globalStatus={{ id: 'height-test' }}
          onChange={({ checked }) => {
            setStatus(checked ? 'error-message' : null)
          }}
        />
      )
    }
    render(
      <>
        <GlobalStatus id="height-test" />
        <ToggleStatus />
      </>
    )

    fireEvent.click(document.querySelector('input#switch'))

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__message p')
      ).toHaveTextContent('error-message')
    })

    simulateAnimationEnd()

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__shell')
      ).toHaveStyle({
        '--duration': '800ms',
        height: 'auto',
      })
    })
  })

  it('should be hidden after all messages are removed', async () => {
    const ToggleStatus = () => {
      const [status, setStatus] = useState(null)

      return (
        <Switch
          id="switch"
          status={status}
          statusNoAnimation={true}
          globalStatus={{ id: 'main-to-be-empty' }}
          onChange={({ checked }) => {
            setStatus(checked ? 'error-message' : null)
          }}
        />
      )
    }
    render(
      <>
        <GlobalStatus id="main-to-be-empty" autoScroll={false} />
        <ToggleStatus />
      </>
    )

    fireEvent.click(document.querySelector('input#switch'))

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__message p')
      ).toHaveTextContent('error-message')
    })

    expect(
      document.querySelector('.dnb-form-status__text').textContent
    ).toBe('error-message')

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__content')
      ).toBeInTheDocument()
      expect(
        document.querySelector('.dnb-global-status__message p')
      ).toHaveTextContent('error-message')
    })

    fireEvent.click(document.querySelector('input#switch'))

    // Wait for the GlobalStatus to start closing
    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__shell')
      ).not.toHaveClass('dnb-height-animation--parallax')
    })

    expect(
      document.querySelector('.dnb-form-status__text')
    ).not.toBeInTheDocument()

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__shell')
      ).toHaveTextContent('En feil har skjedd')
    })

    simulateAnimationEnd()

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__shell')
      ).toBeNull()
    })
  })

  it('should render frozen items without changing them', async () => {
    const items = Object.freeze([
      Object.freeze({ text: 'Item A' }),
      Object.freeze({ text: 'Item B' }),
    ])

    render(
      <GlobalStatus
        id="frozen-items"
        show
        noAnimation
        autoScroll={false}
        title="Title"
        items={items as unknown as GlobalStatusProps['items']}
      />
    )

    expect(
      Array.from(document.querySelectorAll('.dnb-global-status li')).map(
        (element) => element.textContent
      )
    ).toEqual(['Item A', 'Item B'])

    render(
      <GlobalStatus.Add
        id="frozen-items"
        statusId="frozen-add"
        title="Added"
        items={
          Object.freeze([
            Object.freeze({ text: 'Item C' }),
          ]) as unknown as GlobalStatusProps['items']
        }
      />
    )

    await waitFor(() => {
      expect(
        document.querySelectorAll('.dnb-global-status li')
      ).toHaveLength(3)
    })
  })

  it('should not change the given items when item is also given', async () => {
    const items = [{ text: 'Item A' }]
    const props = {
      id: 'item-and-items',
      show: true,
      noAnimation: true,
      autoScroll: false,
      items,
      item: { text: 'Item B' },
    }
    const { rerender } = render(<GlobalStatus {...props} title="Title" />)

    rerender(<GlobalStatus {...props} title="New title" />)

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-global-status__title').textContent
      ).toContain('New title')
    })
    expect(
      document.querySelectorAll('.dnb-global-status li')
    ).toHaveLength(2)
    expect(items).toEqual([{ text: 'Item A' }])
  })

  it('should generate itemId form React Element', async () => {
    const StatusAsComponent = ({
      children,
      ref,
    }: PropsWithChildren<{
      ref?: Ref<HTMLSpanElement>
    }>) => <span ref={ref}>{children}</span>

    render(<GlobalStatus autoScroll={false} id="custom-status-element" />)

    act(() => {
      const provider = new GlobalStatusInterceptor({
        id: 'custom-status-element',
      })

      provider.add({
        statusId: 'status-1',
        item: {
          text: <StatusAsComponent>error-message--a</StatusAsComponent>,
          statusAnchorLabel: (
            <StatusAsComponent>label--a</StatusAsComponent>
          ),
          statusAnchorUrl: true,
        },
      })

      provider.add({
        statusId: 'status-2',
        item: {
          text: <StatusAsComponent>error-message--b</StatusAsComponent>,
          statusAnchorLabel: (
            <StatusAsComponent>label--b</StatusAsComponent>
          ),
          statusAnchorUrl: true,
        },
      })
    })

    await waitFor(() => {
      expect(
        document.querySelector('div.dnb-global-status__message')
          .textContent
      ).toBe(
        'error-message--aGå til label--aerror-message--bGå til label--b'
      )
    })
  })

  describe('item without id or itemId', () => {
    // No itemId can be made from a component given as text
    const Message = () => <>Something went wrong</>
    const items = [
      {
        text: <Message />,
        statusAnchorUrl: '/uilib/components/global-status',
      },
    ]

    it('should keep the id of the item text between renders', () => {
      const { rerender } = render(
        <GlobalStatus
          show
          noAnimation
          autoScroll={false}
          title="Title"
          items={items}
        />
      )

      const id = document.querySelector(
        '.dnb-global-status__message li p'
      ).id
      expect(id).not.toBe('')

      rerender(
        <GlobalStatus
          show
          noAnimation
          autoScroll={false}
          title="New title"
          items={items}
        />
      )

      expect(
        document.querySelector('.dnb-global-status__message li p')
      ).toHaveAttribute('id', id)
      expect(
        document.querySelector('.dnb-global-status__message li a')
      ).toHaveAttribute('aria-describedby', id)
    })

    it('should give the item text the same id on the server and the client', () => {
      const element = (
        <GlobalStatus show noAnimation autoScroll={false} items={items} />
      )

      const container = document.createElement('div')
      container.innerHTML = renderToString(element)
      document.body.appendChild(container)
      const serverId = container.querySelector(
        '.dnb-global-status__message li p'
      ).id
      expect(serverId).not.toBe('')

      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined)
      let root: ReturnType<typeof hydrateRoot>

      try {
        act(() => {
          root = hydrateRoot(container, element)
        })

        expect(
          container.querySelector('.dnb-global-status__message li p')
        ).toHaveAttribute('id', serverId)
        expect(consoleError).not.toHaveBeenCalled()
      } finally {
        act(() => root?.unmount())
        container.remove()
        consoleError.mockRestore()
      }
    })
  })

  it('should support component given as labels', async () => {
    const LabelAsComponent = () => {
      return <span>'my-label'</span>
    }
    const StatusAsComponent = () => {
      return <span>'error-message'</span>
    }

    const ToggleStatus = () => {
      const [status, setStatus] = useState(null)

      return (
        <Switch
          id="switch"
          label={<LabelAsComponent />}
          status={status}
          statusNoAnimation={true}
          globalStatus={{ id: 'main-to-be-empty' }}
          onChange={({ checked }) => {
            setStatus(checked ? <StatusAsComponent /> : null)
          }}
        />
      )
    }
    render(
      <>
        <GlobalStatus
          id="main-to-be-empty"
          autoScroll={false}
          statusAnchorText={<span>custom anchor text</span>}
        />
        <ToggleStatus />
      </>
    )

    fireEvent.click(document.querySelector('input#switch'))

    await waitFor(() => {
      expect(
        document.querySelectorAll('.dnb-global-status__message p')[0]
          .textContent
      ).toBe("'error-message'")
      expect(
        document
          .querySelectorAll(
            '.dnb-global-status__message__content ul li'
          )[0]
          .querySelector('a.dnb-anchor').textContent
      ).toBe("custom anchor text 'my-label'")
    })
  })

  it('should take focus and call onOpen when the content grows during the opening', async () => {
    const startTime = Date.now()
    const now = vi.spyOn(Date, 'now').mockReturnValue(startTime)
    onTestFinished(() => {
      now.mockRestore()
    })

    const onOpen = vi.fn()
    const onShow = vi.fn()
    const onAdjust = vi.fn()

    render(
      <>
        <button>Save</button>
        <GlobalStatus
          autoScroll={false}
          id="status-grows"
          onOpen={onOpen}
          onShow={onShow}
          onAdjust={onAdjust}
        />
      </>
    )

    const button = document.querySelector('button')
    button.focus()

    render(
      <GlobalStatus.Add
        id="status-grows"
        statusId="status-grows-1"
        text="First error"
      />
    )

    // A second error makes the content taller before the opening ends
    const element = document.querySelector(
      '.dnb-global-status .dnb-height-animation'
    )
    element.setAttribute('data-height', '100')

    simulateAnimationEnd(element)
    simulateAnimationEnd(element)

    await waitFor(() => {
      expect(onOpen).toHaveBeenCalledTimes(1)
    })
    expect(onShow).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(
      document.querySelector('.dnb-global-status__wrapper')
    )

    expect(onAdjust).toHaveBeenCalledTimes(0)

    // Later adjustments do not count as an opening
    now.mockReturnValue(startTime + globalThis.readjustTime + 1)
    let count = 0
    vi.spyOn(element, 'clientHeight', 'get').mockImplementation(() =>
      count++ === 0 ? 100 : 200
    )
    render(
      <GlobalStatus.Add
        id="status-grows"
        statusId="status-grows-2"
        text="Second error"
      />
    )
    simulateAnimationEnd(element)

    await waitFor(() => {
      expect(onAdjust).toHaveBeenCalledTimes(1)
    })
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(onShow).toHaveBeenCalledTimes(1)
  })

  it('should have a working auto close', async () => {
    const onOpen = vi.fn()
    const onClose = vi.fn()
    const onHide = vi.fn()

    render(
      <GlobalStatus
        autoClose={true}
        autoScroll={false}
        id="custom-status-autoClose"
        onOpen={onOpen}
        onClose={onClose}
        onHide={onHide}
      />
    )

    render(
      <GlobalStatus.Add
        id="custom-status-autoClose"
        statusId="status-autoClose-1"
        text="text only"
        onClose={vi.fn()}
      />
    )

    simulateAnimationEnd()

    await waitFor(() => {
      expect(onOpen).toHaveBeenCalledTimes(1)
      expect(
        document.querySelector('div.dnb-global-status__message')
      ).toHaveTextContent('text only')
    })

    render(
      <GlobalStatus.Add
        id="custom-status-autoClose"
        statusId="status-autoClose-2"
        text="text only"
        items={['foo']}
        onClose={vi.fn()}
      />
    )

    await waitFor(() => {
      expect(
        document.querySelector('div.dnb-global-status__message')
      ).toHaveTextContent('text onlyfoo')
    })

    render(
      <GlobalStatus.Remove
        id="custom-status-autoClose"
        statusId="status-autoClose-1"
        bufferDelay={0}
      />
    )

    simulateAnimationEnd()

    expect(onClose).toHaveBeenCalledTimes(0)

    render(
      <GlobalStatus.Remove
        id="custom-status-autoClose"
        statusId="status-autoClose-2"
        bufferDelay={0}
      />
    )

    simulateAnimationEnd()

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(onHide).toHaveBeenCalledTimes(0)
      expect(
        document.querySelector('div.dnb-global-status__message')
      ).not.toBeInTheDocument()
    })

    render(
      <GlobalStatus.Add
        id="custom-status-autoClose"
        statusId="status-autoClose-1"
        items={['foo']}
        onClose={vi.fn()}
        text="text"
      />
    )

    fireEvent.click(
      document.querySelector('button.dnb-global-status__close-button')
    )

    await waitFor(() => {
      expect(onHide).toHaveBeenCalledTimes(1)
    })
  })

  it('should take account to the show prop', async () => {
    const { rerender } = render(
      <GlobalStatus
        show={false}
        autoScroll={false}
        id="custom-status-show"
      />
    )

    expect(
      document.querySelector('div.dnb-global-status__content')
    ).not.toBeInTheDocument()

    expect(
      document.querySelector('div.dnb-global-status__message__content')
    ).not.toBeInTheDocument()

    rerender(
      <GlobalStatus
        show={true}
        autoScroll={false}
        id="custom-status-show"
      />
    )

    await waitFor(() => {
      expect(
        document.querySelector('div.dnb-global-status__content')
      ).toBeInTheDocument()
      expect(
        document.querySelector('div.dnb-global-status__message__content')
      ).not.toBeInTheDocument()
    })

    render(
      <GlobalStatus.Add
        id="custom-status-show"
        statusId="status-show-1"
        text="text only"
        onClose={vi.fn()}
      />
    )

    await waitFor(() => {
      expect(
        document.querySelector('div.dnb-global-status__message__content')
      ).toBeInTheDocument()
    })

    rerender(
      <GlobalStatus
        show="auto"
        autoScroll={false}
        id="custom-status-show"
      />
    )

    render(
      <GlobalStatus.Remove
        id="custom-status-show"
        statusId="status-show-1"
      />
    )

    simulateAnimationEnd()

    await waitFor(() => {
      expect(
        document.querySelector('div.dnb-global-status__content')
      ).not.toBeInTheDocument()
      expect(
        document.querySelector('div.dnb-global-status__message__content')
      ).not.toBeInTheDocument()
    })
  })

  it('should display correct state based on prop', () => {
    const { rerender } = render(<GlobalStatus state="warning" />)

    const element = document.querySelector('.dnb-global-status')

    expect(element.classList).toContain('dnb-global-status--warning')

    rerender(<GlobalStatus state="information" />)
    expect(element.classList).toContain('dnb-global-status--information')

    rerender(<GlobalStatus state="success" />)
    expect(element.classList).toContain('dnb-global-status--success')

    rerender(<GlobalStatus state="error" />)
    expect(element.classList).toContain('dnb-global-status--error')

    rerender(<GlobalStatus state="warning" />)
    expect(element.classList).toContain('dnb-global-status--warning')
  })

  it('should support removing icon', () => {
    render(<GlobalStatus icon={null} show noAnimation hideCloseButton />)

    expect(document.querySelector('.dnb-icon')).not.toBeInTheDocument()
  })

  it('should render the success icon and a tertiary close button in the success state', () => {
    render(<GlobalStatus state="success" title="Saved" show noAnimation />)

    expect(
      document
        .querySelector('.dnb-global-status__icon .dnb-icon')
        .getAttribute('data-testid')
    ).toBe('SuccessIcon icon')
    expect(
      document.querySelector('.dnb-global-status__close-button')
    ).toHaveClass('dnb-button--tertiary')
  })

  it('should let the title use the space of a hidden close button', () => {
    const { rerender } = render(
      <GlobalStatus title="Title" show noAnimation />
    )

    const title = document.querySelector('.dnb-global-status__title')
    expect(title).not.toHaveClass(
      'dnb-global-status__title--no-close-button'
    )

    rerender(
      <GlobalStatus title="Title" show noAnimation hideCloseButton />
    )

    expect(
      document.querySelector('.dnb-global-status__close-button')
    ).not.toBeInTheDocument()
    expect(title).toHaveClass('dnb-global-status__title--no-close-button')
  })

  it('should render the close button in the default size', () => {
    render(<GlobalStatus title="Title" show noAnimation />)

    const closeButton = document.querySelector(
      '.dnb-global-status__close-button'
    )

    expect(closeButton).toHaveClass('dnb-button--tertiary')
    expect(closeButton).not.toHaveClass('dnb-button--size-medium')
  })

  it('should support setting icon as Icon', () => {
    render(
      <GlobalStatus
        icon={
          <Icon icon={ConfettiIcon} data-testid="custom-icon-testid" />
        }
        show
        noAnimation
        hideCloseButton
      />
    )

    expect(document.querySelector('.dnb-icon')).toBeInTheDocument()
    expect(
      document.querySelector('span.dnb-icon').getAttribute('data-testid')
    ).toBe('custom-icon-testid')
  })

  it('should validate with ARIA rules', async () => {
    const Comp = render(<GlobalStatus {...props} />)
    expect(await axeComponent(Comp)).toHaveNoViolations()
  })

  it('should update state class when state prop changes while items remain the same', () => {
    const fixedItems = [{ id: 'id-1', text: 'item #1' }]

    const { rerender } = render(
      <GlobalStatus
        show
        autoScroll={false}
        noAnimation
        state="error"
        items={fixedItems}
      />
    )

    const element = document.querySelector('.dnb-global-status')
    expect(element).toHaveClass('dnb-global-status--error')

    rerender(
      <GlobalStatus
        show
        autoScroll={false}
        noAnimation
        state="information"
        items={fixedItems}
      />
    )

    expect(element).toHaveClass('dnb-global-status--information')
    expect(element).not.toHaveClass('dnb-global-status--error')
  })

  it('should use error state from provider when no state prop is given', () => {
    render(
      <>
        <GlobalStatus
          id="provider-state-test"
          autoScroll={false}
          noAnimation
        />
        <GlobalStatus.Add
          id="provider-state-test"
          statusId="provider-state-1"
          state="error"
          text="Error from provider"
        />
      </>
    )

    const element = document.querySelector(
      '#provider-state-test .dnb-global-status'
    )
    const section = document.querySelector(
      '#provider-state-test .dnb-section'
    )

    expect(element).toHaveClass('dnb-global-status--error')
    expect(element).not.toHaveClass('dnb-global-status--undefined')
    expect(section).toHaveClass('dnb-section--error')
    expect(section).not.toHaveClass('dnb-section--default')
  })

  it('should reflect dynamic locale changes from Provider context', () => {
    const { rerender } = render(
      <Provider locale="en-GB">
        <GlobalStatus show autoScroll={false} noAnimation text="Test" />
      </Provider>
    )

    const titleElement = document.querySelector(
      '.dnb-global-status__title'
    )
    const closeButton = document.querySelector(
      '.dnb-global-status__close-button'
    )

    expect(titleElement.textContent).toContain('An error has occurred')
    expect(closeButton.textContent).toContain('Close')

    rerender(
      <Provider locale="nb-NO">
        <GlobalStatus show autoScroll={false} noAnimation text="Test" />
      </Provider>
    )

    expect(titleElement.textContent).toContain('En feil har skjedd')
    expect(closeButton.textContent).toContain('Lukk')
  })

  it('should show a default title that matches the state', () => {
    const { rerender } = render(
      <Provider locale="en-GB">
        <GlobalStatus show noAnimation state="information" />
      </Provider>
    )

    const title = document.querySelector('.dnb-global-status__title')
    expect(title.textContent).toContain('Information')

    rerender(
      <Provider locale="en-GB">
        <GlobalStatus show noAnimation state="warning" />
      </Provider>
    )
    expect(title.textContent).toContain('Warning')

    rerender(
      <Provider locale="nb-NO">
        <GlobalStatus show noAnimation state="success" />
      </Provider>
    )
    expect(title.textContent).toContain('Vellykket')

    rerender(
      <Provider locale="nb-NO">
        <GlobalStatus show noAnimation state="error" />
      </Provider>
    )
    expect(title.textContent).toContain('En feil har skjedd')

    rerender(
      <Provider locale="nb-NO">
        <GlobalStatus
          show
          noAnimation
          state="success"
          defaultTitle="Custom default"
        />
      </Provider>
    )
    expect(title.textContent).toContain('Custom default')
  })

  it('should reflect dynamic state prop changes combined with locale changes', () => {
    const { rerender } = render(
      <Provider locale="en-GB">
        <GlobalStatus
          show
          autoScroll={false}
          noAnimation
          state="error"
          text="Test"
        />
      </Provider>
    )

    const element = document.querySelector('.dnb-global-status')
    const titleElement = document.querySelector(
      '.dnb-global-status__title'
    )
    const closeButton = document.querySelector(
      '.dnb-global-status__close-button'
    )

    expect(element).toHaveClass('dnb-global-status--error')
    expect(titleElement.textContent).toContain('An error has occurred')
    expect(closeButton.textContent).toContain('Close')

    rerender(
      <Provider locale="nb-NO">
        <GlobalStatus
          show
          autoScroll={false}
          noAnimation
          state="information"
          text="Test"
        />
      </Provider>
    )

    expect(element).toHaveClass('dnb-global-status--information')
    expect(element).not.toHaveClass('dnb-global-status--error')
    expect(closeButton.textContent).toContain('Lukk')
  })

  it('should not become visible when rendered without show prop', () => {
    render(<GlobalStatus id="auto-show-test" autoScroll={false} />)

    const wrapper = document.getElementById('auto-show-test')
    expect(wrapper).toHaveAttribute('aria-live', 'off')
    expect(
      wrapper.querySelector('.dnb-global-status__content')
    ).not.toBeInTheDocument()
  })

  it('should not become visible after a provider update when show is auto', async () => {
    render(
      <>
        <GlobalStatus id="provider-update-test" autoScroll={false} />
        <GlobalStatus.Add
          id="provider-update-test"
          statusId="temp-status"
          text="temporary"
        />
      </>
    )

    simulateAnimationEnd()

    render(
      <GlobalStatus.Remove
        id="provider-update-test"
        statusId="temp-status"
      />
    )

    await waitFor(() => {
      const wrapper = document.getElementById('provider-update-test')
      expect(wrapper).toHaveAttribute('aria-live', 'off')
    })
  })

  it('should render with error state when show is true but state prop is not explicitly set', () => {
    render(
      <GlobalStatus
        show={true}
        autoScroll={false}
        noAnimation={true}
        id="state-default-test"
        text="Failure text"
        title="Custom Title"
      />
    )

    const wrapper = document.getElementById('state-default-test')
    expect(wrapper).toHaveAttribute('aria-live', 'assertive')

    const status = wrapper.querySelector('.dnb-global-status')
    expect(status).toHaveClass('dnb-global-status--error')
  })

  it('should not render a script-executing statusAnchorUrl', () => {
    render(
      <GlobalStatus
        items={[
          {
            text: 'Script',
            statusAnchorUrl: 'javascript:alert(1)',
            statusAnchorLabel: 'script',
          },
          {
            text: 'VBScript',
            statusAnchorUrl: 'vbscript:msgbox(1)',
            statusAnchorLabel: 'vbscript',
          },
          {
            text: 'Safe',
            statusAnchorUrl: '/uilib/components/global-status',
            statusAnchorLabel: 'safe',
          },
        ]}
        show={true}
        autoScroll={false}
        noAnimation={true}
      />
    )

    const links = document.querySelectorAll('.dnb-global-status a')
    expect(links).toHaveLength(3)
    expect(links[0]).not.toHaveAttribute('href')
    expect(links[1]).not.toHaveAttribute('href')
    expect(links[2]).toHaveAttribute(
      'href',
      '/uilib/components/global-status'
    )
  })

  it('should let a custom statusAnchorUrl navigate', () => {
    render(
      <GlobalStatus
        show
        noAnimation
        autoScroll={false}
        items={[
          {
            itemId: 'field-id',
            text: 'Error',
            statusAnchorUrl: '/uilib/components/global-status',
            statusAnchorLabel: 'eksempel',
          },
          {
            itemId: 'other-field-id',
            text: 'Other error',
            statusAnchorUrl: true,
            statusAnchorLabel: 'annet felt',
          },
        ]}
      />
    )

    const [link, jumpLink] = Array.from(
      document.querySelectorAll('.dnb-global-status__message a.dnb-anchor')
    )
    expect(link).toHaveAttribute('href', '/uilib/components/global-status')

    expect(clickLink(link)).toBe(true)
    expect(fireEvent.keyDown(link, { key: 'Enter' })).toBe(true)

    expect(jumpLink).toHaveAttribute('href', '#other-field-id')
    expect(fireEvent.click(jumpLink)).toBe(false)
  })

  describe('go-to link', () => {
    beforeEach(() => {
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          callback: IntersectionObserverCallback
          constructor(callback: IntersectionObserverCallback) {
            this.callback = callback
          }
          observe(target: Element) {
            this.callback(
              [
                {
                  isIntersecting: true,
                  target,
                } as IntersectionObserverEntry,
              ],
              this as unknown as IntersectionObserver
            )
          }
          unobserve() {}
          disconnect() {}
        }
      )
    })

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    const renderWithTarget = (target: ReactNode) => {
      render(
        <>
          {target}
          <button>Other</button>
          <GlobalStatus
            show
            noAnimation
            autoScroll={false}
            items={[
              {
                itemId: 'target',
                text: 'Error',
                statusAnchorUrl: true,
                statusAnchorLabel: 'target',
              },
            ]}
          />
        </>
      )

      return document.querySelector(
        '.dnb-global-status__message a.dnb-anchor'
      )
    }

    it('should focus the target and restore it when it loses focus', () => {
      const link = renderWithTarget(<span id="target">Target</span>)
      const target = document.getElementById('target')

      fireEvent.click(link)

      expect(document.activeElement).toBe(target)
      expect(target).toHaveAttribute('tabindex', '-1')
      expect(target).toHaveClass('dnb-no-focus')

      act(() => {
        document.querySelector('button').focus()
      })

      expect(target).not.toHaveAttribute('tabindex')
      expect(target).not.toHaveClass('dnb-no-focus')
    })

    it('should focus a link target without href', () => {
      const link = renderWithTarget(<a id="target">Target</a>)
      const target = document.getElementById('target')

      fireEvent.click(link)

      expect(document.activeElement).toBe(target)

      act(() => {
        document.querySelector('button').focus()
      })

      expect(target).not.toHaveAttribute('tabindex')
      expect(target).not.toHaveClass('dnb-no-focus')
    })

    it('should keep the tabindex of a target that can get focus on its own', () => {
      const link = renderWithTarget(
        <div id="target" role="button" tabIndex={0}>
          Target
        </div>
      )
      const target = document.getElementById('target')

      fireEvent.click(link)
      fireEvent.click(link)

      expect(document.activeElement).toBe(target)
      expect(target).toHaveAttribute('tabindex', '0')

      act(() => {
        document.querySelector('button').focus()
      })

      expect(target).toHaveAttribute('tabindex', '0')
      expect(target).not.toHaveClass('dnb-no-focus')

      act(() => {
        target.focus()
        document.querySelector('button').focus()
      })

      expect(target).toHaveAttribute('tabindex', '0')
    })

    it('should keep a dnb-no-focus class and tabindex that the target already has', () => {
      const link = renderWithTarget(
        <div id="target" tabIndex={-1} className="dnb-no-focus">
          Target
        </div>
      )
      const target = document.getElementById('target')

      fireEvent.click(link)

      expect(document.activeElement).toBe(target)

      act(() => {
        document.querySelector('button').focus()
      })

      expect(target).toHaveAttribute('tabindex', '-1')
      expect(target).toHaveClass('dnb-no-focus')
    })

    it('should restore the target only once', () => {
      const link = renderWithTarget(<span id="target">Target</span>)
      const target = document.getElementById('target')

      fireEvent.click(link)

      act(() => {
        document.querySelector('button').focus()
      })

      expect(target).not.toHaveAttribute('tabindex')
      expect(target).not.toHaveClass('dnb-no-focus')

      target.setAttribute('tabindex', '0')
      target.classList.add('dnb-no-focus')

      act(() => {
        target.focus()
        document.querySelector('button').focus()
      })

      expect(target).toHaveAttribute('tabindex', '0')
      expect(target).toHaveClass('dnb-no-focus')
    })
  })

  it('should use the item id as the id of the item text', () => {
    const Message = () => <>Other error</>

    render(
      <GlobalStatus
        show
        noAnimation
        autoScroll={false}
        items={[
          {
            id: 'first-item',
            text: 'Error',
            statusAnchorUrl: '/uilib/components/global-status',
          },
          {
            id: 'second-item',
            text: <Message />,
            statusAnchorUrl: '/uilib/components/global-status',
          },
        ]}
      />
    )

    const [first, second] = Array.from(
      document.querySelectorAll('.dnb-global-status__message li')
    )
    expect(first.querySelector('p')).toHaveAttribute('id', 'first-item')
    expect(first.querySelector('a')).toHaveAttribute(
      'aria-describedby',
      'first-item'
    )
    expect(second.querySelector('p')).toHaveAttribute('id', 'second-item')
    expect(second.querySelector('a')).toHaveAttribute(
      'aria-describedby',
      'second-item'
    )
  })
})

describe('GlobalStatus scss', () => {
  it('should render items as first child of message content when no text is provided', () => {
    render(
      <GlobalStatus
        title="Custom Title"
        items={[
          {
            text: 'List item',
            statusAnchorUrl: '/uilib/components/global-status',
            statusAnchorLabel: 'eksempel',
          },
        ]}
        show={true}
        autoScroll={false}
      />
    )

    const messageContent = document.querySelector(
      '.dnb-global-status__message__content'
    )
    expect(messageContent).toBeInTheDocument()
    expect(messageContent.firstElementChild).toHaveClass('dnb-ul')
  })

  it('should match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })

  it('should color the status icon with its own stylesheet', () => {
    const style = document.createElement('style')
    style.textContent = String(
      loadScss(require.resolve('../style/dnb-global-status.scss'))
    )
    document.head.appendChild(style)

    try {
      render(<GlobalStatus show text="Error" autoScroll={false} />)

      const path = document.querySelector(
        '.dnb-global-status .dnb-form-status-icon-path--error'
      )
      const computed = getComputedStyle(path)

      expect(computed.fill).toBe('var(--form-status-icon-color)')
      expect(computed.getPropertyValue('--form-status-icon-color')).toBe(
        'var(--token-color-background-error)'
      )
    } finally {
      style.remove()
    }
  })

  it('should render without errors during SSR', () => {
    const { renderToString } = require('react-dom/server')
    expect(() => {
      renderToString(
        <GlobalStatus id="ssr-test" text="SSR test message" />
      )
    }).not.toThrow()
  })
})

const keydown = (key: string) => {
  const eventInit = { key }

  document.dispatchEvent(new KeyboardEvent('keydown', eventInit))

  fireEvent.keyDown(
    document.querySelector('.dnb-global-status__wrapper'),
    eventInit
  )
}

describe('GlobalStatus skeleton', () => {
  it('lets skeleton={false} override a skeleton Provider', () => {
    render(
      <Provider skeleton>
        <GlobalStatus skeleton={false} show text="Text" noAnimation />
      </Provider>
    )

    expect(document.querySelector('.dnb-skeleton')).toBeNull()
  })

  it('inherits the skeleton from the Provider', () => {
    render(
      <Provider skeleton>
        <GlobalStatus show text="Text" noAnimation />
      </Provider>
    )

    expect(
      document.querySelector('.dnb-global-status__close-button')
    ).toHaveClass('dnb-skeleton')
  })

  it('follows a skeleton prop that changes after mount', () => {
    const { rerender } = render(
      <GlobalStatus skeleton show text="Text" noAnimation>
        <Button text="Content" />
      </GlobalStatus>
    )

    const content = () =>
      document.querySelector('.dnb-global-status__content .dnb-button')

    expect(content()).toBeDisabled()

    rerender(
      <GlobalStatus skeleton={false} show text="Text" noAnimation>
        <Button text="Content" />
      </GlobalStatus>
    )

    expect(content()).not.toBeDisabled()
    expect(
      document.querySelector('.dnb-global-status__close-button')
    ).not.toHaveClass('dnb-skeleton')

    rerender(
      <GlobalStatus skeleton show text="Text" noAnimation>
        <Button text="Content" />
      </GlobalStatus>
    )

    expect(content()).toBeDisabled()
    expect(
      document.querySelector('.dnb-global-status__close-button')
    ).toHaveClass('dnb-skeleton')
  })
})
