export type SanitizeUrlOptions = {
    /**
     * Allowed URL prefixes. Use `*` to allow any http(s) URL.
     */
    allowedPrefixes?: Array<string>;
    /**
     * Origin used to resolve relative URLs before they are checked against `allowedPrefixes`.
     */
    defaultOrigin?: string;
    /**
     * Protocols that are allowed besides http and https.
     */
    protocols?: Array<string>;
};
/**
 * Returns a safe URL, or `null` when the URL is not allowed.
 */
export declare function sanitizeUrl(url: string, { allowedPrefixes, defaultOrigin, protocols, }?: SanitizeUrlOptions): string | null;
