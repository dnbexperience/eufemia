import { describe, it, expect, beforeEach, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  collectUrls,
  getRoutePreloads,
  getPageMeta,
  injectHtml,
  buildRedirectHtml,
  getOutputPath,
} from '../../prod/prerender-utils'
import { getContentScript } from '@dnb/eufemia/src/shared/ColorSchemeScript'
import { getPreHydrationScript } from '@dnb/eufemia/src/extensions/sidebar-menu/SidebarMenuPreHydrationScript'
import type {
  RouteEntry,
  SSRManifest,
  ClientManifest,
} from '../../prod/prerender-utils'

vi.mock('../../../static/og/manifest.json', () => ({
  default: {
    '/uilib/components/button/': {
      kind: 'screenshot',
      file: 'images/' + 'a'.repeat(64) + '.png',
      alt: 'Button example',
    },
  },
}))

describe('prerender-utils', () => {
  describe('collectUrls', () => {
    it('always includes root /', () => {
      const urls = collectUrls([])
      expect(urls).toEqual(['/'])
    })

    it('collects route paths with trailing slashes', () => {
      const routes: RouteEntry[] = [
        { path: '/about' },
        { path: '/uilib/components/button' },
      ]
      const urls = collectUrls(routes)
      expect(urls).toEqual(['/', '/about/', '/uilib/components/button/'])
    })

    it('preserves existing trailing slashes', () => {
      const routes: RouteEntry[] = [{ path: '/about/' }]
      const urls = collectUrls(routes)
      expect(urls).toEqual(['/', '/about/'])
    })

    it('filters out catch-all routes', () => {
      const routes: RouteEntry[] = [{ path: '/about' }, { path: '*' }]
      const urls = collectUrls(routes)
      expect(urls).toEqual(['/', '/about/'])
    })

    it('filters out 404 routes', () => {
      const routes: RouteEntry[] = [
        { path: '/about' },
        { path: '/404' },
        { path: '/404/custom' },
      ]
      const urls = collectUrls(routes)
      expect(urls).toEqual(['/', '/about/'])
    })

    it('skips routes without a path', () => {
      const routes: RouteEntry[] = [
        { path: '/about' },
        { index: true },
        { path: undefined },
      ]
      const urls = collectUrls(routes)
      expect(urls).toEqual(['/', '/about/'])
    })

    it('deduplicates routes', () => {
      const routes: RouteEntry[] = [
        { path: '/about' },
        { path: '/about/' },
        { path: '/about' },
      ]
      const urls = collectUrls(routes)
      expect(urls).toEqual(['/', '/about/'])
    })

    it('does not duplicate root when a route has path /', () => {
      const routes: RouteEntry[] = [{ path: '/' }]
      const urls = collectUrls(routes)
      expect(urls).toEqual(['/'])
    })

    it('collects nested child routes', () => {
      const routes: RouteEntry[] = [
        {
          path: '/web/get-started/design-for-web',
          children: [
            {
              path: '/web/layout-and-typography/typography/design-guidance',
            },
            {
              path: '/web/styling-and-themes/legacy-colors',
              children: [
                { path: '/web/styling-and-themes/legacy-colors/tables' },
              ],
            },
          ],
        },
      ]

      const urls = collectUrls(routes)

      expect(urls).toEqual([
        '/',
        '/web/get-started/design-for-web/',
        '/web/layout-and-typography/typography/design-guidance/',
        '/web/styling-and-themes/legacy-colors/',
        '/web/styling-and-themes/legacy-colors/tables/',
      ])
    })
  })

  describe('getPageMeta', () => {
    const nodes = [
      {
        fields: { slug: 'uilib/components/button' },
        frontmatter: {
          title: 'Button',
          description: 'A button component',
        },
      },
      {
        fields: { slug: 'uilib/components/button/overview' },
        frontmatter: { title: '', description: '', showTabs: true },
      },
      {
        fields: { slug: 'uilib/components/button/properties' },
        frontmatter: { title: '', description: '', showTabs: true },
      },
      {
        fields: { slug: 'uilib/components/card' },
        frontmatter: {
          title: 'Card',
          description: 'A card container',
        },
      },
      {
        fields: { slug: '' },
        frontmatter: { title: 'Home', description: 'Welcome' },
      },
    ]

    it('returns title and description for a direct match', () => {
      const meta = getPageMeta('/uilib/components/button/', nodes)
      expect(meta).toEqual({
        title: 'Button',
        description: 'A button component',
      })
    })

    it('constructs tab title for tab sub-pages with showTabs', () => {
      const meta = getPageMeta('/uilib/components/button/overview/', nodes)
      expect(meta.title).toBe('Button → Overview')
      expect(meta.description).toBe(
        'Overview for Button. A button component'
      )
    })

    it('constructs tab title for properties tab', () => {
      const meta = getPageMeta(
        '/uilib/components/button/properties/',
        nodes
      )
      expect(meta.title).toBe('Button → Properties')
      expect(meta.description).toBe(
        'Properties for Button. A button component'
      )
    })

    it('constructs tab title when the tab keys are full paths', () => {
      const fullPathNodes = [
        {
          fields: { slug: 'uilib/components/country-flag' },
          frontmatter: {
            title: 'CountryFlag',
            description: '',
            tabs: [
              {
                title: 'Overview',
                key: '/uilib/components/country-flag/overview',
              },
              {
                title: 'Demos',
                key: '/uilib/components/country-flag/demos',
              },
            ],
          },
        },
        {
          fields: { slug: 'uilib/components/country-flag/demos' },
          frontmatter: { title: '', description: '', showTabs: true },
        },
      ]
      const meta = getPageMeta(
        '/uilib/components/country-flag/demos/',
        fullPathNodes
      )
      expect(meta.title).toBe('CountryFlag → Demos')
    })

    it('inherits parent title without tab suffix when showTabs is not set', () => {
      const noTabNodes = [
        {
          fields: { slug: 'uilib/components/button' },
          frontmatter: { title: 'Button', description: '' },
        },
        {
          fields: { slug: 'uilib/components/button/overview' },
          frontmatter: { title: '', description: '' },
        },
      ]
      const meta = getPageMeta(
        '/uilib/components/button/overview/',
        noTabNodes
      )
      expect(meta.title).toBe('Button')
    })

    it('returns empty strings for unknown routes', () => {
      const meta = getPageMeta('/unknown/', nodes)
      expect(meta).toEqual({ title: '', description: '' })
    })

    it('uses contentTitle when the page has no title', () => {
      const contentTitleNodes = [
        {
          fields: { slug: 'uilib/intro' },
          frontmatter: { title: 'Intro', description: '' },
        },
        {
          fields: { slug: 'uilib/intro/03-accessibility' },
          frontmatter: { contentTitle: 'Accessibility' },
        },
      ]
      const meta = getPageMeta(
        '/uilib/intro/03-accessibility/',
        contentTitleNodes
      )
      expect(meta.title).toBe('Accessibility')
    })

    it('resolves root URL to index', () => {
      const meta = getPageMeta('/', nodes)
      expect(meta.title).toBe('Home')
    })
  })

  describe('getRoutePreloads', () => {
    it('preloads the initial virtual route and its static dependencies', () => {
      const preloads = getRoutePreloads(
        '/',
        {},
        {
          '../../virtual-home': {
            file: 'assets/home.js',
            imports: ['shared'],
          },
          shared: { file: 'assets/shared.js', css: ['assets/shared.css'] },
        },
        undefined,
        'virtual-home'
      )
      expect(preloads).toEqual({
        js: ['/assets/home.js', '/assets/shared.js'],
        css: ['/assets/shared.css'],
      })
    })
    it('uses the named home source for the root route', () => {
      expect(
        getRoutePreloads(
          '/',
          { '../../src/docs/home.mdx': ['/assets/home.js'] },
          undefined,
          'packages/dnb-design-system-portal/src/docs/home.mdx'
        ).js
      ).toEqual(['/assets/home.js'])
    })
    const manifest: SSRManifest = {
      '../../src/docs/web/components/button.mdx': [
        '/assets/button-abc123.js',
      ],
      '../../src/docs/web/components/button/info.mdx': [
        '/assets/info-def456.js',
        '/assets/DNB-Regular.woff2',
      ],
      '../../src/docs/index.tsx': [
        '/assets/index-xyz789.js',
        '/assets/index-abc.css',
        '/assets/logo.svg',
      ],
      '../../src/docs/web/components/card/index.mdx': [
        '/assets/card-111.js',
        '/assets/card-icon.svg',
      ],
    }

    it('resolves .mdx route to its JS chunk', () => {
      const preloads = getRoutePreloads(
        '/web/components/button/',
        manifest
      )
      expect(preloads.js).toEqual(['/assets/button-abc123.js'])
      expect(preloads.css).toEqual([])
    })

    it('resolves nested route with trailing slash', () => {
      const preloads = getRoutePreloads(
        '/web/components/button/info/',
        manifest
      )
      expect(preloads.js).toEqual(['/assets/info-def456.js'])
    })

    it('filters out non-JS/CSS assets (fonts, SVGs)', () => {
      const preloads = getRoutePreloads(
        '/web/components/button/info/',
        manifest
      )
      expect(preloads.js).not.toContain('/assets/DNB-Regular.woff2')
      expect(preloads.css).not.toContain('/assets/DNB-Regular.woff2')
    })

    it('resolves root URL to index source with JS and CSS', () => {
      const preloads = getRoutePreloads('/', manifest)
      expect(preloads.js).toEqual(['/assets/index-xyz789.js'])
      expect(preloads.css).toEqual(['/assets/index-abc.css'])
    })

    it('resolves index.mdx inside a directory', () => {
      const preloads = getRoutePreloads('/web/components/card/', manifest)
      expect(preloads.js).toEqual(['/assets/card-111.js'])
    })

    it('returns empty arrays for unknown routes', () => {
      const preloads = getRoutePreloads('/unknown/route/', manifest)
      expect(preloads).toEqual({ js: [], css: [] })
    })

    it('returns empty arrays with empty manifest', () => {
      const preloads = getRoutePreloads('/web/components/button/', {})
      expect(preloads).toEqual({ js: [], css: [] })
    })

    it('deduplicates JS chunks across candidate patterns', () => {
      const dupManifest: SSRManifest = {
        '../../src/docs/page.mdx': ['/assets/page-abc.js'],
        '../../src/docs/page/index.mdx': ['/assets/page-abc.js'],
      }
      const preloads = getRoutePreloads('/page/', dupManifest)
      expect(preloads.js).toEqual(['/assets/page-abc.js'])
    })

    it('handles URL without slashes', () => {
      const preloads = getRoutePreloads('web/components/button', manifest)
      expect(preloads.js).toEqual(['/assets/button-abc123.js'])
    })

    it('collects transitive CSS from client manifest imports', () => {
      const ssrManifest: SSRManifest = {
        '../../src/docs/index.tsx': ['/assets/docs-abc.js'],
      }
      const clientManifest: ClientManifest = {
        '../../src/docs/index.tsx': {
          file: 'assets/docs-abc.js',
          imports: ['_Card-chunk.js'],
        },
        '_Card-chunk.js': {
          file: 'assets/Card-chunk.js',
          css: ['assets/Card-styles.css'],
        },
      }

      const preloads = getRoutePreloads('/', ssrManifest, clientManifest)
      expect(preloads.css).toContain('/assets/Card-styles.css')
    })

    it('collects CSS through multiple levels of imports', () => {
      const ssrManifest: SSRManifest = {
        '../../src/docs/index.tsx': ['/assets/docs-abc.js'],
      }
      const clientManifest: ClientManifest = {
        '../../src/docs/index.tsx': {
          file: 'assets/docs-abc.js',
          imports: ['_MenuWrapper.js'],
        },
        '_MenuWrapper.js': {
          file: 'assets/MenuWrapper.js',
          imports: ['_Card.js'],
        },
        '_Card.js': {
          file: 'assets/Card.js',
          css: ['assets/Card.css'],
        },
      }

      const preloads = getRoutePreloads('/', ssrManifest, clientManifest)
      expect(preloads.css).toContain('/assets/Card.css')
      expect(preloads.js).toEqual([
        '/assets/docs-abc.js',
        '/assets/MenuWrapper.js',
        '/assets/Card.js',
      ])
    })

    it('skips the index.html entry point to avoid duplicating template CSS', () => {
      const ssrManifest: SSRManifest = {
        '../../src/docs/index.tsx': ['/assets/docs-abc.js'],
      }
      const clientManifest: ClientManifest = {
        '../../src/docs/index.tsx': {
          file: 'assets/docs-abc.js',
          imports: ['index.html', '_Card.js'],
        },
        'index.html': {
          file: 'assets/index-entry.js',
          css: ['assets/index-entry.css'],
        },
        '_Card.js': {
          file: 'assets/Card.js',
          css: ['assets/Card.css'],
        },
      }

      const preloads = getRoutePreloads('/', ssrManifest, clientManifest)
      expect(preloads.css).toContain('/assets/Card.css')
      expect(preloads.css).not.toContain('/assets/index-entry.css')
    })

    it('does not loop on circular imports', () => {
      const ssrManifest: SSRManifest = {
        '../../src/docs/index.tsx': ['/assets/docs-abc.js'],
      }
      const clientManifest: ClientManifest = {
        '../../src/docs/index.tsx': {
          file: 'assets/docs-abc.js',
          imports: ['_A.js'],
        },
        '_A.js': {
          file: 'assets/A.js',
          imports: ['_B.js'],
          css: ['assets/A.css'],
        },
        '_B.js': {
          file: 'assets/B.js',
          imports: ['_A.js'],
          css: ['assets/B.css'],
        },
      }

      const preloads = getRoutePreloads('/', ssrManifest, clientManifest)
      expect(preloads.css).toContain('/assets/A.css')
      expect(preloads.css).toContain('/assets/B.css')
    })

    it('works without a client manifest (backwards compatible)', () => {
      const preloads = getRoutePreloads('/', manifest)
      expect(preloads.js).toEqual(['/assets/index-xyz789.js'])
      expect(preloads.css).toEqual(['/assets/index-abc.css'])
    })

    it('works with null client manifest', () => {
      const preloads = getRoutePreloads('/', manifest, null)
      expect(preloads.js).toEqual(['/assets/index-xyz789.js'])
      expect(preloads.css).toEqual(['/assets/index-abc.css'])
    })

    it('deduplicates CSS found via both SSR and client manifests', () => {
      const ssrManifest: SSRManifest = {
        '../../src/docs/index.tsx': [
          '/assets/docs-abc.js',
          '/assets/shared.css',
        ],
      }
      const clientManifest: ClientManifest = {
        '../../src/docs/index.tsx': {
          file: 'assets/docs-abc.js',
          imports: ['_Chunk.js'],
        },
        '_Chunk.js': {
          file: 'assets/Chunk.js',
          css: ['assets/shared.css'],
        },
      }

      const preloads = getRoutePreloads('/', ssrManifest, clientManifest)
      const cssCount = preloads.css.filter(
        (c) => c === '/assets/shared.css'
      ).length
      expect(cssCount).toBe(1)
    })
  })

  describe('injectHtml', () => {
    const template = [
      '<!DOCTYPE html>',
      '<html>',
      '<head>',
      '  <title id="head-title">Default Title</title>',
      '  <meta id="head-description" name="description" content="Default description" />',
      '</head>',
      '<body>',
      '  <div id="root"></div>',
      '</body>',
      '</html>',
    ].join('\n')

    it('injects app HTML into the root div', () => {
      const result = injectHtml(template, '<h1>Hello</h1>', {
        js: [],
        css: [],
      })
      expect(result).toContain('<div id="root"><h1>Hello</h1></div>')
    })

    it('restores persisted SidebarMenu state after markup and before hydration', () => {
      const result = injectHtml(
        template.replace(
          '</head>',
          '<script type="module" src="/entry.js"></script></head>'
        ),
        '<nav data-inline-collapsed-storage-key="navigation">Menu</nav>',
        { js: [], css: [] }
      )
      const bootstrap = result.indexOf(
        'data-sidebar-menu-inline-pre-hydration'
      )
      expect(bootstrap).toBeGreaterThan(result.indexOf('</nav></div>'))
      expect(
        result.slice(result.lastIndexOf('<script', bootstrap), bootstrap)
      ).not.toContain('type="module"')
      expect(result).toContain('data-open-items-storage-key')
    })

    it('restores persisted TableOfContent state on pages without SidebarMenu storage', () => {
      const result = injectHtml(
        template,
        '<nav data-table-of-content-expanded-storage-key="toc">Contents</nav>',
        { js: [], css: [] }
      )
      expect(
        result.indexOf('data-table-of-content-pre-hydration')
      ).toBeGreaterThan(result.indexOf('</nav></div>'))
    })

    it('omits the SidebarMenu bootstrap on pages without persisted navigation', () => {
      const result = injectHtml(template, '<h1>Plain page</h1>', {
        js: [],
        css: [],
      })
      expect(result).not.toContain(
        'data-sidebar-menu-inline-pre-hydration'
      )
    })

    it('includes color-scheme content script after root div', () => {
      const result = injectHtml(template, '<h1>Hello</h1>', {
        js: [],
        css: [],
      })
      expect(result).toContain('__eufemiaColorScheme')
      // Script should appear after the root div
      const rootEnd = result.indexOf('</div>')
      const scriptPos = result.indexOf('__eufemiaColorScheme')
      expect(scriptPos).toBeGreaterThan(rootEnd)
    })

    it('positions a persisted SidebarMenu before the first paint', () => {
      const result = injectHtml(
        template,
        '<div class="dnb-scroll-view"><nav data-scroll-position-storage-key="portal-menu-scroll" data-scroll-position-storage="session"><a aria-current="page">Current</a></nav></div>',
        { js: [], css: [] }
      )

      expect(result).toContain('[data-scroll-position-storage-key]')
      expect(result).toContain(getPreHydrationScript())
      expect(result).toContain('localStorage')
      expect(result).toContain('sessionStorage')
      expect(result).toContain('storage.getItem')
      expect(result).toContain('aria-current')
      expect(result).toContain('scroll-behavior')
      expect(result).toContain('important')
    })

    it('restores persisted SidebarMenu open state before hydration', () => {
      const result = injectHtml(
        template,
        '<nav data-open-items-storage-key="portal-menu" data-open-items-storage="session"></nav>',
        { js: [], css: [] }
      )

      expect(result).toContain('[data-open-items-storage-key]')
      expect(result).toContain('data-sidebar-menu-pre-hydration')
      expect(result).toContain('closedItems')
      expect(result).toContain('display:block!important;height:auto')
      expect(result).toContain('height:0!important')
      expect(result).not.toContain('data-portal-ready')
    })

    it('does not add preload tags when lists are empty', () => {
      const result = injectHtml(template, '<h1>Hello</h1>', {
        js: [],
        css: [],
      })
      expect(result).not.toContain('modulepreload')
    })

    it('does not duplicate modulepreloads already in the template', () => {
      const result = injectHtml(
        template.replace(
          '</head>',
          '<link rel="modulepreload" crossorigin href="/assets/shared.js"></head>'
        ),
        '<h1>Hello</h1>',
        {
          js: ['/assets/shared.js', '/assets/page.js', '/assets/page.js'],
          css: [],
        }
      )
      expect(result.match(/href="\/assets\/shared.js"/g)).toHaveLength(1)
      expect(result.match(/href="\/assets\/page.js"/g)).toHaveLength(1)
    })

    it('injects modulepreload links before </head>', () => {
      const result = injectHtml(template, '<h1>Hello</h1>', {
        js: ['/assets/chunk-abc.js'],
        css: [],
      })
      expect(result).toContain(
        '<link rel="modulepreload" crossorigin href="/assets/chunk-abc.js">'
      )
      // Preload should appear before </head>
      const preloadPos = result.indexOf('modulepreload')
      const headClosePos = result.indexOf('</head>')
      expect(preloadPos).toBeLessThan(headClosePos)
    })

    it('injects multiple preload links', () => {
      const result = injectHtml(template, '<p>Content</p>', {
        js: ['/assets/chunk-a.js', '/assets/chunk-b.js'],
        css: [],
      })
      expect(result).toContain('href="/assets/chunk-a.js"')
      expect(result).toContain('href="/assets/chunk-b.js"')
    })

    it('preserves existing head content when no meta provided', () => {
      const result = injectHtml(template, '<p>Content</p>', {
        js: ['/assets/x.js'],
        css: [],
      })
      expect(result).toContain(
        '<title id="head-title">Default Title</title>'
      )
    })

    it('injects Emotion CSS into head when provided', () => {
      const emotionCss =
        '<style data-emotion="css abc">.css-abc{color:red}</style>'
      const result = injectHtml(
        template,
        '<h1>Hello</h1>',
        { js: [], css: [] },
        emotionCss
      )
      expect(result).toContain(emotionCss)
      const emotionPos = result.indexOf('data-emotion')
      const headClosePos = result.indexOf('</head>')
      expect(emotionPos).toBeLessThan(headClosePos)
    })

    it('preserves quoted CDN mask URLs in server-rendered styles', () => {
      const style =
        'mask-image:url(&quot;https://assets.eufemia.dnb.no/icons/dnb/bell_medium.svg&quot;);width:1em'
      const result = injectHtml(
        template,
        `<span style="${style}"></span>`,
        { js: [], css: [] }
      )
      const container = document.createElement('div')
      container.innerHTML = result
      expect(container.querySelector('span').style.maskImage).toBe(
        'url("https://assets.eufemia.dnb.no/icons/dnb/bell_medium.svg")'
      )
    })

    it('keeps React inline styles unchanged for hydration', () => {
      const appHtml =
        '<span style="--icon-size:1em;color:red;background-image:url(&quot;data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E&quot;)"></span>'
      expect(injectHtml(template, appHtml, { js: [], css: [] })).toContain(
        appHtml
      )
    })

    it('does not modify head when emotionCss is empty', () => {
      const result = injectHtml(
        template,
        '<h1>Hello</h1>',
        { js: [], css: [] },
        ''
      )
      expect(result).not.toContain('data-emotion')
    })

    it('injects route-specific CSS as stylesheet links', () => {
      const result = injectHtml(template, '<h1>Hello</h1>', {
        js: [],
        css: ['/assets/docs-abc.css'],
      })
      expect(result).toContain(
        '<link rel="stylesheet" crossorigin href="/assets/docs-abc.css">'
      )
      const cssPos = result.indexOf('stylesheet')
      const headClosePos = result.indexOf('</head>')
      expect(cssPos).toBeLessThan(headClosePos)
    })

    it('injects SEO meta tags when meta is provided', () => {
      const result = injectHtml(
        template,
        '<h1>Hello</h1>',
        { js: [], css: [] },
        '',
        {
          url: '/uilib/components/button/',
          title: 'Button',
          description: 'A button',
        }
      )
      expect(result).toContain(
        '<title id="head-title">Button | Eufemia</title>'
      )
      expect(result).not.toContain('Default Title')
      expect(result).toContain('name="description" content="A button"')
      expect(result).not.toContain('Default description')
      expect(result).toContain(
        '<meta property="og:title" content="Button | Eufemia">'
      )
      expect(result).toContain(
        'content="https://eufemia.dnb.no/uilib/components/button/"'
      )
    })

    it('asks search engines not to index a page when meta.noindex is set', () => {
      const meta = {
        url: '/web/components/button/visual-tests/',
        title: 'Button',
        description: 'A button',
      }
      const robots = '<meta name="robots" content="noindex">'

      expect(
        injectHtml(template, '', { js: [], css: [] }, '', {
          ...meta,
          noindex: true,
        })
      ).toContain(robots)
      expect(
        injectHtml(template, '', { js: [], css: [] }, '', meta)
      ).not.toContain(robots)
    })

    it('uses the preview page origin and shared CDN image URLs', () => {
      vi.stubEnv(
        'PORTAL_PUBLIC_ORIGIN',
        'https://pr-42.eufemia-e25.pages.dev'
      )
      try {
        const result = injectHtml(
          template,
          '<h1>Button</h1>',
          { js: [], css: [] },
          '',
          {
            url: '/uilib/components/button/',
            title: 'Button',
            description: 'A button',
          }
        )
        expect(result).toContain(
          'content="https://pr-42.eufemia-e25.pages.dev/uilib/components/button/"'
        )
        expect(result).toContain(
          'content="https://assets.eufemia.dnb.no/og/images/'
        )
      } finally {
        vi.unstubAllEnvs()
      }
    })

    it('uses default description when meta.description is empty', () => {
      const result = injectHtml(
        template,
        '<h1>Hello</h1>',
        { js: [], css: [] },
        '',
        { url: '/', title: 'Home', description: '' }
      )
      expect(result).toContain('Eufemia Design System is the go-to place')
    })

    it('uses the default image on pages without a screenshot', () => {
      const result = injectHtml(
        template,
        '<h1>Guide</h1>',
        { js: [], css: [] },
        '',
        {
          url: '/guide/',
          title: 'Guide',
          description: 'Helpful guidance.',
        }
      )
      expect(result).toContain(
        'property="og:image" content="https://eufemia.dnb.no/dnb/og-image.png?v=2"'
      )
      expect(result).toContain('name="twitter:image"')
      expect(result).not.toContain('twitter:label')
      expect(result).toContain('content="summary_large_image"')
      expect(result).toContain(
        '<meta name="twitter:description" content="Helpful guidance.">'
      )
    })

    it('injects llms.txt link only on root page', () => {
      const rootResult = injectHtml(
        template,
        '<h1>Hi</h1>',
        { js: [], css: [] },
        '',
        { url: '/', title: '', description: '' }
      )
      expect(rootResult).toContain('href="/llms.txt"')

      const subResult = injectHtml(
        template,
        '<h1>Hi</h1>',
        { js: [], css: [] },
        '',
        { url: '/uilib/', title: '', description: '' }
      )
      expect(subResult).not.toContain('href="/llms.txt"')
    })

    it('injects markdown alternate link when mdPath is provided', () => {
      const withMd = injectHtml(
        template,
        '<h1>Hi</h1>',
        { js: [], css: [] },
        '',
        {
          url: '/uilib/components/button/',
          title: 'Button',
          description: '',
          mdPath: '/uilib/components/button.md',
        }
      )
      expect(withMd).toContain(
        '<link rel="alternate" type="text/markdown"'
      )
      expect(withMd).toContain('href="/uilib/components/button.md"')

      const withoutMd = injectHtml(
        template,
        '<h1>Hi</h1>',
        { js: [], css: [] },
        '',
        {
          url: '/web/get-started/design-for-web/',
          title: 'Designer',
          description: '',
        }
      )
      expect(withoutMd).not.toContain('type="text/markdown"')
    })

    it('uses mdPath as-is for tab pages', () => {
      const result = injectHtml(
        template,
        '<h1>Hi</h1>',
        { js: [], css: [] },
        '',
        {
          url: '/uilib/components/button/demos/',
          title: 'Button',
          description: '',
          mdPath: '/uilib/components/button.md',
        }
      )
      expect(result).toContain('href="/uilib/components/button.md"')
      expect(result).not.toContain('/demos.md')
    })

    it('strips React 19 inline preload links from app HTML and moves them to head', () => {
      const appHtml =
        '<link rel="preload" href="/img/a.png" as="image"/><h1>Hello</h1><link rel="preload" href="/img/b.png" as="image"/>'
      const result = injectHtml(template, appHtml, { js: [], css: [] })

      // Links should not appear inside #root
      expect(result).toContain('<div id="root"><h1>Hello</h1></div>')

      // Links should appear in <head>
      const headContent = result.slice(0, result.indexOf('</head>'))
      expect(headContent).toContain('href="/img/a.png"')
      expect(headContent).toContain('href="/img/b.png"')
    })

    it('strips staticRouterHydrationData script from app HTML', () => {
      const appHtml =
        '<h1>Hello</h1><script>window.__staticRouterHydrationData = {"loaderData":{}}</script>'
      const result = injectHtml(template, appHtml, { js: [], css: [] })

      expect(result).not.toContain('__staticRouterHydrationData')
      expect(result).toContain('<div id="root"><h1>Hello</h1></div>')
    })

    describe('escaping of page metadata', () => {
      it('escapes a title that would close the title element', () => {
        const result = injectHtml(
          template,
          '<h1>Hi</h1>',
          { js: [], css: [] },
          '',
          {
            url: '/page/',
            title: 'Foo</title><script>alert(1)</script>',
            description: '',
          }
        )

        expect(result).not.toContain('<script>alert(1)</script>')
        expect(result).toContain(
          '<title id="head-title">Foo&lt;/title&gt;&lt;script&gt;alert(1)&lt;/script&gt; | Eufemia</title>'
        )
      })

      it('escapes a title that would break out of the og:title attribute', () => {
        const result = injectHtml(
          template,
          '<h1>Hi</h1>',
          { js: [], css: [] },
          '',
          {
            url: '/page/',
            title: 'Foo" data-injected="yes',
            description: '',
          }
        )

        expect(result).not.toContain('data-injected="yes"')
        expect(result).toContain(
          '<meta property="og:title" content="Foo&quot; data-injected=&quot;yes | Eufemia">'
        )
      })

      it('escapes a description that would break out of the content attribute', () => {
        const result = injectHtml(
          template,
          '<h1>Hi</h1>',
          { js: [], css: [] },
          '',
          {
            url: '/page/',
            title: 'Page',
            description:
              'Foo"><meta http-equiv="refresh" content="0;url=/x/',
          }
        )

        expect(result).not.toContain('http-equiv="refresh"')
        expect(result).toContain('&quot;&gt;&lt;meta http-equiv=')
      })

      it('escapes an ampersand without double-escaping it', () => {
        const result = injectHtml(
          template,
          '<h1>Hi</h1>',
          { js: [], css: [] },
          '',
          {
            url: '/page/',
            title: 'Cards & Lists',
            description: '',
          }
        )

        expect(result).toContain(
          '<title id="head-title">Cards &amp; Lists | Eufemia</title>'
        )
        expect(result).not.toContain('&amp;amp;')
      })

      it('escapes the markdown alternate href', () => {
        const result = injectHtml(
          template,
          '<h1>Hi</h1>',
          { js: [], css: [] },
          '',
          {
            url: '/page/',
            title: 'Page',
            description: '',
            mdPath: '/page.md" data-injected="yes',
          }
        )

        expect(result).not.toContain('data-injected="yes"')
      })

      it('inserts a dollar sign verbatim instead of as a replacement pattern', () => {
        const result = injectHtml(
          template,
          '<h1>Hi</h1>',
          { js: [], css: [] },
          '',
          {
            url: '/page/',
            title: "Price $& $` $' $1",
            description: '',
          }
        )

        expect(result).toContain(
          '<title id="head-title">Price $&amp; $` $&#39; $1 | Eufemia</title>'
        )
      })

      it('inserts app HTML containing a dollar sign verbatim', () => {
        const result = injectHtml(template, '<h1>100 $&</h1>', {
          js: [],
          css: [],
        })

        expect(result).toContain('<div id="root"><h1>100 $&</h1></div>')
      })

      it('inserts Emotion CSS containing a dollar sign verbatim', () => {
        const emotionCss =
          '<style data-emotion="css">.x::after{content:"$&"}</style>'
        const result = injectHtml(
          template,
          '<h1>Hi</h1>',
          { js: [], css: [] },
          emotionCss
        )

        expect(result).toContain(emotionCss)
        expect(result).not.toContain('content:"</head>"')
      })

      it('leaves a safe title untouched', () => {
        const result = injectHtml(
          template,
          '<h1>Hi</h1>',
          { js: [], css: [] },
          '',
          {
            url: '/uilib/components/button/',
            title: 'Button',
            description: 'A button',
          }
        )

        expect(result).toContain(
          '<title id="head-title">Button | Eufemia</title>'
        )
        expect(result).toContain(
          '<meta property="og:description" content="A button">'
        )
      })
    })
  })

  describe('buildRedirectHtml', () => {
    it('preserves unmapped fragment names that also exist on Object.prototype', () => {
      const html = buildRedirectHtml('/web/components/button/')
      const script = html.match(/<script>([\s\S]*?)<\/script>/i)[1]
      const replace = vi.fn()
      new Function('location', script)({
        href: 'https://eufemia.dnb.no/uilib/components/button#constructor',
        search: '',
        hash: '#constructor',
        replace,
      })
      expect(replace).toHaveBeenCalledWith(
        'https://eufemia.dnb.no/web/components/button/#constructor'
      )
    })
    it('forwards a moved section fragment to its new document', () => {
      const html = buildRedirectHtml(
        '/web/ai-tools-and-resources/developer-tools/',
        {
          'agent-skills':
            '/web/ai-tools-and-resources/ai/ai-skills#agent-skills',
        }
      )
      const script = html.match(/<script>([\s\S]*?)<\/script>/i)[1]
      const replace = vi.fn()
      new Function('location', script)({
        href: 'https://eufemia.dnb.no/uilib/usage/first-steps/tools?from=bookmark#agent-skills',
        search: '?from=bookmark',
        hash: '#agent-skills',
        replace,
      })
      expect(replace).toHaveBeenCalledWith(
        'https://eufemia.dnb.no/web/ai-tools-and-resources/ai/ai-skills?from=bookmark#agent-skills'
      )
    })

    it('opens the default section without scripts', () => {
      const html = buildRedirectHtml(
        '/web/components/button/properties/',
        {
          '': '/web/components/button/properties/#events',
        }
      )
      expect(html).toContain(
        '<meta http-equiv="refresh" content="0;url=/web/components/button/properties/#events">'
      )
      expect(html).toContain(
        '<link rel="canonical" href="/web/components/button/properties/">'
      )
    })

    it('keeps script delimiters inside URLs as data', () => {
      const html = buildRedirectHtml(
        '/target/</script><script>bad()</script>'
      )
      expect(html.match(/<script>/gi)).toHaveLength(1)
      expect(html).not.toContain('</script><script>bad()')
    })
    it('preserves the incoming query and fragment in a static redirect', () => {
      const html = buildRedirectHtml('/web/components/button/')
      const script = html.match(/<script>([\s\S]*?)<\/script>/i)?.[1]
      expect(script).toBeDefined()
      const replace = vi.fn()
      new Function('location', script)({
        href: 'https://eufemia.dnb.no/uilib/components/button?fullscreen#sizes',
        search: '?fullscreen',
        hash: '#sizes',
        replace,
      })
      expect(replace).toHaveBeenCalledWith(
        'https://eufemia.dnb.no/web/components/button/?fullscreen#sizes'
      )
    })
    it('includes meta refresh with the redirect URL', () => {
      const html = buildRedirectHtml('/new-page/')
      expect(html).toContain(
        '<meta http-equiv="refresh" content="0;url=/new-page/">'
      )
    })

    it('includes canonical link', () => {
      const html = buildRedirectHtml('/new-page/')
      expect(html).toContain('<link rel="canonical" href="/new-page/">')
    })

    it('produces valid HTML structure', () => {
      const html = buildRedirectHtml('/target/')
      expect(html).toMatch(/^<!DOCTYPE html>/)
      expect(html).toContain('<html>')
      expect(html).toContain('</html>')
      expect(html).toContain('<body></body>')
    })

    it('handles external URLs', () => {
      const html = buildRedirectHtml('https://example.com/')
      expect(html).toContain('content="0;url=https://example.com/"')
      expect(html).toContain('href="https://example.com/"')
    })

    it('escapes a URL that would break out of the attribute', () => {
      const html = buildRedirectHtml('/x/" data-injected="yes')

      expect(html).not.toContain('data-injected="yes"')
      expect(html).toContain(
        'content="0;url=/x/&quot; data-injected=&quot;yes"'
      )
    })
  })

  describe('getOutputPath', () => {
    const outDir = '/dist'

    it('maps root / to dist/index.html', () => {
      expect(getOutputPath('/', outDir)).toBe(
        path.resolve('/dist', 'index.html')
      )
    })

    it('maps /404.html to dist/404.html', () => {
      expect(getOutputPath('/404.html', outDir)).toBe(
        path.resolve('/dist', '404.html')
      )
    })

    it('maps /foo/bar/ to dist/foo/bar/index.html', () => {
      expect(getOutputPath('/foo/bar/', outDir)).toBe(
        path.resolve('/dist', 'foo', 'bar', 'index.html')
      )
    })

    it('maps /about/ to dist/about/index.html', () => {
      expect(getOutputPath('/about/', outDir)).toBe(
        path.resolve('/dist', 'about', 'index.html')
      )
    })

    it('handles deep paths', () => {
      expect(getOutputPath('/uilib/components/button/info/', outDir)).toBe(
        path.resolve(
          '/dist',
          'uilib',
          'components',
          'button',
          'info',
          'index.html'
        )
      )
    })

    it('strips leading and trailing slashes for regular paths', () => {
      expect(getOutputPath('/page/', outDir)).toBe(
        path.resolve('/dist', 'page', 'index.html')
      )
    })
  })

  describe('getContentScript (from ColorSchemeScript)', () => {
    it('returns a self-executing function', () => {
      const script = getContentScript()
      expect(script).toMatch(/^\(function\(\)/)
      expect(script).toMatch(/\)\(\)$/)
    })

    it('reads from globalThis.__eufemiaColorScheme', () => {
      const script = getContentScript()
      expect(script).toContain('__eufemiaColorScheme')
    })

    it('swaps eufemia-theme__color-scheme-- classes', () => {
      const script = getContentScript()
      expect(script).toContain('eufemia-theme__color-scheme--')
    })
  })

  // Decides which stylesheet stays enabled before first paint; must resolve
  // the brand like the runtime handler, or the visitor sees the wrong theme.
  describe('pre-paint theme script', () => {
    const template = [
      '<!DOCTYPE html>',
      '<html>',
      '<head>',
      '</head>',
      '<body>',
      '  <div id="root"></div>',
      '</body>',
      '</html>',
    ].join('\n')

    const themeCssPaths = {
      ui: '/assets/ui.css',
      carnegie: '/assets/carnegie.css',
      eiendom: '/assets/eiendom.css',
    }

    beforeEach(() => {
      localStorage.clear()
      document.head.innerHTML = ''
      delete (globalThis as { __eufemiaTheme?: string }).__eufemiaTheme
    })

    // Run the generated script against real <link>s, so assertions cover
    // behaviour, not syntax.
    function runHeadScript() {
      const html = injectHtml(
        template,
        '<h1>Hi</h1>',
        { js: [], css: [] },
        undefined,
        undefined,
        themeCssPaths
      )

      const parsed = new DOMParser().parseFromString(html, 'text/html')
      for (const link of parsed.querySelectorAll(
        'link[data-eufemia-theme]'
      )) {
        document.head.appendChild(document.importNode(link, true))
      }

      // The disable loop is only meaningful if the links are present.
      expect(
        document.querySelectorAll('link[data-eufemia-theme]')
      ).toHaveLength(Object.keys(themeCssPaths).length)

      // Pick the script that publishes the resolved theme (not by document
      // order). DOMParser doesn't run scripts, so reading textContent is safe.
      const script = Array.from(
        new DOMParser()
          .parseFromString(html, 'text/html')
          .querySelectorAll('script')
      )
        .map((element) => element.textContent || '')
        .find((body) => body.includes('globalThis.__eufemiaTheme='))
      expect(script, 'no pre-paint theme script found').toBeDefined()

      const write = vi
        .spyOn(document, 'write')
        .mockImplementation((markup) => {
          document.head.insertAdjacentHTML('beforeend', markup)
        })
      try {
        new Function(script)()
      } finally {
        write.mockRestore()
      }

      return (globalThis as { __eufemiaTheme?: string }).__eufemiaTheme
    }

    const enabledThemes = () =>
      Array.from(
        document.querySelectorAll<HTMLLinkElement>(
          'link[data-eufemia-theme]'
        )
      )
        .filter((link) => !link.disabled)
        .map((link) => link.getAttribute('data-eufemia-theme'))

    it('activates a brand-only payload before the first paint', () => {
      localStorage.setItem(
        'eufemia-theme',
        JSON.stringify({ brand: 'carnegie' })
      )

      expect(runHeadScript()).toBe('carnegie')
      expect(enabledThemes()).toEqual(['carnegie'])
    })

    it('still activates a legacy name-only payload', () => {
      localStorage.setItem(
        'eufemia-theme',
        JSON.stringify({ name: 'eiendom' })
      )

      expect(runHeadScript()).toBe('eiendom')
      expect(enabledThemes()).toEqual(['eiendom'])
    })

    it('prefers brand over the deprecated name', () => {
      localStorage.setItem(
        'eufemia-theme',
        JSON.stringify({ brand: 'carnegie', name: 'eiendom' })
      )

      expect(runHeadScript()).toBe('carnegie')
    })

    it('falls back to the default brand when nothing is stored', () => {
      expect(runHeadScript()).toBe('ui')
      expect(enabledThemes()).toEqual(['ui'])
    })

    it('only assigns a stylesheet URL to the selected brand', () => {
      localStorage.setItem(
        'eufemia-theme',
        JSON.stringify({ brand: 'carnegie' })
      )
      runHeadScript()
      const links = Array.from(
        document.querySelectorAll<HTMLLinkElement>(
          'link[data-eufemia-theme]'
        )
      )
      expect(
        links
          .filter((link) => link.hasAttribute('href'))
          .map((link) => link.getAttribute('data-eufemia-theme'))
      ).toEqual(['carnegie'])
      expect(
        links
          .find((link) => link.dataset.eufemiaTheme === 'carnegie')
          ?.getAttribute('href')
      ).toBe(themeCssPaths.carnegie)
    })

    // An unknown brand matches no <link>; without validation the loop disables
    // every stylesheet. Pins the isValidTheme() guard for the pre-paint path.
    const withSearch = <T>(search: string, fn: () => T): T => {
      const original = window.location
      Object.defineProperty(window, 'location', {
        value: { ...original, search },
        writable: true,
      })

      try {
        return fn()
      } finally {
        Object.defineProperty(window, 'location', {
          value: original,
          writable: true,
        })
      }
    }

    it('falls back to the default brand when the stored brand is unknown', () => {
      localStorage.setItem(
        'eufemia-theme',
        JSON.stringify({ brand: 'removed-in-a-later-release' })
      )

      expect(runHeadScript()).toBe('ui')
      expect(enabledThemes()).toEqual(['ui'])
    })

    it('falls back to the default brand when the query param is unknown', () => {
      expect(withSearch('?eufemia-theme=bogus', runHeadScript)).toBe('ui')
      expect(enabledThemes()).toEqual(['ui'])
    })

    it('still honours a valid query param over the stored brand', () => {
      localStorage.setItem(
        'eufemia-theme',
        JSON.stringify({ brand: 'eiendom' })
      )

      expect(withSearch('?eufemia-theme=carnegie', runHeadScript)).toBe(
        'carnegie'
      )
      expect(enabledThemes()).toEqual(['carnegie'])
    })

    // prerender.mjs carries its own copy of these scripts, unreachable from a
    // unit test. Pin them together so a fix to one can't silently miss the other.
    it('matches the copy in prerender.mjs', () => {
      const prodDir = path.resolve(
        path.dirname(fileURLToPath(import.meta.url)),
        '../../prod'
      )
      const extract = (file: string, name: string) => {
        const source = fs.readFileSync(path.join(prodDir, file), 'utf-8')
        const line = source
          .split('\n')
          .find((l) => l.includes(`const ${name} = `))
        expect(line, `${name} not found in ${file}`).toBeDefined()

        // Compares one line only, so fail loudly if the constant is ever
        // reformatted across lines, where this guard would miss real drift.
        expect(
          line.trimEnd().endsWith('`'),
          `${name} in ${file} is no longer a single-line template literal — update this guard`
        ).toBe(true)

        return line.trim()
      }

      for (const name of ['headThemeScript', 'bodyThemeScript']) {
        expect(extract('prerender.mjs', name)).toBe(
          extract('prerender-utils.ts', name)
        )
      }
    })
  })

  // prerender.mjs carries its own copy of injectHtml and buildRedirectHtml,
  // and that copy is the one that builds the site. Pin the regions that must
  // stay identical so a fix to one can't silently miss the other. Only
  // annotation-free regions can be compared this way — the surrounding code
  // differs by its types.
  describe('parity with the prerender.mjs copy', () => {
    const prodDir = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      '../../prod'
    )

    const region = (file: string, from: string, to: string) => {
      const lines = fs
        .readFileSync(path.join(prodDir, file), 'utf-8')
        .split('\n')
      const start = lines.findIndex((line) => line.includes(from))
      expect(start, `"${from}" not found in ${file}`).toBeGreaterThan(-1)

      const end = lines.findIndex(
        (line, index) => index > start && line.includes(to)
      )
      expect(
        end,
        `"${to}" not found after "${from}" in ${file}`
      ).toBeGreaterThan(start)

      return lines.slice(start, end + 1).join('\n')
    }

    it('escapes and injects page metadata the same way', () => {
      const from = 'let html = template.replace('
      const to = '() => `${emotionCss}'

      expect(region('prerender.mjs', from, to)).toBe(
        region('prerender-utils.ts', from, to)
      )
    })

    it('builds the same redirect HTML', () => {
      const from = 'const url = escapeHtml(redirectUrl)'
      const to = "].join('')"

      expect(region('prerender.mjs', from, to)).toBe(
        region('prerender-utils.ts', from, to)
      )
    })
  })
})
