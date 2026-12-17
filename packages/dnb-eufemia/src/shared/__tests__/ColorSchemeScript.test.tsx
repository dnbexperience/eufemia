/* eslint-disable security/detect-eval-with-expression -- these tests run the generated inline script on purpose */
import path from 'path'
import { readFileSync } from 'fs'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  getHeadScript,
  getBodyScript,
  getContentScript,
  ColorSchemeHeadScript,
  ColorSchemeBodyFirstScript,
  ColorSchemeBodyLastScript,
  type ColorSchemeHeadScriptProps,
} from '../ColorSchemeScript'

describe('ColorSchemeScript', () => {
  describe('getHeadScript', () => {
    it('returns a script that reads from localStorage', () => {
      const script = getHeadScript('my-scope')
      expect(script).toContain("localStorage.getItem('eufemia-theme')")
    })

    it('includes the scope hash', () => {
      const script = getHeadScript('my-scope')
      expect(script).toContain("classList.add('my-scope')")
    })

    it('resolves auto color scheme via matchMedia', () => {
      const script = getHeadScript('my-scope')
      expect(script).toContain('prefers-color-scheme:dark')
    })

    it('stores the resolved scheme on globalThis', () => {
      const script = getHeadScript('my-scope')
      expect(script).toContain('globalThis.__eufemiaColorScheme=s')
    })

    it('uses getStyleScopeHash as default when no scopeHash is given', () => {
      const script = getHeadScript()
      expect(script).toContain("classList.add('eufemia-scope--")
    })
  })

  describe('getBodyScript', () => {
    it('reads from globalThis', () => {
      const script = getBodyScript()
      expect(script).toContain('globalThis.__eufemiaColorScheme')
    })

    it('adds color-scheme class to body', () => {
      const script = getBodyScript()
      expect(script).toContain(
        "document.body.classList.add('eufemia-theme__color-scheme--'"
      )
    })
  })

  describe('getContentScript', () => {
    it('reads from globalThis', () => {
      const script = getContentScript()
      expect(script).toContain('globalThis.__eufemiaColorScheme')
    })

    it('swaps light to dark classes', () => {
      const script = getContentScript()
      expect(script).toContain('querySelectorAll')
      expect(script).toContain('classList.remove')
      expect(script).toContain('classList.add')
    })

    it('skips when scheme is light', () => {
      const script = getContentScript()
      expect(script).toContain("s!=='light'")
    })
  })

  describe('script execution', () => {
    afterEach(() => {
      delete globalThis.__eufemiaColorScheme
      document.documentElement.className = ''
      document.documentElement.removeAttribute('style')
      document.body.className = ''
    })

    it.each([
      [JSON.stringify({ colorScheme: 'dark' }), 'dark'],
      [JSON.stringify({ colorScheme: 'auto' }), 'light dark'],
      [JSON.stringify({}), 'light dark'],
      [null, 'light dark'],
      [JSON.stringify({ colorScheme: 'light' }), ''],
    ])(
      'head script sets color-scheme on <html> for the stored value %s',
      (stored, expected) => {
        const storageMock = vi
          .spyOn(Storage.prototype, 'getItem')
          .mockReturnValue(stored)
        const matchMediaOriginal = window.matchMedia
        window.matchMedia = vi.fn().mockReturnValue({ matches: false })

        eval(getHeadScript('test-scope'))

        expect(
          document.documentElement.style.getPropertyValue('color-scheme')
        ).toBe(expected)

        window.matchMedia = matchMediaOriginal
        storageMock.mockRestore()
      }
    )

    it.each([
      ['carnegie', ''],
      ['ui', 'light dark'],
    ])(
      'head script declares dark support only for brands with dark mode (%s)',
      (brand, expected) => {
        const storageMock = vi
          .spyOn(Storage.prototype, 'getItem')
          .mockReturnValue(JSON.stringify({ brand, colorScheme: 'auto' }))
        const matchMediaOriginal = window.matchMedia
        window.matchMedia = vi.fn().mockReturnValue({ matches: true })

        eval(getHeadScript('test-scope'))

        expect(
          document.documentElement.style.getPropertyValue('color-scheme')
        ).toBe(expected)
        expect(globalThis.__eufemiaColorScheme).toBe('dark')

        window.matchMedia = matchMediaOriginal
        storageMock.mockRestore()
      }
    )

    it('head script treats the scope hash as a plain string', () => {
      const storageMock = vi
        .spyOn(Storage.prototype, 'getItem')
        .mockReturnValue(JSON.stringify({ colorScheme: 'dark' }))
      const scopeHash = "x');globalThis.__scopeHashInjected=1;('"

      eval(getHeadScript(scopeHash))

      expect(globalThis.__scopeHashInjected).toBeUndefined()
      expect(document.documentElement.classList.contains(scopeHash)).toBe(
        true
      )

      storageMock.mockRestore()
    })

    it('head script resolves dark from localStorage', () => {
      const storageMock = vi
        .spyOn(Storage.prototype, 'getItem')
        .mockReturnValue(JSON.stringify({ colorScheme: 'dark' }))

      eval(getHeadScript('test-scope'))

      expect(
        document.documentElement.classList.contains('test-scope')
      ).toBe(true)
      expect(globalThis.__eufemiaColorScheme).toBe('dark')

      storageMock.mockRestore()
    })

    it('head script resolves auto via matchMedia', () => {
      const storageMock = vi
        .spyOn(Storage.prototype, 'getItem')
        .mockReturnValue(JSON.stringify({ colorScheme: 'auto' }))

      const matchMediaOriginal = window.matchMedia
      window.matchMedia = vi.fn().mockReturnValue({ matches: true })

      eval(getHeadScript('test-scope'))

      expect(globalThis.__eufemiaColorScheme).toBe('dark')

      window.matchMedia = matchMediaOriginal
      storageMock.mockRestore()
    })

    it('head script resolves light when matchMedia does not match', () => {
      const storageMock = vi
        .spyOn(Storage.prototype, 'getItem')
        .mockReturnValue(JSON.stringify({}))

      const matchMediaOriginal = window.matchMedia
      window.matchMedia = vi.fn().mockReturnValue({ matches: false })

      eval(getHeadScript('test-scope'))

      expect(globalThis.__eufemiaColorScheme).toBe('light')

      window.matchMedia = matchMediaOriginal
      storageMock.mockRestore()
    })

    it('body script adds color-scheme class to body', () => {
      globalThis.__eufemiaColorScheme = 'dark'

      eval(getBodyScript())

      expect(
        document.body.classList.contains(
          'eufemia-theme__color-scheme--dark'
        )
      ).toBe(true)
    })

    it('body script does nothing when no scheme is set', () => {
      eval(getBodyScript())

      expect(document.body.className).toBe('')
    })

    describe('while the document is still being parsed', () => {
      const lightClass = 'eufemia-theme__color-scheme--light'
      const darkClass = 'eufemia-theme__color-scheme--dark'
      let readyState: ReturnType<typeof vi.spyOn>

      beforeEach(() => {
        readyState = vi
          .spyOn(document, 'readyState', 'get')
          .mockReturnValue('loading')
      })

      afterEach(() => {
        document.dispatchEvent(new Event('DOMContentLoaded'))
        readyState.mockRestore()
        document.body.replaceChildren()
      })

      // MutationObserver records are delivered in a microtask
      const flush = () => new Promise((resolve) => setTimeout(resolve))

      const parse = () => {
        const el = document.createElement('div')
        el.classList.add('eufemia-theme', lightClass)
        document.body.appendChild(el)
        return el
      }

      it('body script swaps server-rendered Theme elements before the content script runs', async () => {
        globalThis.__eufemiaColorScheme = 'dark'

        eval(getBodyScript())
        const el = parse()
        await flush()

        expect(el.classList.contains(darkClass)).toBe(true)
        expect(el.classList.contains(lightClass)).toBe(false)
      })

      it('body script stops swapping when the document has been parsed', async () => {
        globalThis.__eufemiaColorScheme = 'dark'

        eval(getBodyScript())
        document.dispatchEvent(new Event('DOMContentLoaded'))
        const el = parse()
        await flush()

        expect(el.classList.contains(lightClass)).toBe(true)
      })

      it('body script leaves Theme elements alone when the scheme is light', async () => {
        globalThis.__eufemiaColorScheme = 'light'

        eval(getBodyScript())
        const el = parse()
        await flush()

        expect(el.classList.contains(lightClass)).toBe(true)
      })

      it('body script leaves dark Theme elements alone when the stored scheme is unknown', async () => {
        globalThis.__eufemiaColorScheme = 'unknown'

        eval(getBodyScript())
        const el = document.createElement('div')
        el.classList.add('eufemia-theme', darkClass)
        document.body.appendChild(el)
        await flush()

        expect(el.className).toBe(`eufemia-theme ${darkClass}`)
      })
    })

    it('content script swaps light to dark on elements', () => {
      globalThis.__eufemiaColorScheme = 'dark'

      const el = document.createElement('div')
      el.classList.add('eufemia-theme__color-scheme--light')
      document.body.appendChild(el)

      eval(getContentScript())

      expect(
        el.classList.contains('eufemia-theme__color-scheme--dark')
      ).toBe(true)
      expect(
        el.classList.contains('eufemia-theme__color-scheme--light')
      ).toBe(false)

      document.body.removeChild(el)
    })

    it('content script does nothing when scheme is light', () => {
      globalThis.__eufemiaColorScheme = 'light'

      const el = document.createElement('div')
      el.classList.add('eufemia-theme__color-scheme--light')
      document.body.appendChild(el)

      eval(getContentScript())

      expect(
        el.classList.contains('eufemia-theme__color-scheme--light')
      ).toBe(true)

      document.body.removeChild(el)
    })
  })

  describe('React components', () => {
    it('ColorSchemeHeadScript renders a script tag', () => {
      const html = renderToStaticMarkup(
        <ColorSchemeHeadScript scopeHash="test-scope" />
      )

      expect(html).toBe(`<script>${getHeadScript('test-scope')}</script>`)
    })

    it('ColorSchemeBodyFirstScript renders a script tag', () => {
      const html = renderToStaticMarkup(<ColorSchemeBodyFirstScript />)

      expect(html).toBe(`<script>${getBodyScript()}</script>`)
    })

    it('ColorSchemeBodyLastScript renders a script tag', () => {
      const html = renderToStaticMarkup(<ColorSchemeBodyLastScript />)

      expect(html).toBe(`<script>${getContentScript()}</script>`)
    })
  })

  describe('CSP nonce', () => {
    it.each([
      ['ColorSchemeHeadScript', ColorSchemeHeadScript],
      ['ColorSchemeBodyFirstScript', ColorSchemeBodyFirstScript],
      ['ColorSchemeBodyLastScript', ColorSchemeBodyLastScript],
    ])(
      '%s forwards the nonce to the server-rendered markup',
      (_, Component) => {
        const html = renderToStaticMarkup(<Component nonce="test-nonce" />)

        expect(html).toContain('<script nonce="test-nonce">')
      }
    )

    it.each([
      ['ColorSchemeHeadScript', ColorSchemeHeadScript],
      ['ColorSchemeBodyFirstScript', ColorSchemeBodyFirstScript],
      ['ColorSchemeBodyLastScript', ColorSchemeBodyLastScript],
    ])(
      '%s omits the nonce attribute when none is given',
      (_, Component) => {
        const html = renderToStaticMarkup(<Component />)

        expect(html).toContain('<script>')
        expect(html).not.toContain('nonce')
      }
    )

    it('forwards other script attributes', () => {
      const html = renderToStaticMarkup(
        <ColorSchemeHeadScript id="color-scheme" data-testid="head" />
      )

      expect(html).toContain('id="color-scheme"')
      expect(html).toContain('data-testid="head"')
    })

    it('does not forward scopeHash to the rendered tag', () => {
      const html = renderToStaticMarkup(
        <ColorSchemeHeadScript scopeHash="test-scope" nonce="abc" />
      )

      expect(html).toContain('nonce="abc"')
      expect(html).not.toContain('scopeHash')
      expect(html).not.toContain('scopehash')
      expect(html).toContain("classList.add('test-scope')")
    })

    it('keeps the script content when a caller passes their own', () => {
      const overrides = {
        dangerouslySetInnerHTML: { __html: 'alert(1)' },
      } as unknown as ColorSchemeHeadScriptProps

      const html = renderToStaticMarkup(
        <ColorSchemeHeadScript {...overrides} />
      )

      expect(html).not.toContain('alert(1)')
      expect(html).toContain("localStorage.getItem('eufemia-theme')")
    })

    it('cannot close the script tag through the scope hash', () => {
      const html = renderToStaticMarkup(
        <ColorSchemeHeadScript scopeHash="a</script><script>alert(1)</script>" />
      )

      expect(html.match(/<\/script/g)).toHaveLength(1)
      expect(html).not.toContain('<script>alert(1)')
    })
  })

  describe('ColorSchemeScriptUtils', () => {
    // The portal's Vite config imports this module at config-load time, where
    // an import chain reaching build info fails to resolve.
    it('stays free of imports', () => {
      const source = readFileSync(
        path.resolve(__dirname, '../ColorSchemeScriptUtils.ts'),
        'utf-8'
      )

      expect(source).not.toMatch(/^\s*import\s/m)
      expect(source).not.toMatch(/\brequire\(/)
    })
  })
})
