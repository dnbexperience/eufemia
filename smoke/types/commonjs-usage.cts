// The documented ways to require the CommonJS build, from
// packages/dnb-design-system-portal/src/docs/web/ai-tools-and-resources/module-formats.mdx
// and packages/dnb-design-system-portal/src/docs/web/styling-and-themes/css/style-isolation.mdx
import components = require('@dnb/eufemia/cjs/components')
import ButtonModule = require('@dnb/eufemia/cjs/components/Button')
import styleScopePlugin = require('@dnb/eufemia/cjs/plugins/postcss-isolated-style-scope')
import '@dnb/eufemia/cjs/style'

export const Button = components.Button
export const ButtonDefault = ButtonModule.default

export const postcssConfig = {
  plugins: [styleScopePlugin()],
}
