// The documented ways to use the lint and PostCSS plugins, from
// packages/dnb-design-system-portal/src/docs/web/ai-tools-and-resources/developer-tools.mdx
import type { Linter } from 'eslint'
import type { Config } from 'stylelint'
import eufemiaEslint from '@dnb/eufemia/plugins/eslint.js'
import eufemiaStylelint from '@dnb/eufemia/plugins/stylelint.js'
import reviewRules from '@dnb/eufemia/plugins/review-rules.js'
import styleScopePlugin from '@dnb/eufemia/plugins/postcss-isolated-style-scope.js'

export const eslintRecommended: Array<Linter.Config> = [
  eufemiaEslint.recommended,
]

export const eslintCustom: Array<Linter.Config> = [
  {
    plugins: {
      eufemia: eufemiaEslint,
    },
    rules: {
      ...eufemiaEslint.recommended.rules,
      'eufemia/no-deprecated-color-variables': 'error',
    },
  },
]

export const stylelintRecommended: Config = eufemiaStylelint.recommended

export const deprecatedColors =
  reviewRules['eufemia/no-deprecated-color-variables']

export const postcssConfig = {
  plugins: [styleScopePlugin()],
}

export const postcssConfigWithoutWarnings = {
  plugins: [styleScopePlugin({ warnOnDeprecatedColorVariables: false })],
}
