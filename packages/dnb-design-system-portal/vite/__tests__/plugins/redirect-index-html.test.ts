import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import redirectIndexHtmlPlugin, {
  notFoundMiddleware,
  redirectIndexHtmlMiddleware,
  trailingSlashMiddleware,
} from '../../client/plugins/redirect-index-html'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

describe('redirect-index-html', () => {
  function createMockReqRes(url: string, accept = 'text/html') {
    const req = { url, headers: { accept } }
    const res = {
      writeHead: vi.fn(),
      end: vi.fn(),
    }
    const next = vi.fn()
    return { req, res, next }
  }

  describe('redirectIndexHtmlMiddleware', () => {
    const middleware = redirectIndexHtmlMiddleware()

    it('redirects /path/index.html to /path/', () => {
      const { req, res, next } = createMockReqRes(
        '/uilib/components/button/demos/index.html'
      )
      middleware(req as any, res as any, next)

      expect(res.writeHead).toHaveBeenCalledWith(301, {
        Location: '/uilib/components/button/demos/',
      })
      expect(res.end).toHaveBeenCalled()
      expect(next).not.toHaveBeenCalled()
    })

    it('redirects /index.html to /', () => {
      const { req, res, next } = createMockReqRes('/index.html')
      middleware(req as any, res as any, next)

      expect(res.writeHead).toHaveBeenCalledWith(301, {
        Location: '/',
      })
      expect(res.end).toHaveBeenCalled()
      expect(next).not.toHaveBeenCalled()
    })

    it('does not redirect clean URLs', () => {
      const { req, res, next } = createMockReqRes(
        '/uilib/components/button/'
      )
      middleware(req as any, res as any, next)

      expect(res.writeHead).not.toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })

    it('does not redirect non-index HTML files', () => {
      const { req, res, next } = createMockReqRes('/404.html')
      middleware(req as any, res as any, next)

      expect(res.writeHead).not.toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })

    it('does not redirect when url is undefined', () => {
      const req = { url: undefined }
      const res = { writeHead: vi.fn(), end: vi.fn() }
      const next = vi.fn()
      middleware(req as any, res as any, next)

      expect(res.writeHead).not.toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })
  })

  describe('trailingSlashMiddleware', () => {
    const outDir = '/out'

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('redirects /path to /path/ when index.html exists', () => {
      vi.spyOn(fs, 'existsSync').mockReturnValue(true)
      const middleware = trailingSlashMiddleware(outDir)
      const { req, res, next } = createMockReqRes(
        '/uilib/components/button'
      )
      middleware(req as any, res as any, next)

      expect(res.writeHead).toHaveBeenCalledWith(301, {
        Location: '/uilib/components/button/',
      })
      expect(res.end).toHaveBeenCalled()
      expect(next).not.toHaveBeenCalled()
    })

    it('preserves query string when redirecting', () => {
      vi.spyOn(fs, 'existsSync').mockReturnValue(true)
      const middleware = trailingSlashMiddleware(outDir)
      const { req, res, next } = createMockReqRes(
        '/uilib/components/button?skeleton'
      )
      middleware(req as any, res as any, next)

      expect(res.writeHead).toHaveBeenCalledWith(301, {
        Location: '/uilib/components/button/?skeleton',
      })
    })

    it('does not redirect when index.html does not exist', () => {
      vi.spyOn(fs, 'existsSync').mockReturnValue(false)
      const middleware = trailingSlashMiddleware(outDir)
      const { req, res, next } = createMockReqRes('/nonexistent')
      middleware(req as any, res as any, next)

      expect(res.writeHead).not.toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })

    it('does not redirect paths that already have a trailing slash', () => {
      const middleware = trailingSlashMiddleware(outDir)
      const { req, res, next } = createMockReqRes(
        '/uilib/components/button/'
      )
      middleware(req as any, res as any, next)

      expect(res.writeHead).not.toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })

    it('does not redirect the root path', () => {
      const middleware = trailingSlashMiddleware(outDir)
      const { req, res, next } = createMockReqRes('/')
      middleware(req as any, res as any, next)

      expect(res.writeHead).not.toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })

    it('does not redirect paths with file extensions', () => {
      const middleware = trailingSlashMiddleware(outDir)
      const { req, res, next } = createMockReqRes('/assets/style.css')
      middleware(req as any, res as any, next)

      expect(res.writeHead).not.toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })
  })

  describe('notFoundMiddleware', () => {
    let outDir: string

    beforeEach(() => {
      outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-preview-'))
      fs.mkdirSync(path.join(outDir, 'web', 'forms', 'Form'), {
        recursive: true,
      })
      fs.writeFileSync(
        path.join(outDir, 'web', 'forms', 'Form', 'index.html'),
        'page'
      )
      fs.writeFileSync(path.join(outDir, 'index.html'), 'home')
      fs.writeFileSync(path.join(outDir, 'CNAME'), 'eufemia.dnb.no')
      fs.writeFileSync(path.join(outDir, '404.html'), 'not found')
    })

    afterEach(() => {
      fs.rmSync(outDir, { recursive: true, force: true })
    })

    it('serves 404.html for a missing page', () => {
      const middleware = notFoundMiddleware(outDir)
      const { req, res, next } = createMockReqRes('/web/missing/')
      middleware(req as any, res as any, next)

      expect(res.writeHead).toHaveBeenCalledWith(404, {
        'Content-Type': 'text/html; charset=utf-8',
      })
      expect(String(res.end.mock.calls[0][0])).toBe('not found')
      expect(next).not.toHaveBeenCalled()
    })

    it('serves 404.html when only the letter case differs', () => {
      const middleware = notFoundMiddleware(outDir)
      const { req, res, next } = createMockReqRes('/web/forms/form/')
      middleware(req as any, res as any, next)

      expect(res.writeHead).toHaveBeenCalledWith(404, expect.anything())
      expect(next).not.toHaveBeenCalled()
    })

    it('passes requests that do not load a page through', () => {
      const middleware = notFoundMiddleware(outDir)
      const { req, res, next } = createMockReqRes(
        '/portal-search/v1?q=button',
        '*/*'
      )
      middleware(req as any, res as any, next)

      expect(res.writeHead).not.toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })

    it('passes existing pages and files through', () => {
      const middleware = notFoundMiddleware(outDir)

      for (const url of ['/', '/web/forms/Form/', '/CNAME', '/x.js']) {
        const { req, res, next } = createMockReqRes(url)
        middleware(req as any, res as any, next)

        expect(res.writeHead).not.toHaveBeenCalled()
        expect(next).toHaveBeenCalled()
      }
    })
  })

  describe('plugin interface', () => {
    it('returns a plugin with the correct name', () => {
      const plugin = redirectIndexHtmlPlugin()
      expect(plugin.name).toBe('redirect-index-html')
    })

    it('has configureServer hook', () => {
      const plugin = redirectIndexHtmlPlugin()
      expect(plugin.configureServer).toBeDefined()
    })

    it('has configurePreviewServer hook', () => {
      const plugin = redirectIndexHtmlPlugin()
      expect(plugin.configurePreviewServer).toBeDefined()
    })

    it('has configResolved hook', () => {
      const plugin = redirectIndexHtmlPlugin()
      expect(plugin.configResolved).toBeDefined()
    })
  })
})
