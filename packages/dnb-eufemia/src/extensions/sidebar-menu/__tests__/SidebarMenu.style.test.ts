// @vitest-environment node

import path from 'node:path'
import postcss from 'postcss'
import { loadScss } from '../../../core/test-utils/testSetup'

// The DrawerList marks the selected option with a bar in forced colors
// mode. The section options must not paint over it or hide the focus.
it('keeps the section options readable and focusable in forced colors', () => {
  const css = postcss.parse(
    loadScss(path.resolve(__dirname, '../style/dnb-sidebar-menu.scss'))
  )
  const rules: string[] = []
  css.walkAtRules('media', (media) => {
    if (media.params === '(forced-colors: active)') {
      media.walkRules((rule) => {
        if (rule.selector.includes('.dnb-sidebar-menu__sections-portal')) {
          const declarations: string[] = []
          rule.walkDecls((decl) => {
            declarations.push(`${decl.prop}: ${decl.value}`)
          })
          rules.push(`${rule.selector} { ${declarations.join('; ')} }`)
        }
      })
    }
  })

  expect(rules).toMatchInlineSnapshot(`
    [
      ".dnb-sidebar-menu__sections-portal .dnb-drawer-list__option--selected .dnb-drawer-list__option__inner { padding-inline-start: 0.25rem }",
      "html[data-whatinput=keyboard] .dnb-sidebar-menu__sections-portal .dnb-drawer-list__option.dnb-drawer-list__option--focus .dnb-drawer-list__option__inner { outline: var(--focus-outline-width) solid CanvasText; outline-offset: var(--focus-outline-offset) }",
    ]
  `)
})
