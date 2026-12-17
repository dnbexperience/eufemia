/**
 * Theme Provider
 *
 */

import { Fragment, useContext, useRef } from 'react'
import type { HTMLAttributes, RefObject } from 'react'
import { clsx } from 'clsx'
import Context from './Context'
import Provider from './Provider'
import type { DynamicElement } from './types'
import { extendPropsWithContext } from './component-helper'
import withComponentMarkers from './helpers/withComponentMarkers'
import useMediaQuery from './useMediaQuery'
import useIsomorphicLayoutEffect from './helpers/useIsomorphicLayoutEffect'
import { getRootColorScheme } from './ColorSchemeScriptUtils'
import { themeCapabilities } from '../style/themes/capabilities'
import type { ThemeName } from '../style/themes/capabilities'

export type ThemeNames = ThemeName
export type ThemeVariants = string
export type ThemeDensities = 'basis'
/**
 * @deprecated Use `ThemeDensities` instead. This type will be removed in v13.
 */
export type ThemeSizes = ThemeDensities
export type ContrastMode = boolean
/**
 * Controls the color scheme. Use `'dark'` or `'light'` to set explicitly, or `'auto'` to follow the user's system preference. Defaults to `undefined`.
 */
export type ThemeColorScheme = 'auto' | 'light' | 'dark'

export type ThemeTypography = 'web' | 'native'

/**
 * Adjusts component appearance based on background. Defaults to `undefined`.
 * Use `'initial'` to reset to the component's default behavior, ignoring any parent surface context.
 */
export type ThemeSurface = 'light' | 'dark' | 'initial'

export type ThemeProps = {
  brand?: ThemeNames
  /**
   * Deprecated. Use `brand` instead.
   * @deprecated Use `brand` instead. This property will be removed in v13.
   */
  name?: ThemeNames
  variant?: ThemeVariants
  density?: ThemeDensities
  /**
   * Deprecated. Use `density` instead.
   * @deprecated Use `density` instead. This property will be removed in v13.
   */
  size?: ThemeSizes
  contrastMode?: ContrastMode
  /**
   * Controls the color scheme. Use `auto` to follow system preference and switch automatically between light and dark, `light` for light mode or `dark` for dark mode. When not set, the color scheme of a parent Theme is used.
   */
  colorScheme?: ThemeColorScheme
  /**
   * Selects the brand's native app or web font size for body text and control labels in this Theme and its Eufemia React portals. Inherits from the parent Theme. Use web to override a native parent. Line heights and control dimensions stay the same.
   */
  typography?: ThemeTypography
  surface?: ThemeSurface
  element?: DynamicElement | typeof Fragment | false
}

export type ThemeAllProps = ThemeProps & HTMLAttributes<HTMLElement>

export default function Theme(themeProps: ThemeAllProps) {
  const context = useContext(Context)

  const {
    children,
    element,
    brand,
    name,
    variant,
    density,
    size,
    contrastMode,
    colorScheme,
    typography,
    surface,
    ...restProps
  } = themeProps

  const prefersDarkColorScheme = useMediaQuery({
    query: '(prefers-color-scheme: dark)',
    disabled: colorScheme !== 'auto',
  })

  const activeColorScheme =
    colorScheme === 'auto'
      ? globalThis.__eufemiaColorScheme ||
        (prefersDarkColorScheme ? 'dark' : 'light')
      : colorScheme

  // Clean up after the first render so subsequent renders
  // use the normal useMediaQuery path
  useIsomorphicLayoutEffect(() => {
    delete globalThis.__eufemiaColorScheme
  }, [])

  const theme = extendPropsWithContext(
    {
      brand: brand ?? name,
      name: brand ?? name,
      variant,
      density: density ?? size,
      size: density ?? size,
      contrastMode,
      colorScheme: activeColorScheme,
      typography,
      surface,
    },
    null,
    context?.theme
  )

  const resolvedBrand = theme.brand ?? theme.name
  theme.brand = resolvedBrand
  theme.name = resolvedBrand

  const resolvedDensity = theme.density ?? theme.size
  theme.density = resolvedDensity
  theme.size = resolvedDensity

  // When surface is "initial", reset it to break context inheritance
  if (surface === 'initial') {
    theme.surface = undefined
  }

  // Detect if this Theme is nested inside another Theme with colorScheme
  const isNestedColorScheme = Boolean(context?.theme?.colorScheme)

  // A light-only brand, such as Carnegie, stays light in every color scheme
  const supportsDark =
    themeCapabilities[resolvedBrand]?.colorSchemes.includes('dark') ?? true
  useSyncRootColorScheme(
    supportsDark || !colorScheme ? colorScheme : 'light',
    isNestedColorScheme
  )

  return (
    <Provider theme={theme}>
      <ThemeWrapper
        element={element}
        theme={theme}
        isNestedColorScheme={isNestedColorScheme}
        {...restProps}
      >
        {children}
      </ThemeWrapper>
    </Provider>
  )
}

