import type { ReactNode } from 'react';
export type HighlightTextTag = 'mark' | 'span';
export type HighlightTextSearchMatch = 'word' | 'starts-with';
export type HighlightTextOptions = {
    /**
     * The term(s) to highlight. A string is split on whitespace into
     * multiple terms, an array is used as-is.
     */
    search: string | string[];
    /**
     * The class name applied to every highlighted part.
     */
    className: string;
    /**
     * The element used to wrap a highlighted part.
     * Default: 'mark'
     */
    tag?: HighlightTextTag;
    /**
     * Controls where the first term is allowed to match.
     * - 'word' (default): terms match at the start of any word.
     * - 'starts-with': the first term only matches at the start of the text.
     */
    searchMatch?: HighlightTextSearchMatch;
    /**
     * When true, terms are stripped down to letters and numbers before
     * matching, and matching is done anywhere in the text.
     */
    searchNumbers?: boolean;
    /**
     * Case-insensitive matching.
     * Default: true
     */
    ignoreCase?: boolean;
    /**
     * Terms at this index or later match anywhere in the text instead of
     * at a word boundary. Default: 0 (all terms match anywhere).
     */
    searchInWordIndex?: number;
    /**
     * When true, a top-level text node is wrapped in a plain span. Used to
     * preserve existing markup in some consumers.
     * Default: false
     */
    wrapInSpan?: boolean;
    /**
     * A prefix used when generating React keys.
     */
    keyPrefix?: string;
};
/**
 * Highlights every occurrence of the given search term(s) inside a ReactNode
 * by wrapping the matching text in the given tag with the given class name.
 * Handles strings, numbers, arrays and nested elements.
 */
export declare function highlightText(node: ReactNode, options: HighlightTextOptions): ReactNode;
/**
 * Returns a stable callback that highlights a ReactNode using the shared
 * {@link highlightText} engine. It owns a per-search render cache so repeated
 * calls with the same cache key (within one search) reuse the result. The
 * cache resets whenever the search or options change.
 *
 * The cache is keyed solely by `cacheKey`, so the caller must ensure the
 * `cacheKey` fully determines the node's content. Passing a stable key while
 * the node content changes (e.g. a position-based key) returns stale
 * highlights. When in doubt, omit `cacheKey` to always recompute.
 */
export declare function useHighlightText(options: HighlightTextOptions): (node: ReactNode, cacheKey?: string) => ReactNode;
