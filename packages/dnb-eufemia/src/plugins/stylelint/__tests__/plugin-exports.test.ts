// @vitest-environment node

import stylelintPlugin from '../../stylelint.js'
import noDeprecatedColorVariables from '../rules/no-deprecated-color-variables.js'
import noUndefinedCustomProperty from '../rules/no-undefined-custom-property.cjs'
import noUnsafeFocusVisible from '../rules/no-unsafe-focus-visible.cjs'
import noUnusedUse from '../rules/no-unused-use.cjs'
import tokenNamePolicy from '../rules/token-name-policy.cjs'

// The type check of this file makes sure that TypeScript users can read
// `ruleName`, `rule` and `messages` from each rule, as they exist at runtime.
const rules = [
  noDeprecatedColorVariables,
  tokenNamePolicy,
  noUnusedUse,
  noUndefinedCustomProperty,
  noUnsafeFocusVisible,
]

describe('Stylelint plugin exports', () => {
  it('exposes ruleName, rule and messages on each rule', () => {
    for (const plugin of rules) {
      expect(plugin.ruleName).toMatch(/^eufemia\//)
      expect(typeof plugin.rule).toBe('function')
      expect(plugin.rule.ruleName).toBe(plugin.ruleName)
      expect(plugin.messages).toBe(plugin.rule.messages)
    }
  })

  it('exposes the same rules in the plugin pack', () => {
    expect(stylelintPlugin.map(({ ruleName }) => ruleName)).toEqual(
      rules.map(({ ruleName }) => ruleName)
    )
    expect(Object.keys(stylelintPlugin[0].messages)).toEqual(
      Object.keys(noDeprecatedColorVariables.messages)
    )
  })

  it('types the messages of each rule', () => {
    expect(
      noDeprecatedColorVariables.messages.rejected('--color-x')
    ).toContain('--color-x')
  })
})
