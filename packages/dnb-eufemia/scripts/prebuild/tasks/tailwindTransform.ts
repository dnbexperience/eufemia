/**
 * Tailwind CSS Variable Transformation
 *
 * Converts Eufemia CSS variables to Tailwind-compatible format
 */

/**
 * CSS Variables object type
 */
export type CSSVariables = Record<string, string>

/**
 * Converts CSS variables from Eufemia format to Tailwind-compatible format
 *
 * @param variables - Object containing CSS variables (key: value pairs)
 * @returns Converted variables in Tailwind-compatible format
 *
 * @example
 * const input = {
 *   '--sb-color-black': '#000',
 *   '--sb-font-size-small': '0.875rem',
 *   '--font-size-large': 'var(--sb-font-size-large)'
 * }
 *
 * const result = convertVariablesToTailwindFormat(input)
 * // Returns:
 * // {
 * //   '--color-sb-black': '#000',
 * //   '--text-sb-small': '0.875rem',
 * //   '--font-size-large': 'var(--text-sb-large)'
 * // }
 */
/**
 * Converts a brand-prefixed variable to Tailwind format
 */
const convertBrandVariable = (key: string, brand: string): string => {
  const brandPrefix = `--${brand}-`
  if (!key.startsWith(brandPrefix)) {
    return key
  }

  // Remove brand prefix to get the namespace
  const withoutBrand = key.replace(brandPrefix, '--')

  // Find matching namespace and convert
  for (const namespace of TAILWIND_NAMESPACES) {
    const namespacePrefix = `--${namespace}-`
    if (withoutBrand.startsWith(namespacePrefix)) {
      // Get the target namespace (may be mapped to a different name)
      const targetNamespace = NAMESPACE_MAPPINGS[namespace] || namespace
      return withoutBrand.replace(
        namespacePrefix,
        `--${targetNamespace}-${brand}-`
      )
    }
  }

  // If no namespace matches, just remove the brand prefix
  return withoutBrand
}

/**
 * Converts var() references to brand-prefixed variables
 */
const convertVarReferences = (value: string, brand: string): string => {
  let convertedValue = value

  // Convert each namespace pattern for brand variables
  for (const namespace of TAILWIND_NAMESPACES) {
    const targetNamespace = NAMESPACE_MAPPINGS[namespace] || namespace
    const pattern = new RegExp(`var\\(--${brand}-${namespace}-`, 'g')
    convertedValue = convertedValue.replace(
      pattern,
      `var(--${targetNamespace}-${brand}-`
    )
  }

  // Handle any remaining brand patterns
  convertedValue = convertedValue.replace(
    new RegExp(`var\\(--${brand}-`, 'g'),
    'var(--'
  )

  return convertedValue
}

/**
 * Converts var() references to base variables (non-brand) - but keeps original names
 */
const convertBaseVarReferences = (value: string): string => {
  // Don't convert base variable references - keep them as original names
  // This is because var() references should point to the actual CSS variables
  // that exist in the base CSS files, not the transformed Tailwind names
  return value
}

/**
 * Adds a 0.00625em offset to a breakpoint value so that Tailwind
 * min-width breakpoints trigger at the same viewport width as the
 * allAbove SCSS mixin used by the Grid component.
 */
const addBreakpointOffset = (value: string): string => {
  const match = value.match(/^([\d.]+)em$/)
  if (match) {
    const num = parseFloat(match[1]) + 0.00625
    return `${num}em`
  }
  return value
}

export const convertVariablesToTailwindFormat = (
  variables: CSSVariables
): CSSVariables => {
  const convertedVariables: CSSVariables = {}

  Object.entries(variables).forEach(([key, value]) => {
    if (key === '--font-family-display-skeleton') {
      return
    }

    let convertedKey = key
    let convertedValue = value

    // Check if this variable starts with any supported brand prefix
    for (const brand of SUPPORTED_BRANDS) {
      if (key.startsWith(`--${brand}-`)) {
        convertedKey = convertBrandVariable(key, brand)
        break
      }
    }

    // If no brand prefix was found, check if this is a non-brand variable that needs namespace mapping
    if (convertedKey === key) {
      for (const namespace of TAILWIND_NAMESPACES) {
        const namespacePrefix = `--${namespace}-`
        if (key.startsWith(namespacePrefix)) {
          const targetNamespace =
            NAMESPACE_MAPPINGS[namespace] || namespace
          if (targetNamespace !== namespace) {
            convertedKey = key.replace(
              namespacePrefix,
              `--${targetNamespace}-`
            )
          }
          break
        }
      }
    }

    // Convert var() references for all supported brands
    for (const brand of SUPPORTED_BRANDS) {
      if (value.includes(`var(--${brand}-`)) {
        convertedValue = convertVarReferences(convertedValue, brand)
        break
      }
    }

    // Convert var() references for base variables (non-brand)
    convertedValue = convertBaseVarReferences(convertedValue)

    // Add 0.00625em offset to breakpoint values so Tailwind min-width
    // breakpoints match the allAbove mixin used by the Grid component.
    if (convertedKey.startsWith('--breakpoint-')) {
      convertedValue = addBreakpointOffset(convertedValue)
    }

    convertedVariables[convertedKey] = convertedValue
  })

  return convertedVariables
}

/**
 * Supported brand prefixes for CSS variable transformation
 */
export const SUPPORTED_BRANDS: readonly string[] = ['sb', 'ca'] as const

/**
 * Tailwind CSS theme namespaces that can be transformed
 */
export const TAILWIND_NAMESPACES: readonly string[] = [
  'color',
  'font-family',
  'font-weight',
  'font-size',
  'line-height',
  'spacing',
  'shadow',
  'easing',
  'layout',
] as const

/**
 * Maps Tailwind namespace patterns to their target namespaces
 */
export const NAMESPACE_MAPPINGS: Record<string, string> = {
  'font-family': 'font',
  'font-size': 'text',
  'line-height': 'leading',
  easing: 'ease',
  layout: 'breakpoint',
  // font-weight stays as font-weight
  // color stays as color
  // spacing stays as spacing
  // shadow stays as shadow
}
