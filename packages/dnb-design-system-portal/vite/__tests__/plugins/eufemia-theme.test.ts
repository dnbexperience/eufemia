import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type * as EufemiaPrebuildModule from '../../client/plugins/eufemia-prebuild'
import type * as GlobbyModule from 'globby'
import {
  getHeadScript,
  getBodyScript,
} from '@dnb/eufemia/src/shared/ColorSchemeScriptUtils'
import eufemiaThemePlugin, {
  getDefaultConfig,
} from '../../client/plugins/eufemia-theme'

describe('eufemia-theme plugin', () => {
  describe('getDefaultConfig', () => {
    it('returns the expected default themes', () => {
      const config = getDefaultConfig()
      expect(Object.keys(config.themes)).toEqual([
        'ui',
        'sbanken',
        'eiendom',
        'carnegie',
        'coconut',
        'birdhouse',
      ])
    })

    it('has ui as the default theme', () => {
      const config = getDefaultConfig()
      expect(config.defaultTheme).toBe('ui')
    })

    it('includes the expected file glob patterns', () => {
      const config = getDefaultConfig()

      // Anchored patterns, so globby does not walk the whole package.
      expect(config.filesGlobs).toEqual([
        'src/style/dnb-ui-core.scss',
        'src/style/themes/**/*-theme-{basis,components,dark-mode}.scss',
        'src/extensions/payment-card/**/dnb-*.scss',
      ])
    })

    it('uses build style globs when prebuild styles are requested', () => {
      const config = getDefaultConfig(true)

      expect(config.filesGlobs).toContain('build/style/dnb-ui-core.scss')
      expect(config.filesGlobs).toContain(
        'build/style/themes/**/*-theme-{basis,components,dark-mode}.scss'
      )
      expect(config.filesGlobs).toContain(
        'build/extensions/payment-card/**/dnb-*.scss'
      )
    })

    it('has theme matchers for extracting theme names', () => {
      const config = getDefaultConfig()
      expect(config.themeMatchers).toHaveLength(2)

      const match1 = '/themes/ui-theme-components.scss'.match(
        config.themeMatchers[0]
      )
      expect(match1?.[1]).toBe('components')

      const match2 = '/themes/sbanken/something.scss'.match(
        config.themeMatchers[1]
      )
      expect(match2?.[1]).toBe('sbanken')
    })
  })

  describe('plugin interface', () => {
    it('includes theme imports from hidden worktree paths', async () => {
      vi.resetModules()
      vi.doMock('globby', async () => {
        const actual = await vi.importActual<typeof GlobbyModule>('globby')
        return {
          ...actual,
          sync: () => [
            '/mock/.codex/worktrees/demo/packages/dnb-eufemia/src/style/themes/ui/ui-theme-components.scss',
          ],
        }
      })
      try {
        const { default: createThemePlugin } =
          await import('../../client/plugins/eufemia-theme')
        const plugin = createThemePlugin()
        const load = plugin.load as (id: string) => string | undefined
        expect(load('\0virtual:eufemia-theme-ui')).toContain(
          "import '/mock/.codex/"
        )
      } finally {
        vi.doUnmock('globby')
        vi.resetModules()
      }
    })

    it('returns a plugin with the correct name', () => {
      const plugin = eufemiaThemePlugin()
      expect(plugin.name).toBe('vite-plugin-eufemia-theme')
    })

    it('resolves the virtual module ID', () => {
      const plugin = eufemiaThemePlugin()
      const resolveId = plugin.resolveId as (
        id: string
      ) => string | undefined
      expect(resolveId('virtual:eufemia-theme-styles')).toBe(
        '\0virtual:eufemia-theme-styles'
      )
      expect(resolveId('other-module')).toBeUndefined()
    })

    it('resolves per-theme virtual module IDs', () => {
      const plugin = eufemiaThemePlugin()
      const resolveId = plugin.resolveId as (
        id: string
      ) => string | undefined
      expect(resolveId('virtual:eufemia-theme-ui')).toBe(
        '\0virtual:eufemia-theme-ui'
      )
      expect(resolveId('virtual:eufemia-theme-sbanken')).toBe(
        '\0virtual:eufemia-theme-sbanken'
      )
      expect(resolveId('virtual:eufemia-theme-eiendom')).toBe(
        '\0virtual:eufemia-theme-eiendom'
      )
      expect(resolveId('virtual:eufemia-theme-carnegie')).toBe(
        '\0virtual:eufemia-theme-carnegie'
      )
      expect(resolveId('virtual:eufemia-theme-coconut')).toBe(
        '\0virtual:eufemia-theme-coconut'
      )
    })

    it('generates dev mode style code from load()', () => {
      const plugin = eufemiaThemePlugin()
      const load = plugin.load as (id: string) => string | undefined
      const code = load('\0virtual:eufemia-theme-styles')

      expect(code).toBeDefined()
      expect(code).toContain('__EUFEMIA_THEME_FILES__')
      expect(code).toContain('__EUFEMIA_THEME_NAMES__')
      expect(code).toContain('__EUFEMIA_DEFAULT_THEME__')
      expect(code).toContain('applyThemeStyles')
    })

    it('generates build mode style code after configResolved', () => {
      const plugin = eufemiaThemePlugin()

      // Simulate build mode
      const configResolved = plugin.configResolved as (config: {
        command: string
      }) => void
      configResolved({ command: 'build' })

      const load = plugin.load as (id: string) => string | undefined
      const code = load('\0virtual:eufemia-theme-styles')

      expect(code).toBeDefined()
      // Build mode should NOT have dev-mode style toggling
      expect(code).not.toContain('applyThemeStyles')
      expect(code).not.toContain('__EUFEMIA_THEME_FILES__')
      // Build mode should have lazy loaders for ALL themes including default
      expect(code).toContain('__loadEufemiaTheme')
      expect(code).toContain("import('virtual:eufemia-theme-ui')")
      expect(code).toContain("import('virtual:eufemia-theme-sbanken')")
      expect(code).toContain("import('virtual:eufemia-theme-eiendom')")
      expect(code).toContain("import('virtual:eufemia-theme-carnegie')")
      expect(code).toContain("import('virtual:eufemia-theme-coconut')")
      // Build mode should disable old theme CSS when switching
      expect(code).toContain('themeLinks')
      expect(code).toContain('.disabled')
      // Build mode should add theme class to <body> for portal CSS cascade
      expect(code).toContain('eufemia-theme__')
      expect(code).toContain('document.body')
      // Build mode should auto-load the initial theme on startup
      expect(code).toContain('localStorage')
      // Build mode should wait for CSS load event before disabling old theme
      expect(code).toContain('addEventListener')
      expect(code).toContain("'load'")
      // Build mode should have an activateTheme helper
      expect(code).toContain('activateTheme')
      // Build mode should check link.sheet for already-loaded CSS
      expect(code).toContain('.sheet')
      // Build mode should pick up all pre-injected theme links
      expect(code).toContain(
        "querySelectorAll('link[data-eufemia-theme]')"
      )
    })

    it('uses build style imports in build mode when a prebuild exists', async () => {
      vi.resetModules()

      vi.doMock('../../client/plugins/eufemia-prebuild', async () => {
        const actual = await vi.importActual<typeof EufemiaPrebuildModule>(
          '../../client/plugins/eufemia-prebuild'
        )

        return {
          ...actual,
          hasPrebuild: () => true,
        }
      })

      vi.doMock('globby', async () => {
        const actual = await vi.importActual<typeof GlobbyModule>('globby')

        return {
          ...actual,
          sync: vi.fn((pattern: string) => {
            const normalized = pattern.replace(/\\/g, '/')

            if (normalized.includes('/build/style/dnb-ui-core.scss')) {
              return ['/mock/build/style/dnb-ui-core.scss']
            }

            if (
              normalized.includes(
                '/build/extensions/payment-card/**/dnb-*.scss'
              )
            ) {
              return [
                '/mock/build/extensions/payment-card/style/dnb-payment-card.scss',
              ]
            }

            return []
          }),
        }
      })

      try {
        const { default: createThemePlugin } =
          await import('../../client/plugins/eufemia-theme')
        const plugin = createThemePlugin()

        const configResolved = plugin.configResolved as (config: {
          command: string
        }) => void
        configResolved({ command: 'build' })

        const load = plugin.load as (id: string) => string | undefined
        const code = load('\0virtual:eufemia-theme-styles')

        expect(code).toContain('/build/style/')
        expect(code).not.toContain('/src/style/')
      } finally {
        vi.doUnmock('../../client/plugins/eufemia-prebuild')
        vi.doUnmock('globby')
        vi.resetModules()
      }
    })

    it('generates per-theme module code', () => {
      const plugin = eufemiaThemePlugin()
      const load = plugin.load as (id: string) => string | undefined
      const code = load('\0virtual:eufemia-theme-sbanken')

      expect(code).toBeDefined()
      expect(code).toContain('sbanken')
      // Should only import sbanken files, not other themes
      expect(code).not.toContain('/themes/eiendom/')
      expect(code).not.toContain('carnegie')
    })

    it('loads independent Coconut styles', () => {
      const plugin = eufemiaThemePlugin()
      const load = plugin.load as (id: string) => string | undefined
      const code = load('\0virtual:eufemia-theme-coconut')

      for (const part of ['basis', 'components', 'dark-mode']) {
        expect(code).toContain('/coconut/coconut-theme-' + part + '.scss')
      }
      expect(code).not.toContain('/sbanken/')
    })

    it('loads independent Birdhouse styles', () => {
      const plugin = eufemiaThemePlugin()
      const load = plugin.load as (id: string) => string | undefined
      const code = load('\0virtual:eufemia-theme-birdhouse')

      for (const part of ['basis', 'components', 'dark-mode']) {
        expect(code).toContain(
          '/birdhouse/birdhouse-theme-' + part + '.scss'
        )
      }
      expect(code).not.toContain('/eiendom/')
    })

    it('returns nothing for non-virtual module IDs', () => {
      const plugin = eufemiaThemePlugin()
      const load = plugin.load as (id: string) => string | undefined
      expect(load('other-id')).toBeUndefined()
    })

    it('injects text scale before the body content', () => {
      const plugin = eufemiaThemePlugin()
      const transformIndexHtml = plugin.transformIndexHtml as (
        html: string
      ) => string
      const html = transformIndexHtml(
        '<html><head></head><body class="dnb-page-background"></body></html>'
      )

      expect(html).toContain('data-eufemia-text-scale')
      expect(html.indexOf('data-eufemia-text-scale')).toBeLessThan(
        html.indexOf('</head>')
      )
    })

    // Fails if the plugin goes back to a local copy of the scripts.
    it('injects the shared color-scheme scripts using the portal scope', () => {
      const plugin = eufemiaThemePlugin()
      const transformIndexHtml = plugin.transformIndexHtml as (
        html: string
      ) => string
      const html = transformIndexHtml(
        '<html><head></head><body class="dnb-page-background"></body></html>'
      )

      expect(html).toContain(
        getHeadScript('eufemia-scope--portal', ['carnegie'])
      )
      expect(html).toContain("setProperty('color-scheme','light only')")
      expect(html).toContain(getBodyScript())
    })
  })

  describe('dev mode applyThemeStyles behavior', () => {
    beforeEach(() => {
      document.body.className = ''
      localStorage.clear()
      delete (window as any).__applyEufemiaThemeStyles__
      delete (window as any).__EUFEMIA_THEME_FILES__
      delete (window as any).__EUFEMIA_THEME_NAMES__
      delete (window as any).__EUFEMIA_DEFAULT_THEME__
    })

    afterEach(() => {
      delete (window as any).__applyEufemiaThemeStyles__
      delete (window as any).__EUFEMIA_THEME_FILES__
      delete (window as any).__EUFEMIA_THEME_NAMES__
      delete (window as any).__EUFEMIA_DEFAULT_THEME__
    })

    it('adds brand class to body when switching themes', () => {
      const plugin = eufemiaThemePlugin()
      const load = plugin.load as (id: string) => string | undefined
      const code = load('\0virtual:eufemia-theme-styles') || ''

      // Strip import statements and requestAnimationFrame to eval safely
      const evalCode = code
        .replace(/import '[^']+';/g, '')
        .replace(/requestAnimationFrame\(\(\) => \{/, '{')
        .replace(/\}\);(\s*\})/, '}$1')
      const fn = new Function(evalCode)
      fn()

      const applyThemeStyles = (window as any).__applyEufemiaThemeStyles__
      expect(applyThemeStyles).toBeDefined()

      applyThemeStyles('sbanken')
      expect(
        document.body.classList.contains('eufemia-theme__sbanken')
      ).toBe(true)
    })

    it('replaces previous brand class when switching themes', () => {
      const plugin = eufemiaThemePlugin()
      const load = plugin.load as (id: string) => string | undefined
      const code = load('\0virtual:eufemia-theme-styles') || ''

      const evalCode = code
        .replace(/import '[^']+';/g, '')
        .replace(/requestAnimationFrame\(\(\) => \{/, '{')
        .replace(/\}\);(\s*\})/, '}$1')
      const fn = new Function(evalCode)
      fn()

      const applyThemeStyles = (window as any).__applyEufemiaThemeStyles__
      applyThemeStyles('sbanken')
      expect(
        document.body.classList.contains('eufemia-theme__sbanken')
      ).toBe(true)

      applyThemeStyles('eiendom')
      expect(
        document.body.classList.contains('eufemia-theme__eiendom')
      ).toBe(true)
      expect(
        document.body.classList.contains('eufemia-theme__sbanken')
      ).toBe(false)
    })

    it('preserves color-scheme class when switching brands', () => {
      document.body.classList.add('eufemia-theme__color-scheme--dark')

      const plugin = eufemiaThemePlugin()
      const load = plugin.load as (id: string) => string | undefined
      const code = load('\0virtual:eufemia-theme-styles') || ''

      const evalCode = code
        .replace(/import '[^']+';/g, '')
        .replace(/requestAnimationFrame\(\(\) => \{/, '{')
        .replace(/\}\);(\s*\})/, '}$1')
      const fn = new Function(evalCode)
      fn()

      const applyThemeStyles = (window as any).__applyEufemiaThemeStyles__
      applyThemeStyles('sbanken')

      expect(
        document.body.classList.contains('eufemia-theme__sbanken')
      ).toBe(true)
      expect(
        document.body.classList.contains(
          'eufemia-theme__color-scheme--dark'
        )
      ).toBe(true)
    })
  })

  describe('build mode __loadEufemiaTheme behavior', () => {
    let code: string

    beforeEach(() => {
      const plugin = eufemiaThemePlugin()
      const configResolved = plugin.configResolved as (config: {
        command: string
      }) => void
      configResolved({ command: 'build' })

      const load = plugin.load as (id: string) => string | undefined
      code = load('\0virtual:eufemia-theme-styles') || ''

      // Clean up DOM and globals between tests
      document.body.className = ''
      document.head.innerHTML = ''
      localStorage.clear()
      delete globalThis.__loadEufemiaTheme
    })

    afterEach(() => {
      delete globalThis.__loadEufemiaTheme
    })

    function createMockLink(
      themeName: string,
      opts?: { loaded?: boolean }
    ) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.setAttribute('data-eufemia-theme', themeName)
      link.href = `/assets/_virtual_eufemia-theme-${themeName}-abc123.css`
      if (opts?.loaded === false) {
        // Simulate a link that hasn't loaded yet (sheet is null)
        Object.defineProperty(link, 'sheet', {
          value: null,
          writable: true,
        })
      } else {
        Object.defineProperty(link, 'sheet', {
          value: {},
          writable: true,
        })
      }
      document.head.appendChild(link)
      return link
    }

    it('waits for pre-injected theme CSS to load before disabling the old theme', async () => {
      const uiLink = createMockLink('ui')
      const sbankenLink = createMockLink('sbanken', { loaded: false })
      sbankenLink.disabled = true

      // Evaluate the virtual module code with mock loaders
      const loaderSpy = vi.fn()
      const evalCode = code
        .replace(/import\([^)]+\)/g, '(loaderSpy(), Promise.resolve())')
        .replace(/import '[^']+';/g, '')
      const fn = new Function('loaderSpy', evalCode)
      fn(loaderSpy)

      const loadPromise = (window as any).__loadEufemiaTheme('sbanken')

      expect(loaderSpy).not.toHaveBeenCalled()
      expect(uiLink.disabled).toBe(false)
      expect(sbankenLink.disabled).toBe(false)

      sbankenLink.dispatchEvent(new Event('load'))

      await loadPromise

      expect(loaderSpy).not.toHaveBeenCalled()
      expect(sbankenLink.disabled).toBe(false)
      expect(uiLink.disabled).toBe(true)
      expect(
        document.body.classList.contains('eufemia-theme__sbanken')
      ).toBe(true)
    })

    it('assigns a deferred theme URL when switching to it', async () => {
      const uiLink = createMockLink('ui')
      const sbankenLink = createMockLink('sbanken', { loaded: false })
      const href = sbankenLink.getAttribute('href')
      sbankenLink.removeAttribute('href')
      sbankenLink.dataset.eufemiaHref = href
      sbankenLink.disabled = true

      const evalCode = code
        .replace(/import\([^)]+\)/g, 'Promise.resolve()')
        .replace(/import '[^']+';/g, '')
      new Function(evalCode)()

      const loaded = (window as any).__loadEufemiaTheme('sbanken')
      expect(sbankenLink.getAttribute('href')).toBe(href)
      expect(uiLink.disabled).toBe(false)
      sbankenLink.dispatchEvent(new Event('load'))
      await loaded
      expect(uiLink.disabled).toBe(true)
      expect(sbankenLink.disabled).toBe(false)
    })

    it('keeps the latest brand when earlier CSS finishes afterward', async () => {
      createMockLink('ui')
      const sbanken = createMockLink('sbanken', { loaded: false })
      const carnegie = createMockLink('carnegie', { loaded: false })
      const evalCode = code
        .replace(/import\([^)]+\)/g, 'Promise.resolve()')
        .replace(/import '[^']+';/g, '')
      new Function(evalCode)()
      const first = window.__loadEufemiaTheme('sbanken')
      const last = window.__loadEufemiaTheme('carnegie')
      carnegie.dispatchEvent(new Event('load'))
      await last
      sbanken.dispatchEvent(new Event('load'))
      await first
      expect(
        document.body.classList.contains('eufemia-theme__carnegie')
      ).toBe(true)
      expect(sbanken.disabled).toBe(true)
      expect(carnegie.disabled).toBe(false)
    })

    it('activates a pre-injected loaded theme immediately without import()', async () => {
      const uiLink = createMockLink('ui')
      const sbankenLink = createMockLink('sbanken')
      sbankenLink.disabled = true

      const loaderSpy = vi.fn()
      const evalCode = code
        .replace(/import\([^)]+\)/g, '(loaderSpy(), Promise.resolve())')
        .replace(/import '[^']+';/g, '')
      const fn = new Function('loaderSpy', evalCode)
      fn(loaderSpy)

      await (window as any).__loadEufemiaTheme('sbanken')

      expect(loaderSpy).not.toHaveBeenCalled()
      expect(sbankenLink.disabled).toBe(false)
      expect(uiLink.disabled).toBe(true)
      expect(
        document.body.classList.contains('eufemia-theme__sbanken')
      ).toBe(true)
    })

    it('waits for CSS load event before disabling old theme', async () => {
      const uiLink = createMockLink('ui')

      // The new theme link will be "injected" by the import() mock
      let resolveImport: () => void
      const importPromise = new Promise<void>((r) => {
        resolveImport = r
      })

      const evalCode = code
        .replace(
          /import\('virtual:eufemia-theme-sbanken'\)/,
          'importPromise'
        )
        .replace(/import\([^)]+\)/g, 'Promise.resolve()')
        .replace(/import '[^']+';/g, '')
      const fn = new Function('importPromise', evalCode)
      fn(importPromise)

      // Create the sbanken link that the "import" will inject
      const sbankenLink = document.createElement('link')
      sbankenLink.rel = 'stylesheet'
      sbankenLink.href = '/assets/_virtual_eufemia-theme-sbanken-xyz.css'
      // Simulate unloaded state
      Object.defineProperty(sbankenLink, 'sheet', {
        value: null,
        writable: true,
        configurable: true,
      })
      document.head.appendChild(sbankenLink)

      // Start theme switch
      const loadPromise = (window as any).__loadEufemiaTheme('sbanken')

      // Resolve the import — link is in DOM but not yet loaded
      resolveImport!()
      await importPromise

      // Allow microtasks to process
      await new Promise((r) => setTimeout(r, 0))

      // Old theme should still be active (waiting for load event)
      expect(uiLink.disabled).toBe(false)

      // Simulate CSS fully loaded
      sbankenLink.dispatchEvent(new Event('load'))

      await loadPromise

      // Now old theme should be disabled
      expect(uiLink.disabled).toBe(true)
      expect(sbankenLink.disabled).toBe(false)
      expect(
        document.body.classList.contains('eufemia-theme__sbanken')
      ).toBe(true)
    })

    it('activates immediately when link.sheet is already set', async () => {
      const uiLink = createMockLink('ui')

      const evalCode = code
        .replace(/import\([^)]+\)/g, 'Promise.resolve()')
        .replace(/import '[^']+';/g, '')
      const fn = new Function(evalCode)
      fn()

      // Create a sbanken link with a truthy sheet (simulates cached CSS)
      const sbankenLink = document.createElement('link')
      sbankenLink.rel = 'stylesheet'
      sbankenLink.href = '/assets/_virtual_eufemia-theme-sbanken-xyz.css'
      // jsdom doesn't set sheet, so mock it as truthy
      Object.defineProperty(sbankenLink, 'sheet', {
        value: {},
        configurable: true,
      })
      document.head.appendChild(sbankenLink)

      await (window as any).__loadEufemiaTheme('sbanken')

      expect(uiLink.disabled).toBe(true)
      expect(sbankenLink.disabled).toBe(false)
    })
  })

  // Run before hydration; must resolve the brand like the runtime handler,
  // or the visitor sees the wrong theme until hydration corrects it.
  describe('startup brand resolution', () => {
    beforeEach(() => {
      document.body.className = ''
      document.head.innerHTML = ''
      localStorage.clear()
      delete (window as any).__applyEufemiaThemeStyles__
      delete globalThis.__loadEufemiaTheme
    })

    afterEach(() => {
      delete (window as any).__applyEufemiaThemeStyles__
      delete globalThis.__loadEufemiaTheme
    })

    function runDevStartup() {
      const plugin = eufemiaThemePlugin()
      const load = plugin.load as (id: string) => string | undefined
      const code = load('\0virtual:eufemia-theme-styles') || ''

      // Assert the rewrite target still exists; otherwise the unwrap below
      // silently no-ops and the test would pass for the wrong reason.
      expect(
        code,
        'dev startup no longer wraps the first load in `requestAnimationFrame(() => {`, so the unwrap below is dead — update it'
      ).toContain('requestAnimationFrame(() => {')

      // Unwrap the first-load requestAnimationFrame so its callback runs sync.
      const evalCode = code
        .replace(/import '[^']+';/g, '')
        .replace(/requestAnimationFrame\(\(\) => \{/, '{')
        .replace(/\}\);(\s*\})/, '}$1')

      new Function(evalCode)()
    }

    function runBuildStartup() {
      const plugin = eufemiaThemePlugin()
      const configResolved = plugin.configResolved as (config: {
        command: string
      }) => void
      configResolved({ command: 'build' })

      const load = plugin.load as (id: string) => string | undefined
      const code = load('\0virtual:eufemia-theme-styles') || ''

      const startupSpy = vi.fn()
      const evalCode = code
        .replace(/import\([^)]+\)/g, 'Promise.resolve()')
        .replace(/import '[^']+';/g, '')
        .replace(
          'window.__loadEufemiaTheme(initial)',
          'startupSpy(initial)'
        )

      // Assert the substitution applied, else the real loader runs, not the spy.
      expect(evalCode, 'build startup call was not substituted').toContain(
        'startupSpy(initial)'
      )

      new Function('startupSpy', evalCode)(startupSpy)

      return startupSpy
    }

    it('dev mode applies a brand-only payload before hydration', () => {
      localStorage.setItem(
        'eufemia-theme',
        JSON.stringify({ brand: 'carnegie' })
      )

      runDevStartup()

      expect(
        document.body.classList.contains('eufemia-theme__carnegie')
      ).toBe(true)
      expect(document.body.classList.contains('eufemia-theme__ui')).toBe(
        false
      )
    })

    it('dev mode still applies a legacy name-only payload', () => {
      localStorage.setItem(
        'eufemia-theme',
        JSON.stringify({ name: 'eiendom' })
      )

      runDevStartup()

      expect(
        document.body.classList.contains('eufemia-theme__eiendom')
      ).toBe(true)
    })

    it('build mode loads a brand-only payload before hydration', () => {
      localStorage.setItem(
        'eufemia-theme',
        JSON.stringify({ brand: 'carnegie' })
      )

      expect(runBuildStartup()).toHaveBeenCalledWith('carnegie')
    })

    it('build mode still loads a legacy name-only payload', () => {
      localStorage.setItem(
        'eufemia-theme',
        JSON.stringify({ name: 'eiendom' })
      )

      expect(runBuildStartup()).toHaveBeenCalledWith('eiendom')
    })

    it('prefers brand over the deprecated name in both modes', () => {
      localStorage.setItem(
        'eufemia-theme',
        JSON.stringify({ brand: 'carnegie', name: 'eiendom' })
      )

      expect(runBuildStartup()).toHaveBeenCalledWith('carnegie')

      runDevStartup()
      expect(
        document.body.classList.contains('eufemia-theme__carnegie')
      ).toBe(true)
    })
  })
})
