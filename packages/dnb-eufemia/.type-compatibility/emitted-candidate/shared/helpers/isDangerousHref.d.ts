/**
 * Returns true when the given href uses a script-executing protocol
 * (`javascript:` or `vbscript:`). Browsers ignore leading control characters
 * and whitespace (including tabs and newlines) when resolving the scheme, so
 * those are stripped before testing to catch obfuscated values such as
 * `java\tscript:alert(1)`.
 *
 * Only script-executing protocols are blocked. `data:` and `blob:` URLs are
 * intentionally left untouched: they have legitimate uses (such as download
 * links and inline media), and modern browsers already block top-level `data:`
 * navigation triggered by a link click.
 */
export declare function isDangerousHref(href: unknown): boolean;
