import { act, fireEvent, render } from '@testing-library/react'
import { setMedia } from 'mock-match-media'
import Breadcrumb from '../Breadcrumb'
import Provider from '../../../shared/Provider'
import '../../../core/vitest/mockMatchMediaSetup'

const pages = (page?: string) => [
  {
    text: 'Overview',
    href: '#overview',
    variant: page ? ('home' as const) : ('current' as const),
  },
  ...(page ? [{ text: page, variant: 'current' as const }] : []),
]

describe('Breadcrumb animation', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setMedia({ 'prefers-reduced-motion': 'no-preference' })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('animates the Back icon on hover and focus unless disabled', () => {
    const { rerender } = render(<Breadcrumb variant="single" />)

    expect(document.querySelector('.dnb-button__icon')).toHaveClass(
      'dnb-icon--animated-chevron-left',
      'dnb-icon--animate-when-hover',
      'dnb-icon--animate-when-focus'
    )

    rerender(<Breadcrumb variant="single" noAnimation />)

    const icon = document.querySelector('.dnb-button__icon')
    expect(icon.querySelector('svg')).toBeInTheDocument()
    expect(icon).not.toHaveClass('dnb-icon--animate-when-hover')
    expect(icon).not.toHaveClass('dnb-icon--animate-when-focus')
  })

  it('animates the chevron next to a link and keeps the current page static', () => {
    const data = [
      { text: 'Overview', href: '#overview' },
      { text: 'Accounts', href: '#accounts' },
      { text: 'Details' },
    ]
    const { rerender } = render(
      <Breadcrumb variant="multiple" data={data} />
    )

    const link = document.querySelector('a[href="#accounts"]')
    expect(link).toHaveAttribute('data-icon-animation-trigger')
    expect(link.previousElementSibling).toHaveClass(
      'dnb-icon--animated-chevron-right',
      'dnb-icon--animate-when-hover',
      'dnb-icon--animate-when-focus'
    )
    expect(
      document.querySelector('[aria-current="page"] .dnb-icon')
    ).not.toHaveClass('dnb-icon--animate-when-hover')

    rerender(<Breadcrumb variant="multiple" data={data} noAnimation />)

    const staticLink = document.querySelector('a[href="#accounts"]')
    expect(staticLink).not.toHaveAttribute('data-icon-animation-trigger')
    expect(staticLink.previousElementSibling).not.toHaveClass(
      'dnb-icon--animate-when-hover'
    )
  })

  it.each(['multiple', 'collapse'] as const)(
    'animates the home link in the %s variant unless disabled',
    (variant) => {
      const breadcrumb = (noAnimation = false) => (
        <Breadcrumb
          variant={variant}
          collapsed={false}
          data={pages('Accounts')}
          noAnimation={noAnimation}
        />
      )
      const { rerender } = render(breadcrumb())
      const getHomeLink = () =>
        document.querySelector('a[href="#overview"]')

      expect(
        getHomeLink().closest('li').querySelector('.dnb-icon')
      ).toHaveClass(
        'dnb-icon--animated-home',
        'dnb-icon--animate-when-hover',
        'dnb-icon--animate-when-focus'
      )

      rerender(breadcrumb(true))

      const icon = getHomeLink().closest('li').querySelector('.dnb-icon')
      expect(icon.querySelector('svg')).toBeInTheDocument()
      expect(icon).not.toHaveClass('dnb-icon--animate-when-hover')
    }
  )

  it('settles transitions while the parent keeps rendering and uses the latest item props', () => {
    const { rerender } = render(
      <Breadcrumb variant="multiple" data={pages('Page')} />
    )
    rerender(<Breadcrumb variant="multiple" data={pages()} />)
    for (let i = 0; i < 3; i++) {
      act(() => vi.advanceTimersByTime(75))
      rerender(<Breadcrumb variant="multiple" data={pages()} />)
    }
    expect(document.querySelector('[inert]')).toBeNull()

    const onClick = vi.fn()
    rerender(
      <Breadcrumb
        variant="multiple"
        data={[{ text: 'Updated', href: '#overview', onClick }]}
      />
    )
    expect(document.querySelector('a')).toHaveTextContent('Updated')
    fireEvent.click(document.querySelector('a'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it.each(['responsive', 'collapse'] as const)(
    'updates the vertical %s list immediately',
    (variant) => {
      const { rerender } = render(
        <Breadcrumb
          variant={variant}
          collapsed={false}
          data={pages('Page')}
        />
      )
      rerender(
        <Breadcrumb variant={variant} collapsed={false} data={pages()} />
      )
      const list = document.querySelector('.dnb-breadcrumb__collapse')
      expect(list.querySelectorAll('li')).toHaveLength(1)
      expect(list.querySelector('[class*="--animated"]')).toBeNull()
    }
  )

  it('keeps a data item when it becomes current without a link', () => {
    const root = { text: 'Overview', href: '#overview' }
    const accounts = { text: 'Accounts', href: '#accounts' }
    const details = { text: 'Details' }
    const { rerender } = render(
      <Breadcrumb variant="multiple" data={[root, accounts, details]} />
    )
    const accountsLink = document.querySelector<HTMLAnchorElement>(
      'a[href="#accounts"]'
    )
    const accountsItem = accountsLink.closest('li')
    act(() => accountsLink.focus())

    rerender(
      <Breadcrumb variant="multiple" data={[root, { text: 'Accounts' }]} />
    )
    expect(document.querySelector('[aria-current="page"]')).toBe(
      accountsItem
    )
    expect(document.querySelector('[inert]')).toHaveTextContent('Details')
    expect(accountsItem).toHaveFocus()
    act(() => vi.advanceTimersByTime(180))
    expect(accountsItem).toHaveClass('dnb-no-focus')

    rerender(
      <Breadcrumb variant="multiple" data={[root, accounts, details]} />
    )
    expect(
      document.querySelector('a[href="#accounts"]').closest('li')
    ).toBe(accountsItem)
    expect(document.querySelector('[class*="--enter"]')).toHaveTextContent(
      'Details'
    )
  })

  it('only makes the current item focusable while restoring focus', () => {
    const { rerender } = render(
      <Breadcrumb variant="multiple" data={pages('Page')} />
    )
    expect(document.querySelector('li[tabindex]')).toBeNull()
    act(() => document.querySelector('a').focus())
    rerender(<Breadcrumb variant="multiple" data={pages()} />)
    const current = document.querySelector('[aria-current="page"]')
    expect(current).toHaveFocus()
    expect(current).toHaveClass('dnb-no-focus')
    fireEvent.blur(current)
    expect(current).not.toHaveAttribute('tabindex')
    expect(current).not.toHaveClass('dnb-no-focus')
  })

  it('animates by default, hides removed items from navigation, and settles rapid updates', () => {
    const { rerender } = render(
      <Breadcrumb variant="multiple" data={pages()} />
    )
    expect(document.querySelector('[class*="--enter"]')).toBeNull()

    rerender(<Breadcrumb variant="multiple" data={pages('Accounts')} />)
    expect(
      document.querySelector('.dnb-breadcrumb__item--enter')
    ).toHaveTextContent('Accounts')

    rerender(<Breadcrumb variant="multiple" data={pages('Payments')} />)
    const removed = document.querySelector('.dnb-breadcrumb__item--exit')
    expect(removed).toHaveTextContent('Accounts')
    expect(removed).toHaveAttribute('inert')
    expect(removed).toHaveAttribute('aria-hidden', 'true')
    expect(removed).not.toHaveAttribute('aria-current')
    expect(
      document.querySelectorAll('[aria-current="page"]')
    ).toHaveLength(1)

    rerender(<Breadcrumb variant="multiple" data={pages()} />)
    rerender(<Breadcrumb variant="multiple" data={pages('Accounts')} />)
    act(() => vi.advanceTimersByTime(180))

    expect(document.querySelectorAll('li')).toHaveLength(2)
    expect(document.querySelector('[inert]')).toBeNull()
    expect(
      document.querySelector('[aria-current="page"]')
    ).toHaveTextContent('Accounts')
    expect(document.querySelector('a')).toHaveAttribute(
      'href',
      '#overview'
    )
  })

  it('removes items immediately with noAnimation', () => {
    const { rerender } = render(
      <Breadcrumb
        noAnimation
        variant="multiple"
        data={pages('Accounts')}
      />
    )
    rerender(<Breadcrumb noAnimation variant="multiple" data={pages()} />)
    expect(document.querySelectorAll('li')).toHaveLength(1)
    expect(
      document.querySelector('.dnb-breadcrumb__item--animated')
    ).toBeNull()
  })

  it('allows disabling animation through context', () => {
    const breadcrumb = (page?: string) => (
      <Provider Breadcrumb={{ noAnimation: true }}>
        <Breadcrumb variant="multiple" data={pages(page)} />
      </Provider>
    )
    const { rerender } = render(breadcrumb('Accounts'))
    rerender(breadcrumb())
    expect(document.querySelectorAll('li')).toHaveLength(1)
  })

  it('uses explicit child keys and retains a removed child', () => {
    const root = (
      <Breadcrumb.Item
        key="root"
        href="#overview"
        text="Overview"
        variant="home"
      />
    )
    const { rerender } = render(
      <Breadcrumb variant="multiple">
        {root}
        <Breadcrumb.Item key="page" text="Accounts" variant="current" />
      </Breadcrumb>
    )
    rerender(<Breadcrumb variant="multiple">{root}</Breadcrumb>)
    expect(document.querySelector('[inert]')).toHaveTextContent('Accounts')
    act(() => vi.advanceTimersByTime(180))
    expect(document.querySelectorAll('li')).toHaveLength(1)
  })

  it.each(['data', 'children'])(
    'keeps repeated labels distinct when using %s',
    (source) => {
      const onClick = vi.fn()
      const items = [
        { text: 'Page', onClick, variant: 'home' as const },
        { text: 'Page', variant: 'current' as const },
      ]
      const breadcrumb = (showCurrent: boolean) => {
        const data = showCurrent ? items : items.slice(0, 1)
        return (
          <Breadcrumb
            variant="multiple"
            data={source === 'data' ? data : undefined}
          >
            {source === 'children' && <Breadcrumb.Item {...data[0]} />}
            {source === 'children' && showCurrent && (
              <Breadcrumb.Item {...data[1]} />
            )}
          </Breadcrumb>
        )
      }
      const { rerender } = render(breadcrumb(true))
      const root = document.querySelector('li')

      rerender(breadcrumb(false))
      expect(document.querySelector('[inert]')).toHaveTextContent('Page')
      act(() => vi.advanceTimersByTime(180))
      expect(document.querySelectorAll('li')).toHaveLength(1)
      expect(document.querySelector('li')).toBe(root)

      rerender(breadcrumb(true))
      expect(document.querySelectorAll('li')).toHaveLength(2)
      expect(document.querySelector('li')).toBe(root)
      expect(
        document.querySelector('[aria-current="page"]')
      ).toHaveTextContent('Page')
    }
  )

  it('removes items immediately with reduced motion and cancels a running exit', () => {
    const { rerender } = render(
      <Breadcrumb variant="multiple" data={pages('Accounts')} />
    )
    rerender(<Breadcrumb variant="multiple" data={pages()} />)
    expect(document.querySelector('[inert]')).toBeInTheDocument()

    act(() => setMedia({ 'prefers-reduced-motion': 'reduce' }))
    expect(document.querySelectorAll('li')).toHaveLength(1)

    rerender(<Breadcrumb variant="multiple" data={pages('Payments')} />)
    rerender(<Breadcrumb variant="multiple" data={pages()} />)
    expect(document.querySelectorAll('li')).toHaveLength(1)
  })

  it('cancels pending work on unmount', () => {
    const { rerender, unmount } = render(
      <Breadcrumb variant="multiple" data={pages('Accounts')} />
    )
    rerender(<Breadcrumb variant="multiple" data={pages()} />)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
