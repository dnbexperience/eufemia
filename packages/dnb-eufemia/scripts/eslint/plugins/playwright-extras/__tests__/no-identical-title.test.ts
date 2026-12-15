import { RuleTester } from 'eslint'
import rule from '../rules/no-identical-title'

const tester = new RuleTester()
const settings = {
  playwright: { globalAliases: { test: ['testWithClock'] } },
}

tester.run('no-identical-title', rule, {
  valid: [
    "test('a', () => {})\ntest('b', () => {})",
    "test.describe('a', () => { test('x', () => {}) })\ntest.describe('b', () => { test('x', () => {}) })",
    {
      code: "testWithClock('a', () => {})\ntestWithClock('b', () => {})",
      settings,
    },
  ],
  invalid: [
    {
      code: "test('a', () => {})\ntest('a', () => {})",
      errors: [{ messageId: 'duplicateTest' }],
    },
    {
      code: "testWithClock('a', () => {})\ntestWithClock('a', () => {})",
      settings,
      errors: [{ messageId: 'duplicateTest' }],
    },
    {
      code: "testWithClock.describe('a', () => {})\ntestWithClock.describe('a', () => {})",
      settings,
      errors: [{ messageId: 'duplicateDescribe' }],
    },
  ],
})
