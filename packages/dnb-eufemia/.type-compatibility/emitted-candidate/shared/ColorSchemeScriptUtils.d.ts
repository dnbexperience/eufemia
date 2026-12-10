/**
 * Returns the inline script that resolves the color scheme
 * from localStorage and adds the scope hash to <html>.
 * Place this in <head>.
 */
export declare function getHeadScript(scopeHash: string): string;
/**
 * Returns the inline script that adds the color-scheme class to <body>
 * and swaps the color-scheme classes on server-rendered Theme elements
 * while they are parsed, so the browser never paints them in the
 * wrong color scheme.
 * Place this as the first child of <body>.
 */
export declare function getBodyScript(): string;
/**
 * Returns the inline script that swaps color-scheme classes
 * on all .eufemia-theme elements in the static HTML.
 * Place this after the main content div.
 */
export declare function getContentScript(): string;
