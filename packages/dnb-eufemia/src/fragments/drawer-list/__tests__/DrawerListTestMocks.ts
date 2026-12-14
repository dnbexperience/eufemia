import { act, waitFor } from '@testing-library/react'

type CustomResizeTo = (opts: { width?: number; height?: number }) => void
type CustomScrollTo = (opts: { top?: number }) => void

export function mockImplementationForDirectionObserver() {
  beforeAll(() => {
    ;(window as unknown as { resizeTo: CustomResizeTo }).resizeTo =
      function resizeTo({
        width = window.innerWidth,
        height = window.innerHeight,
      }) {
        Object.assign(window, {
          innerWidth: width,
          innerHeight: height,
        })
        window.dispatchEvent(new Event('resize'))

        // new setDirectionObserver implementation
        vi.spyOn(
          document.documentElement,
          'clientWidth',
          'get'
        ).mockImplementation(() => width)
        vi.spyOn(
          document.documentElement,
          'clientHeight',
          'get'
        ).mockImplementation(() => height)
      }
    ;(window as unknown as { scrollTo: CustomScrollTo }).scrollTo =
      function scrollTo({ top = window.scrollY }) {
        Object.assign(window, {
          scrollY: top,
        })
        window.dispatchEvent(new Event('scroll'))

        // new setDirectionObserver implementation
        vi.spyOn(
          document.documentElement,
          'scrollTop',
          'get'
        ).mockImplementation(() => top)
      }

    // make sure we get the correct document.documentElement.clientHeight on startup
    ;(window.resizeTo as unknown as CustomResizeTo)({
      height: window.innerHeight,
    })
  })
}

export async function testDirectionObserver() {
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    value: 0,
  })

  // the setDirectionObserver fn is changing this
  expect(
    document.querySelector('.dnb-drawer-list--bottom')
  ).toBeInTheDocument()
  expect(
    document
      .querySelector('.dnb-drawer-list__options')
      ?.getAttribute('style')
  ).toContain('max-height: 33.5rem;') // jsdom default is 768 innerHeight

  act(() => {
    ;(window.resizeTo as unknown as CustomResizeTo)({
      height: 640, // change innerHeight
    })
  })

  await waitFor(() => {
    expect(
      document.querySelector('.dnb-drawer-list--bottom')
    ).toBeInTheDocument()
    expect(
      document
        .querySelector('.dnb-drawer-list__options')
        ?.getAttribute('style')
    ).toContain('max-height: 28rem;')
  })

  act(() => {
    ;(window.scrollTo as unknown as CustomScrollTo)({
      top: -640,
    })
  })

  await waitFor(() => {
    expect(
      document.querySelector('.dnb-drawer-list--top')
    ).toBeInTheDocument()
    expect(
      document
        .querySelector('.dnb-drawer-list__options')
        ?.getAttribute('style')
    ).toContain('max-height: 28rem;') // is now minHeight
  })
}

/**
 * DrawerListPortal enables its position transition one animation frame
 * after the list opens. Let that frame run inside act, so the state update
 * does not land during a later await. With skipPortal, the update has no
 * visible result to wait for.
 */
export async function waitForAnimationFrame() {
  await act(
    () =>
      new Promise<void>((resolve) =>
        window.requestAnimationFrame(() => resolve())
      )
  )
}
