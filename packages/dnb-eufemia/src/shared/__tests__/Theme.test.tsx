import { Fragment, act, useContext } from 'react'
import type { ReactNode, Ref } from 'react'
import { render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'
import Context from '../Context'
import Provider from '../Provider'
import type { ThemeAllProps } from '../Theme'
import Theme, { getTheme, setTheme } from '../Theme'
import {
  Autocomplete,
  Dialog,
  Drawer,
  Dropdown,
  Tooltip,
} from '../../components'

describe('Theme', () => {
  it('keeps independently mounted themes isolated', () => {
    const native = render(<Theme typography="native">Native app</Theme>)
    const web = render(<Theme>Web app</Theme>)

    expect(native.container.firstElementChild).toHaveClass(
      'eufemia-theme__typography--native'
    )
    expect(web.container.firstElementChild).not.toHaveClass(
      'eufemia-theme__typography--native'
    )
    native.unmount()
    expect(web.container.firstElementChild).not.toHaveClass(
      'eufemia-theme__typography--native'
    )
  })

  it('renders typography on the server and updates it after hydration', async () => {
    const container = document.createElement('div')
    const recoverableError = vi.fn()
    const content = <Theme typography="native">Embedded app</Theme>
    container.innerHTML = renderToString(content)
    document.body.appendChild(container)
    expect(container.firstElementChild).toHaveClass(
      'eufemia-theme__typography--native'
    )

    let root: ReturnType<typeof hydrateRoot>
    await act(async () => {
      root = hydrateRoot(container, content, {
        onRecoverableError: recoverableError,
      })
    })
    await act(async () => {
      root.render(<Theme typography="web">Embedded app</Theme>)
    })
    expect(container.firstElementChild).toHaveClass(
      'eufemia-theme__typography--web'
    )
    expect(container.firstElementChild).not.toHaveClass(
      'eufemia-theme__typography--native'
    )
    expect(recoverableError).not.toHaveBeenCalled()
    await act(async () => root.unmount())
    container.remove()
  })

  it('applies typography when the channel is only known during client hydration', async () => {
    const container = document.createElement('div')
    container.innerHTML = renderToString(
      <Theme typography="web">Embedded app</Theme>
    )
    document.body.appendChild(container)
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {})
    let root: ReturnType<typeof hydrateRoot>

    try {
      await act(async () => {
        root = hydrateRoot(
          container,
          <Theme typography="native">Embedded app</Theme>
        )
      })
      expect(container.firstElementChild).toHaveClass(
        'eufemia-theme__typography--native'
      )
      expect(container.firstElementChild).not.toHaveClass(
        'eufemia-theme__typography--web'
      )

      await act(async () => {
        root.render(<Theme>Embedded app</Theme>)
      })
      expect(container.firstElementChild).not.toHaveClass(
        'eufemia-theme__typography--native'
      )
    } finally {
      await act(async () => root?.unmount())
      container.remove()
      consoleError.mockRestore()
    }
  })

  it('inherits typography and supports an explicit web override without changing the document', () => {
    const htmlClass = document.documentElement.className
    const bodyClass = document.body.className
    const { rerender } = render(
      <Theme typography="native" id="native">
        <Theme id="inherited" brand="sbanken">
          <Theme id="web" typography="web">
            Content
          </Theme>
        </Theme>
      </Theme>
    )

    expect(document.querySelector('#native')).toHaveClass(
      'eufemia-theme__typography--native'
    )
    expect(document.querySelector('#inherited')).toHaveClass(
      'eufemia-theme__typography--native'
    )
    expect(document.querySelector('#web')).toHaveClass(
      'eufemia-theme__typography--web'
    )
    expect(document.querySelector('#web')).not.toHaveClass(
      'eufemia-theme__typography--native'
    )
    expect(document.querySelector('#native')).not.toHaveAttribute(
      'typography'
    )
    expect(document.documentElement.className).toBe(htmlClass)
    expect(document.body.className).toBe(bodyClass)

    rerender(<Theme id="native">Content</Theme>)
    expect(document.querySelector('#native')).not.toHaveClass(
      'eufemia-theme__typography--native'
    )
  })

  it('renders with props as an object', () => {
    const props: ThemeAllProps = {}

    render(<Theme {...props} />)
    expect(document.querySelector('.eufemia-theme')).toBeInTheDocument()
  })

  it('sets brand and variant as HTML classes and attributes', () => {
    render(
      <Theme brand="eiendom" variant="soft">
        content
      </Theme>
    )

    const element = document.querySelector('.eufemia-theme')
    expect(element).toHaveClass(
      'eufemia-theme eufemia-theme__eiendom eufemia-theme__eiendom--soft',
      { exact: true }
    )
    expect(element).toHaveAttribute('data-brand', 'eiendom')
    expect(element).toHaveAttribute('data-name', 'eiendom')
  })

  it('supports the deprecated name prop', () => {
    render(
      <Theme name="eiendom" variant="soft">
        content
      </Theme>
    )

    const element = document.querySelector('.eufemia-theme')
    expect(element).toHaveClass(
      'eufemia-theme eufemia-theme__eiendom eufemia-theme__eiendom--soft',
      { exact: true }
    )
  })

  it('prefers brand when brand and name are both set', () => {
    render(
      <Theme brand="carnegie" name="eiendom">
        content
      </Theme>
    )

    const element = document.querySelector('.eufemia-theme')
    expect(element).toHaveClass('eufemia-theme eufemia-theme__carnegie', {
      exact: true,
    })
    expect(element).toHaveAttribute('data-brand', 'carnegie')
    expect(element).toHaveAttribute('data-name', 'carnegie')
  })

  it('resolves brand from a context that only provides the deprecated name', () => {
    render(
      <Provider theme={{ name: 'sbanken' }}>
        <Theme id="inner" variant="soft">
          content
        </Theme>
      </Provider>
    )

    const element = document.querySelector('#inner')
    expect(element).toHaveClass(
      'eufemia-theme eufemia-theme__sbanken eufemia-theme__sbanken--soft',
      { exact: true }
    )
    expect(element).toHaveAttribute('data-brand', 'sbanken')
    expect(element).toHaveAttribute('data-name', 'sbanken')
  })

  it('supports nested themes', () => {
    render(
      <Theme id="theme-1" name="eiendom">
        <Theme id="theme-2" variant="soft">
          content
        </Theme>
      </Theme>
    )

    const element1 = document.querySelector('#theme-1')
    const element2 = document.querySelector('#theme-2')
    expect(element1).toHaveClass('eufemia-theme eufemia-theme__eiendom', {
      exact: true,
    })
    expect(element2).toHaveClass(
      'eufemia-theme eufemia-theme__eiendom eufemia-theme__eiendom--soft',
      { exact: true }
    )
  })

  it('sets density as HTML classes and attributes', () => {
    render(<Theme density="basis">content</Theme>)

    const element = document.querySelector('.eufemia-theme')
    expect(element).toHaveClass(
      'eufemia-theme eufemia-theme__density--basis eufemia-theme__size--basis',
      { exact: true }
    )
    expect(element).toHaveAttribute('data-density', 'basis')
    expect(element).toHaveAttribute('data-size', 'basis')
  })

  it('supports the deprecated size prop', () => {
    render(<Theme size="basis">content</Theme>)

    const element = document.querySelector('.eufemia-theme')
    expect(element).toHaveClass(
      'eufemia-theme eufemia-theme__density--basis eufemia-theme__size--basis',
      { exact: true }
    )
    expect(element).toHaveAttribute('data-density', 'basis')
    expect(element).toHaveAttribute('data-size', 'basis')
  })

  it('prefers density when density and size are both set', () => {
    render(
      <Theme density="basis" size={'compact' as never}>
        content
      </Theme>
    )

    const element = document.querySelector('.eufemia-theme')
    expect(element).toHaveClass(
      'eufemia-theme eufemia-theme__density--basis eufemia-theme__size--basis',
      { exact: true }
    )
    expect(element).toHaveAttribute('data-density', 'basis')
    expect(element).toHaveAttribute('data-size', 'basis')
  })

  it('inherits density in nested themes', () => {
    render(
      <Theme density="basis">
        <Theme id="nested">content</Theme>
      </Theme>
    )

    const element = document.querySelector('#nested')
    expect(element).toHaveAttribute('data-density', 'basis')
    expect(element).toHaveAttribute('data-size', 'basis')
  })

  it('sets contrast-mode as HTML classes', () => {
    render(<Theme contrastMode>content</Theme>)

    const element = document.querySelector('.eufemia-theme')
    expect(element).toHaveClass(
      'eufemia-theme eufemia-theme__contrast-mode',
      { exact: true }
    )
  })

  it('sets colorScheme="dark" as HTML class', () => {
    render(<Theme colorScheme="dark">content</Theme>)

    const element = document.querySelector('.eufemia-theme')
    expect(element).toHaveClass(
      'eufemia-theme eufemia-theme__color-scheme--dark',
      { exact: true }
    )
  })

  it('sets colorScheme="light" as HTML class', () => {
    render(<Theme colorScheme="light">content</Theme>)

    const element = document.querySelector('.eufemia-theme')
    expect(element).toHaveClass(
      'eufemia-theme eufemia-theme__color-scheme--light',
      { exact: true }
    )
  })

  it('sets colorScheme="auto" as HTML class', () => {
    const matchMediaOriginal = window.matchMedia
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      media: query,
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))

    render(<Theme colorScheme="auto">content</Theme>)

    const element = document.querySelector('.eufemia-theme')
    expect(element).toHaveClass(
      'eufemia-theme eufemia-theme__color-scheme--light',
      { exact: true }
    )

    window.matchMedia = matchMediaOriginal
  })

  it('sets colorScheme="auto" and resolves dark mode via matchMedia', () => {
    const matchMediaOriginal = window.matchMedia
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      media: query,
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))

    render(<Theme colorScheme="auto">content</Theme>)

    const element = document.querySelector('.eufemia-theme')
    expect(element).toHaveClass(
      'eufemia-theme eufemia-theme__color-scheme--dark',
      { exact: true }
    )

    window.matchMedia = matchMediaOriginal
  })

  it('updates colorScheme="auto" when system preference changes', () => {
    const matchMediaOriginal = window.matchMedia
    let listener: (event: { matches: boolean }) => void = null
    let matches = false

    window.matchMedia = vi.fn().mockImplementation((query) => ({
      media: query,
      get matches() {
        return matches
      },
      addEventListener: vi.fn((eventName, callback) => {
        if (eventName === 'change') {
          listener = callback
        }
      }),
      removeEventListener: vi.fn(),
    }))

    render(<Theme colorScheme="auto">content</Theme>)

    const element = document.querySelector('.eufemia-theme')
    expect(element).toHaveClass(
      'eufemia-theme eufemia-theme__color-scheme--light',
      { exact: true }
    )

    matches = true
    act(() => {
      listener?.({ matches: true })
    })

    expect(element).toHaveClass(
      'eufemia-theme eufemia-theme__color-scheme--dark',
      { exact: true }
    )

    window.matchMedia = matchMediaOriginal
  })

  it('provides surface through the theme context', () => {
    let receivedTheme = null

    const ThemeConsumer = () => {
      receivedTheme = useContext(Context)?.theme

      return null
    }

    render(
      <Theme.Context surface="dark">
        <ThemeConsumer />
      </Theme.Context>
    )

    expect(receivedTheme).toEqual(
      expect.objectContaining({
        surface: 'dark',
      })
    )
  })

  it('resets surface to default when nested inside a dark surface theme', () => {
    let receivedTheme = null

    const ThemeConsumer = () => {
      receivedTheme = useContext(Context)?.theme

      return null
    }

    render(
      <Theme.Context surface="dark">
        <Theme.Context surface="light">
          <ThemeConsumer />
        </Theme.Context>
      </Theme.Context>
    )

    expect(receivedTheme).toEqual(
      expect.objectContaining({
        surface: 'light',
      })
    )
  })

  it('inherits surface when not set', () => {
    let receivedTheme = null

    const ThemeConsumer = () => {
      receivedTheme = useContext(Context)?.theme

      return null
    }

    render(
      <Theme.Context surface="dark">
        <Theme.Context>
          <ThemeConsumer />
        </Theme.Context>
      </Theme.Context>
    )

    expect(receivedTheme).toEqual(
      expect.objectContaining({
        surface: 'dark',
      })
    )
  })

  it('does not set surface as HTML class', () => {
    render(<Theme surface="dark">content</Theme>)

    const element = document.querySelector('.eufemia-theme')
    expect(element).toHaveClass('eufemia-theme', { exact: true })
  })

  it('does not set surface as HTML classes when "light"', () => {
    render(<Theme surface="light">content</Theme>)

    const element = document.querySelector('.eufemia-theme')
    expect(element).toHaveClass('eufemia-theme', { exact: true })
  })

  it('resets surface to undefined when "initial" inside a dark surface context', () => {
    let receivedTheme = null

    const ThemeConsumer = () => {
      receivedTheme = useContext(Context)?.theme

      return null
    }

    render(
      <Theme.Context surface="dark">
        <Theme.Context surface="initial">
          <ThemeConsumer />
        </Theme.Context>
      </Theme.Context>
    )

    expect(receivedTheme.surface).toBeUndefined()
  })

  it('sets additional attributes', () => {
    render(
      <Theme aria-label="custom label" element="section">
        content
      </Theme>
    )

    const element = document.querySelector('.eufemia-theme')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )
    expect(attributes).toEqual(['class', 'aria-label'])
  })

  it('uses custom element when set', () => {
    render(<Theme element="span">content</Theme>)

    const element = document.querySelector('.eufemia-theme')
    expect(element.tagName).toBe('SPAN')
  })

  it('uses custom component when set', () => {
    const Component = ({
      children,
      ref,
      ...rest
    }: {
      children?: ReactNode
      ref?: Ref<HTMLElement>
    }) => (
      <section {...rest} ref={ref}>
        {children}
      </section>
    )
    render(<Theme element={Component}>content</Theme>)

    const element = document.querySelector('.eufemia-theme')
    expect(element.tagName).toBe('SECTION')
  })

  it('Theme.Context provides theme without wrapper element', () => {
    const { getByText } = render(
      <Theme.Context name="eiendom" variant="soft">
        content
      </Theme.Context>
    )

    expect(
      document.querySelector('.eufemia-theme')
    ).not.toBeInTheDocument()
    expect(getByText('content')).toBeInTheDocument()
  })

  it('will omit element on false or fragment', () => {
    const { rerender } = render(<Theme element={false}>content</Theme>)

    expect(
      document.querySelector('.eufemia-theme')
    ).not.toBeInTheDocument()

    rerender(<Theme element={Fragment}>content</Theme>)

    expect(
      document.querySelector('.eufemia-theme')
    ).not.toBeInTheDocument()

    rerender(<Theme element="div">content</Theme>)

    expect(document.querySelector('.eufemia-theme')).toBeInTheDocument()
  })
})

