import { describe, it, expect, afterEach, vi } from 'vitest'
import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router'

vi.mock('../AutoLinkHeader.module.scss', () => ({
  anchorLinkStyle: 'anchorLinkStyle',
  headingContentStyle: 'headingContentStyle',
}))

const mockCopyToClipboard = vi.hoisted(() =>
  vi.fn().mockResolvedValue(true)
)

vi.mock('@dnb/eufemia/src/shared/helpers', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('@dnb/eufemia/src/shared/helpers')
    >()

  return {
    ...actual,
    copyToClipboard: mockCopyToClipboard,
  }
})

import AutoLinkHeader from '../AutoLinkHeader'

afterEach(cleanup)

function renderHeader(props = {}) {
  return render(
    <MemoryRouter>
      <AutoLinkHeader level={1} {...props}>
        My Heading
      </AutoLinkHeader>
    </MemoryRouter>
  )
}

describe('AutoLinkHeader', () => {
  it('renders the decorative "#" anchor after the heading text', () => {
    renderHeader()

    const anchor =
      document.querySelector<HTMLAnchorElement>('.anchor-hash')
    const heading = anchor?.parentElement

    expect(anchor).toBeTruthy()
    expect(anchor?.getAttribute('href')).toBe('#my-heading')
    expect(heading?.textContent?.startsWith('My Heading#')).toBe(true)
    expect(anchor?.parentElement?.classList).toContain(
      'headingContentStyle'
    )
  })

  it('makes the anchor available to keyboard and screen reader users', () => {
    renderHeader()

    const anchor =
      document.querySelector<HTMLAnchorElement>('.anchor-hash')

    expect(anchor?.getAttribute('tabindex')).toBeNull()
    expect(anchor?.getAttribute('aria-hidden')).toBeNull()
    expect(anchor?.getAttribute('aria-label')).toBe('Link to My Heading')
    expect(anchor?.closest('h1')?.getAttribute('aria-label')).toBe(
      'My Heading'
    )

    act(() => anchor?.focus())

    expect(document.activeElement).toBe(anchor)
  })

  it('derives the id from a heading carrying inline markup', () => {
    render(
      <MemoryRouter>
        <AutoLinkHeader level={1}>
          Default <code>font-size</code> <strong>rem</strong> table
        </AutoLinkHeader>
      </MemoryRouter>
    )

    const anchor =
      document.querySelector<HTMLAnchorElement>('.anchor-hash')

    expect(anchor?.getAttribute('id')).toBe('default-font-size-rem-table')
  })

  it('names a heading carrying inline markup by its text', () => {
    render(
      <MemoryRouter>
        <AutoLinkHeader level={1}>
          Demos for variant <code>information</code>
        </AutoLinkHeader>
      </MemoryRouter>
    )

    const anchor =
      document.querySelector<HTMLAnchorElement>('.anchor-hash')
    const heading = anchor?.closest('h1')

    expect(heading?.getAttribute('aria-label')).toBe(
      'Demos for variant information'
    )
    expect(anchor?.getAttribute('aria-label')).toBe(
      'Link to Demos for variant information'
    )
  })

  it('uses the id it is given instead of deriving one', () => {
    renderHeader({ useSlug: 'v11.13.0' })

    const anchor =
      document.querySelector<HTMLAnchorElement>('.anchor-hash')

    expect(anchor?.getAttribute('id')).toBe('v11130')
  })

  it('honors a custom id without rendering the marker', () => {
    render(
      <MemoryRouter>
        <AutoLinkHeader level={1}>
          <strong>200%</strong> in <code>font-size</code> {'{#font-size}'}
        </AutoLinkHeader>
      </MemoryRouter>
    )

    const anchor =
      document.querySelector<HTMLAnchorElement>('.anchor-hash')

    expect(anchor?.getAttribute('id')).toBe('font-size')
    expect(document.body.textContent).not.toContain('{#')
  })

  it('slugifies a custom id, so an author cannot declare an unusable one', () => {
    render(
      <MemoryRouter>
        <AutoLinkHeader level={1}>
          {'A Heading {#My Custom ID}'}
        </AutoLinkHeader>
      </MemoryRouter>
    )

    const anchor =
      document.querySelector<HTMLAnchorElement>('.anchor-hash')

    expect(anchor?.getAttribute('id')).toBe('my-custom-id')
    expect(anchor?.getAttribute('href')).toBe('#my-custom-id')
  })

  it('copies the URL and updates the hash without native navigation or highlighting the heading', async () => {
    renderHeader()

    const anchor =
      document.querySelector<HTMLAnchorElement>('.anchor-hash')
    const headingContent = anchor?.parentElement
    const event = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    })

    fireEvent.mouseEnter(anchor)
    fireEvent(anchor, event)

    expect(event.defaultPrevented).toBe(true)
    expect(window.location.hash).toBe('#my-heading')
    expect(headingContent?.classList).not.toContain('focus')
    await waitFor(() => {
      expect(mockCopyToClipboard).toHaveBeenCalledWith(
        window.location.href
      )
      expect(document.body.textContent).toContain('Copied')
    })
  })

  it('announces the copied URL to screen readers', async () => {
    renderHeader()

    const anchor =
      document.querySelector<HTMLAnchorElement>('.anchor-hash')

    fireEvent.mouseEnter(anchor)
    fireEvent.click(anchor)

    await waitFor(() => {
      expect(document.querySelector('.dnb-aria-live').textContent).toBe(
        'Copied'
      )
    })
  })

  it('does not report success when copying fails', async () => {
    mockCopyToClipboard.mockResolvedValueOnce(false)
    renderHeader()

    const anchor =
      document.querySelector<HTMLAnchorElement>('.anchor-hash')

    fireEvent.mouseEnter(anchor)
    fireEvent.click(anchor)

    await waitFor(() => {
      expect(mockCopyToClipboard).toHaveBeenCalled()
    })
    expect(document.body.textContent).not.toContain('Copied')
  })
})