Theme.Context = ({ element, ...themeProps }: ThemeAllProps) => {
  return <Theme {...themeProps} element={false} />
}
withComponentMarkers(Theme.Context, {
  _supportsSpacingProps: 'passthrough',
})

export function ThemeWrapper({
  children,
  theme,
  element = null,
  className = null,
  isNestedColorScheme = false,
  ...rest
}) {
  const Wrapper = element === false ? Fragment : element || 'div'
  const ref = useRef<HTMLElement>(null)

  useSyncBodyColorScheme(theme, isNestedColorScheme)
  useSyncElementTheme(ref, theme)

  const classNames = getThemeClasses(theme, className)
  const { brand, variant, density } = theme

  if (Wrapper === Fragment) {
    return children
  }

  rest['ref'] = ref

  return (
    <Wrapper
      data-brand={brand}
      data-name={brand}
      data-variant={variant}
      data-density={density}
      data-size={density}
      className={classNames}
      {...rest}
    >
      {children}
    </Wrapper>
  )
}

export function getThemeClasses(theme: ThemeProps, className = null) {
  if (!theme) {
    return className
  }

  const {
    brand,
    name,
    variant,
    density,
    size,
    contrastMode,
    colorScheme,
    typography,
  } = theme
  const resolvedBrand = brand ?? name
  const resolvedDensity = density ?? size

  return clsx(
    className,
    'eufemia-theme',
    resolvedBrand && `eufemia-theme__${resolvedBrand}`,
    resolvedBrand &&
      variant &&
      `eufemia-theme__${resolvedBrand}--${variant}`,
    contrastMode && 'eufemia-theme__contrast-mode',
    colorScheme && `eufemia-theme__color-scheme--${colorScheme}`,
    typography && `eufemia-theme__typography--${typography}`,
    resolvedDensity && `eufemia-theme__density--${resolvedDensity}`,
    resolvedDensity && `eufemia-theme__size--${resolvedDensity}`
  )
}

/**
 * Hydration can retain mismatched server classes on the Theme wrapper.
 * Keep locally resolved theme settings in sync before paint.
 */
function useSyncElementTheme(
  ref: RefObject<HTMLElement>,
  theme: ThemeProps
) {
  const { colorScheme, typography } = theme || {}

  useIsomorphicLayoutEffect(() => {
    const el = ref.current
    if (!el) {
      return // stop here
    }

    if (colorScheme) {
      el.classList.remove(
        'eufemia-theme__color-scheme--light',
        'eufemia-theme__color-scheme--dark'
      )
      el.classList.add(`eufemia-theme__color-scheme--${colorScheme}`)
    }

    el.classList.remove(
      'eufemia-theme__typography--native',
      'eufemia-theme__typography--web'
    )
    if (typography) {
      el.classList.add(`eufemia-theme__typography--${typography}`)
    }
  }, [colorScheme, typography])
}

