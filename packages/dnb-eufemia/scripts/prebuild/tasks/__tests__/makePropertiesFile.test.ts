import makePropertiesFile, {
  extractReferencedCssVariables,
  transformFigmaAlias,
  transformFigmaValue,
  transformFigmaPath,
  transformNamespace,
  generateCSSVariablesFromTokenList,
  convertToTokenList,
  syncTypographyProperties,
  getTypographyFontProperties,
  makeTypographyPropertiesSCSS,
  makeExpressiveColorSCSS,
  generateColorMixFallback,
  readLockedTokens,
} from '../makePropertiesFile'
import { log } from '../../../lib'
import {
  expressiveStylePaths,
  expressiveTokenFileName,
} from '../../../figma/expressiveColors'

const colorsVariableSetId =
  'VariableCollectionId:e5cc40ef8bbcdb0b7df7793463523846b0a81d09/6948:19'
const sizesVariableSetId =
  'VariableCollectionId:fdb352a465b863aaf7567ea04748cb7e057d7b63/5552:1025'
const typographyVariableSetId =
  'VariableCollectionId:d00e91884fb9b3877858490e6b8fd6fcb0c60111/5552:1045'
const brandVariableSetId =
  'VariableCollectionId:ce0e9fe2c86d01fffb6dda76c528754bcd1454ca/-1:-1'

