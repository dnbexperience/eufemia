/**
 * Content Security Policy for the prerendered portal pages.
 *
 * GitHub Pages cannot send response headers, so the policy is delivered as a
 * <meta> element. Inline scripts are allowed by their SHA-256 hashes, computed
 * from the final HTML of each page.
 *
 * Imported by both prerender.mjs and the tests. Keep this module free of
 * Vite-resolved imports: prerender.mjs runs under plain Node.
 */

import { createHash } from 'node:crypto'

const assetsOrigin = 'https://assets.eufemia.dnb.no'

/**
 * Inject (or replace) the CSP and referrer meta elements in a page.
 *
 * `connectUrls` are the absolute URLs the page may fetch from, in addition to
 * its own origin. Relative or empty URLs are ignored.
 */
export function injectContentSecurityPolicy(
  html: string,
  connectUrls: Array<string | undefined> = []
): string {
  html = html.replace(
    /\s*<meta\s+(?:http-equiv="Content-Security-Policy"|name="referrer")[^>]*>/gi,
    ''
  )

  const policy = createContentSecurityPolicy(
    getInlineScriptHashes(html),
    connectUrls
  )
  const tags = `<meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="referrer" content="strict-origin-when-cross-origin">`

  // Keep <meta charset> first, so it stays within the first 1024 bytes,
  // and place the policy before any script.
  // eslint-disable-next-line security/detect-unsafe-regex -- Linear pattern, only runs at build time on the portal's own prerendered HTML
  const head = /<head\b[^>]*>(\s*<meta\s+charset=[^>]*>)?/i
  if (!head.test(html)) {
    throw new Error('Missing <head> in prerendered HTML')
  }

  return html.replace(head, (match) => match + tags)
}

export function createContentSecurityPolicy(
  scriptHashes: string[],
  connectUrls: Array<string | undefined> = []
): string {
  const connectOrigins = new Set([assetsOrigin])
  for (const url of connectUrls) {
    if (url && URL.canParse(url)) {
      connectOrigins.add(new URL(url).origin)
    }
  }

  return [
    "default-src 'self'",

    // 'unsafe-eval': react-live evaluates the editable code examples, and Ajv
    // compiles the JSON Schemas of the Forms examples, with `new Function`.
    ["script-src 'self' 'unsafe-eval'", ...scriptHashes].join(' '),

    // React renders style attributes and Emotion inserts <style> elements at
    // runtime. Neither can be allowed by hashes.
    "style-src 'self' 'unsafe-inline'",

    // Icons given by name load from the asset CDN
    `img-src 'self' data: blob: ${assetsOrigin}`,
    "font-src 'self'",
    ["connect-src 'self'", ...connectOrigins].join(' '),
    "form-action 'self' https://stackblitz.com",
    "object-src 'none'",
    "base-uri 'self'",
    "worker-src 'self'",
  ].join('; ')
}

/**
 * Hash the inline scripts the browser executes. JSON data blocks are not
 * executed, so they are not subject to `script-src`.
 */
export function getInlineScriptHashes(html: string): string[] {
  const hashes = new Set<string>()

  for (const [, attributes, content] of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script(?=[\s/>])[^>]*>/gi
  )) {
    const type = attributes.match(/(?:^|\s)type\s*=\s*["']?([^"'\s>]*)/i)
    if (
      /(?:^|\s)src\s*=/i.test(attributes) ||
      /json/i.test(type?.[1] ?? '')
    ) {
      continue
    }

    hashes.add(
      `'sha256-${createHash('sha256').update(content).digest('base64')}'`
    )
  }

  return [...hashes]
}
