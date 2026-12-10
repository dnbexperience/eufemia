/**
 * Pure search/filter utility functions.
 *
 * These are framework-agnostic and can be used by Autocomplete,
 * MultiSelection, or any other component that needs search/filter behavior.
 */
import type { SearchOptions } from './SearchOptions';
export type SearchWordOptions = Pick<SearchOptions, 'numbers' | 'matchInsideWordsFrom' | 'match'>;
export type SearchWordData = {
    originalWord: string;
    processedWord: string;
    wordIndex: number;
    filterRegex: RegExp;
    scoreRegex: RegExp;
};
export type PreparedSearch = {
    searchWords: string[];
    searchWordsData: SearchWordData[];
    firstWordRegex: RegExp | null;
    /** The 0-based matchInsideWordsFrom threshold used for filtering and highlighting. */
    matchInsideWordsFromIndex: number;
    /** Whether number-optimized matching is enabled. */
    numbers: boolean;
};
export type MatchedWord = {
    word: string;
    wordIndex: number;
    wordScore: number;
};
/**
 * Prepare search data from a raw input value.
 *
 * Splits the input into words, builds filter and score regexes
 * for each word, and returns the prepared search data.
 */
export declare function prepareSearchWords(value: string | null, options?: SearchWordOptions): PreparedSearch;
/**
 * Find and score matching words in a content chunk.
 *
 * Tests each prepared search word against the content and
 * returns an array of matched words with their relevance scores.
 */
export declare function findMatchingWords(contentChunk: string | null, preparedSearch: PreparedSearch): MatchedWord[];
/**
 * Calculate total relevance score from matched words.
 */
export declare function calculateTotalScore(matchedWords: MatchedWord[]): number;
/**
 * Check whether multiple numeric search terms all matched.
 *
 * When searching with multiple numeric terms (e.g. "123 456"),
 * ALL terms must match for the item to be included.
 * Returns `false` if the item should be excluded.
 */
export declare function passesNumericTermsCheck(matchedWords: MatchedWord[], preparedSearch: PreparedSearch): boolean;