describe('makePropertiesFile', () => {
  const global = {
    ui: null,
    sbanken: null,
    carnegie: null,
    uiTokens: null,
    uiTokensDark: null,
    sbankenTokens: null,
    sbankenTokensDark: null,
    // @deprecated Transitional "coconut" brand, removed later
    coconutTokens: null,
    // @deprecated Transitional "coconut" brand, removed later
    coconutTokensDark: null,
    carnegieTokens: null,
    birdhouseTokens: null,
    birdhouseTokensDark: null,
    birdhouseFoundation: null,
    uiFoundation: null,
    sbankenFoundation: null,
    // @deprecated Transitional "coconut" brand, removed later
    coconutFoundation: null,
    carnegieFoundation: null,
    uiTokensTailwind: null,
    uiTokensDarkTailwind: null,
    sbankenTokensTailwind: null,
    sbankenTokensDarkTailwind: null,
    // @deprecated Transitional "coconut" brand, removed later
    coconutTokensTailwind: null,
    // @deprecated Transitional "coconut" brand, removed later
    coconutTokensDarkTailwind: null,
    carnegieTokensTailwind: null,
  }

  beforeAll(async () => {
    await makePropertiesFile()

    const fs = await import('fs')
    const path = await import('path')

    global.ui = fs.readFileSync(
      path.resolve('src/style/themes/ui/properties.ts'),
      'utf-8'
    )
    global.sbanken = fs.readFileSync(
      path.resolve('src/style/themes/sbanken/properties.ts'),
      'utf-8'
    )
    global.carnegie = fs.readFileSync(
      path.resolve('src/style/themes/carnegie/properties.ts'),
      'utf-8'
    )

    global.uiTokens = fs.readFileSync(
      path.resolve('src/style/themes/ui/tokens.scss'),
      'utf-8'
    )
    global.uiTokensDark = fs.readFileSync(
      path.resolve('src/style/themes/ui/tokens-dark.scss'),
      'utf-8'
    )
    global.uiFoundation = fs.readFileSync(
      path.resolve('src/style/themes/ui/foundation.scss'),
      'utf-8'
    )
    global.sbankenTokens = fs.readFileSync(
      path.resolve('src/style/themes/sbanken/tokens.scss'),
      'utf-8'
    )
    global.sbankenTokensDark = fs.readFileSync(
      path.resolve('src/style/themes/sbanken/tokens-dark.scss'),
      'utf-8'
    )
    global.sbankenFoundation = fs.readFileSync(
      path.resolve('src/style/themes/sbanken/foundation.scss'),
      'utf-8'
    )
    global.coconutTokens = fs.readFileSync(
      path.resolve('src/style/themes/coconut/tokens.scss'),
      'utf-8'
    )
    global.coconutTokensDark = fs.readFileSync(
      path.resolve('src/style/themes/coconut/tokens-dark.scss'),
      'utf-8'
    )
    global.coconutFoundation = fs.readFileSync(
      path.resolve('src/style/themes/coconut/foundation.scss'),
      'utf-8'
    )
    global.birdhouseTokens = fs.readFileSync(
      path.resolve('src/style/themes/birdhouse/tokens.scss'),
      'utf-8'
    )
    global.birdhouseTokensDark = fs.readFileSync(
      path.resolve('src/style/themes/birdhouse/tokens-dark.scss'),
      'utf-8'
    )
    global.birdhouseFoundation = fs.readFileSync(
      path.resolve('src/style/themes/birdhouse/foundation.scss'),
      'utf-8'
    )
    global.carnegieTokens = fs.readFileSync(
      path.resolve('src/style/themes/carnegie/tokens.scss'),
      'utf-8'
    )
    global.carnegieFoundation = fs.readFileSync(
      path.resolve('src/style/themes/carnegie/foundation.scss'),
      'utf-8'
    )

    global.uiTokensTailwind = fs.readFileSync(
      path.resolve('src/style/themes/ui/tokens-tailwind.css'),
      'utf-8'
    )
    global.uiTokensDarkTailwind = fs.readFileSync(
      path.resolve('src/style/themes/ui/tokens-dark-tailwind.css'),
      'utf-8'
    )
    global.sbankenTokensTailwind = fs.readFileSync(
      path.resolve('src/style/themes/sbanken/tokens-tailwind.css'),
      'utf-8'
    )
    global.sbankenTokensDarkTailwind = fs.readFileSync(
      path.resolve('src/style/themes/sbanken/tokens-dark-tailwind.css'),
      'utf-8'
    )
    global.coconutTokensTailwind = fs.readFileSync(
      path.resolve('src/style/themes/coconut/tokens-tailwind.css'),
      'utf-8'
    )
    global.coconutTokensDarkTailwind = fs.readFileSync(
      path.resolve('src/style/themes/coconut/tokens-dark-tailwind.css'),
      'utf-8'
    )
    global.carnegieTokensTailwind = fs.readFileSync(
      path.resolve('src/style/themes/carnegie/tokens-tailwind.css'),
      'utf-8'
    )
  })

  it('loads every shipped palette and resolves the colors used by the contrast checks', async () => {
    const path = await import('path')
    const { loadTokenModes, contrastRatio } =
      await import('../../../figma/tokenReview')
    const modes = loadTokenModes(
      path.resolve(__dirname, '../../../../../..')
    )
    expect(modes.map(({ name }) => name)).toEqual([
      'DNB light',
      'DNB dark',
      'Sbanken light',
      'Sbanken dark',
      // @deprecated Transitional "coconut" brand
      'Coconut light',
      // @deprecated Transitional "coconut" brand
      'Coconut dark',
      'Carnegie light',
      'Eiendom light',
      'Eiendom dark',
      'Birdhouse light',
      'Birdhouse dark',
    ])
    for (const { tokens } of modes) {
      const ratio = contrastRatio(
        tokens['--token-color-text-error'],
        tokens['--token-color-background-neutral-subtle'],
        tokens['--token-color-background-page-background']
      )
      expect(ratio).toBeGreaterThan(1)
      expect(ratio).toBeLessThanOrEqual(21)
    }
  })

  it.each(['action-focus', 'action'])(
    'keeps Birdhouse dark %s visible on neutral surfaces',
    async (stroke) => {
      const path = await import('path')
      const { loadTokenModes, contrastRatio } =
        await import('../../../figma/tokenReview')
      const { tokens } = loadTokenModes(
        path.resolve(__dirname, '../../../../../..')
      ).find(({ name }) => name === 'Birdhouse dark')

      for (const background of [
        'neutral',
        'neutral-subtle',
        'neutral-base',
      ]) {
        expect(
          contrastRatio(
            tokens['--token-color-stroke-' + stroke],
            tokens['--token-color-background-' + background],
            tokens['--token-color-background-page-background']
          )
        ).toBeGreaterThanOrEqual(3)
      }
    }
  )

  it('keeps dark error text readable on the surfaces it is used on', async () => {
    const path = await import('path')
    const { loadTokenModes, contrastRatio } =
      await import('../../../figma/tokenReview')

    // Normal text needs 4.5:1. Only the surfaces an error message is
    // placed on are checked, so the palette can change freely as long as
    // the text stays readable.
    const backgrounds = [
      '--token-color-background-neutral',
      '--token-color-background-neutral-subtle',
    ]

    const modes = loadTokenModes(
      path.resolve(__dirname, '../../../../../..')
    ).filter(({ name }) => name.endsWith(' dark'))

    expect(modes.length).toBeGreaterThan(0)

    for (const { name, tokens } of modes) {
      for (const background of backgrounds) {
        const ratio = contrastRatio(
          tokens['--token-color-text-error'],
          tokens[background],
          tokens['--token-color-background-page-background']
        )

        expect({
          mode: name,
          background,
          ratio: ratio >= 4.5,
        }).toEqual({ mode: name, background, ratio: true })
      }
    }
  })

  it('rejects a lock entry without a declaration', async () => {
    const { mkdtempSync, writeFileSync } = await import('fs')
    const { tmpdir } = await import('os')
    const path = await import('path')
    const lockPath = path.join(
      mkdtempSync(path.join(tmpdir(), 'lock-')),
      'makeProperties.lock.json'
    )

    expect(readLockedTokens(lockPath)).toEqual([])

    writeFileSync(
      lockPath,
      JSON.stringify([
        { theme: 'DNB light', token: '--token-color-icon-info' },
      ])
    )
    expect(() => readLockedTokens(lockPath)).toThrow(
      'The lock entry for --token-color-icon-info in DNB light has no declaration'
    )
  })

  it('restores the written files when a run fails', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const outputPath = path.resolve(
      'src/style/themes/ui/tokens-tailwind.css'
    )
    const original = fs.readFileSync(outputPath, 'utf-8')
    // Fails after the token files are written, in the last step
    const start = vi.spyOn(log, 'start').mockImplementation((message) => {
      if (message.includes('transforming style modules')) {
        throw new Error('Failing run')
      }

      return log
    })

    try {
      fs.writeFileSync(outputPath, '/* before the run */\n')

      await expect(makePropertiesFile()).rejects.toThrow('Failing run')
      expect(fs.readFileSync(outputPath, 'utf-8')).toBe(
        '/* before the run */\n'
      )
    } finally {
      start.mockRestore()
      fs.writeFileSync(outputPath, original)
    }
  })

  it('restores foundation files when a parallel writer fails', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const { default: stylelint } = await import('stylelint')
    const { setImmediate } = await import('node:timers/promises')
    const outputPath = path.resolve(
      'src/style/themes/sbanken/foundation.scss'
    )
    const original = fs.readFileSync(outputPath, 'utf-8')
    const beforeRun = '/* before the run */\n'
    const error = new Error('Failing foundation writer')
    const lint = stylelint.lint.bind(stylelint)

    let startPendingLint: () => void
    const pendingLintStarted = new Promise<void>((resolve) => {
      startPendingLint = resolve
    })
    let failLint: () => void
    const lintFailed = new Promise<void>((resolve) => {
      failLint = resolve
    })
    let pendingLint: ReturnType<typeof lint>

    const lintSpy = vi
      .spyOn(stylelint, 'lint')
      .mockImplementation(async (options) => {
        if (options.code?.includes('--dnb-coldgreen-100:')) {
          await pendingLintStarted
          failLint()
          throw error
        }

        if (options.code?.includes('--sbanken-purple-50:')) {
          startPendingLint()
          // Let the failure propagate before this writer resumes.
          pendingLint = lintFailed
            .then(() => setImmediate())
            .then(() => lint(options))
          return pendingLint
        }

        return lint(options)
      })

    try {
      fs.writeFileSync(outputPath, beforeRun)

      await expect(makePropertiesFile()).rejects.toBe(error)
      await pendingLint
      await setImmediate()
      expect(fs.readFileSync(outputPath, 'utf-8')).toBe(beforeRun)
    } finally {
      lintSpy.mockRestore()
      fs.writeFileSync(outputPath, original)
    }
  })

  describe('Tokens snapshots for', () => {
    it.each([
      { brand: 'dnb', theme: 'ui', otherBrand: 'sbanken' },
      { brand: 'sbanken', theme: 'sbanken', otherBrand: 'dnb' },
    ])('Expressive colors for $brand', async ({ theme, otherBrand }) => {
      const { readFileSync } = await import('fs')
      const styles = readFileSync(
        `src/style/themes/${theme}/${theme}-theme-expressive-colors.scss`,
        'utf-8'
      )

      expect(styles).not.toContain(`--expressive-${otherBrand}-`)
      expect(styles).toMatchSnapshot()
    })

    it('ui', () => {
      expect(global.uiTokens).toMatchSnapshot()
      expect(global.uiTokensDark).toMatchSnapshot()
      expect(global.uiFoundation).toMatchSnapshot()
    })

    it('sbanken', () => {
      expect(global.sbankenTokens).toMatchSnapshot()
      expect(global.sbankenTokensDark).toMatchSnapshot()
      expect(global.sbankenFoundation).toMatchSnapshot()
    })

    it('coconut', () => {
      expect(global.coconutTokens).toMatchSnapshot()
      expect(global.coconutTokensDark).toMatchSnapshot()
      expect(global.coconutFoundation).toMatchSnapshot()
    })

    it('birdhouse', () => {
      expect(global.birdhouseTokens).toMatchSnapshot()
      expect(global.birdhouseTokensDark).toMatchSnapshot()
      expect(global.birdhouseFoundation).toMatchSnapshot()
    })

    it('carnegie', () => {
      expect(global.carnegieTokens).toMatchSnapshot()
      expect(global.carnegieFoundation).toMatchSnapshot()
    })

    it('uses the Carnegie radius tokens', () => {
      expect(global.carnegieTokens).toContain('--token-radius-xl: 0.5rem;')
      expect(global.carnegieTokensTailwind).toContain(
        '--radius-xl: 0.5rem;'
      )
    })

    it('generates brand typography values for every available mode', () => {
      for (const tokens of [
        global.uiTokens,
        global.uiTokensDark,
        global.sbankenTokens,
        global.sbankenTokensDark,
      ]) {
        expect(tokens).not.toContain('--token-font-')
      }

      expect(global.carnegieTokens).not.toContain('--token-font-')
      for (const tokens of [
        global.uiTokensTailwind,
        global.uiTokensDarkTailwind,
        global.sbankenTokensTailwind,
        global.sbankenTokensDarkTailwind,
        global.carnegieTokensTailwind,
      ]) {
        expect(tokens).not.toMatch(/--font-(size|height)-/)
      }
    })

    it('keeps medium text sizes and heights aligned with the regular scale', async () => {
      // The typography API combines size and weight independently.
      const fs = await import('fs')
      const path = await import('path')
      const modes = [
        'dnb-light',
        'dnb-dark',
        'sbanken-light',
        'sbanken-dark',
        'dnbcarnegie-light',
        'birdhouse-light',
        'birdhouse-dark',
      ]

      for (const mode of modes) {
        const { font } = JSON.parse(
          fs.readFileSync(
            path.resolve(
              'src/style/themes/figma/brand/' + mode + '.tokens.json'
            ),
            'utf-8'
          )
        )

        for (const size of [
          'text-basis',
          'text-sm',
          'text-xs',
          'text-2xs',
        ]) {
          expect(font.size[size + '-medium'].$value).toBe(
            font.size[size].$value
          )
        }
        for (const size of ['text-basis', 'text-sm', 'text-xs']) {
          expect(font.height[size + '-medium'].$value).toBe(
            font.height[size].$value
          )
        }
      }
    })

    it('keeps typography values the same in light and dark Figma exports', async () => {
      const fs = await import('fs')
      const path = await import('path')
      const readFont = (brand: string, mode: string) =>
        JSON.parse(
          fs.readFileSync(
            path.resolve(
              'src/style/themes/figma/brand/' +
                brand +
                '-' +
                mode +
                '.tokens.json'
            ),
            'utf-8'
          )
        ).font

      for (const brand of ['dnb', 'sbanken', 'coconut', 'birdhouse']) {
        const light = readFont(brand, 'light')
        const dark = readFont(brand, 'dark')
        for (const group of ['size', 'height', 'family', 'weight']) {
          const values = (font: typeof light) =>
            Object.fromEntries(
              Object.entries(
                font[group] as Record<string, { $value: unknown }>
              ).map(([name, token]) => [name, token.$value])
            )
          expect(values(dark)).toEqual(values(light))
        }
      }
    })

    it('generates one public typography scale per brand', async () => {
      const fs = await import('fs')
      const path = await import('path')
      const read = (theme: string) =>
        fs.readFileSync(
          path.resolve(
            'src/style/themes/' + theme + '/typography-properties.scss'
          ),
          'utf-8'
        )

      expect(read('birdhouse')).toContain('--font-size-basis: 1.125rem;')
      expect(read('ui')).toContain('--font-size-xx-large: 3rem;')
      expect(read('sbanken')).toContain('--font-size-xx-large: 3rem;')
      expect(read('coconut')).toContain('--font-size-xx-large: 3rem;')
      expect(read('carnegie')).toContain('--font-size-xx-large: 3.5rem;')
      expect(read('carnegie')).toContain(
        '--line-height-xx-large: 4.25rem;'
      )
      for (const theme of [
        'ui',
        'sbanken',
        'coconut',
        'carnegie',
        'birdhouse',
      ]) {
        expect(read(theme)).toContain('\n:root {\n')
        expect(read(theme)).not.toContain('.eufemia-theme__')
      }
      for (const theme of [
        'ui',
        'sbanken',
        'coconut',
        'eiendom',
        'birdhouse',
      ]) {
        expect(
          fs.existsSync(
            path.resolve(
              'src/style/themes/' +
                theme +
                '/typography-properties-dark.scss'
            )
          )
        ).toBe(false)
      }
    })

    it('keeps each brand scale after the standalone UI fallback', async () => {
      const sass = await import('sass')
      const path = await import('path')
      const getValues = (theme: string) => {
        const css = sass.compile(
          path.resolve(
            'src/style/themes/' + theme + '/' + theme + '-theme-basis.scss'
          )
        ).css
        return Array.from(css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
          .filter(([, selector]) => selector.includes(':root'))
          .map(
            ([, , declarations]) =>
              declarations.match(/--font-size-xx-large:\s*([^;]+);/)?.[1]
          )
          .filter(Boolean)
      }

      expect(getValues('ui')).toEqual(['3rem', '3rem'])
      expect(getValues('eiendom')).toEqual(['3rem', '3rem'])
      expect(getValues('birdhouse')).toEqual(['3rem', '3rem'])
      expect(getValues('sbanken')).toEqual(['3rem', '3rem'])
      expect(getValues('coconut')).toEqual(['3rem', '3rem'])
      expect(getValues('carnegie')).toEqual(['3rem', '3.5rem'])
    })

    it('declares the typography scale only on :root, so :root overrides also apply inside a theme', async () => {
      const sass = await import('sass')
      const path = await import('path')
      for (const theme of [
        'ui',
        'eiendom',
        'birdhouse',
        'sbanken',
        'coconut',
        'carnegie',
      ]) {
        const css = sass
          .compile(
            path.resolve(
              'src/style/themes/' +
                theme +
                '/' +
                theme +
                '-theme-basis.scss'
            ),
            { style: 'compressed' }
          )
          .css.replace('@charset "UTF-8";', '')
        const selectors = Array.from(css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
          .filter(([, , declarations]) =>
            /--(?:font-size|line-height)-(?:xx-small|x-small|small|basis|medium|large|x-large|xx-large):/.test(
              declarations
            )
          )
          .map(([, selector]) => selector.trim())

        // Opt-in typography modes like `typography="native"` may set it on a
        // Theme, but the brand classes must not.
        expect(selectors).toContain(':root')
        expect(
          selectors.filter((selector) =>
            /\.eufemia-theme__(?:ui|coconut|birdhouse|sbanken|carnegie|eiendom)\b/.test(
              selector
            )
          )
        ).toEqual([])
      }
    })

    it('keeps the web override baseline aligned with each brand token source', async () => {
      const fs = await import('fs')
      const path = await import('path')
      for (const [brand, source] of [
        ['ui', 'dnb-light'],
        ['sbanken', 'sbanken-light'],
        ['coconut', 'coconut-light'],
        ['carnegie', 'dnbcarnegie-light'],
        ['birdhouse', 'birdhouse-light'],
      ]) {
        const tokens = JSON.parse(
          fs.readFileSync(
            path.resolve(
              'src/style/themes/figma/brand/' + source + '.tokens.json'
            ),
            'utf-8'
          )
        )
        const expected = tokens.font.size['text-basis'].$value / 16 + 'rem'
        const css = fs.readFileSync(
          path.resolve(
            'src/style/themes/' + brand + '/typography-properties.scss'
          ),
          'utf-8'
        )
        expect(css).toContain('--font-size-basis: ' + expected + ';')
        expect(css).toContain('--font-size-basis-web: ' + expected + ';')
      }
    })

    it('pairs responsive xx-large headings with their line-height scale', async () => {
      const sass = await import('sass')
      const path = await import('path')
      const css = sass.compile(
        path.resolve('src/style/themes/carnegie/carnegie-theme-basis.scss')
      ).css
      const lineHeights = Array.from(
        css.matchAll(
          /--responsive-line-height-xx-large:\s*var\((--line-height-[^)]+)\)/g
        )
      ).map(([, value]) => value)

      expect(lineHeights).toEqual([
        '--line-height-x-large',
        '--line-height-xx-large',
        '--line-height-xx-large',
      ])
    })

    it('keeps typography out of the dark stylesheets', async () => {
      const sass = await import('sass')
      const path = await import('path')
      for (const theme of [
        'ui',
        'sbanken',
        'coconut',
        'eiendom',
        'birdhouse',
      ]) {
        const css = sass.compile(
          path.resolve(
            'src/style/themes/' +
              theme +
              '/' +
              theme +
              '-theme-dark-mode.scss'
          )
        ).css
        expect(css).not.toMatch(/--(?:font-size|line-height)-xx-large:/)
      }
    })
  })

  describe('Native color scheme', () => {
    it('sets light color scheme for light tokens', () => {
      for (const tokens of [
        global.uiTokens,
        global.sbankenTokens,
        global.carnegieTokens,
        global.uiTokensTailwind,
        global.sbankenTokensTailwind,
        global.carnegieTokensTailwind,
      ]) {
        expect(tokens).toContain('color-scheme: light;')
      }
    })

    it('sets dark color scheme for dark tokens', () => {
      for (const tokens of [
        global.uiTokensDark,
        global.sbankenTokensDark,
        global.uiTokensDarkTailwind,
        global.sbankenTokensDarkTailwind,
      ]) {
        expect(tokens).toContain('color-scheme: dark;')
      }
    })
  })

  describe('Tokens Tailwind CSS Generation', () => {
    describe('CSS File Structure', () => {
      it('should contain proper CSS file header', () => {
        expect(global.uiTokensTailwind).toContain(
          '/* This file is auto generated by makePropertiesFile.ts */'
        )
        expect(global.uiTokensTailwind).toContain(
          '/* stylelint-disable-next-line scss/at-rule-no-unknown */'
        )
        expect(global.uiTokensTailwind).toContain('@theme {')
      })

      it('should have proper CSS formatting', () => {
        expect(global.uiTokensTailwind).toMatch(/}\s*$/)
      })
    })

    describe('Variable Transformation', () => {
      it('should strip --token- prefix from variable names', () => {
        expect(global.uiTokensTailwind).toContain(
          '--color-background-action:'
        )
        expect(global.uiTokensTailwind).toContain('--color-text-neutral:')
        expect(global.uiTokensTailwind).not.toMatch(
          /--token-color-[a-zA-Z-]+:/
        )
      })

      it('should preserve var() references to foundation variables', () => {
        expect(global.uiTokensTailwind).toContain('var(--dnb-')
      })
    })

    describe('Theme-Specific Content', () => {
      it('should generate tokens-tailwind.css for all themes', () => {
        expect(global.uiTokensTailwind).toBeTruthy()
        expect(global.sbankenTokensTailwind).toBeTruthy()
        expect(global.carnegieTokensTailwind).toBeTruthy()
      })

      it('should contain semantic color tokens', () => {
        for (const tailwind of [
          global.uiTokensTailwind,
          global.sbankenTokensTailwind,
          global.carnegieTokensTailwind,
        ]) {
          expect(tailwind).toContain('--color-background-')
          expect(tailwind).toContain('--color-text-')
          expect(tailwind).toContain('--color-stroke-')
        }
      })
    })

    describe('@theme block', () => {
      it('should place token declarations inside @theme', () => {
        const themeMatch = global.uiTokensTailwind.match(
          /@theme\s*\{([\s\S]*?)\n\}/
        )
        expect(themeMatch).toBeTruthy()
        const themeBlock = themeMatch[1]
        expect(themeBlock).toContain('--color-background-action:')
        expect(themeBlock).toContain('--color-text-neutral:')
        expect(themeBlock).toContain('--color-stroke-action:')
        expect(themeBlock).toContain('--radius-md:')
      })

      it('should place the light color scheme outside @theme', () => {
        const themeMatch = global.uiTokensTailwind.match(
          /@theme\s*\{([\s\S]*?)\n\}/
        )
        expect(themeMatch[1]).not.toContain('color-scheme:')
        expect(global.uiTokensTailwind).toContain(
          '.eufemia-theme__color-scheme--light'
        )
        expect(global.uiTokensTailwind).toContain('color-scheme: light;')
      })

      it('should not emit @theme for dark-mode tailwind files', () => {
        expect(global.uiTokensDarkTailwind).not.toContain('@theme')
        expect(global.sbankenTokensDarkTailwind).not.toContain('@theme')
      })

      it('should place dark-mode tokens under the scoped selector', () => {
        expect(global.uiTokensDarkTailwind).toContain(
          '.eufemia-theme__color-scheme--dark'
        )
        expect(global.uiTokensDarkTailwind).toContain(
          '--color-background-action:'
        )
      })
    })
  })

  describe('Figma file generation', () => {
    describe('generateCSSVariablesFromTokenList', () => {
      it('skip string', () => {
        expect(
          generateCSSVariablesFromTokenList([
            {
              figmaPath: ['bad'],
              figmaSetId: colorsVariableSetId,
              $type: 'string',
              $value: 'Medium',
            },
            {
              figmaPath: ['good'],
              figmaSetId: colorsVariableSetId,
              $type: 'number',
              $value: 2,
            },
          ])
        ).toEqual(`--good: 0.125rem;\n`)
      })
    })

    describe('convertToTokenList', () => {
      it('throws when an expected collection is missing', () => {
        expect(() =>
          convertToTokenList({ dnb: undefined }, colorsVariableSetId)
        ).toThrow('Invalid Figma token node at "dnb": expected an object')
      })

      it('throws when an export contains no tokens', () => {
        expect(() => convertToTokenList({}, colorsVariableSetId)).toThrow(
          'Invalid Figma export: no tokens found'
        )
      })
    })

    describe('extractReferencedCssVariables', () => {
      it('extracts css variables from var() usage', () => {
        const result = extractReferencedCssVariables(`
          --token-color-primary: var(--dnb-coldgreen-600);
          --token-color-secondary: var(--dnb-greyscale-100);
          --token-color-tertiary: var( --dnb-green-700 );
        `)

        expect(Array.from(result)).toEqual([
          '--dnb-coldgreen-600',
          '--dnb-greyscale-100',
          '--dnb-green-700',
        ])
      })
    })

    describe('transformFigmaAlias', () => {
      it('generates css var', () => {
        const val = {
          targetVariableName: 'dnb/ColdGreen/600',
          targetVariableSetId: colorsVariableSetId,
          targetVariableSetName: 'colors',
        }

        const result = transformFigmaAlias(val)
        expect(result).toEqual('var(--dnb-coldgreen-600)')
      })

      it('transforms prefix', () => {
        const val = {
          targetVariableName: 'dnb-carnegie/ColdGreen/600',
          targetVariableSetId: colorsVariableSetId,
          targetVariableSetName: 'colors',
        }

        const result = transformFigmaAlias(val)
        expect(result).toEqual('var(--carnegie-coldgreen-600)')
      })

      it('throws an error for an unsupported variable set', () => {
        const val = {
          targetVariableName: 'dnb/ColdGreen/600',
          targetVariableSetId: 'VariableCollectionId:nonsense/5552:1080',
          targetVariableSetName: 'nonsense',
        }

        expect(() => transformFigmaAlias(val)).toThrow()
      })

      it('names the set id when a known set name has an unknown id', () => {
        // A recreated Figma collection keeps its name but gets a new id.
        // This is the id the colors collection had before it was recreated.
        const staleColorsVariableSetId =
          'VariableCollectionId:e5cc40ef8bbcdb0b7df7793463523846b0a81d09/5552:1080'
        const value = {
          $type: 'color' as const,
          $value: { alpha: 1, hex: '#FFFFFF' },
          $extensions: {
            'com.figma.aliasData': {
              targetVariableName: 'dnb/greyscale/0',
              targetVariableSetId: staleColorsVariableSetId,
              targetVariableSetName: 'colors',
            },
          },
        }

        expect(() => transformFigmaValue(value)).toThrow(
          `Unsupported variable set id: "${staleColorsVariableSetId}" (name: "colors") for alias "dnb/greyscale/0"`
        )
      })

      it('resolves size alias to literal value', () => {
        const alias = {
          targetVariableName: 'size/4',
          targetVariableSetId: sizesVariableSetId,
          targetVariableSetName: 'size',
        }

        const value = {
          $type: 'number' as const,
          $value: 4,
          $extensions: { ['com.figma.aliasData']: alias },
        }

        const result = transformFigmaValue(value)
        expect(result).toEqual('0.25rem')
      })

      it('resolves size alias with zero value', () => {
        const alias = {
          targetVariableName: 'size/0',
          targetVariableSetId: sizesVariableSetId,
          targetVariableSetName: 'size',
        }

        const value = {
          $type: 'number' as const,
          $value: 0,
          $extensions: { ['com.figma.aliasData']: alias },
        }

        const result = transformFigmaValue(value)
        expect(result).toEqual('0')
      })

      it('resolves numeric typography aliases to rem values', () => {
        expect(
          transformFigmaValue({
            $type: 'number',
            $value: 48,
            $extensions: {
              'com.figma.aliasData': {
                targetVariableName: 'Font/Size/48',
                targetVariableSetId: typographyVariableSetId,
                targetVariableSetName: 'typography',
              },
            },
          })
        ).toBe('3rem')
      })

      it('error on unsupported theme prefix set', () => {
        const val = {
          targetVariableName: 'nonsense/ColdGreen/600',
          targetVariableSetId: colorsVariableSetId,
          targetVariableSetName: 'colors',
        }

        expect(() => transformFigmaAlias(val)).toThrow()
      })
    })

    describe('transformFigmaValue', () => {
      const composedColor = {
        $type: 'color' as const,
        $value: {
          alpha: 0.30000001192092896,
          hex: '#000000',
        },
        $extensions: {
          'com.figma.composedColor': {
            colorArg: {
              type: 'alias' as const,
              alias: {
                targetVariableName: 'dnb/greyscale/1000',
                targetVariableSetId: colorsVariableSetId,
                targetVariableSetName: 'colors',
              },
            },
            opacityArg: { type: 'number' as const, value: 30 },
          },
        },
      }

      it('generates alias', () => {
        const val = {
          $type: 'color' as const,
          $value: {
            alpha: 1,
            hex: '#007272',
          },
          $extensions: {
            'com.figma.aliasData': {
              targetVariableName: 'dnb/ColdGreen/600',
              targetVariableSetId: colorsVariableSetId,
              targetVariableSetName: 'colors',
            },
          },
        }

        const result = transformFigmaValue(val)
        expect(result).toEqual('var(--dnb-coldgreen-600)')
      })

      it('references the color of a composed color with its opacity', () => {
        expect(transformFigmaValue(composedColor)).toEqual(
          'color-mix(in srgb, var(--dnb-greyscale-1000) 30%, transparent)'
        )
      })

      it('adds a literal fallback for browsers without color-mix()', () => {
        expect(
          generateColorMixFallback(
            [
              {
                figmaPath: ['color', 'component', 'dimmer', 'background'],
                figmaSetId: colorsVariableSetId,
                ...composedColor,
              },
              {
                figmaPath: ['color', 'background', 'page'],
                figmaSetId: colorsVariableSetId,
                $type: 'color',
                $value: { alpha: 1, hex: '#FFFFFF' },
              },
            ],
            ':root',
            'token'
          )
        ).toEqual(
          '@supports not (color: color-mix(in srgb, red, red)) {\n' +
            ':root {\n' +
            '--token-color-component-dimmer-background: rgba(0 0 0 / 30%);\n' +
            '}\n}\n'
        )
      })

      it('adds no fallback without composed colors', () => {
        expect(
          generateColorMixFallback(
            [
              {
                figmaPath: ['color', 'background', 'page'],
                figmaSetId: colorsVariableSetId,
                $type: 'color',
                $value: { alpha: 1, hex: '#FFFFFF' },
              },
            ],
            ':root',
            'token'
          )
        ).toBe('')
      })

      it('generates color hex', () => {
        const val = {
          $type: 'color' as const,
          $value: {
            alpha: 1,
            hex: '#007272',
          },
        }

        const result = transformFigmaValue(val)
        expect(result).toEqual('#007272')
      })

      it('rounds color alpha', () => {
        const val = {
          $type: 'color' as const,
          $value: {
            alpha: 0.47999998927116394,
            hex: '#007272',
          },
        }

        const result = transformFigmaValue(val)
        expect(result).toEqual('rgba(0 114 114 / 48%)')
      })

      it('rounds alpha to 2 decimals', () => {
        const val = {
          $type: 'color' as const,
          $value: {
            alpha: 0.0123456,
            hex: '#007272',
          },
        }

        const result = transformFigmaValue(val)
        expect(result).toEqual('rgba(0 114 114 / 1.23%)')
      })

      it('removes trailing zeroes in alpha', () => {
        const val = {
          $type: 'color' as const,
          $value: {
            alpha: 0.06250001,
            hex: '#007272',
          },
        }

        const result = transformFigmaValue(val)
        expect(result).toEqual('rgba(0 114 114 / 6.25%)')
      })

      it('throw error on bad hex string', () => {
        const val = {
          $type: 'color' as const,
          $value: {
            alpha: 0.06250001,
            hex: '#fff',
          },
        }
        expect(() => transformFigmaValue(val)).toThrow()
      })

      it('throw error on unknown type', () => {
        const val = {
          $type: 'nonsense',
          $value: 'Medium',
        }
        // @ts-expect-error: we are testing a bad value
        expect(() => transformFigmaValue(val)).toThrow()
      })

      it('converts number to rem', () => {
        expect(
          transformFigmaValue({
            $type: 'number',
            $value: 0,
          })
        ).toEqual('0')

        expect(
          transformFigmaValue({
            $type: 'number',
            $value: 4,
          })
        ).toEqual('0.25rem')

        expect(
          transformFigmaValue({
            $type: 'number',
            $value: 16,
          })
        ).toEqual('1rem')

        expect(
          transformFigmaValue({
            $type: 'number',
            $value: 9999,
          })
        ).toEqual('9999px')
      })
    })

    describe('transformFigmaPath', () => {
      it('transforms normally', () => {
        const result = transformFigmaPath({
          figmaPath: ['Colors', 'Primary', 'Dark'],
          figmaSetId: colorsVariableSetId,
        })
        expect(result).toEqual('colors-primary-dark')
      })

      it('transforms prefixes', () => {
        const result = transformFigmaPath({
          figmaPath: ['dnb-carnegie', 'Primary', 'Dark'],
          figmaSetId: colorsVariableSetId,
        })
        expect(result).toEqual('carnegie-primary-dark')
      })

      it('error on unsupported characters', () => {
        let err
        try {
          transformFigmaPath({
            figmaPath: ['Colo*rs', 'Pri ma?ry', 'Da(rk'],
            figmaSetId: colorsVariableSetId,
          })
        } catch (e) {
          err = e
        }
        expect(err.message).toEqual(
          `Unsupported characters [ '*', ' ', '?', '(' ] in variable: "Colo*rs/Pri ma?ry/Da(rk"`
        )
      })
    })

    describe('transformNamespace', () => {
      it('transforms normally', () => {
        const result = transformNamespace('token')
        expect(result).toEqual('--token-')
      })

      it('transforms undefined', () => {
        const result = transformNamespace(undefined)
        expect(result).toEqual('--')
      })
    })
  })

  describe('Properties for ui', () => {
    it('exports the new focus dimensions and preserves the legacy width for every brand', async () => {
      const fs = await import('fs')
      const path = await import('path')

      for (const theme of [
        'ui',
        'sbanken',
        'carnegie',
        'eiendom',
        'birdhouse',
      ]) {
        for (const file of ['properties.ts', 'properties-tailwind.css']) {
          const content = fs.readFileSync(
            path.resolve('src/style/themes', theme, file),
            'utf-8'
          )
          const properties = file.endsWith('.ts')
            ? [
                "'--focus-outline-width': '0.1875rem'",
                "'--focus-outline-offset': '0.125rem'",
                "'--focus-ring-width': '0.25rem'",
              ]
            : [
                '--focus-outline-width: 0.1875rem;',
                '--focus-outline-offset: 0.125rem;',
                '--focus-ring-width: 0.25rem;',
              ]

          for (const property of properties) {
            expect(content).toContain(property)
          }
        }
      }
    })

    const readFontTokens = async (mode = 'dnb-light') => {
      const fs = await import('fs')
      const path = await import('path')
      return convertToTokenList(
        JSON.parse(
          fs.readFileSync(
            path.resolve(
              'src/style/themes/figma/brand/' + mode + '.tokens.json'
            ),
            'utf-8'
          )
        ),
        brandVariableSetId
      )
    }

    it('maps Figma font names to registered web families and preserves fallbacks', async () => {
      expect(
        getTypographyFontProperties(await readFontTokens(), 'ui')
      ).toEqual({
        '--font-family-default': "'DNB', 'Arial', sans-serif",
        '--font-family-heading': 'var(--font-family-default)',
        '--font-weight-default': 'normal',
        '--font-weight-basis': 'normal',
        '--font-weight-regular': 'normal',
        '--font-weight-medium': '500',
      })
      expect(
        getTypographyFontProperties(
          await readFontTokens('sbanken-light'),
          'sbanken'
        )
      ).toMatchObject({
        '--font-family-default':
          "'Roboto', 'Helvetica', 'Arial', sans-serif",
        '--font-family-heading':
          "'MaisonNeueHeadings', 'Roboto', 'Helvetica', 'Arial', sans-serif",
      })
      expect(
        getTypographyFontProperties(
          await readFontTokens('dnbcarnegie-light'),
          'carnegie'
        )['--font-family-heading']
      ).toBe("'ArizonaFlare', var(--font-family-default)")
      expect(
        getTypographyFontProperties(
          await readFontTokens('birdhouse-light'),
          'birdhouse'
        )
      ).toEqual(getTypographyFontProperties(await readFontTokens(), 'ui'))
    })

    it('replaces the Coconut font families from Figma and warns when no longer needed', async () => {
      const fs = await import('fs/promises')
      const path = await import('path')
      const os = await import('os')
      const warn = vi.spyOn(log, 'warn').mockImplementation(vi.fn())
      const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'eufemia-typography-')
      )

      try {
        const tokens = JSON.parse(
          await fs.readFile(
            path.resolve(
              'src/style/themes/figma/brand/coconut-light.tokens.json'
            ),
            'utf-8'
          )
        )
        const inputPath = path.join(directory, 'coconut-light.tokens.json')
        const propertiesPath = path.join(directory, 'properties.scss')

        for (const [body, heading, messages] of [
          [
            'Roboto',
            'Maison Neue',
            [
              'Replaced the Coconut body font',
              'Replaced the Coconut heading font',
            ],
          ],
          [
            'DNB',
            'Sbanken Display',
            [
              'Remove the Coconut body font family replacement',
              'Remove the Coconut heading font family replacement',
            ],
          ],
        ] as const) {
          warn.mockClear()
          tokens.font.family.body.$value = body
          tokens.font.family.heading.$value = heading
          await fs.writeFile(inputPath, JSON.stringify(tokens))
          await fs.copyFile(
            path.resolve('src/style/themes/coconut/properties.scss'),
            propertiesPath
          )

          await makeTypographyPropertiesSCSS({
            inputPath,
            outputPath: path.join(directory, 'typography-properties.scss'),
            brand: 'coconut',
          })

          const result = (
            await fs.readFile(propertiesPath, 'utf-8')
          ).replace(/\s+/g, ' ')
          expect(result).toContain(
            "--sb-font-family-default: 'DNB', 'Arial', sans-serif;"
          )
          expect(result).toContain(
            "--sb-font-family-heading: 'Sbanken Display', var(--sb-font-family-default);"
          )
          for (const message of messages) {
            expect(warn).toHaveBeenCalledWith(
              expect.stringContaining(message)
            )
          }
        }
      } finally {
        warn.mockRestore()
        await fs.rm(directory, { recursive: true, force: true })
      }
    })

    it('rejects unknown font families, weights and missing font tokens', async () => {
      for (const [tokenPath, value, message] of [
        [
          'font/family/heading',
          'Unknown font',
          'Unsupported web font family',
        ],
        [
          'font/family/body',
          'ABC Arizona Flare',
          'Unsupported web body font family',
        ],
        [
          'font/family/heading',
          'Maison Neue',
          'Unsupported web font family for ui',
        ],
        [
          'font/weight/text-basis',
          'Unknown weight',
          'Unsupported web font weight',
        ],
      ]) {
        const tokens = await readFontTokens()
        const token = tokens.find(
          (token) => token.figmaPath.join('/') === tokenPath
        )
        token.$value = value
        expect(() => getTypographyFontProperties(tokens, 'ui')).toThrow(
          message
        )
      }
      expect(() => getTypographyFontProperties([], 'ui')).toThrow(
        'Missing string typography token: font/family/body'
      )
    })

    it('rejects divergent body weights instead of dropping role-specific values', async () => {
      const tokens = await readFontTokens()
      const token = tokens.find(
        (token) => token.figmaPath.join('/') === 'font/weight/text-sm'
      )
      token.$value = 'Medium'
      expect(() => getTypographyFontProperties(tokens, 'ui')).toThrow(
        'Expected font/weight/text-sm to match font/weight/text-basis'
      )
    })

    it('rejects regular body weight changes that need matching web font rules', async () => {
      for (const [brand, mode] of [
        ['ui', 'dnb-light'],
        ['sbanken', 'sbanken-light'],
        ['coconut', 'coconut-light'],
        ['carnegie', 'dnbcarnegie-light'],
      ]) {
        const tokens = await readFontTokens(mode)
        for (const role of ['text-basis', 'text-sm', 'text-xs']) {
          const token = tokens.find(
            (token) => token.figmaPath.join('/') === 'font/weight/' + role
          )
          token.$value = 'Medium'
        }
        expect(() => getTypographyFontProperties(tokens, brand)).toThrow(
          'Expected font/weight/text-basis to remain Regular for the existing web font rules'
        )
      }
    })

    it('syncs font changes to existing brand properties without adding declarations', async () => {
      const fs = await import('fs/promises')
      const path = await import('path')
      const os = await import('os')
      const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'eufemia-typography-')
      )

      try {
        const uiTokens = JSON.parse(
          await fs.readFile(
            path.resolve(
              'src/style/themes/figma/brand/dnb-light.tokens.json'
            ),
            'utf-8'
          )
        )
        for (const role of ['text-basis', 'text-sm', 'text-xs']) {
          uiTokens.font.weight[role + '-medium'].$value = 'Regular'
        }
        await fs.writeFile(
          path.join(directory, 'dnb-light.tokens.json'),
          JSON.stringify(uiTokens)
        )

        for (const [brand, mode, property] of [
          ['carnegie', 'dnbcarnegie', '--ca-font-family-heading'],
          ['ui', 'dnb', '--font-family-heading'],
          ['sbanken', 'sbanken', '--sb-font-family-heading'],
          ['coconut', 'coconut', '--sb-font-family-heading'],
        ]) {
          const inputPath = path.join(
            directory,
            mode + '-light.tokens.json'
          )
          const outputPath = path.join(
            directory,
            'typography-properties.scss'
          )
          const propertiesPath = path.join(directory, 'properties.scss')
          const tokens = JSON.parse(
            await fs.readFile(
              path.resolve(
                'src/style/themes/figma/brand/' +
                  mode +
                  '-light.tokens.json'
              ),
              'utf-8'
            )
          )
          const source = await fs.readFile(
            path.resolve('src/style/themes/' + brand + '/properties.scss'),
            'utf-8'
          )
          tokens.font.family.heading.$value =
            tokens.font.family.body.$value
          for (const role of ['text-basis', 'text-sm', 'text-xs']) {
            tokens.font.weight[role + '-medium'].$value = 'Regular'
          }
          await fs.writeFile(inputPath, JSON.stringify(tokens))
          await fs.writeFile(
            propertiesPath,
            source.replace(
              new RegExp(property + ':[^;]+;'),
              property + ": 'Outdated font';"
            )
          )
          await makeTypographyPropertiesSCSS({
            inputPath,
            outputPath,
            brand,
          })

          const result = await fs.readFile(propertiesPath, 'utf-8')
          const prefix = ['sbanken', 'coconut'].includes(brand)
            ? '--sb-font-'
            : '--font-'
          const heading = 'var(' + prefix + 'family-default)'
          expect(result.replace(/\s+/g, ' ')).toContain(
            property +
              ': ' +
              (brand === 'coconut'
                ? "'Sbanken Display', " + heading
                : heading) +
              ';'
          )
          expect(result).toContain(
            brand === 'carnegie'
              ? property + ': var(--font-family-default);'
              : prefix + 'weight-medium: normal;'
          )
          expect(result.match(/--[\w-]+:/g)).toEqual(
            source.match(/--[\w-]+:/g)
          )
          expect(result).not.toContain('--token-font-')
        }
        for (const [brand, mode] of [
          ['carnegie', 'dnbcarnegie'],
          ['birdhouse', 'birdhouse'],
        ]) {
          const inputPath = path.join(
            directory,
            mode + '-light.tokens.json'
          )
          const tokens = JSON.parse(
            await fs.readFile(
              path.resolve(
                'src/style/themes/figma/brand/' +
                  mode +
                  '-light.tokens.json'
              ),
              'utf-8'
            )
          )
          await fs.writeFile(inputPath, JSON.stringify(tokens))
          await expect(
            makeTypographyPropertiesSCSS({
              inputPath,
              outputPath: path.join(
                directory,
                'typography-properties.scss'
              ),
              brand,
            })
          ).rejects.toThrow(
            'Expected ' + brand + ' to inherit UI typography'
          )
        }
      } finally {
        await fs.rm(directory, { recursive: true, force: true })
      }
    })

    it('syncs changed Figma values while preserving standalone properties and aliases', () => {
      const source = [
        ':root {',
        '  --font-size-xx-large: 3rem; // Heading',
        '  --font-size-lead: var(--font-size-medium);',
        '}',
      ].join('\n')
      expect(
        syncTypographyProperties(source, {
          '--font-size-xx-large': '4rem',
        })
      ).toBe(source.replace('3rem', '4rem'))
      expect(() =>
        syncTypographyProperties(source, { '--line-height-basis': '2rem' })
      ).toThrow(
        'Expected one typography property declaration: --line-height-basis'
      )
      const duplicate = source + '\n  --font-size-xx-large: 3rem;'
      expect(() =>
        syncTypographyProperties(duplicate, {
          '--font-size-xx-large': '4rem',
        })
      ).toThrow(
        'Expected one typography property declaration: --font-size-xx-large'
      )
    })

    it('loads generated typography through theme mappings instead of properties', async () => {
      const fs = await import('fs')
      const path = await import('path')
      const read = (theme: string, file: string) =>
        fs.readFileSync(
          path.resolve('src/style/themes', theme, file),
          'utf-8'
        )

      expect(read('ui', 'properties.scss')).not.toContain('@use')
      for (const theme of [
        'ui',
        'sbanken',
        'coconut',
        'carnegie',
        'eiendom',
        'birdhouse',
      ]) {
        expect(read(theme, 'theme-mapping.scss')).toContain(
          'typography-properties.scss'
        )
        expect(read(theme, theme + '-theme-basis.scss')).toContain(
          './theme-mapping.scss'
        )
        expect(read(theme, 'properties-js.scss')).toContain(
          './theme-mapping.scss'
        )
      }
    })

    it('includes generated typography when properties.scss is imported directly', async () => {
      const sass = await import('sass')
      const path = await import('path')
      const css = sass.compile(
        path.resolve('src/style/themes/ui/properties.scss')
      ).css

      expect(css).toContain('--font-size-xx-large: 3rem;')
      expect(css).toContain('--line-height-xx-large: 3.5rem;')
      expect(css).not.toContain('var(--token-font-')
    })

    it('keeps brand-specific typography in the theme entrypoints', async () => {
      const sass = await import('sass')
      const path = await import('path')
      const brandProperties = sass.compile(
        path.resolve('src/style/themes/sbanken/properties.scss')
      ).css
      const carnegieTheme = sass.compile(
        path.resolve('src/style/themes/carnegie/carnegie-theme-basis.scss')
      ).css

      expect(brandProperties).not.toContain('--font-size-xx-large:')
      expect(carnegieTheme).toContain('--font-size-xx-large: 3.5rem;')
    })

    it('has to validate', () => {
      expect(global.ui).toMatchSnapshot()
      expect(global.ui).toContain(`'--font-size-large': '1.625rem'`)
      expect(global.ui).not.toContain(`'--token-font-size-heading-lg'`)
      expect(global.ui).toContain(
        `'--easing-fast-bounce': 'cubic-bezier(0.34, 1.56, 0.64, 1)'`
      )
      expect(global.ui).toContain(
        `'--font-family-default': "'DNB', 'Arial', sans-serif"`
      )
    })
  })

  describe('Properties for sbanken', () => {
    it('has to validate', () => {
      expect(global.sbanken).toMatchSnapshot()
      expect(global.sbanken).toContain(
        `'--sb-font-family-default': "'Roboto', 'Helvetica', 'Arial', sans-serif"`
      )
      expect(global.sbanken).toContain(
        `'--font-family-default': 'var(--sb-font-family-default)'`
      )
    })
  })

  it('keeps the generated JavaScript typography values concrete by brand', () => {
    expect(global.ui).toContain(`'--font-size-basis': '1.125rem'`)
    expect(global.ui).toContain(`'--font-size-basis-web': '1.125rem'`)
    expect(global.sbanken).toContain(`'--font-size-basis': '1.125rem'`)
    expect(global.sbanken).toContain(`'--font-size-basis-web': '1.125rem'`)
    expect(global.ui).toContain(`'--font-size-basis-native': '1.0625rem'`)
    expect(global.sbanken).toContain(`'--font-size-basis-native': '1rem'`)
    expect(global.carnegie).toContain(`'--font-size-xx-large': '3.5rem'`)
    expect(global.carnegie).toContain(
      `'--line-height-xx-large': '4.25rem'`
    )
  })

  describe('Tailwind CSS Properties Generation', () => {
    let uiTailwindResult, sbankenTailwindResult, eiendomTailwindResult

    beforeAll(async () => {
      await makePropertiesFile()

      // Read the generated files
      const fs = await import('fs')
      const path = await import('path')

      uiTailwindResult = fs.readFileSync(
        path.resolve('src/style/themes/ui/properties-tailwind.css'),
        'utf-8'
      )
      sbankenTailwindResult = fs.readFileSync(
        path.resolve('src/style/themes/sbanken/properties-tailwind.css'),
        'utf-8'
      )
      eiendomTailwindResult = fs.readFileSync(
        path.resolve('src/style/themes/eiendom/properties-tailwind.css'),
        'utf-8'
      )
    })

    describe('CSS File Structure', () => {
      it('should contain proper CSS file header', () => {
        expect(uiTailwindResult).toContain(
          '/* This file is auto generated by makePropertiesFile.ts */'
        )
        expect(uiTailwindResult).toContain(
          '/* stylelint-disable-next-line scss/at-rule-no-unknown */'
        )
        expect(uiTailwindResult).toContain('@theme {')
      })

      it('should have proper CSS formatting', () => {
        expect(uiTailwindResult).toMatch(/}\s*$/)
      })
    })

    describe('Variable Transformation', () => {
      it('should convert --sb-* variables to --*-sb-* format', () => {
        expect(sbankenTailwindResult).toContain(
          '--color-sb-purple: #1c1b4e;'
        )
        expect(sbankenTailwindResult).toContain(
          '--text-sb-small: 0.875rem;'
        )
        expect(sbankenTailwindResult).toContain(
          '--leading-sb-medium: 2rem;'
        )
      })

      it('should convert base variables to Tailwind namespaces', () => {
        expect(uiTailwindResult).toContain('--text-small: 1rem;')
        expect(uiTailwindResult).toContain('--leading-basis: 1.5rem;')
        expect(uiTailwindResult).toContain(
          '--breakpoint-small: 40.00625em;'
        )
      })
    })

    describe('Theme-Specific Content', () => {
      it('should contain theme-ui specific variables', () => {
        expect(uiTailwindResult).toContain(
          "--font-default: 'DNB', 'Arial', sans-serif;"
        )
        expect(uiTailwindResult).toContain('--color-black: #000;')
      })

      it('should contain theme-sbanken specific variables', () => {
        expect(sbankenTailwindResult).toContain(
          '--font-default: var(--font-sb-default);'
        )
        expect(sbankenTailwindResult).toContain(
          '--color-sb-purple: #1c1b4e;'
        )
      })

      it('should contain theme-eiendom specific variables', () => {
        expect(eiendomTailwindResult).toContain(
          "--font-default: 'DNB', 'Arial', sans-serif;"
        )
        expect(eiendomTailwindResult).toContain('--color-black: #000;')
      })
    })

    describe('No --sb- Prefix Remaining', () => {
      it('should not contain any --sb- variables in the generated CSS', () => {
        expect(uiTailwindResult).not.toMatch(/--sb-[a-zA-Z-]+:/)
        expect(sbankenTailwindResult).not.toMatch(/--sb-[a-zA-Z-]+:/)
        expect(eiendomTailwindResult).not.toMatch(/--sb-[a-zA-Z-]+:/)
      })

      it('should not contain any var(--sb-*) references', () => {
        expect(uiTailwindResult).not.toMatch(/var\(--sb-[a-zA-Z-]+\)/)
        expect(sbankenTailwindResult).not.toMatch(/var\(--sb-[a-zA-Z-]+\)/)
        expect(eiendomTailwindResult).not.toMatch(/var\(--sb-[a-zA-Z-]+\)/)
      })
    })
  })

  describe('Foundation only contains referenced variables', () => {
    it('includes only variables used by tokens for ui', () => {
      const tokenVariables = extractReferencedCssVariables(
        global.uiTokens + global.uiTokensDark
      )
      const foundationVariables = new Set(
        [...global.uiFoundation.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gim)].map(
          (match) => match[1]
        )
      )

      for (const variable of Array.from(foundationVariables)) {
        expect(tokenVariables.has(variable)).toBe(true)
      }
    })

    it('includes only variables used by tokens for sbanken', () => {
      const tokenVariables = extractReferencedCssVariables(
        global.sbankenTokens + global.sbankenTokensDark
      )
      const foundationVariables = new Set(
        [
          ...global.sbankenFoundation.matchAll(
            /^\s*(--[a-z0-9-]+)\s*:/gim
          ),
        ].map((match) => match[1])
      )

      for (const variable of Array.from(foundationVariables)) {
        expect(tokenVariables.has(variable)).toBe(true)
      }
    })

    it('includes only variables used by tokens for coconut', () => {
      const tokenVariables = extractReferencedCssVariables(
        global.coconutTokens + global.coconutTokensDark
      )
      const foundationVariables = new Set(
        [
          ...global.coconutFoundation.matchAll(
            /^\s*(--[a-z0-9-]+)\s*:/gim
          ),
        ].map((match) => match[1])
      )

      for (const variable of Array.from(foundationVariables)) {
        expect(tokenVariables.has(variable)).toBe(true)
      }
    })

    it('includes only variables used by tokens for carnegie', () => {
      const tokenVariables = extractReferencedCssVariables(
        global.carnegieTokens
      )
      const foundationVariables = new Set(
        [
          ...global.carnegieFoundation.matchAll(
            /^\s*(--[a-z0-9-]+)\s*:/gim
          ),
        ].map((match) => match[1])
      )

      for (const variable of Array.from(foundationVariables)) {
        expect(tokenVariables.has(variable)).toBe(true)
      }
    })
  })

  describe('Foundation declares every variable the tokens reference', () => {
    it.each([
      [
        'ui',
        () => [global.uiTokens + global.uiTokensDark, global.uiFoundation],
      ],
      [
        'sbanken',
        () => [
          global.sbankenTokens + global.sbankenTokensDark,
          global.sbankenFoundation,
        ],
      ],
      [
        'coconut',
        () => [
          global.coconutTokens + global.coconutTokensDark,
          global.coconutFoundation,
        ],
      ],
      [
        'carnegie',
        () => [global.carnegieTokens, global.carnegieFoundation],
      ],
      [
        'birdhouse',
        () => [
          global.birdhouseTokens + global.birdhouseTokensDark,
          global.birdhouseFoundation,
        ],
      ],
    ])('%s', (_theme, getFiles) => {
      const [tokens, foundation] = getFiles()
      const declared = new Set(
        [...foundation.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gim)].map(
          (match) => match[1]
        )
      )

      expect(
        Array.from(extractReferencedCssVariables(tokens)).filter(
          (variable) => !declared.has(variable)
        )
      ).toEqual([])
    })
  })
})

