// @vitest-environment node

import fs from 'fs'
import path from 'path'

const pluginPack = require('../index.js')

describe('Stylelint plugin documentation', () => {
  it('lists every rule the plugin exports', () => {
    const docs = fs.readFileSync(
      path.resolve(
        __dirname,
        '../../../../../dnb-design-system-portal/src/docs/web/ai-tools-and-resources/developer-tools.mdx'
      ),
      'utf-8'
    )
    const stylelintSection = docs.slice(
      docs.indexOf('### Stylelint'),
      docs.indexOf('### Review rule metadata')
    )
    const documentedRules = Array.from(
      stylelintSection.matchAll(/^- \*\*`(eufemia\/[a-z-]+)`\*\*/gm),
      (match) => match[1]
    )

    expect(documentedRules.sort()).toEqual(
      pluginPack.map((plugin) => plugin.ruleName).sort()
    )
  })
})
