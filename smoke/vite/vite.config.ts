import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Each mode builds an app that imports only Button, through one import path.
const buttonOnlyEntries: Record<string, string> = {
  'button-main-entry': 'src/button-main-entry.tsx',
  'button-subpath': 'src/button-subpath.tsx',
}

// Code that Button doesn't use. The shared context uses the forms JSON Pointer
// utility, so that is the only extension code allowed.
const notUsedByButton = [
  /[/\\]node_modules[/\\](ajv|ajv-errors|zod|intl-messageformat|@formatjs|date-fns)[/\\]/,
  /[/\\]node_modules[/\\]@dnb[/\\]eufemia[/\\]extensions[/\\](?!forms[/\\]utils[/\\]json-pointer[/\\])/,
]

// Button bundles the primary icons (about 50 modules). The icon barrel has
// more than 1,000.
const maxIconModulesForButton = 100

function assertBundledModules(
  name: string,
  getError: (ids: string[]) => string | undefined
): Plugin {
  return {
    name,
    generateBundle(_, bundle) {
      const ids = Object.values(bundle).flatMap((output) =>
        output.type === 'chunk'
          ? Object.entries(output.modules)
              .filter(([, module]) => module.renderedLength > 0)
              .map(([id]) => id)
          : []
      )

      const error = getError(ids)
      if (error) {
        this.error(error)
      }
    },
  }
}

export default defineConfig(({ mode }) => {
  const buttonOnlyEntry = buttonOnlyEntries[mode]
  if (buttonOnlyEntry) {
    return {
      plugins: [
        react(),
        assertBundledModules('assert-button-only', (ids) => {
          const unused = ids.filter((id) =>
            notUsedByButton.some((pattern) => pattern.test(id))
          )
          if (unused.length > 0) {
            return `Importing only Button (${mode}) must not bundle:\n${unused.join('\n')}`
          }

          const icons = ids.filter((id) =>
            /[/\\]node_modules[/\\]@dnb[/\\]eufemia[/\\]icons[/\\]/.test(
              id
            )
          )
          if (icons.length > maxIconModulesForButton) {
            return `Importing only Button (${mode}) bundled ${icons.length} icon modules, more than the ${maxIconModulesForButton} expected. Check if the icon barrel is bundled.`
          }
        }),
      ],
      build: {
        outDir: `dist-button/${mode}`,
        rolldownOptions: {
          input: buttonOnlyEntry,
          // Leave React out, so the bundle size is what Button costs.
          external: /^react(-dom)?(\/|$)/,
        },
      },
    }
  }

  return {
    plugins: [
      react(),
      assertBundledModules('assert-forms-dependencies', (ids) => {
        const zod = ids.find((id) =>
          /[/\\]node_modules[/\\]zod[/\\]/.test(id)
        )
        if (zod) {
          return `String-only forms must not bundle Zod: ${zod}`
        }

        const structuredClone = ids.find((id) =>
          /[/\\]node_modules[/\\]@ungap[/\\]structured-clone[/\\]/.test(id)
        )
        if (structuredClone) {
          return `Forms already provides a structuredClone fallback. Do not bundle a second one: ${structuredClone}`
        }
      }),
    ],
  }
})
