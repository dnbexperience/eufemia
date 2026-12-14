// The documented ways to use the lint plugins, from
// packages/dnb-design-system-portal/src/docs/web/ai-tools-and-resources/developer-tools.mdx
import type { Linter } from 'eslint'
import type { Config } from 'stylelint'
import eufemiaEslint from '@dnb/eufemia/plugins/eslint.js'
import eufemiaStylelint from '@dnb/eufemia/plugins/stylelint.js'
import reviewRules from '@dnb/eufemia/plugins/review-rules.js'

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
