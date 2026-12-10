export type ThemeCapability = {
    colorSchemes: ReadonlyArray<'light' | 'dark'>;
    darkModeStyle: string | null;
    supportsDarkSurface: boolean;
};
export declare const themeNames: readonly ["ui", "sbanken", "eiendom", "carnegie", "coconut", "birdhouse"];
export type ThemeName = (typeof themeNames)[number];
export declare const themeCapabilities: Record<ThemeName, ThemeCapability>;
