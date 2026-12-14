/**
 * Prerender script for static site generation.
 *
 * 1. Builds the client bundle (JS/CSS with code splitting)
 * 2. Builds the SSR bundle (build/entry-server.tsx)
 * 3. For each route, renders HTML and writes it to dist/
 *
 * Each page gets its own directory with an index.html containing:
 * - Prerendered HTML in #root
 * - Only the JS chunks needed for that specific page
 * - The shared CSS bundle
 *
 * Pure utility functions used by this script are extracted into
 * prerender-utils.ts so they can be unit-tested independently.
 */

import { build, loadEnv } from 'vite'
import { execSync } from 'node:child_process'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Worker } from 'node:worker_threads'
import {
  socialImageTags,
  socialDetailTags,
} from '../../src/shared/social-image.mjs'
import { collectMarkdownPaths, getMdPath } from './md-paths.mts'
import { escapeHtml } from './html-escape.mts'
import {
  maxSearchIndexBytes,
  searchIndexFile,
  searchIndexMetaName,
  searchOrigin,
  searchPreviewIndex,
} from 'eufemia-portal-search/config'
import { injectContentSecurityPolicy } from './content-security-policy.mts'
import { getRoutePreloads, modulePreloadTags } from './route-preloads.mts'
import {
  createCanonicalUrls,
  createPortalSitemap,
  isVisualTestPage,
} from './portal-sitemap.mts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const viteRoot = path.resolve(__dirname, '..')
const portalRoot = path.resolve(viteRoot, '..')
const outDir = path.resolve(portalRoot, 'public')
const socialImages = JSON.parse(
  fs.readFileSync(path.join(portalRoot, 'static/og/manifest.json'), 'utf8')
)

// Test builds leave out the size report of every asset and the plugin timings
const isTestBuild =
  process.env.IS_E2E === '1' || process.env.IS_VISUAL_TEST === '1'
const logLevel = isTestBuild ? 'warn' : undefined
const bundlerTimings = !isTestBuild