function useSyncBodyColorScheme(
  theme: ThemeProps,
  isNestedColorScheme: boolean
) {
  const colorScheme = theme?.colorScheme

  useIsomorphicLayoutEffect(() => {
    // Skip body sync for nested Theme components to avoid overriding
    // the root Theme's color scheme
    if (
      typeof document === 'undefined' ||
      !colorScheme ||
      isNestedColorScheme
    ) {
      return // stop here
    }

    document.body.classList.remove(
      'eufemia-theme__color-scheme--light',
      'eufemia-theme__color-scheme--dark'
    )
    document.body.classList.add(
      `eufemia-theme__color-scheme--${colorScheme}`
    )
  }, [colorScheme, isNestedColorScheme])
}

/**
 * Declares the supported color schemes on <html>, so the browser
 * does not treat a page with dark mode as a light-only page.
 */
function useSyncRootColorScheme(
  colorScheme: ThemeColorScheme | undefined,
  isNestedColorScheme: boolean
) {
  useIsomorphicLayoutEffect(() => {
    if (
      typeof document === 'undefined' ||
      !colorScheme ||
      isNestedColorScheme
    ) {
      return undefined // stop here
    }

    const style = document.documentElement.style
    const value = getRootColorScheme(colorScheme)
    const current = style.getPropertyValue('color-scheme')

    if (value) {
      style.setProperty('color-scheme', value)
    } else if (isOwnRootColorScheme(current)) {
      // Remove a value from the head script, but keep one the application set
      style.removeProperty('color-scheme')
    }

    return () => {
      if (value && style.getPropertyValue('color-scheme') === value) {
        style.removeProperty('color-scheme')
      }
    }
  }, [colorScheme, isNestedColorScheme])
}

function isOwnRootColorScheme(value: string) {
  return (
    value === getRootColorScheme('auto') ||
    value === getRootColorScheme('dark')
  )
}

const STORAGE_KEY = 'eufemia-theme'

export type ThemeState = ThemeProps & Record<string, unknown>

/**
 * Read the persisted theme state from localStorage.
 * Supports a `?eufemia-theme=<brand>` URL query override for the theme brand.
 */
export function getTheme(defaultBrand: ThemeNames = 'ui'): ThemeState {
  if (typeof window === 'undefined') {
    return { brand: defaultBrand, name: defaultBrand }
  }

  try {
    const data = window.localStorage.getItem(STORAGE_KEY)
    const theme = JSON.parse(data?.startsWith('{') ? data : '{}')

    const fromQuery =
      new URLSearchParams(window.location.search).get('eufemia-theme') ||
      null

    const brand = (fromQuery ||
      theme?.brand ||
      theme?.name ||
      defaultBrand) as ThemeNames
    const density = (theme?.density ?? theme?.size) as
      | ThemeDensities
      | undefined

    return {
      ...theme,
      brand,
      name: brand,
      ...(density && { density, size: density }),
    }
  } catch {
    return { brand: defaultBrand, name: defaultBrand }
  }
}

/**
 * Merge the given properties into the persisted theme state
 * and write it back to localStorage.
 */
export function setTheme(
  themeProps: Partial<ThemeState>,
  callback?: (theme: ThemeState) => void
): void {
  if (typeof window === 'undefined') {
    return // stop here
  }

  try {
    const currentTheme = getTheme()
    const brand = (themeProps.brand ??
      themeProps.name ??
      currentTheme.brand ??
      currentTheme.name) as ThemeNames
    const density = (themeProps.density ??
      themeProps.size ??
      currentTheme.density ??
      currentTheme.size) as ThemeDensities | undefined
    const theme = {
      ...currentTheme,
      ...themeProps,
      brand,
      name: brand,
      ...(density && { density, size: density }),
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(theme))
    callback?.(theme)
  } catch {
    // ignore storage errors
  }
}
