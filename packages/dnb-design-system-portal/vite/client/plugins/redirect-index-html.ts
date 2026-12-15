/**
 * Vite plugin that normalizes URLs /
 * trailingSlash: 'always' behavior.
 *
 * Middleware layers:
 *
 * 1. **redirectIndexHtml** – rewrites `/path/index.html` → `/path/`
 *    (dev and preview).
 * 2. **trailingSlash** – redirects `/path` → `/path/` when
 *    `<outDir>/path/index.html` exists on disk (preview).
 * 3. **notFound** – serves `404.html` with a 404 status when no page
 *    exists for the exact path (preview).
 *
 * Without the trailing-slash redirect the preview server's SPA
 * fallback kicks in and serves the root `index.html` (the homepage)
 * for any path that doesn't end in `/` — which is every sidebar link
 * because the SSR-rendered `<a href>` values omit the slash.
 * This makes the portal appear broken when JavaScript is disabled.
 */

import path from 'node:path'
import fs from 'node:fs'
import type { Plugin, Connect, ResolvedConfig } from 'vite'

export function redirectIndexHtmlMiddleware(): Connect.NextHandleFunction {
  return (req, res, next) => {
    if (req.url?.endsWith('/index.html')) {
      const cleanUrl = req.url.replace(/index\.html$/, '')
      res.writeHead(301, { Location: cleanUrl })
      res.end()
      return
    }
    next()
  }
}

/**
 * Redirects `/path` → `/path/` when `<outDir>/path/index.html` exists.
 * This mirrors the behavior of most static hosting providers and
 * ensures that prerendered pages are served correctly without JS.
 */
export function trailingSlashMiddleware(
  outDir: string
): Connect.NextHandleFunction {
  return (req, res, next) => {
    const url = req.url || ''
    const pathname = url.split('?')[0].split('#')[0]

    // Only redirect paths without a trailing slash and without a file extension
    if (
      pathname !== '/' &&
      !pathname.endsWith('/') &&
      !path.extname(pathname)
    ) {
      const indexPath = path.join(outDir, pathname, 'index.html')
      if (fs.existsSync(indexPath)) {
        const query = url.includes('?') ? url.slice(url.indexOf('?')) : ''
        res.writeHead(301, { Location: pathname + '/' + query })
        res.end()
        return
      }
    }
    next()
  }
}

/**
 * Serves `<outDir>/404.html` with a 404 status when a page load requests a
 * path without a file or page for the exact, case-sensitive path, like the
 * production hosting.
 */
export function notFoundMiddleware(
  outDir: string
): Connect.NextHandleFunction {
  return (req, res, next) => {
    let pathname: string
    try {
      pathname = decodeURIComponent((req.url || '/').split(/[?#]/)[0])
    } catch {
      next()
      return
    }

    const notFoundPath = path.join(outDir, '404.html')
    if (
      (req.method && req.method !== 'GET' && req.method !== 'HEAD') ||
      // Only page loads, so API requests such as search reach their handlers
      !String(req.headers?.accept ?? '').includes('text/html') ||
      path.extname(pathname) ||
      hasExactPath(outDir, pathname) ||
      hasExactPath(outDir, path.posix.join(pathname, 'index.html')) ||
      !fs.existsSync(notFoundPath)
    ) {
      next()
      return
    }

    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(fs.readFileSync(notFoundPath))
  }
}

function hasExactPath(outDir: string, pathname: string) {
  try {
    const filePath = path.join(outDir, pathname)
    if (!fs.statSync(filePath).isFile()) {
      return false
    }

    // Case-insensitive file systems would otherwise accept any letter case.
    return fs.realpathSync
      .native(filePath)
      .split(path.sep)
      .join('/')
      .endsWith(path.posix.normalize(pathname))
  } catch {
    return false
  }
}

export default function redirectIndexHtmlPlugin(): Plugin {
  let resolvedConfig: ResolvedConfig

  return {
    name: 'redirect-index-html',

    configResolved(config) {
      resolvedConfig = config
    },

    configureServer(server) {
      server.middlewares.use(redirectIndexHtmlMiddleware())
    },

    configurePreviewServer(server) {
      server.middlewares.use(redirectIndexHtmlMiddleware())

      const outDir = resolvedConfig?.build?.outDir || 'public'
      server.middlewares.use(trailingSlashMiddleware(outDir))
      server.middlewares.use(notFoundMiddleware(outDir))
    },
  }
}
