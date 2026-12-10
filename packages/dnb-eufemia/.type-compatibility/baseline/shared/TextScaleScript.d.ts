/**
 * Opt-in text-scale helpers.
 *
 * `TextScaleHeadScript` runs synchronously in the document head before paint.
 * `TextScaleClient` is a client-rendering fallback that runs in a layout effect.
 */
export { applyTextScale, getTextScaleScript } from './TextScaleScriptUtils';
export declare function TextScaleHeadScript({ nonce }?: {
    nonce?: string;
}): import("react").JSX.Element;
/**
 * Client-rendering fallback. This runs before React paints, but cannot prevent
 * a flash when hydrating server-rendered HTML. Prefer `TextScaleHeadScript`.
 */
export declare function TextScaleClient(): any;