async function prerender() {
  const startTime = Date.now()

  // Step 1: Build client bundle with SSR manifest for chunk tracking
  console.log('Step 1/4: Building client bundle...')
  await build({
    configFile: path.resolve(portalRoot, 'vite.config.mts'),
    logLevel,
    build: {
      outDir,
      ssrManifest: true,
      manifest: true,
      rolldownOptions: {
        checks: { bundlerTimings },
      },
    },
  })

  // Step 2: Build SSR bundle
  console.log('Step 2/4: Building SSR bundle...')
  await build({
    configFile: path.resolve(portalRoot, 'vite.config.mts'),
    logLevel,
    build: {
      outDir: path.resolve(outDir, 'server'),
      ssr: path.resolve(__dirname, 'entry-server.tsx'),
      rolldownOptions: {
        // The server entry imports the pages statically on purpose
        checks: { bundlerTimings, ineffectiveDynamicImport: false },
      },
    },
  })

  // Step 3: Generate LLM metadata (llms.txt + markdown copies)
  // Runs before the pages so each page can advertise the markdown copy that
  // was actually written, instead of predicting which ones the generator
  // selects.
  if (process.env.IS_VISUAL_TEST === '1') {
    // Visual-test builds only need rendered pages for screenshots.
    console.log('Step 3/4: Skipping LLM metadata (visual test)')
  } else {
    console.log('Step 3/4: Generating LLM metadata...')
    try {
      execSync(
        'node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON vite/prod/generate-llm-metadata.mts',
        {
          cwd: portalRoot,
          stdio: 'inherit',
        }
      )
    } catch {
      console.warn('Warning: LLM metadata generation failed (non-fatal)')
    }
  }

  const mdPaths = collectMarkdownPaths(outDir)

  // Step 4: Prerender each route
  console.log('Step 4/4: Prerendering pages...')

  // Prism languages (prismjs/components/*) expect globalThis.Prism to
  // exist at load time. Set it up before importing the SSR module.
  const { Prism } = await import('prism-react-renderer')
  globalThis.Prism = Prism

  // Load the SSR module for metadata only (routes, allMdxNodes, etc.).
  // Actual rendering is done in worker threads for parallelism.
  const serverEntry = path.resolve(outDir, 'server', 'entry-server.mjs')
  const {
    routes,
    routeModules,
    getContentScript,
    getNavigationScript,
    allMdxNodes,
  } = await import(serverEntry)

  // Read the client HTML template
  const templatePath = path.resolve(outDir, 'index.html')
  const template = fs.readFileSync(templatePath, 'utf-8')

  // Read the SSR manifest for per-page module preloading
  const manifestPath = path.resolve(outDir, '.vite', 'ssr-manifest.json')
  const ssrManifest = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf-8'))
    : {}

  // Read the client build manifest for chunk dependency tracking.
  // The client manifest has `imports` and `css` fields per chunk,
  // letting us follow transitive CSS dependencies that the SSR
  // manifest alone cannot resolve.
  const clientManifestPath = path.resolve(outDir, '.vite', 'manifest.json')
  const clientManifest = fs.existsSync(clientManifestPath)
    ? JSON.parse(fs.readFileSync(clientManifestPath, 'utf-8'))
    : null

  const contentScript = getContentScript()
  const navigationScript = getNavigationScript()
  let urls = collectUrls(routes)
  console.log(`  ${urls.length} pages to prerender`)

  // Find CSS chunks for ALL themes so we can inject render-blocking
  // <link> tags. The default theme (ui) is enabled; others are disabled
  // but present so an early inline script can swap them before first
  // paint — avoiding a flash of the wrong brand theme.
  const assetsDir = path.resolve(outDir, 'assets')
  // @deprecated The "coconut" entry is for a transitional brand, removed later
  const themeNames = [
    'ui',
    'sbanken',
    'eiendom',
    'carnegie',
    'coconut',
    'birdhouse',
  ]
  const themeCssPaths = {}
  for (const name of themeNames) {
    const file = fs
      .readdirSync(assetsDir)
      .find(
        (f) => f.includes(`eufemia-theme-${name}`) && f.endsWith('.css')
      )
    if (file) {
      themeCssPaths[name] = `/assets/${file}`
    }
  }
  console.log(
    `  Theme CSS chunks: ${Object.keys(themeCssPaths).join(', ')}`
  )

  let rendered = 0
  let errors = 0
  const renderedUrls = []
  const htmlFiles = new Set()

  // Render pages in parallel using worker threads.
  // renderToString is synchronous/CPU-bound, so worker threads
  // are needed to utilize multiple CPU cores.
  const workerCount = Math.min(
    os.availableParallelism?.() ?? os.cpus().length,
    8
  )

  // Include 404 in the render batch (handled specially below)
  const renderUrls = [...urls, '/404/']
  const renderResults = await renderWithWorkerPool(
    renderUrls,
    serverEntry,
    workerCount
  )

  const routesByPath = new Map(
    routes.map((route) => [route.index ? '/' : route.path, route])
  )
  const routeHints = new Map()
  const links = Object.fromEntries(
    routes.flatMap((route) => {
      const hint = route.path !== '*' && getRouteHint(route)
      return hint ? [[route.index ? '/' : route.path, hint]] : []
    })
  )
  let sharedHintsFile

  // Process page results
  for (let i = 0; i < urls.length; i++) {
    const url = urls[i]
    const { status, value: result, reason } = renderResults[i]

    if (status === 'rejected') {
      errors++
      console.error(`  ✗ ${url}`, reason?.message || reason)
      continue
    }

    if (result.redirect) {
      const target = allMdxNodes.find(
        ({ fields }) =>
          fields.slug === result.redirect.replace(/^\/+|\/+$/g, '')
      )
      writeHtml(
        url,
        buildRedirectHtml(
          result.redirect,
          getInitialRoute(url)?.handle?.fragments ??
            target?.frontmatter?.legacyFragments
        )
      )
    } else {
      const page = allMdxNodes.find(
        ({ fields }) => fields.slug === url.replace(/^\/+|\/+$/g, '')
      )
      const initialRoute = getInitialRoute(url)
      const preloads = getRoutePreloads(
        url,
        ssrManifest,
        clientManifest,
        page?.fields.sourcePath,
        routeModules[initialRoute?.id]
      )
      const meta = getPageMeta(url, allMdxNodes)
      const mdPath = getMdPath(url, mdPaths)
      const html = injectHtml(
        template,
        result.html,
        preloads,
        contentScript,
        result.emotionCss,
        {
          url,
          title: meta.title,
          description: meta.description,
          mdPath,
          noindex: isVisualTestPage(url),
        },
        themeCssPaths,
        navigationScript
      )
      writeHtml(url, injectInitialRoute(html, url))
      renderedUrls.push(url)
    }

    rendered++
  }

  // Write 404 page from the last render result
  const result404 = renderResults[urls.length]
  const has404 = result404?.status === 'fulfilled' && result404.value?.html
  if (has404) {
    writeHtml(
      '/404.html',
      injectHtml(
        template,
        result404.value.html,
        { js: [], css: [] },
        contentScript,
        result404.value.emotionCss,
        { url: '/404/', title: 'Page not found' },
        undefined,
        navigationScript
      )
    )
  }

  // Clean up server build (not needed in production output)
  fs.rmSync(path.resolve(outDir, 'server'), {
    recursive: true,
    force: true,
  })

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1)
  console.log(
    `\n✓ Prerendered ${rendered} pages in ${elapsed}s` +
      (errors ? ` (${errors} errors)` : '')
  )
  console.log(`  Output: ${outDir}`)

  // Step: Copy fonts to dist/fonts/ (serves as CDN for all Eufemia consumers)
  const require = createRequire(import.meta.url)
  const eufemiaRoot = path.dirname(
    require.resolve('@dnb/eufemia/package.json')
  )
  const fontsSource = path.resolve(eufemiaRoot, 'assets', 'fonts')
  const fontsDest = path.resolve(outDir, 'fonts')
  fs.cpSync(fontsSource, fontsDest, { recursive: true })
  console.log(`\n✓ Copied fonts to ${fontsDest}`)

  if (process.env.IS_E2E !== '1' && process.env.IS_VISUAL_TEST !== '1') {
    const canonicalUrls = createCanonicalUrls(allMdxNodes)
    const sitemap = createPortalSitemap(renderedUrls, canonicalUrls)

    writeJson(path.resolve(outDir, 'sitemap.json'), sitemap)
    console.log(
      `✓ Generated sitemap for ${sitemap.pages.length} canonical pages`
    )
  }

  const searchMode = process.env.PORTAL_SEARCH_MODE ?? 'local'
  if (!['local', 'release', 'preview'].includes(searchMode)) {
    throw new Error('Invalid PORTAL_SEARCH_MODE')
  }
  let searchIndexId = searchMode === 'preview' ? 'latest' : undefined
  if (searchMode !== 'preview' && process.env.IS_VISUAL_TEST !== '1') {
    const { generateSearchRecords } =
      await import('../search/generate-search-records.ts')
    const { serializeSearchIndex } =
      await import('eufemia-portal-search/index')
    const records = await generateSearchRecords({
      renderedDir: outDir,
      renderedUrls,
    })
    const index = serializeSearchIndex(records)
    if (
      !records.length ||
      Buffer.byteLength(index) > maxSearchIndexBytes
    ) {
      throw new Error('Invalid Portal search index size')
    }
    const stagedFile = path.resolve(portalRoot, searchIndexFile)
    fs.mkdirSync(path.dirname(stagedFile), { recursive: true })
    fs.writeFileSync(stagedFile, index)
    if (searchMode === 'release') {
      const digest = createHash('sha256').update(index).digest('hex')
      const previewId = process.env.PORTAL_SEARCH_PREVIEW_ID
      searchIndexId = previewId
        ? 'preview-' + previewId + '-' + digest
        : digest
      if (previewId && !searchPreviewIndex.test(searchIndexId)) {
        throw new Error('Invalid Portal search preview ID')
      }
    }
    console.log(
      '✓ Generated search index for ' + records.length + ' records'
    )
  }
  if (searchIndexId) {
    const tag =
      '<meta name="' +
      searchIndexMetaName +
      '" content="' +
      searchIndexId +
      '">'
    for (const url of has404
      ? [...renderedUrls, '/404.html']
      : renderedUrls) {
      const file = getOutputPath(url, outDir)
      const html = fs.readFileSync(file, 'utf8')
      fs.writeFileSync(file, html.replace('</head>', tag + '\n</head>'))
    }
  }

  // Runs last, so the script hashes match the final HTML
  const { VITE_ANALYTICS_ENDPOINT } = loadEnv(
    'production',
    path.resolve(viteRoot, 'client'),
    'VITE_ANALYTICS_ENDPOINT'
  )
  const connectUrls = [
    searchIndexId && searchOrigin,
    VITE_ANALYTICS_ENDPOINT,
  ]
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8')
    fs.writeFileSync(file, injectContentSecurityPolicy(html, connectUrls))
  }
  console.log(`✓ Added Content Security Policy to ${htmlFiles.size} pages`)

  function getInitialRoute(url) {
    const pathname = url.replace(/\/+$/, '') || '/'
    return routesByPath.get(pathname)
  }

  function getRouteHint(route) {
    if (!route || route.handle?.redirectTo) {
      return undefined
    }
    if (routeHints.has(route.id)) {
      return routeHints.get(route.id)
    }
    const sourcePath = routeModules[route.id]
    const entry =
      sourcePath &&
      clientManifest?.['../../' + sourcePath.replace(/\/$/, '')]
    if (!entry) {
      throw new Error('Missing Portal route module for ' + route.id)
    }
    const css = new Set()
    const imports = new Set()
    const visited = new Set()
    function collectStyles(chunk) {
      if (!chunk || visited.has(chunk)) {
        return
      }
      visited.add(chunk)
      imports.add('/' + chunk.file)
      for (const file of chunk.css ?? []) {
        css.add('/' + file)
      }
      for (const key of chunk.imports ?? []) {
        if (key !== 'index.html') {
          collectStyles(clientManifest[key])
        }
      }
    }
    collectStyles(entry)
    const hint = {
      id: route.id,
      ...(route.index ? { index: true } : { path: route.path }),
      module: '/' + entry.file,
      css: [...css],
      imports: [...imports],
    }
    routeHints.set(route.id, hint)
    return hint
  }

  function injectInitialRoute(html, url) {
    const initial = getRouteHint(getInitialRoute(url))
    // Share dependency URLs across hints instead of repeating their hashes
    // for every sidebar link.
    const assets = []
    const assetIndexes = new Map()
    const dependencies = []
    const dependencyIndexes = new Map()
    function compact(hint) {
      const imports = hint.imports.map((href) => {
        if (!assetIndexes.has(href)) {
          assetIndexes.set(href, assets.length)
          assets.push(href)
        }
        return assetIndexes.get(href)
      })
      const key = imports.join(',')
      if (!dependencyIndexes.has(key)) {
        dependencyIndexes.set(key, dependencies.length)
        dependencies.push(imports)
      }
      return { ...hint, imports: dependencyIndexes.get(key) }
    }
    if (!sharedHintsFile) {
      const data = JSON.stringify({
        links: Object.fromEntries(
          Object.entries(links).map(([pathname, hint]) => [
            pathname,
            compact(hint),
          ])
        ),
        assets,
        dependencies,
      }).replace(/</g, '\\u003c')
      sharedHintsFile =
        'assets/route-hints-' +
        createHash('sha256').update(data).digest('hex').slice(0, 12) +
        '.json'
      fs.writeFileSync(path.join(outDir, sharedHintsFile), data)
    }
    assets.length = 0
    dependencies.length = 0
    assetIndexes.clear()
    dependencyIndexes.clear()
    const bootstrapLinks = links['/'] ? { '/': links['/'] } : {}
    const content = html.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] || ''
    for (const match of content.matchAll(
      /<a\b[^>]*\bhref="([^"#?]+)[^"]*"/g
    )) {
      const target = new URL(match[1], 'https://eufemia.dnb.no' + url)
      const pathname = target.pathname.replace(/\/+$/, '') || '/'
      if (target.origin === 'https://eufemia.dnb.no' && links[pathname]) {
        bootstrapLinks[decodeURI(pathname).toLowerCase()] = compact(
          links[pathname]
        )
      }
    }
    if (links['/']) {
      bootstrapLinks['/'] = compact(links['/'])
    }
    const bootstrap = JSON.stringify({
      initial: compact(initial),
      links: bootstrapLinks,
      assets,
      dependencies,
    }).replace(/</g, '\\u003c')
    const script =
      '<script id="portal-initial-route" data-hints="/' +
      sharedHintsFile +
      '" type="application/json">' +
      bootstrap +
      '</script>'
    return html.replace('</head>', script + '\n</head>')
  }

  /**
   * Write HTML to the correct path in the output directory.
   */
  function writeHtml(url, html) {
    const filePath = getOutputPath(url, outDir)
    htmlFiles.add(filePath)
    const dir = path.dirname(filePath)
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(filePath, html)
  }

  function writeJson(filePath, value) {
    fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`)
  }
}

prerender().catch((err) => {
  console.error('Prerender failed:', err)
  process.exit(1)
})

// ---------------------------------------------------------------------------
// Inline utility functions (mirrored from prerender-utils.ts for testing).
// Keep the behavior in sync — the .ts versions are the source of truth. A
// helper that needs no Vite-resolved imports belongs in its own .mts module
// instead, as md-paths.mts does: imported both here and by the tests, so there
// is only one copy that can be wrong.
//
// Signatures cannot always match, so do not "fix" them to line up. injectHtml
// is the case: prerender-utils.ts imports getContentScript from
// @dnb/eufemia/src/shared/ColorSchemeScript, a path only Vite resolves, while
// this script takes the script as a parameter because it can only read it from
// the built SSR bundle. That is also why injectHtml cannot move into its own
// .mts module the way md-paths.mts did.
// ---------------------------------------------------------------------------

function collectUrls(routes) {
  const urls = ['/']

  const visitRoutes = (entries) => {
    for (const route of entries) {
      if (
        route.path &&
        route.path !== '*' &&
        !route.path.startsWith('/404')
      ) {
        const routePath = route.path.endsWith('/')
          ? route.path
          : route.path + '/'

        if (!urls.includes(routePath)) {
          urls.push(routePath)
        }
      }

      if (Array.isArray(route.children) && route.children.length > 0) {
        visitRoutes(route.children)
      }
    }
  }

  visitRoutes(routes)

  return urls
}

function getPageMeta(url, allMdxNodes) {
  const slug = url.replace(/^\/|\/$/g, '')
  const node = allMdxNodes.find((n) => n.fields.slug === slug)

  if (!node) {
    return { title: '', description: '' }
  }

  let title = node.frontmatter.title || node.frontmatter.contentTitle || ''
  let description = node.frontmatter.description || ''

  if (!title) {
    const parentSlug = slug.split('/').slice(0, -1).join('/')
    const parent = allMdxNodes.find((n) => n.fields.slug === parentSlug)

    let tabTitle
    if (parent?.frontmatter?.title) {
      title = parent.frontmatter.title

      // For tab pages (showTabs but no own title), construct
      // "ParentTitle → TabTitle" to match the client-side title.
      if (node.frontmatter.showTabs) {
        const tabKey = slug.split('/').pop()
        const defaultTabs = [
          { title: 'Overview', key: '/overview' },
          { title: 'Properties', key: '/properties' },
        ]
        const tabs = parent.frontmatter.tabs || defaultTabs
        // Keys can be relative (`/properties`) or full paths, like TabBar accepts
        const tab = tabs.find(
          (t) => t.key.split('/').filter(Boolean).pop() === tabKey
        )

        if (tab?.title) {
          tabTitle = tab.title
          title = `${parent.frontmatter.title} → ${tab.title}`
        }
      }
    }

    // Tab pages share the parent description, so name the tab to keep it unique
    if (!description && parent?.frontmatter?.description) {
      description = tabTitle
        ? `${tabTitle} for ${parent.frontmatter.title}. ${parent.frontmatter.description}`
        : parent.frontmatter.description
    }
  }

  return { title, description }
}

function injectHtml(
  template,
  appHtml,
  preloads,
  contentScript,
  emotionCss,
  meta,
  themeCssPaths,
  navigationScript = ''
) {
  // React 19 injects <link rel="preload"> elements inline during
  // renderToString for resources like images. Strip them from the app
  // HTML and move them to <head> so they don't break client-side
  // hydration (React can't match the DOM when unexpected <link>
  // elements appear before the root component's first element).
  const reactPreloadLinks = []
  appHtml = appHtml.replace(/<link rel="preload"[^>]*\/>/g, (match) => {
    reactPreloadLinks.push(match)
    return ''
  })

  // StaticRouterProvider injects a <script> with hydration data that
  // is not needed for our hydration approach. Strip it so it doesn't
  // appear inside the root container as unexpected DOM content.
  appHtml = appHtml.replace(
    /<script>window\.__staticRouterHydrationData\s*=[^<]*<\/script>/,
    ''
  )

  const persistedNavigationScript =
    /data-(?:inline-collapsed|open-items|scroll-position|table-of-content-expanded)-storage-key=/.test(
      appHtml
    )
      ? navigationScript
      : ''

  let html = template.replace(
    '<div id="root"></div>',
    () =>
      `<div id="root">${appHtml}</div>\n\t<script>${contentScript};${persistedNavigationScript}</script>`
  )

  // Resolve the active brand before paint without fetching inactive themes.
  // Keep their URLs available for later switches and a default without JS.
  if (themeCssPaths && Object.keys(themeCssPaths).length > 0) {
    const defaultTheme = 'ui'
    const linkTags = Object.entries(themeCssPaths)
      .map(([name, href]) => {
        return `    <link rel="stylesheet" crossorigin data-eufemia-href="${href}" data-eufemia-theme="${name}">`
      })
      .join('\n')

    // Insert the selected stylesheet during parsing so every browser waits for it.
    const headThemeScript = `<script>(function(){var n='${defaultTheme}';try{var t=JSON.parse(localStorage.getItem('eufemia-theme')||'{}');var p=new URLSearchParams(location.search);n=p.get('eufemia-theme')||t.brand||t.name||n}catch(e){}var links=document.querySelectorAll('link[data-eufemia-theme]');var known=[];for(var i=0;i<links.length;i++){known.push(links[i].getAttribute('data-eufemia-theme'))}if(known.indexOf(n)<0){n='${defaultTheme}'}for(var j=0;j<links.length;j++){links[j].disabled=known[j]!==n;if(known[j]===n){document.write(links[j].outerHTML.replace('data-eufemia-href=', 'href='));links[j].remove()}}globalThis.__eufemiaTheme=n})()</script>`

    // Body script: add the brand class to <body> immediately after
    // the opening tag, before any content is rendered.
    const bodyThemeScript = `<script>(function(){var n=globalThis.__eufemiaTheme;if(n){document.body.classList.add('eufemia-theme__'+n)}})()</script>`

    html = html.replace(
      '</head>',
      `${linkTags}\n${headThemeScript}\n<noscript><link rel="stylesheet" href="${themeCssPaths[defaultTheme]}"></noscript>\n  </head>`
    )
    html = html.replace(
      /<body[^>]*>/,
      (match) => `${match}\n     ${bodyThemeScript}`
    )
  }

  // Inject per-page SEO meta tags (title, description, Open Graph)
  if (meta) {
    const siteUrl =
      process.env.PORTAL_PUBLIC_ORIGIN || 'https://eufemia.dnb.no'
    const defaultDescription =
      'Eufemia Design System is the go-to place for all who has to design, develop and make digital WEB applications for DNB.'
    const formattedTitle = meta.title
      ? `${escapeHtml(meta.title)} | Eufemia`
      : 'Eufemia'
    const desc = escapeHtml(meta.description || defaultDescription)
    const fullUrl = escapeHtml(`${siteUrl}${meta.url}`)

    // Replace existing title and meta description from the template
    html = html.replace(
      /<title id="head-title">[^<]*<\/title>/,
      () => `<title id="head-title">${formattedTitle}</title>`
    )
    html = html.replace(
      /<meta id="head-description"[^>]*\/?\s*>/,
      () =>
        `<meta id="head-description" name="description" content="${desc}" />`
    )

    const ogTags = [
      `<meta property="og:type" content="website">`,
      `<meta property="og:site_name" content="Eufemia">`,
      `<meta property="og:title" content="${formattedTitle}">`,
      `<meta property="og:description" content="${desc}">`,
      `<meta property="og:url" content="${fullUrl}">`,
      ...socialImageTags(meta.url, socialImages, siteUrl),
      ...socialDetailTags(
        meta.title ? meta.title + ' | Eufemia' : 'Eufemia',
        meta.description || defaultDescription
      ),
    ]

    if (meta.url === '/') {
      ogTags.push(
        `<link rel="alternate" type="text/plain" title="Eufemia LLM discovery manifest" href="/llms.txt">`
      )
    }

    // Add markdown alternate link when the caller provides an mdPath.
    // The prerender loop derives it from the copies present in the output,
    // so a page can only advertise one that exists.
    if (meta.mdPath) {
      const mdPath = escapeHtml(meta.mdPath)

      ogTags.push(
        `<link rel="alternate" type="text/markdown" title="Markdown documentation" href="${mdPath}">`
      )
    }

    if (meta.noindex) {
      ogTags.push(`<meta name="robots" content="noindex">`)
    }

    html = html.replace(
      '</head>',
      () => `    ${ogTags.join('\n    ')}\n  </head>`
    )
  }

  // Inject Emotion CSS extracted during SSR into <head> so styles
  // are available before the browser paints the prerendered HTML.
  if (emotionCss) {
    html = html.replace('</head>', () => `${emotionCss}\n</head>`)
  }

  // Inject route-specific CSS as render-blocking stylesheets
  if (preloads.css && preloads.css.length > 0) {
    const cssTags = preloads.css
      .map((p) => `<link rel="stylesheet" crossorigin href="${p}">`)
      .join('\n    ')
    html = html.replace('</head>', `    ${cssTags}\n  </head>`)
  }

  if (preloads.js && preloads.js.length > 0) {
    const preloadTags = modulePreloadTags(html, preloads.js)
    html = html.replace('</head>', `    ${preloadTags}\n  </head>`)
  }

  // Inject React-generated preload links that were stripped from the
  // app HTML to avoid hydration mismatches.
  if (reactPreloadLinks.length > 0) {
    const linkTags = reactPreloadLinks.join('\n    ')
    html = html.replace('</head>', `    ${linkTags}\n  </head>`)
  }

  return html
}

function buildRedirectHtml(redirectUrl, fragments = {}) {
  const url = escapeHtml(redirectUrl)
  // Without scripts, the fragment of the old URL is unknown, so the page
  // opens at the default section, when the redirect has one.
  const fallbackUrl = escapeHtml(fragments[''] ?? redirectUrl)
  const target = JSON.stringify(redirectUrl).replaceAll('<', '\\u003c')
  const fragmentMap = JSON.stringify(fragments).replaceAll('<', '\\u003c')
  const script = `<script>var fragments = ${fragmentMap}; var key = location.hash.slice(1); var target = new URL(Object.prototype.hasOwnProperty.call(fragments, key) ? fragments[key] : ${target}, location.href); target.search = target.search || location.search; target.hash = target.hash || location.hash; location.replace(target.href);</script>`

  return [
    '<!DOCTYPE html>',
    '<html><head>',
    script,
    `<meta http-equiv="refresh" content="0;url=${fallbackUrl}">`,
    `<link rel="canonical" href="${url}">`,
    '</head><body></body></html>',
  ].join('')
}

function getOutputPath(url, outDir) {
  if (url === '/404.html') {
    return path.resolve(outDir, '404.html')
  }

  if (url === '/') {
    return path.resolve(outDir, 'index.html')
  }

  const cleanPath = url.replace(/^\/|\/$/g, '')
  return path.resolve(outDir, cleanPath, 'index.html')
}

/**
 * Render URLs in parallel using a pool of worker threads.
 *
 * Each worker loads the SSR bundle independently, so renderToString
 * runs across multiple CPU cores. URLs are distributed via a task
 * queue for natural load balancing.
 */
async function renderWithWorkerPool(urls, serverEntry, workerCount) {
  const workerUrl = new URL('./prerender-worker.mjs', import.meta.url)
  const initStart = Date.now()

  console.log(`  Starting ${workerCount} worker threads...`)

  // Create workers and wait for all to finish loading the SSR bundle
  const workers = await Promise.all(
    Array.from({ length: workerCount }, () => {
      return new Promise((resolve, reject) => {
        const worker = new Worker(workerUrl, {
          workerData: { serverEntry },
        })

        const pending = new Map()
        let nextId = 0

        const api = {
          render(url) {
            return new Promise((resolve, reject) => {
              const id = nextId++
              pending.set(id, { resolve, reject })
              worker.postMessage({ id, url })
            })
          },
          terminate: () => worker.terminate(),
        }

        worker.on('message', (msg) => {
          if (msg.type === 'ready') {
            resolve(api)
            return
          }

          const handler = pending.get(msg.id)
          if (!handler) {
            return
          }

          pending.delete(msg.id)

          if (msg.error) {
            handler.reject(new Error(msg.error))
          } else {
            handler.resolve(msg.result)
          }
        })

        worker.on('error', (err) => {
          reject(err)
          for (const [, handler] of pending) {
            handler.reject(err)
          }
          pending.clear()
        })
      })
    })
  )

  console.log(
    `  Workers ready in ${((Date.now() - initStart) / 1000).toFixed(1)}s`
  )

  // Distribute URLs across workers using a task queue.
  // Each worker picks the next URL as soon as it finishes,
  // providing natural load balancing.
  const results = new Array(urls.length)
  let nextIdx = 0

  async function drain(worker) {
    while (nextIdx < urls.length) {
      const i = nextIdx++

      try {
        results[i] = {
          status: 'fulfilled',
          value: await worker.render(urls[i]),
        }
      } catch (err) {
        results[i] = { status: 'rejected', reason: err }
      }
    }
  }

  await Promise.all(workers.map(drain))
  workers.forEach((w) => w.terminate())

  return results
}
