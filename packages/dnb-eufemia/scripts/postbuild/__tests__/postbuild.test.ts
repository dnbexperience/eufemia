/**
 * Test for the post-build stage
 *
 * NB: check if important files do exists,
 * you may else run "yarn workspace @dnb/eufemia build:ci" in order to build all files.
 *
 */

import fs from 'fs-extra'
import path from 'path'
import globby from 'globby'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import vm from 'node:vm'
import React from 'react'
import ReactDOM from 'react-dom'
import { renderToString } from 'react-dom/server'
import { getCommittedFiles } from '../../tools/cliTools'
import { rebaseAssetUrls } from '../copyStyles'
import { themeCapabilities } from '../../../src/style/themes/capabilities'

const PKG_ROOT = path.resolve(__dirname, '../../..')

const makeStagePathException = (stage: string) =>
  stage === '/esm' ? '' : stage
const normalizeCss = (value: string) =>
  value.replace(/\s+/g, ' ').replace(/'/g, '"').trim()

// Filter out /es stage when BUILD_MINI is set (it's not built in mini builds)
// Also filter it out if the directory doesn't exist (to avoid test failures)
const getBuildStages = (stages: string[]) => {
  const shouldSkipEs = process.env.BUILD_MINI
  return shouldSkipEs ? stages.filter((s) => s !== '/es') : stages
}

describe('published style entries', () => {
  it.each(getBuildStages(['/es', '/esm', '/cjs']))(
    'preserves style entries and resolves their imports on stage %s',
    async (stage) => {
      const buildDir = path.resolve(
        PKG_ROOT,
        `build${makeStagePathException(stage)}`
      )
      const { sideEffects } = await fs.readJson(
        path.resolve(
          PKG_ROOT,
          stage === '/cjs' ? 'src/cjs/package.json' : 'package.json'
        )
      )
      const entries = await globby(
        [
          '{components,elements,extensions,fragments}/**/style.js',
          '{components,elements,extensions,fragments}/**/style/**/*.js',
        ],
        { cwd: buildDir }
      )

      expect(entries.length).toBeGreaterThan(50)

      const unmarkedEntries: string[] = []
      const missingImports: string[] = []

      for (const entry of entries) {
        const packagePath = stage === '/es' ? `es/${entry}` : entry

        if (
          !sideEffects.some((pattern: string) =>
            path.matchesGlob(packagePath, pattern)
          )
        ) {
          unmarkedEntries.push(packagePath)
        }

        const content = await fs.readFile(
          path.join(buildDir, entry),
          'utf8'
        )
        const imports = content.matchAll(
          /(?:import\s*|require\(\s*)['"](\.[^'"]+)['"]/g
        )

        for (const [, imported] of imports) {
          const target = path.resolve(
            buildDir,
            path.dirname(entry),
            imported
          )
          if (
            ![target, `${target}.js`, path.join(target, 'index.js')].some(
              (file) => fs.existsSync(file) && fs.statSync(file).isFile()
            )
          ) {
            missingImports.push(`${entry} imports ${imported}`)
          }
        }
      }

      expect(unmarkedEntries).toEqual([])
      expect(missingImports).toEqual([])
    }
  )
})

describe('SidebarMenu style imports', () => {
  it.each(getBuildStages(['/es', '/esm', '/cjs']))(
    'exposes SidebarMenu isolated styles on stage %s',
    (stage) => {
      const styleDir = path.resolve(
        PKG_ROOT,
        `build${makeStagePathException(stage)}/extensions/sidebar-menu/style`
      )
      const entry = fs.readFileSync(
        path.join(styleDir, 'isolated.js'),
        'utf-8'
      )
      const cssFile = 'dnb-sidebar-menu--isolated.min.css'

      expect(entry).toContain(`./${cssFile}`)
      expect(
        fs.readFileSync(path.join(styleDir, cssFile), 'utf-8')
      ).toContain('.eufemia-scope--')
    }
  )
})

describe('rebaseAssetUrls (copyStyles)', () => {
  const buildAbs = path.resolve(PKG_ROOT, 'build')

  it('adds one level for module-format copies of top-level bundles', () => {
    const css = '.fi{background-image:url(../assets/flags/1x1/no.svg)}'
    const dest = path.join(buildAbs, 'cjs/style/dnb-ui-components.css')
    expect(rebaseAssetUrls(css, dest)).toContain(
      'url(../../assets/flags/1x1/no.svg)'
    )
  })

  it('rebases nested theme bundles to their deeper location', () => {
    const css =
      '@font-face{src:url("../../../assets/fonts/dnb/DNBSansText-Regular.woff2")}'
    const dest = path.join(
      buildAbs,
      'es/style/themes/ui/ui-theme-basis.css'
    )
    expect(rebaseAssetUrls(css, dest)).toContain(
      'url("../../../../assets/fonts/dnb/DNBSansText-Regular.woff2")'
    )
  })

  it('leaves absolute and data urls untouched', () => {
    const css =
      '@font-face{src:url(https://assets.dnb.no/fonts/x.woff2)}.b{background:url(data:image/svg+xml;base64,AAAA)}'
    const dest = path.join(buildAbs, 'cjs/style/x.css')
    expect(rebaseAssetUrls(css, dest)).toBe(css)
  })
})

describe('type definitions', () => {
  const buildStages = getBuildStages(['/es', '/esm', '/cjs'])

  it.each(buildStages)('has d.ts index file on stage %s', (stage) => {
    stage = makeStagePathException(stage)

    const file = path.resolve(PKG_ROOT, `build${stage}/index.d.ts`)
    const exists = fs.existsSync(file)

    expect(exists).toBe(true)
  })

  it.each(buildStages)(
    'has correct Input type definitions on stage %s',
    (stage) => {
      stage = makeStagePathException(stage)

      expect(
        fs.existsSync(
          path.resolve(PKG_ROOT, `build${stage}/components/Input.d.ts`)
        )
      ).toBe(true)

      // The types live in a sibling types.ts and are re-exported from the
      // component file, so both need to be emitted for consumers to resolve
      // them from the component path.
      const file = path.resolve(
        PKG_ROOT,
        `build${stage}/components/input/Input.d.ts`
      )
      const typesFile = path.resolve(
        PKG_ROOT,
        `build${stage}/components/input/types.d.ts`
      )

      expect(fs.existsSync(file)).toBe(true)
      expect(fs.existsSync(typesFile)).toBe(true)

      const content = fs.readFileSync(file, 'utf-8')
      const typesContent = fs.readFileSync(typesFile, 'utf-8')

      expect(content).toMatch(/export type \* from ['"]\.\/types['"]/)

      // To ensure babel did not compile the d.ts file
      expect(typesContent).toMatch(/export (type|interface)/g)

      expect(typesContent).toMatch(/export (type|interface) InputProps/)
      expect(typesContent).toMatch(
        /Omit<(?:React\.)?[A-Za-z]+<HTMLInputElement>, ['"]ref['"]/
      )
      expect(typesContent).toContain('SpacingProps')
    }
  )

  it.each(buildStages)(
    'has correct Breadcrumb type definitions on stage %s',
    (stage) => {
      stage = makeStagePathException(stage)

      // Test the output of tsx files
      const tsxFile = path.resolve(
        PKG_ROOT,
        `build${stage}/components/breadcrumb/Breadcrumb.tsx`
      )
      const dtsFile = path.resolve(
        PKG_ROOT,
        `build${stage}/components/breadcrumb/Breadcrumb.d.ts`
      )

      expect(fs.existsSync(tsxFile)).toBe(false)
      expect(fs.existsSync(dtsFile)).toBe(true)

      const content = fs.readFileSync(dtsFile, 'utf-8')
      expect(content).toContain('export type BreadcrumbProps')
    }
  )
})

describe('babel build', () => {
  const buildStages = getBuildStages(['/es', '/esm', '/cjs'])

  it.each(buildStages)(
    'ships a standalone SidebarMenu pre-hydration script on stage %s',
    async (stage) => {
      stage = makeStagePathException(stage)

      const moduleUrl = pathToFileURL(
        path.resolve(
          PKG_ROOT,
          `build${stage}/extensions/sidebar-menu/SidebarMenuPreHydrationScript.js`
        )
      ).href
      const { getPreHydrationScript } = await import(moduleUrl)
      const styles: Array<{ textContent: string }> = []
      const openItemsMenu = {
        querySelectorAll: () => [defaultOpenAccordion],
        getAttribute: (name: string) =>
          ({
            'data-open-items-storage-key': 'navigation',
            'data-open-items-storage': 'session',
          })[name],
      }
      const defaultOpenAccordion = {
        closest: () => openItemsMenu,
        hasAttribute: () => false,
        getAttribute: () => 'products',
        querySelector: () => null,
      }
      const view = {
        scrollTop: 0,
        style: {
          getPropertyValue: () => '',
          getPropertyPriority: () => '',
          setProperty: () => undefined,
        },
      }
      const scrollMenu = {
        closest: () => view,
        getAttribute: (name: string) =>
          ({
            'data-scroll-position-storage-key': 'navigation-scroll',
            'data-scroll-position-storage': 'session',
          })[name],
        querySelector: () => null,
      }
      const document = {
        currentScript: null,
        querySelectorAll: (selector: string) => {
          if (selector === '[data-open-items-storage-key]') {
            return [openItemsMenu]
          }
          if (selector === '[data-scroll-position-storage-key]') {
            return [scrollMenu]
          }
          return []
        },
        createElement: () => ({
          setAttribute: () => undefined,
          textContent: '',
        }),
        head: {
          appendChild: (style: { textContent: string }) => {
            styles.push(style)
          },
        },
      }
      const sessionStorage = {
        getItem: (key: string) =>
          key === 'navigation-scroll'
            ? '120'
            : JSON.stringify({ openItems: ['about'], closedItems: [] }),
      }

      Function(
        'document',
        'sessionStorage',
        'localStorage',
        'CSS',
        getPreHydrationScript()
      )(document, sessionStorage, sessionStorage, { escape: String })

      expect(styles).toHaveLength(1)
      expect(styles[0].textContent).toContain('display:block')
      expect(styles[0].textContent).toContain(
        '[data-sidebar-menu-id="products"] > .dnb-height-animation{height:0'
      )
      expect(view.scrollTop).toBe(120)
    }
  )

  it('should not contain any .cjs or .mjs files', () => {
    const buildDir = path.resolve(PKG_ROOT, 'build')
    const files = fs.readdirSync(buildDir, { recursive: true })

    // List of allowed .cjs or .mjs files
    const allowedFiles = [
      '/BuildInfo.cjs',
      '/BuildInfoData.cjs',
      '/plugin-scope-hash.cjs',
      '/token-name-policy.cjs',
      '/no-unused-use.cjs',
      '/no-undefined-custom-property.cjs',
      '/no-unsafe-focus-visible.cjs',
      '/dnb-ui-lib.min.mjs',
      '/dnb-ui-basis.min.mjs',
      '/dnb-ui-components.min.mjs',
      '/dnb-ui-elements.min.mjs',
      '/dnb-ui-extensions.min.mjs',
      '/dnb-ui-icons.min.mjs',
    ]

    const invalidExtensions = files.filter(
      (file) =>
        typeof file === 'string' &&
        (file.endsWith('.cjs') || file.endsWith('.mjs')) &&
        !allowedFiles.some((allowed) => file.endsWith(allowed))
    )

    expect(invalidExtensions).toHaveLength(0)
  })

  it('imports inside "src" should not contain "/src/"', async () => {
    try {
      const files = await getCommittedFiles(10)

      files
        .filter((filePath) => {
          return (
            filePath.includes('/dnb-eufemia/src/') &&
            /\.(ts|tsx|js|jsx)$/.test(filePath)
          )
        })
        .map((filePath) => {
          return filePath.replace('packages/dnb-eufemia/', '')
        })
        .forEach((filePath) => {
          const absolutePath = path.resolve(process.cwd(), filePath)
          if (fs.existsSync(absolutePath)) {
            const content = fs.readFileSync(absolutePath, 'utf-8')
            const regex = /^.*import.*\/src\//m

            if (regex.test(content)) {
              console.error('Failed in this file:', absolutePath)
            }

            expect(content).not.toMatch(regex)
          }
        })
    } catch (error) {
      // In case the git CLI command fails, we do not want to break the run
      console.error(
        'Could not run the CLI command to get the committed files (getCommittedFiles)',
        error
      )
    }
  })

  it.each(buildStages)(
    'does not polyfill methods that every supported browser has on stage "%s"',
    (stage) => {
      stage = makeStagePathException(stage)

      const polyfillsByFile = {
        'components/accordion/Accordion.js': [
          'instance/includes',
          'instance/push',
        ],
        'components/input/Input.js': ['json/parse'],
        'components/input-masked/TextMask.js': ['instance/flags'],
        'components/table/TableContainer.js': ['instance/unshift'],
      }

      for (const [file, polyfills] of Object.entries(polyfillsByFile)) {
        const content = fs.readFileSync(
          path.resolve(PKG_ROOT, `build${stage}/${file}`),
          'utf-8'
        )

        for (const polyfill of polyfills) {
          expect(content).not.toContain(`core-js-pure/stable/${polyfill}`)
        }
      }
    }
  )

  it.each(buildStages)(
    'does not include an Object.hasOwn polyfill, since Eufemia uses hasOwnProperty instead, on stage "%s"',
    async (stage) => {
      stage = makeStagePathException(stage)

      const buildDir = path.resolve(PKG_ROOT, `build${stage}`)
      const files = await globby('**/*.js', {
        cwd: buildDir,
        ignore: ['cjs/**', 'es/**', 'esm/**', 'umd/**'],
      })

      expect(files).toContain('shared/useTranslation.js')

      const contents = await Promise.all(
        files.map((file) =>
          fs.readFile(path.join(buildDir, file), 'utf-8')
        )
      )
      const filesWithPolyfill = files.filter((file, index) =>
        contents[index].includes('core-js-pure/stable/object/has-own')
      )

      expect(filesWithPolyfill).toEqual([])
    }
  )

  it.each(buildStages)('has correctly compiled on stage "%s"', (stage) => {
    switch (stage) {
      case '/cjs':
        {
          {
            const content = fs.readFileSync(
              path.resolve(PKG_ROOT, `build${stage}/index.js`),
              'utf-8'
            )
            expect(content).toContain(
              'Object.defineProperty(exports, "__esModule", {'
            )
            expect(content).toContain(
              `var _default = exports.default = {};`
            )

            // Has extra cjs package
            expect(
              fs.existsSync(
                path.resolve(PKG_ROOT, `build${stage}/package.json`)
              )
            ).toBe(true)

            const packageJson = fs.readJsonSync(
              path.resolve(PKG_ROOT, `build${stage}/package.json`)
            )

            expect(packageJson.type).toBe('commonjs')
          }

          {
            const content = fs.readFileSync(
              path.resolve(
                PKG_ROOT,
                `build${stage}/components/input/Input.js`
              ),
              'utf-8'
            )
            expect(content).toContain(
              'var _default = exports.default = Input;'
            )
            expect(content).toMatch(/^"use strict";/g)
          }

          {
            const content = fs.readFileSync(
              path.resolve(
                PKG_ROOT,
                `build${stage}/components/breadcrumb/Breadcrumb.js`
              ),
              'utf-8'
            )
            expect(content).toContain(
              'var _default = exports.default = Breadcrumb;'
            )
            expect(content).toMatch(/^"use strict";/g)
          }
        }
        break

      case '/esm':
        {
          stage = makeStagePathException(stage)

          {
            const content = fs.readFileSync(
              path.resolve(PKG_ROOT, `build${stage}/index.js`),
              'utf-8'
            )
            expect(content).toContain('export default {};')
          }

          {
            const content = fs.readFileSync(
              path.resolve(
                PKG_ROOT,
                `build${stage}/components/input/Input.js`
              ),
              'utf-8'
            )
            expect(content).toContain('export default Input;')
            expect(content).not.toContain('core-js-pure/modules/es')
            expect(content).toContain('from "react/jsx-runtime"')
          }

          {
            const content = fs.readFileSync(
              path.resolve(
                PKG_ROOT,
                `build${stage}/components/breadcrumb/Breadcrumb.js`
              ),
              'utf-8'
            )
            expect(content).toContain('export default Breadcrumb;')
            expect(content).toContain('from "react/jsx-runtime"')
          }

          {
            const content = fs.readFileSync(
              path.resolve(
                PKG_ROOT,
                `build${stage}/shared/useTranslation.js`
              ),
              'utf-8'
            )
            expect(content).toContain(
              'import Context from "./Context.js";'
            )
            expect(content).toContain(
              'import defaultLocales from "./locales/index.js";'
            )
            expect(content).toContain('Object.prototype.hasOwnProperty')
          }
        }
        break

      case '/es':
        {
          {
            const content = fs.readFileSync(
              path.resolve(PKG_ROOT, `build${stage}/index.js`),
              'utf-8'
            )
            expect(content).toContain('export default {};')
          }

          {
            const content = fs.readFileSync(
              path.resolve(
                PKG_ROOT,
                `build${stage}/components/input/Input.js`
              ),
              'utf-8'
            )
            expect(content).toContain('export default Input;')
            expect(content).not.toContain('core-js-pure/modules/es')
            expect(content).toContain('from "react/jsx-runtime"')
          }

          {
            const content = fs.readFileSync(
              path.resolve(
                PKG_ROOT,
                `build${stage}/components/breadcrumb/Breadcrumb.js`
              ),
              'utf-8'
            )
            expect(content).toContain('export default Breadcrumb;')
            expect(content).not.toContain('core-js-pure/modules/es')
            expect(content).toContain('from "react/jsx-runtime"')
          }

          {
            const content = fs.readFileSync(
              path.resolve(
                PKG_ROOT,
                `build${stage}/shared/useTranslation.js`
              ),
              'utf-8'
            )
            expect(content).toContain('Object.prototype.hasOwnProperty')
            expect(content).toContain(
              'import Context from "./Context.js";'
            )
            expect(content).toContain(
              'import defaultLocales from "./locales/index.js";'
            )
          }
        }
        break
    }

    stage = makeStagePathException(stage)

    expect(
      fs.existsSync(
        path.resolve(PKG_ROOT, `build${stage}/components/Input.js`)
      )
    ).toBe(true)

    {
      const content = fs.readFileSync(
        path.resolve(PKG_ROOT, `build${stage}/components/card/Card.js`),
        'utf-8'
      )
      expect(content).not.toContain('??')
    }

    {
      const content = fs.readFileSync(
        path.resolve(
          PKG_ROOT,
          `build${stage}/components/button/Button.js`
        ),
        'utf-8'
      )
      expect(content).toContain('use client')
    }
  })
})

describe('style optimizer', () => {
  it('ships the generated style manifest', () => {
    const manifestPath = path.resolve(
      PKG_ROOT,
      'build/style/style-manifest.json'
    )

    expect(fs.existsSync(manifestPath)).toBe(true)

    const manifest = fs.readJsonSync(manifestPath)
    expect(manifest.version).toBeGreaterThan(0)
    expect(Object.keys(manifest.entries).length).toBeGreaterThan(0)
  })

  it('ships the optimizer helpers and Vite plugin', () => {
    for (const file of [
      'optimizer.js',
      'optimizer.d.ts',
      'vite-plugin.js',
      'vite-plugin.d.ts',
    ]) {
      expect(
        fs.existsSync(path.resolve(PKG_ROOT, 'build/style', file))
      ).toBe(true)
    }
  })
})

const describeDocsBuild = process.env.BUILD_MINI ? describe.skip : describe
describeDocsBuild('docs build', () => {
  const docsRoot = path.resolve(PKG_ROOT, 'build/docs')

  it('generates llm entry file', () => {
    const readmePath = path.join(docsRoot, 'llm.md')
    const llmsPath = path.join(docsRoot, 'llms.txt')

    expect(fs.existsSync(readmePath)).toBe(true)
    expect(fs.existsSync(llmsPath)).toBe(false)

    const content = fs.readFileSync(readmePath, 'utf-8')
    expect(content).toContain('/web/get-started/quick-start.md')
    expect(content).toContain('/web/get-started/design-for-web.md')
    expect(content).toContain('## Machine-readable docs')
    expect(content).not.toContain('https://eufemia.dnb.no')
  })

  it('writes markdown copies', () => {
    const markdownPath = path.join(
      docsRoot,
      'uilib/components/breadcrumb.md'
    )
    const nonUilibMarkdownPath = path.join(
      docsRoot,
      'quickguide-designer.md'
    )

    expect(fs.existsSync(markdownPath)).toBe(true)
    expect(fs.existsSync(nonUilibMarkdownPath)).toBe(true)

    const markdown = fs.readFileSync(markdownPath, 'utf-8')
    const nonUilibMarkdown = fs.readFileSync(nonUilibMarkdownPath, 'utf-8')
    expect(markdown).toContain('version:')
    expect(markdown).toContain('generatedAt:')
    expect(markdown).toContain('checksum:')
    expect(markdown).toContain('## Overview')
    expect(markdown).toContain('## Demos')
    expect(markdown).toContain('## Properties')
    expect(markdown).toContain('## Translations')
    expect(markdown).toContain('## Breadcrumb properties')
    expect(markdown).toContain('## Breadcrumb events')
    expect(markdown).toMatch(/^#{2,} Breadcrumb\.Item$/m)
    expect(markdown).toContain('## Breadcrumb.Item events')
    expect(markdown).toMatch(/```json[\s\S]*```/)
    expect(markdown).toMatch(/```tsx[\s\S]*render\(/)
    expect(nonUilibMarkdown).toContain('# Set up Eufemia in Figma')
  })

  it('does not write markdown copies for docs excluded by robots', () => {
    const allIconsPath = path.join(docsRoot, 'icons.md')
    const primaryIconsPath = path.join(docsRoot, 'icons/primary.md')
    const secondaryIconsPath = path.join(docsRoot, 'icons/secondary.md')

    expect(fs.existsSync(allIconsPath)).toBe(false)
    expect(fs.existsSync(primaryIconsPath)).toBe(false)
    expect(fs.existsSync(secondaryIconsPath)).toBe(false)
  })

  it('writes rendered markdown color tables for deprecated colors docs', () => {
    const quickguideColorsPath = path.join(
      docsRoot,
      'web/styling-and-themes/legacy-colors.md'
    )
    const uilibColorsPath = path.join(
      docsRoot,
      'uilib/usage/customisation/colors.md'
    )

    expect(fs.existsSync(quickguideColorsPath)).toBe(true)
    expect(fs.existsSync(uilibColorsPath)).toBe(true)

    const quickguideColorsMarkdown = fs.readFileSync(
      quickguideColorsPath,
      'utf-8'
    )
    const uilibColorsMarkdown = fs.readFileSync(uilibColorsPath, 'utf-8')

    for (const markdown of [
      quickguideColorsMarkdown,
      uilibColorsMarkdown,
    ]) {
      expect(markdown).not.toContain('ColorTable')
      expect(markdown).not.toContain('ChangeStyleTheme')
      expect(markdown).not.toContain('data-visual-test="color-table"')
      expect(markdown).toContain('| Sample')
      expect(markdown).toContain('CSS Custom Properties name |')
      expect(markdown).toContain('`--color-black`')
      expect(markdown).toContain('## DNB colors')
    }
  })

  it('writes inline token examples in design token docs', () => {
    const designTokensPath = path.join(
      docsRoot,
      'uilib/usage/customisation/theming/design-tokens.md'
    )
    const designTokensColorsPath = path.join(
      docsRoot,
      'uilib/usage/customisation/theming/design-tokens/colors.md'
    )

    expect(fs.existsSync(designTokensPath)).toBe(true)
    expect(fs.existsSync(designTokensColorsPath)).toBe(true)

    const designTokensMarkdown = fs.readFileSync(designTokensPath, 'utf-8')
    const designTokensColorsMarkdown = fs.readFileSync(
      designTokensColorsPath,
      'utf-8'
    )

    for (const markdown of [
      designTokensMarkdown,
      designTokensColorsMarkdown,
    ]) {
      expect(markdown).not.toContain('TokenExample')
    }

    expect(designTokensMarkdown).not.toContain('<br />')

    expect(designTokensMarkdown).toContain(
      '- semantic token: `--token-color-text-neutral`'
    )
    expect(designTokensMarkdown).toContain(
      '- semantic state token: `--token-color-background-action-hover-subtle`'
    )
    expect(designTokensMarkdown).toContain(
      '- component token: `--token-color-component-button-background-action`'
    )
    expect(designTokensColorsMarkdown).toContain(
      '`--token-color-component-button-background-action`.'
    )
  })

  it('writes rendered token section tables in design token colors docs', () => {
    const designTokensColorsPath = path.join(
      docsRoot,
      'uilib/usage/customisation/theming/design-tokens/colors.md'
    )

    expect(fs.existsSync(designTokensColorsPath)).toBe(true)

    const designTokensColorsMarkdown = fs.readFileSync(
      designTokensColorsPath,
      'utf-8'
    )

    expect(designTokensColorsMarkdown).not.toContain('TokenSectionTable')
    expect(designTokensColorsMarkdown).toMatch(
      /\| Group\s+\| Token\s+\| DNB Light\s+\| DNB Dark\s+\| Sbanken Light\s+\| Sbanken Dark\s+\| Carnegie\s+\|/
    )
    expect(designTokensColorsMarkdown).toContain(
      '`--token-color-text-neutral`'
    )
    expect(designTokensColorsMarkdown).toContain('## Text')
  })

  it('writes a rendered radius token table in design token docs', () => {
    const designTokensRadiusPath = path.join(
      docsRoot,
      'uilib/usage/customisation/theming/design-tokens/radius.md'
    )

    expect(fs.existsSync(designTokensRadiusPath)).toBe(true)

    const designTokensRadiusMarkdown = fs.readFileSync(
      designTokensRadiusPath,
      'utf-8'
    )

    expect(designTokensRadiusMarkdown).not.toContain('RadiusTokenTable')
    expect(designTokensRadiusMarkdown).not.toContain('```tsx')
    expect(designTokensRadiusMarkdown).toMatch(
      /\| Token\s+\| DNB Light\s+\| DNB Dark\s+\| Sbanken Light\s+\| Sbanken Dark\s+\| Carnegie\s+\|/
    )
    expect(designTokensRadiusMarkdown).toContain('`--token-radius-sm`')
    expect(designTokensRadiusMarkdown).toContain('`0.25rem`')
  })

  it('writes rendered properties tables for feature-field docs that use helper exports', () => {
    const dateOfBirthPath = path.join(
      docsRoot,
      'uilib/extensions/forms/feature-fields/DateOfBirth.md'
    )
    const selectCurrencyPath = path.join(
      docsRoot,
      'uilib/extensions/forms/feature-fields/SelectCurrency.md'
    )

    expect(fs.existsSync(dateOfBirthPath)).toBe(true)
    expect(fs.existsSync(selectCurrencyPath)).toBe(true)

    const dateOfBirthMarkdown = fs.readFileSync(dateOfBirthPath, 'utf-8')
    const selectCurrencyMarkdown = fs.readFileSync(
      selectCurrencyPath,
      'utf-8'
    )

    expect(dateOfBirthMarkdown).not.toContain('PropertiesTable')
    expect(dateOfBirthMarkdown).toContain('"onBlur"')

    expect(selectCurrencyMarkdown).not.toContain('PropertiesTable')
    expect(selectCurrencyMarkdown).toContain('"currencies"')
    expect(selectCurrencyMarkdown).toContain('"size"')
  })

  it('writes a rendered available countries table in form docs', () => {
    const selectCountryPath = path.join(
      docsRoot,
      'uilib/extensions/forms/feature-fields/SelectCountry.md'
    )
    const countryFlagPath = path.join(
      docsRoot,
      'uilib/components/country-flag.md'
    )

    expect(fs.existsSync(selectCountryPath)).toBe(true)
    expect(fs.existsSync(countryFlagPath)).toBe(true)

    const selectCountryMarkdown = fs.readFileSync(
      selectCountryPath,
      'utf-8'
    )
    const countryFlagMarkdown = fs.readFileSync(countryFlagPath, 'utf-8')

    for (const markdown of [selectCountryMarkdown, countryFlagMarkdown]) {
      expect(markdown).not.toContain('AvailableCountriesTable')
      expect(markdown).toMatch(
        /\| ISO 3166-1 alpha-2 code\s+\| en\s+\| nb\s+\|/
      )
      expect(markdown).toMatch(
        /\| `AF`\s+\| Afghanistan\s+\| Afghanistan\s+\|/
      )
    }
  })

  it('does not write markdown copies for payment-card docs excluded by robots', () => {
    const paymentCardProductsPath = path.join(
      docsRoot,
      'uilib/extensions/payment-card/products.md'
    )

    expect(fs.existsSync(paymentCardProductsPath)).toBe(false)
  })
})

describe('agent skills', () => {
  it('ships the main package CLI and canonical skills', () => {
    const cliPath = path.resolve(PKG_ROOT, 'build/cli/eufemia.js')
    expect(fs.existsSync(cliPath)).toBe(true)
    expect(fs.readFileSync(cliPath, 'utf-8')).toMatch(
      /^#!\/usr\/bin\/env node/
    )

    const skillsRoot = path.resolve(PKG_ROOT, 'build/agent-skills')
    const manifest = fs.readJsonSync(
      path.join(skillsRoot, 'manifest.json')
    )
    expect(manifest.skills).toHaveLength(6)

    for (const skill of manifest.skills) {
      expect(fs.existsSync(path.join(skillsRoot, skill.path))).toBe(true)
    }
  })
})

describe('tsdown build', () => {
  const buildStages = ['/esm', '/umd']

  // The icons bundle comes first, as the other UMD bundles read its global
  const bundleGlobals = {
    icons: 'dnbIcons',
    basis: 'dnbBasis',
    components: 'dnbComponents',
    elements: 'dnbElements',
    extensions: 'dnbExtensions',
    lib: 'dnbLib',
  }

  it.each(buildStages)('has created a package on stage "%s"', (stage) => {
    switch (stage) {
      case '/esm':
        {
          {
            const content = fs.readFileSync(
              path.resolve(PKG_ROOT, `build${stage}/dnb-ui-lib.min.mjs`),
              'utf-8'
            )
            // eslint-disable-next-line security/detect-unsafe-regex -- the optional group does not repeat
            expect(content).toMatch(/import\s*(?:\w+,)?\{.*\}from"react";/)
            expect(content).toContain('}from"react-dom";')
            expect(content).toMatch(
              /import\*as \w from"\.\/dnb-ui-icons\.min\.mjs";/ // "./dnb-ui-icons.min.mjs"
            )
          }
        }
        break

      case '/umd':
        {
          {
            const content = fs.readFileSync(
              path.resolve(PKG_ROOT, `build${stage}/dnb-ui-lib.min.js`),
              'utf-8'
            )
            expect(content).toContain('function(e,t)')
            expect(content).toMatch(/require\(["`]react["`]\),/)
            expect(content).toMatch(/require\(["`]react-dom["`]\)\):/)
            expect(content).toMatch(
              /require\(["`]\.\/dnb-ui-icons\.min\.js["`]\)/
            )
          }
        }
        break
    }
  })

  it('loads every ESM bundle with the Node module loader', () => {
    const imports = Object.keys(bundleGlobals)
      .map(
        (name) =>
          `import * as ${name} from './build/esm/dnb-ui-${name}.min.mjs'`
      )
      .join('\n')

    // Node resolves imports like browsers do, without guessing file extensions
    const output = execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `
          import React from 'react'
          import ReactDOMServer from 'react-dom/server'
          ${imports}
          process.stdout.write(typeof icons.chevron_right_medium + ReactDOMServer.renderToString(
            React.createElement(lib.Button, { text: 'Go', icon: 'chevron_right' })
          ))
        `,
      ],
      { cwd: PKG_ROOT, encoding: 'utf-8' }
    )

    expect(output).toMatch(/^function<button/)
    expect(output).toContain('<svg')
  })

  it('loads every UMD bundle from browser globals', () => {
    const context = vm.createContext({ React, ReactDOM })
    for (const [name, globalName] of Object.entries(bundleGlobals)) {
      vm.runInContext(
        fs.readFileSync(
          path.resolve(PKG_ROOT, `build/umd/dnb-ui-${name}.min.js`),
          'utf-8'
        ),
        context
      )
      expect(context[globalName]).toBeDefined()
    }

    const html = renderToString(
      React.createElement(context.dnbLib.Button, {
        text: 'Go',
        icon: 'chevron_right',
      })
    )
    expect(typeof context.dnbIcons.chevron_right_medium).toBe('function')
    expect(html).toContain('<svg')
  })

  it('ships the icons inside the icons bundles', () => {
    for (const file of [
      'esm/dnb-ui-icons.min.mjs',
      'umd/dnb-ui-icons.min.js',
    ]) {
      expect(
        fs.readFileSync(path.resolve(PKG_ROOT, `build/${file}`), 'utf-8')
      ).not.toContain('../icons/')
    }
  })
})

describe('style build', () => {
  const buildStages = getBuildStages(['', '/es', '/cjs'])

  it('ships the theme capability contract and advertised styles', () => {
    expect(
      fs.existsSync(
        path.resolve(PKG_ROOT, 'build/style/themes/capabilities.js')
      )
    ).toBe(true)
    expect(
      fs.existsSync(
        path.resolve(PKG_ROOT, 'build/style/themes/capabilities.d.ts')
      )
    ).toBe(true)

    const declarations = fs.readFileSync(
      path.resolve(PKG_ROOT, 'build/style/themes/capabilities.d.ts'),
      'utf-8'
    )
    expect(declarations).toContain('darkModeStyle: string | null;')
    expect(declarations).not.toContain('darkModeStyle: any;')

    for (const capability of Object.values(themeCapabilities)) {
      if (capability.darkModeStyle) {
        const packagePath = capability.darkModeStyle.replace(
          '@dnb/eufemia/',
          ''
        )
        expect(
          fs.existsSync(path.resolve(PKG_ROOT, 'build', packagePath))
        ).toBe(true)
      }
    }
  })

  it.each(buildStages)('has created a package on stage "%s"', (stage) => {
    {
      const content = fs.readFileSync(
        path.resolve(PKG_ROOT, `build${stage}/style/dnb-ui-basis.scss`),
        'utf-8'
      )
      expect(content).toContain(`@use './core/scopes.scss' as scopes;`)
      expect(content).toContain(`
.dnb-core-style {
  @include scopes.bodyDefault();
}`)
      expect(content).toContain(
        `@include meta.load-css('core/helper-classes/helper-classes');`
      )
    }

    {
      const content = fs.readFileSync(
        path.resolve(
          PKG_ROOT,
          `build${stage}/style/themes/ui/ui-theme-basis.scss`
        ),
        'utf-8'
      )
      expect(content).toContain(`@use './properties.scss';`)
      expect(content).toContain(`@use './fonts.scss';`)
      expect(content).toContain(`@use './ui-theme-elements.scss';`)
      expect(content).not.toContain(`@use '../../dnb-ui-elements.scss';`)

      const properties = fs.readFileSync(
        path.resolve(
          PKG_ROOT,
          `build${stage}/style/themes/ui/properties.scss`
        ),
        'utf-8'
      )
      expect(properties).not.toContain(
        `@use './typography-properties.scss';`
      )
      expect(properties).toContain(`--font-size-xx-large: 3rem;`)
      const mapping = fs.readFileSync(
        path.resolve(
          PKG_ROOT,
          `build${stage}/style/themes/ui/theme-mapping.scss`
        ),
        'utf-8'
      )
      expect(mapping).toContain(`@use './typography-properties.scss';`)
      expect(
        fs.existsSync(
          path.resolve(
            PKG_ROOT,
            `build${stage}/style/themes/ui/typography-properties.scss`
          )
        )
      ).toBe(true)
    }

    {
      const content = fs.readFileSync(
        path.resolve(
          PKG_ROOT,
          `build${stage}/style/themes/sbanken/sbanken-theme-basis.scss`
        ),
        'utf-8'
      )
      expect(content).toContain(`@use './properties.scss';`)
      expect(content).toContain(`@use './fonts.scss';`)
      expect(content).toContain(`@use './sbanken-theme-elements.scss';`)
      expect(content).not.toContain(`@use '../../dnb-ui-elements.scss';`)
    }

    {
      const content = fs.readFileSync(
        path.resolve(PKG_ROOT, `build${stage}/style/dnb-ui-core.css`),
        'utf-8'
      )
      expect(content).toMatch(
        /\.dnb-core-style {[\r\n][^}]*font-family: var\(--font-family-default\);/
      )
      expect(content).toMatch(
        /html {[\r\n][^}]*line-height: var\(--line-height-basis\);/
      )
    }

    {
      const content = fs.readFileSync(
        path.resolve(PKG_ROOT, `build${stage}/style/dnb-ui-basis.css`),
        'utf-8'
      )
      expect(content).toMatch(
        /\.dnb-core-style {[\r\n][^}]*font-family: var\(--font-family-default\);/
      )
      expect(content).not.toMatch(
        /html {[\r\n][^}]*line-height: var\(--line-height-basis\);/
      )
    }

    {
      const content = fs.readFileSync(
        path.resolve(
          PKG_ROOT,
          `build${stage}/style/themes/ui/ui-theme-basis.css`
        ),
        'utf-8'
      )
      expect(normalizeCss(content)).toContain(
        normalizeCss(`--font-family-default: "DNB", "Arial", sans-serif;`)
      )
      expect(content).toContain(`.dnb-typo-regular`)
      expect(content).toContain(`@font-face`)
      // The /es and /cjs copies live one level deeper than the top-level
      // bundle, so their relative asset paths gain one extra "../".
      const fontsPrefix = stage === '' ? '../../../' : '../../../../'
      expect(content).toContain(
        `src: url("${fontsPrefix}assets/fonts/dnb/DNBSansText-Regular.woff2") format("woff2"),`
      )
      expect(normalizeCss(content)).toContain(
        normalizeCss(`
.dnb-p {
  font-size: var(--typography-font-size-basis);
  color: var(--token-color-text-neutral);
}`)
      )
      expect(normalizeCss(content)).toContain(
        normalizeCss(`
.dnb-p {
  padding: 0;
}`)
      )
      expect(normalizeCss(content)).toContain(
        normalizeCss(`
.dnb-h--basis {
  font-size: var(--typography-h-basis-font-size);
  line-height: var(--typography-h-basis-line-height);
  font-weight: var(--typography-h-basis-weight);
}`)
      )
      expect(normalizeCss(content)).toContain(
        normalizeCss(`
.dnb-h--basis {
  font-family: var(--typography-h-basis-font-family);
}`)
      )
    }

    {
      const content = fs.readFileSync(
        path.resolve(
          PKG_ROOT,
          `build${stage}/style/themes/sbanken/sbanken-theme-basis.css`
        ),
        'utf-8'
      )
      expect(content).toContain(`font-family: MaisonNeueHeadings;`)
      expect(normalizeCss(content)).toContain(
        normalizeCss(`
.dnb-p {
  font-size: var(--typography-font-size-basis);
  color: var(--token-color-text-neutral);
}`)
      )
      expect(normalizeCss(content)).toContain(
        normalizeCss(`
.dnb-p {
  padding: 0;
}`)
      )
      expect(normalizeCss(content)).toContain(
        normalizeCss(`
.dnb-h--basis {
  font-size: var(--typography-h-basis-font-size);
  line-height: var(--typography-h-basis-line-height);
  font-weight: var(--typography-h-basis-weight);
}`)
      )
      expect(normalizeCss(content)).toContain(
        normalizeCss(`
.dnb-h--basis {
  font-family: var(--typography-h-basis-font-family);
}`)
      )
    }

    {
      const content = fs.readFileSync(
        path.resolve(
          PKG_ROOT,
          `build${stage}/style/themes/sbanken/sbanken-theme-components.css`
        ),
        'utf-8'
      )
      expect(content).toContain(`.dnb-button {`)
    }

    {
      const content = fs.readFileSync(
        path.resolve(
          PKG_ROOT,
          `build${stage}/style/dnb-ui-components.css`
        ),
        'utf-8'
      )
      expect(content).not.toContain(`.dnb-forms-`)

      if (stage !== '') {
        // The /es and /cjs copies must keep flag assets resolving in-package.
        expect(content).toMatch(
          /url\(\s*["']?\.\.\/\.\.\/assets\/flags\/1x1\//
        )
        expect(content).not.toMatch(
          /url\(\s*["']?\.\.\/\.\.\/\.\.\/assets\/flags\//
        )
      }
    }

    {
      const content = fs.readFileSync(
        path.resolve(
          PKG_ROOT,
          `build${stage}/style/themes/ui/ui-theme-components.css`
        ),
        'utf-8'
      )
      expect(content).toContain(`.dnb-forms-`)
    }

    {
      const content = fs.readFileSync(
        path.resolve(
          PKG_ROOT,
          `build${stage}/style/themes/ui/ui-theme-components.css`
        ),
        'utf-8'
      )
      const contentWithoutKnownEscapes = content.replace(/\\2060/g, '')
      expect(contentWithoutKnownEscapes).not.toContain(`\\`)
    }

    {
      const content = fs.readFileSync(
        path.resolve(PKG_ROOT, `build${stage}/style/dnb-ui-basis.min.css`),
        'utf-8'
      )
      expect(content).toContain('html{font-size:100%}')
    }

    {
      const content = fs.readFileSync(
        path.resolve(
          PKG_ROOT,
          `build${stage}/style/dnb-ui-basis--isolated.min.css`
        ),
        'utf-8'
      )
      const matchCount = (content.match(/\.eufemia-scope--/g) || []).length
      expect(matchCount).toBeGreaterThan(100)
    }

    // Test that properties-tailwind.css files exist in src directory (generated by prebuild)
    const themeTests = [
      {
        theme: 'ui',
        expectedFontFamily: "--font-default: 'DNB', 'Arial', sans-serif;",
        expectedColor: '--color-black: #000;',
      },
      {
        theme: 'sbanken',
        expectedFontFamily:
          "--font-sb-default: 'Roboto', 'Helvetica', 'Arial', sans-serif;",
        expectedColor: '--color-sb-purple: #1c1b4e;',
      },
      {
        theme: 'eiendom',
        expectedFontFamily: "--font-default: 'DNB', 'Arial', sans-serif;",
        expectedColor: '--color-black: #000;',
      },
    ]

    themeTests.forEach(({ theme, expectedFontFamily, expectedColor }) => {
      const filePath = path.resolve(
        PKG_ROOT,
        `src/style/themes/${theme}/properties-tailwind.css`
      )
      expect(fs.existsSync(filePath)).toBe(true)

      const content = fs.readFileSync(filePath, 'utf-8')
      expect(content).toContain(
        '/* This file is auto generated by makePropertiesFile.ts */'
      )
      expect(content).toContain(
        '/* stylelint-disable-next-line scss/at-rule-no-unknown -- The @theme at-rule is Tailwind syntax */'
      )
      expect(content).toContain('@theme {')
      expect(content).toContain(expectedFontFamily)
      expect(content).toContain(expectedColor)
    })
  })
})

describe('review rule metadata build', () => {
  const buildStages = getBuildStages(['', '/es', '/cjs'])

  it.each(buildStages)('ships metadata on stage "%s"', (stage) => {
    const metadataPath = path.resolve(
      PKG_ROOT,
      `build${stage}/plugins/review-rules.js`
    )
    const declarationsPath = path.resolve(
      PKG_ROOT,
      `build${stage}/plugins/review-rules.d.ts`
    )

    expect(fs.existsSync(metadataPath)).toBe(true)
    expect(fs.existsSync(declarationsPath)).toBe(true)

    const metadata = fs.readFileSync(metadataPath, 'utf-8')
    const declarations = fs.readFileSync(declarationsPath, 'utf-8')
    expect(metadata).toContain('eufemia/no-deprecated-color-variables')
    expect(metadata).toContain("level: 'warning'")
    expect(declarations).toContain('ReviewRuleMetadata')
  })
})

describe('ESM plugins build', () => {
  it.each(getBuildStages(['/es', '/esm']))(
    'resolves all relative imports on stage %s',
    async (stage) => {
      const buildDir = path.resolve(
        PKG_ROOT,
        `build${makeStagePathException(stage)}`
      )
      const files = await globby('plugins/**/*.js', {
        cwd: buildDir,
        absolute: true,
      })

      const missingImports = files.flatMap((file) => {
        const content = fs.readFileSync(file, 'utf-8')
        return Array.from(
          content.matchAll(/from '(\.{1,2}\/[^']+)'/g),
          ([, specifier]) => specifier
        )
          .filter(
            (specifier) =>
              !fs.existsSync(path.resolve(path.dirname(file), specifier))
          )
          .map(
            (specifier) =>
              `${path.relative(buildDir, file)} -> ${specifier}`
          )
      })

      expect(files.length).toBeGreaterThan(0)
      expect(missingImports).toEqual([])
    }
  )
})

describe('CommonJS build without ES module support', () => {
  // Like Jest, which can't require ES modules such as intl-messageformat.
  const runWithoutEsModules = (code: string) =>
    execFileSync(
      process.execPath,
      [
        '-e',
        `
          const Module = require('module')
          const load = Module._load
          Module._load = function (request, ...args) {
            if (request === 'intl-messageformat' && !globalThis.allowEsm) {
              throw new Error('Cannot require ' + request)
            }
            return load.call(this, request, ...args)
          }
          ${code}
        `,
      ],
      { cwd: path.resolve(PKG_ROOT, 'build/cjs'), encoding: 'utf-8' }
    )

  it('loads the main entries', () => {
    expect(
      runWithoutEsModules(`
        require('./index.js')
        require('./components/index.js')
        require('./extensions/forms/index.js')
        console.log('loaded')
      `)
    ).toContain('loaded')
  })

  it('loads intl-messageformat when an ICU message is formatted', () => {
    expect(
      runWithoutEsModules(`
        const { icu } = require('./shared/index.js')
        globalThis.allowEsm = true
        console.log(icu.format('{count, plural, one {# item} other {# items}}', { count: 2 }, 'en-GB'))
      `)
    ).toContain('2 items')
  })
})

describe('CommonJS plugins build', () => {
  const buildDir = path.resolve(PKG_ROOT, 'build/cjs')

  it('resolves all relative requires', async () => {
    const files = await globby(
      ['plugins/**/*.{js,cjs}', 'shared/build-info/*.{js,cjs}'],
      { cwd: buildDir, absolute: true }
    )

    const missingRequires = files.flatMap((file) => {
      const content = fs.readFileSync(file, 'utf-8')
      return Array.from(
        content.matchAll(/require\((['"])(\.{1,2}\/[^'"]+)\1\)/g),
        ([, , specifier]) => specifier
      )
        .filter(
          (specifier) =>
            !fs.existsSync(path.resolve(path.dirname(file), specifier))
        )
        .map(
          (specifier) => `${path.relative(buildDir, file)} -> ${specifier}`
        )
    })

    expect(files.length).toBeGreaterThan(0)
    expect(missingRequires).toEqual([])
  })

  it('loads the documented PostCSS plugin with require', () => {
    const require = createRequire(import.meta.url)
    const styleScopePlugin = require(
      path.resolve(buildDir, 'plugins/postcss-isolated-style-scope')
    )

    expect(typeof styleScopePlugin).toBe('function')
    expect(styleScopePlugin({ scopeHash: 'my-scope' }).postcssPlugin).toBe(
      'isolated-style-scope-plugin'
    )
  })
})

describe('package.json dependencies', () => {
  it('includes @babel/runtime-corejs3 as a runtime dependency', () => {
    // The published build artifacts contain imports from
    // "@babel/runtime-corejs3/helpers/esm/*" because they were compiled with
    // @babel/plugin-transform-runtime using corejs: 3. Consumers bundling with
    // tools like esbuild or Vite will get a build error if this package is not
    // listed as a dependency in the published package.json.
    // See: https://github.com/dnbexperience/eufemia/pull/7994 (accidental removal)
    //      https://github.com/dnbexperience/eufemia/pull/8016 (re-added)
    const packageJson = fs.readJsonSync(
      path.resolve(PKG_ROOT, 'package.json')
    )

    expect(packageJson.dependencies).toMatchObject({
      '@babel/runtime-corejs3': expect.any(String),
    })
  })

  it('includes postcss-selector-parser as a runtime dependency', () => {
    // The published package ships the postcss-isolated-style-scope plugin
    // (build/plugins/) which requires "postcss-selector-parser" at runtime.
    // Consumers who use this plugin for style isolation need this package to be
    // listed as a dependency so their package manager installs it automatically.
    // See: https://github.com/dnbexperience/eufemia/pull/7986#discussion_r3200784199
    const packageJson = fs.readJsonSync(
      path.resolve(PKG_ROOT, 'package.json')
    )

    expect(packageJson.dependencies).toMatchObject({
      'postcss-selector-parser': expect.any(String),
    })
  })

  it('includes the type-only packages the published types import', () => {
    // The generated type definitions import "csstype" (progress-indicator) and
    // re-export "json-schema" (extensions/forms), so consumers cannot resolve
    // the types unless these packages are installed alongside the library.
    const packageJson = fs.readJsonSync(
      path.resolve(PKG_ROOT, 'package.json')
    )

    expect(packageJson.dependencies).toMatchObject({
      '@types/json-schema': expect.any(String),
      csstype: expect.any(String),
    })
  })

  it('declares PurgeCSS as an optional peer dependency', () => {
    const packageJson = fs.readJsonSync(
      path.resolve(PKG_ROOT, 'package.json')
    )

    expect(packageJson.dependencies).not.toHaveProperty('purgecss')
    expect(packageJson.peerDependencies).toMatchObject({
      purgecss: expect.any(String),
    })
    expect(packageJson.peerDependenciesMeta).toMatchObject({
      purgecss: { optional: true },
    })
    expect(packageJson.devDependencies).toMatchObject({
      purgecss: expect.any(String),
    })
  })

  it('declares the packages the shipped tools import as optional peer dependencies', () => {
    // The Stylelint plugin imports "stylelint" and the MCP server imports
    // "@modelcontextprotocol/server". Strict package managers (like Yarn PnP)
    // only let the package resolve them when they are declared.
    const packageJson = fs.readJsonSync(
      path.resolve(PKG_ROOT, 'package.json')
    )

    expect(packageJson.peerDependencies).toMatchObject({
      '@modelcontextprotocol/server': expect.any(String),
      stylelint: expect.any(String),
    })
    expect(packageJson.peerDependenciesMeta).toMatchObject({
      '@modelcontextprotocol/server': { optional: true },
      stylelint: { optional: true },
    })
  })
})
