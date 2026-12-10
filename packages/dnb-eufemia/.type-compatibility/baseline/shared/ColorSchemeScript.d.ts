/**
 * Blocking scripts that prevent dark mode flash (FOUC).
 *
 * These scripts run synchronously before the browser paints,
 * setting the correct color-scheme classes on HTML elements
 * based on the user's stored preference or system setting.
 *
 *
 *   import {
 *     ColorSchemeHeadScript,
 *     ColorSchemeBodyFirstScript,
 *     ColorSchemeBodyLastScript,
 *   } from '@dnb/eufemia/shared/ColorSchemeScript'
 *
 *   <head>
 *     <ColorSchemeHeadScript />
 *   </head>
 *   <body>
 *     <ColorSchemeBodyFirstScript />
 *     {content}
 *     <ColorSchemeBodyLastScript />
 *   </body>
 *
 * All three accept standard script attributes, including `nonce` for a strict
 * Content-Security-Policy.
 */
import type { ScriptHTMLAttributes } from 'react';
export { getBodyScript, getContentScript } from './ColorSchemeScriptUtils';
/**
 * Script attributes forwarded to the rendered tag, such as `nonce` for a
 * Content-Security-Policy that does not allow `unsafe-inline`.
 */
export type ColorSchemeScriptProps = Omit<ScriptHTMLAttributes<HTMLScriptElement>, 'children' | 'dangerouslySetInnerHTML'>;
export type ColorSchemeHeadScriptProps = ColorSchemeScriptProps & {
    scopeHash?: string;
};
/**
 * Returns the inline script that resolves the color scheme
 * from localStorage and adds the scope hash to <html>.
 * Place this in <head>.
 */
export declare function getHeadScript(scopeHash?: string): string;
/**
 * Script component for <head>.
 * Resolves the color scheme and adds the scope hash class to <html>.
 */
export declare function ColorSchemeHeadScript({ scopeHash, ...props }?: ColorSchemeHeadScriptProps): import("react").JSX.Element;
/**
 * Script component for the first child of <body>.
 * Adds the color-scheme class to <body> and swaps the color-scheme
 * classes on server-rendered Theme elements while they are parsed.
 */
export declare function ColorSchemeBodyFirstScript(props?: ColorSchemeScriptProps): import("react").JSX.Element;
/**
 * Script component placed after the main content.
 * Swaps color-scheme classes on server-rendered Theme elements.
 */
export declare function ColorSchemeBodyLastScript(props?: ColorSchemeScriptProps): import("react").JSX.Element;