it('keeps the Expressive stylesheet when a brand has no colors', async () => {
  const fs = await import('fs/promises')
  const path = await import('path')
  const { tmpdir } = await import('os')
  const directory = await fs.mkdtemp(
    path.join(tmpdir(), 'eufemia-expressive-')
  )

  try {
    const figmaPath = path.join(directory, 'figma')
    const outputPath = path.join(directory, expressiveStylePaths.sbanken)
    await fs.mkdir(figmaPath)
    await fs.mkdir(
      path.dirname(path.join(directory, expressiveStylePaths.dnb))
    )
    await fs.mkdir(path.dirname(outputPath))
    await fs.writeFile(
      path.join(figmaPath, expressiveTokenFileName),
      JSON.stringify({
        dnb: {
          'forest-green': {
            $type: 'color',
            $value: { alpha: 1, hex: '#2b3328' },
          },
        },
      })
    )
    await fs.writeFile(
      outputPath,
      ':root { --expressive-sbanken-dew: #ccf4cc; }\n'
    )

    await makeExpressiveColorSCSS(directory)

    expect(await fs.readFile(outputPath, 'utf-8')).toBe(
      '/* This file is auto generated by makePropertiesFile.ts */\n'
    )
  } finally {
    await fs.rm(directory, { force: true, recursive: true })
  }
})