describe('Portals', () => {
  it('have correct theme classes in dialog content', () => {
    render(
      <Theme name="eiendom" variant="soft" element={false}>
        <Dialog noAnimation open>
          content
        </Dialog>
      </Theme>
    )

    const themeElement = document.querySelector('.eufemia-theme')
    expect(themeElement).toHaveClass(
      'dnb-core-style',
      'eufemia-portal-root',
      'eufemia-theme',
      'eufemia-theme__eiendom',
      'eufemia-theme__eiendom--soft'
    )
    expect(
      themeElement.querySelector('.dnb-dialog__root.dnb-modal__content')
    ).toBeInTheDocument()
    expect(document.querySelectorAll('.eufemia-theme')).toHaveLength(1)
  })

  it('have correct theme classes in drawer content', () => {
    render(
      <Theme name="eiendom" variant="soft" element={false}>
        <Drawer noAnimation open>
          content
        </Drawer>
      </Theme>
    )

    const themeElement = document.querySelector('.eufemia-theme')
    expect(themeElement).toHaveClass(
      'dnb-core-style',
      'eufemia-portal-root',
      'eufemia-theme',
      'eufemia-theme__eiendom',
      'eufemia-theme__eiendom--soft'
    )
    expect(
      themeElement.querySelector(
        '.dnb-modal__content.dnb-modal__content--right.dnb-drawer__root'
      )
    ).toBeInTheDocument()
    expect(document.querySelectorAll('.eufemia-theme')).toHaveLength(1)
  })

  it('have correct theme classes in dropdown', () => {
    render(
      <Theme name="eiendom" variant="soft" element={false}>
        <Dropdown open noAnimation data={['A', 'B']} />
      </Theme>
    )

    const themeElement = document.querySelector('.eufemia-theme')
    expect(themeElement).toHaveClass(
      'dnb-core-style',
      'eufemia-portal-root',
      'eufemia-theme',
      'eufemia-theme__eiendom',
      'eufemia-theme__eiendom--soft'
    )
    expect(
      themeElement.querySelector('.dnb-drawer-list__portal__style')
    ).toBeInTheDocument()
    expect(document.querySelectorAll('.eufemia-theme')).toHaveLength(1)
  })

  it('have correct theme classes in autocomplete', () => {
    render(
      <Theme name="eiendom" variant="soft" element={false}>
        <Autocomplete open noAnimation data={['A', 'B']} />
      </Theme>
    )

    const themeElement = document.querySelector('.eufemia-theme')
    expect(themeElement).toHaveClass(
      'dnb-core-style',
      'eufemia-portal-root',
      'eufemia-theme',
      'eufemia-theme__eiendom',
      'eufemia-theme__eiendom--soft'
    )
    expect(
      themeElement.querySelector('.dnb-drawer-list__portal__style')
    ).toBeInTheDocument()
    expect(document.querySelectorAll('.eufemia-theme')).toHaveLength(1)
  })

  it('have correct theme classes in tooltip', () => {
    render(
      <Theme name="eiendom" variant="soft" element={false}>
        <button id="tooltip-target">Target</button>
        <Tooltip open noAnimation targetSelector="#tooltip-target" />
      </Theme>
    )

    const themeElement = document.querySelector('.eufemia-theme')
    expect(themeElement).toBeInTheDocument()

    expect(themeElement).toHaveClass(
      'dnb-core-style',
      'eufemia-portal-root',
      'eufemia-theme',
      'eufemia-theme__eiendom',
      'eufemia-theme__eiendom--soft'
    )
    expect(document.querySelectorAll('.eufemia-theme')).toHaveLength(1)
  })

  describe('body color scheme sync', () => {
    afterEach(() => {
      document.body.className = ''
      delete globalThis.__eufemiaColorScheme
    })

    it('adds color-scheme class to body', () => {
      render(<Theme colorScheme="dark">content</Theme>)

      expect(
        document.body.classList.contains(
          'eufemia-theme__color-scheme--dark'
        )
      ).toBe(true)
    })

    it('removes old class when color scheme changes', () => {
      const { rerender } = render(
        <Theme colorScheme="dark">content</Theme>
      )

      expect(
        document.body.classList.contains(
          'eufemia-theme__color-scheme--dark'
        )
      ).toBe(true)

      rerender(<Theme colorScheme="light">content</Theme>)

      expect(
        document.body.classList.contains(
          'eufemia-theme__color-scheme--light'
        )
      ).toBe(true)
      expect(
        document.body.classList.contains(
          'eufemia-theme__color-scheme--dark'
        )
      ).toBe(false)
    })

    it('syncs element class imperatively', () => {
      render(<Theme colorScheme="dark">content</Theme>)

      const element = document.querySelector('.eufemia-theme')
      expect(
        element.classList.contains('eufemia-theme__color-scheme--dark')
      ).toBe(true)
    })

    it('does not sync body class for nested Theme', () => {
      render(
        <Theme colorScheme="light">
          <Theme colorScheme="dark">nested content</Theme>
        </Theme>
      )

      // Body should have the outer Theme's color scheme, not the nested one
      expect(
        document.body.classList.contains(
          'eufemia-theme__color-scheme--light'
        )
      ).toBe(true)
      expect(
        document.body.classList.contains(
          'eufemia-theme__color-scheme--dark'
        )
      ).toBe(false)

      // But the nested element should still have the dark class
      const nestedElement = document.querySelectorAll('.eufemia-theme')[1]
      expect(
        nestedElement.classList.contains(
          'eufemia-theme__color-scheme--dark'
        )
      ).toBe(true)
    })
  })

  describe('root color scheme sync', () => {
    afterEach(() => {
      document.documentElement.removeAttribute('style')
      document.body.className = ''
      delete globalThis.__eufemiaColorScheme
    })

    const getRootColorScheme = () =>
      document.documentElement.style.getPropertyValue('color-scheme')

    it('declares light and dark support for colorScheme="auto"', () => {
      render(<Theme colorScheme="auto">content</Theme>)

      expect(getRootColorScheme()).toBe('light dark')
    })

    it('declares dark for colorScheme="dark"', () => {
      render(<Theme colorScheme="dark">content</Theme>)

      expect(getRootColorScheme()).toBe('dark')
    })

    it('keeps the stylesheet value for colorScheme="light"', () => {
      document.documentElement.style.setProperty(
        'color-scheme',
        'light dark'
      )

      render(<Theme colorScheme="light">content</Theme>)

      expect(getRootColorScheme()).toBe('')
    })

    it('keeps the stylesheet value for a light-only brand', () => {
      document.documentElement.style.setProperty(
        'color-scheme',
        'light dark'
      )

      render(
        <Theme brand="carnegie" colorScheme="auto">
          content
        </Theme>
      )

      expect(getRootColorScheme()).toBe('')
    })

    it('keeps a value the application set for colorScheme="light"', () => {
      document.documentElement.style.setProperty(
        'color-scheme',
        'light only'
      )

      const { unmount } = render(
        <Theme colorScheme="light">content</Theme>
      )
      expect(getRootColorScheme()).toBe('light only')

      unmount()
      expect(getRootColorScheme()).toBe('light only')
    })

    it('updates when the color scheme changes', () => {
      const { rerender } = render(
        <Theme colorScheme="dark">content</Theme>
      )
      expect(getRootColorScheme()).toBe('dark')

      rerender(<Theme colorScheme="auto">content</Theme>)
      expect(getRootColorScheme()).toBe('light dark')

      rerender(<Theme colorScheme="light">content</Theme>)
      expect(getRootColorScheme()).toBe('')
    })

    it('does not touch <html> without colorScheme', () => {
      document.documentElement.style.setProperty(
        'color-scheme',
        'light only'
      )

      render(<Theme brand="sbanken">content</Theme>)

      expect(getRootColorScheme()).toBe('light only')
    })

    it('does not sync <html> for nested Theme', () => {
      const { rerender } = render(
        <Theme colorScheme="auto">
          <Theme colorScheme="light">nested content</Theme>
        </Theme>
      )
      expect(getRootColorScheme()).toBe('light dark')

      // Only the nested Theme updates, so its effect runs last
      rerender(
        <Theme colorScheme="auto">
          <Theme colorScheme="dark">nested content</Theme>
        </Theme>
      )

      expect(getRootColorScheme()).toBe('light dark')
    })

    it('removes the value on unmount', () => {
      const { unmount } = render(<Theme colorScheme="dark">content</Theme>)
      expect(getRootColorScheme()).toBe('dark')

      unmount()

      expect(getRootColorScheme()).toBe('')
    })
  })

  describe('globalThis.__eufemiaColorScheme', () => {
    afterEach(() => {
      delete globalThis.__eufemiaColorScheme
      document.body.className = ''
    })

    it('uses globalThis value for initial color scheme', () => {
      globalThis.__eufemiaColorScheme = 'dark'

      const matchMediaOriginal = window.matchMedia
      window.matchMedia = vi.fn().mockImplementation((query) => ({
        media: query,
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }))

      render(<Theme colorScheme="auto">content</Theme>)

      const element = document.querySelector('.eufemia-theme')
      expect(
        element.classList.contains('eufemia-theme__color-scheme--dark')
      ).toBe(true)

      window.matchMedia = matchMediaOriginal
    })

    it('cleans up globalThis value after first render', () => {
      globalThis.__eufemiaColorScheme = 'dark'

      const matchMediaOriginal = window.matchMedia
      window.matchMedia = vi.fn().mockImplementation((query) => ({
        media: query,
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }))

      render(<Theme colorScheme="auto">content</Theme>)

      expect(globalThis.__eufemiaColorScheme).toBeUndefined()

      window.matchMedia = matchMediaOriginal
    })
  })

  describe('getTheme and setTheme', () => {
    const STORAGE_KEY = 'eufemia-theme'

    afterEach(() => {
      window.localStorage.removeItem(STORAGE_KEY)
    })

    it('returns default theme when localStorage is empty', () => {
      const result = getTheme()
      expect(result).toEqual({ brand: 'ui', name: 'ui' })
    })

    it('returns custom default theme', () => {
      const result = getTheme('sbanken')
      expect(result).toEqual({ brand: 'sbanken', name: 'sbanken' })
    })

    it('reads persisted theme from localStorage', () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ name: 'eiendom', colorScheme: 'dark' })
      )

      const result = getTheme()
      expect(result.brand).toBe('eiendom')
      expect(result.name).toBe('eiendom')
      expect(result.colorScheme).toBe('dark')
    })

    it('reads a persisted brand from localStorage', () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ brand: 'carnegie', colorScheme: 'dark' })
      )

      const result = getTheme()
      expect(result.brand).toBe('carnegie')
      expect(result.name).toBe('carnegie')
      expect(result.colorScheme).toBe('dark')
    })

    it('reads a persisted deprecated size from localStorage', () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ size: 'basis' })
      )

      const result = getTheme()
      expect(result.density).toBe('basis')
      expect(result.size).toBe('basis')
    })

    it('supports URL query override for theme name', () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ name: 'eiendom' })
      )

      window.history.replaceState({}, '', '?eufemia-theme=sbanken')

      const result = getTheme()
      expect(result.brand).toBe('sbanken')
      expect(result.name).toBe('sbanken')

      window.history.replaceState({}, '', '/')
    })

    it('does not exhibit catastrophic backtracking on a long query string', () => {
      // A long query without the marker previously made the ".*eufemia-theme..."
      // matcher run in O(n^2) time (polynomial ReDoS).
      window.history.replaceState({}, '', '?' + 'a'.repeat(100000))

      const start = performance.now()
      const result = getTheme()
      const elapsed = performance.now() - start

      window.history.replaceState({}, '', '/')

      expect(result).toEqual({ brand: 'ui', name: 'ui' })
      expect(elapsed).toBeLessThan(1000)
    })

    it('persists theme state to localStorage', () => {
      setTheme({ brand: 'eiendom', colorScheme: 'dark' })

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY))
      expect(stored.brand).toBe('eiendom')
      expect(stored.name).toBe('eiendom')
      expect(stored.colorScheme).toBe('dark')
    })

    it('merges with existing state', () => {
      setTheme({ brand: 'sbanken' })
      setTheme({ colorScheme: 'dark' })

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY))
      expect(stored.brand).toBe('sbanken')
      expect(stored.name).toBe('sbanken')
      expect(stored.colorScheme).toBe('dark')
    })

    it('supports the deprecated name property', () => {
      setTheme({ name: 'eiendom' })

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY))
      expect(stored.brand).toBe('eiendom')
      expect(stored.name).toBe('eiendom')
    })

    it('persists density with the deprecated size property', () => {
      setTheme({ density: 'basis' })

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY))
      expect(stored.density).toBe('basis')
      expect(stored.size).toBe('basis')
    })

    it('prefers density when density and size are both persisted', () => {
      setTheme({ density: 'basis', size: 'compact' as never })

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY))
      expect(stored.density).toBe('basis')
      expect(stored.size).toBe('basis')
    })

    it('prefers brand when brand and name are both set', () => {
      setTheme({ brand: 'carnegie', name: 'eiendom' })

      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY))
      expect(stored.brand).toBe('carnegie')
      expect(stored.name).toBe('carnegie')
    })

    it('calls callback with merged theme', () => {
      const callback = vi.fn()
      setTheme({ brand: 'eiendom' }, callback)

      expect(callback).toHaveBeenCalledTimes(1)
      expect(callback).toHaveBeenCalledWith(
        expect.objectContaining({ brand: 'eiendom', name: 'eiendom' })
      )
    })

    it('handles corrupt localStorage data gracefully', () => {
      window.localStorage.setItem(STORAGE_KEY, 'not-json')

      const result = getTheme()
      expect(result).toEqual({ brand: 'ui', name: 'ui' })
    })
  })
})
