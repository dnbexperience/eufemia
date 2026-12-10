/**
 * Theme Hook
 *
 */
import type { ThemeProps } from './Theme';
export type UseThemeReturn = (ThemeProps & {
    isUi: boolean;
    isSbanken: boolean;
    /**
     * `true` for the transitional "coconut" brand only, so code can
     * single it out while it exists.
     *
     * @deprecated Removed together with the "coconut" brand.
     */
    isCoconut: boolean;
    /** Transitional preview brand. Do not rely on it in application code. */
    isBirdhouse: boolean;
    isEiendom: boolean;
    isCarnegie: boolean;
}) | null;
export default function useTheme(): UseThemeReturn;
