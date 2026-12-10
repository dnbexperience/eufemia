/**
 * Helpers for safely removing unused `@dnb/eufemia` component CSS with PurgeCSS.
 *
 * Eufemia's JavaScript is tree-shakeable, but its CSS is not: `import
 * '@dnb/eufemia/style'` always ships every component's styles. Class-based
 * purging on its own is unsafe, because Eufemia composes modifier classes at
 * runtime (for example `dnb-button--${variant}`), so the full class name never
 * appears literally in your source.
 *
 * The safe unit of removal is therefore the whole component block, together
 * with the other blocks it styles or renders. This module reads the shipped
 * style manifest, detects which components your source imports, and produces a
 * PurgeCSS-compatible safelist that keeps every used block and its
 * dependencies.
 */
export type StyleGroup = 'components' | 'fragments' | 'extensions';
export type StyleManifestEntry = {
    /** Source directory name, e.g. `autocomplete` or `date-picker`. */
    name: string;
    /** Which part of the library the entry belongs to. */
    group: StyleGroup;
    /** The BEM block prefix used by the entry, e.g. `dnb-autocomplete`. */
    classPrefix: string;
    /** Transitively resolved component CSS dependencies (directory names). */
    dependencies: string[];
};
export type StyleManifest = {
    /** Manifest schema version. */
    version: number;
    /** Map of entry name to its style metadata. */
    entries: Record<string, StyleManifestEntry>;
    /**
     * Foundation block prefixes that are always required, independent of which
     * components are used (the HTML element styles such as `dnb-p`, `dnb-hr`,
     * `dnb-h`, `dnb-ul` emitted by the shared `Element` wrapper as a runtime
     * `dnb-${tag}` class). Optional for backwards compatibility with manifests
     * generated before this field existed.
     */
    foundation?: string[];
    /**
     * Per-member component dependencies for the Eufemia Forms extension, keyed by
     * the compound member name (`Field.Upload`, `Value.Upload`, …). These heavy
     * field/value specific components (for example `Field.Upload` -> `upload`,
     * `table`) are kept only when that specific member is detected, instead of for
     * every forms import. Optional for backwards compatibility with manifests
     * generated before this field existed.
     */
    formsFieldDependencies?: Record<string, string[]>;
};
export type CreateSafelistOptions = {
    /** Directories to scan for `@dnb/eufemia` imports. Defaults to `['src']`. */
    sources?: string[];
    /**
     * File extensions to scan. Defaults to `ts`, `tsx`, `js`, `jsx` and `mdx`.
     */
    extensions?: string[];
    /**
     * Explicit list of used component names (for example
     * `['autocomplete', 'button']`). Provide this to opt out of automatic
     * detection and manage the list yourself.
     */
    components?: string[];
    /** Provide a manifest directly instead of loading the shipped one. */
    manifest?: StyleManifest;
    /** Path to a `style-manifest.json` to load instead of the shipped one. */
    manifestPath?: string;
    /**
     * Include a small set of always-keep global/structural prefixes
     * (`dnb-core-style`, `dnb-spacing`, `eufemia-theme`) and the element
     * foundation CSS declared by the manifest (`dnb-p`, `dnb-hr`, `dnb-h`, …).
     * Defaults to `true`.
     */
    includeGlobals?: boolean;
    /** Override the default global prefixes that are always kept. */
    globalPrefixes?: string[];
};
export type Safelist = {
    /** The resolved set of kept component names (used + transitive deps), sorted. */
    components: string[];
    /** The resolved set of kept BEM block prefixes, sorted. */
    prefixes: string[];
    /** Regular expressions ready to use as PurgeCSS `safelist.greedy`. */
    greedy: RegExp[];
    /**
     * Serializable regex source strings (for writing to JSON/config). Hydrate
     * with `new RegExp(source)` to get the same expressions as `greedy`.
     */
    patterns: string[];
};
/**
 * Scan the given source directories for `@dnb/eufemia` imports and resolve them
 * to component names known to the manifest.
 *
 * Recognises named imports (including aliases), deep imports identified by their
 * path (`@dnb/eufemia/components/Button`), namespace imports together with their
 * `Namespace.Component` member usage, and any import from the Eufemia Forms
 * subpath (`@dnb/eufemia/extensions/forms`), which keeps the shared forms style
 * namespace base. Forms field/value member usage (`<Field.Upload>`) additionally
 * keeps that field's heavy components (for example `Upload` and `Table`), so an
 * unused field's CSS is not shipped. Type-only imports and identifiers that do
 * not match a manifest entry are ignored.
 *
 * Detection is static, so usage that is not visible in the import/member text
 * (for example a component chosen through a computed string) is not picked up –
 * add any such components manually with the `components` option.
 */
export declare function detectUsedComponents(options: {
    /** The manifest to resolve detected imports against. */
    manifest: StyleManifest;
    /** Directories to scan for `@dnb/eufemia` imports. Defaults to `['src']`. */
    sources?: string[];
    /** File extensions to scan. Defaults to `ts`, `tsx`, `js`, `jsx`, `mdx`. */
    extensions?: string[];
}): string[];
/**
 * Build a PurgeCSS-compatible safelist for the `@dnb/eufemia` component CSS your
 * application actually uses.
 *
 * By default it loads the shipped style manifest and auto-detects the used
 * components by scanning `sources` for `@dnb/eufemia` imports. Pass
 * `components` to manage the list yourself, or `manifest` / `manifestPath` to
 * use a manifest other than the shipped one.
 *
 * @example
 * // purgecss.config.js
 * import { createSafelist } from '@dnb/eufemia/style/optimizer.js'
 *
 * const { greedy } = createSafelist({ sources: ['src'] })
 * export default { content, css, safelist: { greedy } }
 */
export declare function createSafelist(options?: CreateSafelistOptions): Safelist;
/**
 * Shield the Eufemia rules that PurgeCSS would otherwise drop even though they
 * are in use and match the safelist.
 *
 * PurgeCSS walks *into* `:where()` / `:is()` and removes the nested selectors it
 * considers unused. Eufemia uses these pseudo-classes for specificity control,
 * for example the anchor mixins emit
 * `:where(:not(.dnb-anchor--no-style)).dnb-anchor`. There the meaningful class
 * (`dnb-anchor`) sits one level below the nested `:not()`, so PurgeCSS removes
 * the `:not()` selector, leaves an empty `:where()`, and then deletes the whole
 * rule. The matching `@supports not (selector(*:where(*)))` fallback has no
 * `:where()`, so it survives – meaning only modern browsers lose the styling.
 *
 * No safelist entry (standard, deep or greedy) can reach that nesting level, so
 * we annotate the affected rules up front with a `/* purgecss ignore *\/`
 * comment, which makes PurgeCSS keep the rule untouched and strip the comment
 * from the output. Only rules whose selector matches one of the kept `safelist`
 * patterns are protected, so unused components are still purged.
 *
 * Run this on each CSS string *before* handing it to PurgeCSS.
 *
 * @param css - The CSS to protect.
 * @param safelist - The greedy patterns from `createSafelist().greedy`.
 * @returns The CSS with ignore annotations inserted (unchanged if none apply).
 *
 * @example
 * import { createSafelist, protectWhereSelectors } from '@dnb/eufemia/style/optimizer.js'
 *
 * const { greedy } = createSafelist({ sources: ['src'] })
 * const guarded = protectWhereSelectors(originalCss, greedy)
 * const [result] = await new PurgeCSS().purge({
 *   content, css: [{ raw: guarded }], safelist: { greedy },
 * })
 */
export declare function protectWhereSelectors(css: string, safelist: RegExp[]): string;
