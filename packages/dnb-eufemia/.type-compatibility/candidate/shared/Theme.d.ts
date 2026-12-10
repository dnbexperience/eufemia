/**
 * Theme Provider
 *
 */
import { Fragment } from 'react';
import type { HTMLAttributes } from 'react';
import type { DynamicElement } from '../../baseline/shared/types';
import type { ThemeName } from '../../baseline/style/themes/capabilities';
export type ThemeNames = ThemeName;
export type ThemeVariants = string;
export type ThemeDensities = 'basis';
/**
 * @deprecated Use `ThemeDensities` instead. This type will be removed in v13.
 */
export type ThemeSizes = ThemeDensities;
export type ContrastMode = boolean;
/**
 * Controls the color scheme. Use `'dark'` or `'light'` to set explicitly, or `'auto'` to follow the user's system preference. Defaults to `undefined`.
 */
export type ThemeColorScheme = 'auto' | 'light' | 'dark';
export type ThemeTypography = 'web' | 'native';
/**
 * Adjusts component appearance based on background. Defaults to `undefined`.
 * Use `'initial'` to reset to the component's default behavior, ignoring any parent surface context.
 */
export type ThemeSurface = 'light' | 'dark' | 'initial';
export type ThemeProps = {
    brand?: ThemeNames;
    /**
     * Deprecated. Use `brand` instead.
     * @deprecated Use `brand` instead. This property will be removed in v13.
     */
    name?: ThemeNames;
    variant?: ThemeVariants;
    density?: ThemeDensities;
    /**
     * Deprecated. Use `density` instead.
     * @deprecated Use `density` instead. This property will be removed in v13.
     */
    size?: ThemeSizes;
    contrastMode?: ContrastMode;
    /**
     * Controls the color scheme. Use `auto` to follow system preference and switch automatically between light and dark, `light` for light mode or `dark` for dark mode. When not set, the color scheme of a parent Theme is used.
     */
    colorScheme?: ThemeColorScheme;
    /**
     * Selects the brand's native app or web font size for body text and control labels in this Theme and its Eufemia React portals. Inherits from the parent Theme. Use web to override a native parent. Line heights and control dimensions stay the same.
     */
    typography?: ThemeTypography;
    surface?: ThemeSurface;
    element?: DynamicElement | typeof Fragment | false;
};
export type ThemeAllProps = ThemeProps & HTMLAttributes<HTMLElement>;
declare function Theme(themeProps: ThemeAllProps): import("react").JSX.Element;
export default Theme;
declare namespace Theme {
    var _a: ({ element, ...themeProps }: ThemeAllProps) => import("react").JSX.Element;
    export { _a as Context };
}
export declare function ThemeWrapper({ children, theme, element, className, isNestedColorScheme, ...rest }: {
    [x: string]: any;
    children: any;
    className?: any;
    element?: any;
    isNestedColorScheme?: boolean;
    theme: any;
}): any;
export declare function getThemeClasses(theme: ThemeProps, className?: any): any;
export type ThemeState = ThemeProps & Record<string, unknown>;
/**
 * Read the persisted theme state from localStorage.
 * Supports a `?eufemia-theme=<brand>` URL query override for the theme brand.
 */
export declare function getTheme(defaultBrand?: ThemeNames): ThemeState;
/**
 * Merge the given properties into the persisted theme state
 * and write it back to localStorage.
 */
export declare function setTheme(themeProps: Partial<ThemeState>, callback?: (theme: ThemeState) => void): void;
