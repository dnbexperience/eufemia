import path from 'node:path'
import * as sass from 'sass'

const sourceRoot = path.resolve(__dirname, '../..')
const compiledStyles = new Map<string, string>()

// The Windows font compatibility workflow runs when these, or a style they load, change
export const fontTestStyleEntries = [
  'style/dnb-ui-core.scss',
  'style/dnb-ui-document.scss',
  'style/themes/ui/fonts.scss',
  'style/themes/birdhouse/birdhouse-theme-dark-mode.scss',
  ...['ui', 'sbanken', 'eiendom', 'carnegie', 'birdhouse'].map(
    (brand) => `style/themes/${brand}/${brand}-theme-basis.scss`
  ),
  ...[
    'button',
    'toggle-button',
    'breadcrumb',
    'pagination',
    'step-indicator',
    'upload',
    'dropdown',
    'date-picker',
    'skeleton',
  ].map(
    (component) => `components/${component}/style/dnb-${component}.scss`
  ),
  'extensions/forms/Value/Upload/style/dnb-value-upload.scss',
]

export function compileFontTestStyles(file: string) {
  if (!fontTestStyleEntries.includes(file)) {
    throw new Error(
      `Add ${file} to fontTestStyleEntries, so the Windows font check runs when it changes`
    )
  }

  const filePath = path.resolve(sourceRoot, file)
  const cached = compiledStyles.get(filePath)
  if (cached !== undefined) {
    return cached
  }

  // Font verification waits for the real face, even past Firefox's fallback deadline.
  const css = sass
    .compile(filePath)
    .css.replace(/font-display:\s*fallback;/g, 'font-display: block;')

  compiledStyles.set(filePath, css)
  return css
}
