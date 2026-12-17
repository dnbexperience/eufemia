/**
 * Vite plugin that manages portal theme asset loading.
 *
 * At dev server start it:
 * 1. Discovers all Eufemia theme SCSS files using the same glob patterns
 * 2. Generates a virtual module (`virtual:eufemia-theme-styles`) with imports
 * 3. Exports a `useThemeHandler` hook for runtime theme switching
 *
 * Theme switching enables the selected theme's stylesheet and disables the
 * others — each theme is a separate `<style>` (dev) or lazy-loaded
 * `<link data-eufemia-theme="<name>">` (build) element — and sets an
 * `eufemia-theme__<brand>` class on <body> for theme-scoped CSS properties.
 */

import { type Plugin } from 'vite'
import { createRequire } from 'node:module'
import path from 'node:path'
import { sync as globSync } from 'globby'
import micromatch from 'micromatch'
import { hasPrebuild } from './eufemia-prebuild.ts'
import type * as TextScaleScriptUtils from '@dnb/eufemia/src/shared/TextScaleScriptUtils.ts'
import type * as ColorSchemeScriptUtils from '@dnb/eufemia/src/shared/ColorSchemeScriptUtils.ts'
import type * as ThemeCapabilities from '@dnb/eufemia/src/style/themes/capabilities.ts'

const require = createRequire(import.meta.url)

// require, as an import makes Node warn that @dnb/eufemia has no "type" field
const { getTextScaleScript } =
  require('@dnb/eufemia/src/shared/TextScaleScriptUtils.ts') as typeof TextScaleScriptUtils
const { getHeadScript, getBodyScript } =
  require('@dnb/eufemia/src/shared/ColorSchemeScriptUtils.ts') as typeof ColorSchemeScriptUtils
const { themeCapabilities } =
  require('@dnb/eufemia/src/style/themes/capabilities.ts') as typeof ThemeCapabilities
const LIGHT_ONLY_BRANDS = Object.keys(themeCapabilities).filter(
  (brand) => !themeCapabilities[brand].colorSchemes.includes('dark')
)

// The portal scopes its styles to itself rather than to an Eufemia version.
const SCOPE_HASH = 'eufemia-scope--portal'

const VIRTUAL_STYLES_ID = 'virtual:eufemia-theme-styles'
const RESOLVED_VIRTUAL_STYLES_ID = '\0' + VIRTUAL_STYLES_ID

const VIRTUAL_THEME_PREFIX = 'virtual:eufemia-theme-'
const RESOLVED_VIRTUAL_THEME_PREFIX = '\0' + VIRTUAL_THEME_PREFIX

type ThemeConfig = {
  themes: Record<string, { name: string }>
  defaultTheme: string
  filesGlobs: string[]
  includeFiles: string[]
  themeMatchers: RegExp[]
}

function getDefaultConfig(usePrebuildStyles = false): ThemeConfig {
  const styleRoot = usePrebuildStyles ? 'build/style' : 'src/style'
  const paymentCardRoot = usePrebuildStyles
    ? 'build/extensions/payment-card'
    : 'src/extensions/payment-card'

  return {
    themes: {
      ui: { name: 'DNB' },
      sbanken: { name: 'Sbanken' },
      eiendom: { name: 'DNB Eiendom' },
      carnegie: { name: 'DNB Carnegie' },
      // @deprecated Transitional "coconut" brand, removed later
      coconut: { name: 'Coconut' },
      birdhouse: { name: 'Birdhouse' },
    },
    defaultTheme: 'ui',
    // Anchored at the package root, so globby does not walk the whole package.
    filesGlobs: [
      `${styleRoot}/dnb-ui-core.scss`,
      `${styleRoot}/themes/**/*-theme-{basis,components,dark-mode}.scss`,
      `${paymentCardRoot}/**/dnb-*.scss`,
    ],
    includeFiles: [
      '**/dnb-ui-core*',
      '**/dnb-ui-basis*',
      '**/*-theme-components*',
      '**/*-theme-basis*',
      '**/*-theme-dark-mode*',
      '**/payment-card/**/*',
    ],
    themeMatchers: [
      /\/themes\/[^/]*theme-([^/.]*)[/.]/,
      /\/themes\/([^/]+)\//,
    ],
  }
}

function collectThemeFiles(config: ThemeConfig): string[] {
  const portalDir = path.resolve(import.meta.dirname, '../../..')
  const packageRoot = path.dirname(
    require.resolve('@dnb/eufemia', { paths: [portalDir] })
  )

  const globbyPaths = config.filesGlobs.map((glob) => {
    if (glob.startsWith('./')) {
      return path.join(portalDir, glob).replace(/\\/g, '/')
    }
    return path.join(packageRoot, glob).replace(/\\/g, '/')
  })

  const allFiles = globbyPaths
    .flatMap((pattern) => globSync(pattern))
    .filter((file) => {
      // Exclude es/cjs build artifacts
      if (/\/(es|cjs)\/style\//.test(file)) {
        return false
      }
      if (config.includeFiles.length > 0) {
        return config.includeFiles.some((glob) =>
          micromatch.isMatch(file, '**/' + glob, { dot: true })
        )
      }
      return true
    })

  // Sort: core files first, then by theme name for deterministic order
  return allFiles.sort((a, b) => {
    const aIsCore = a.includes('dnb-ui-core')
    const bIsCore = b.includes('dnb-ui-core')
    if (aIsCore && !bIsCore) {
      return -1
    }
    if (!aIsCore && bIsCore) {
      return 1
    }

    // Sort components before basis
    const aIsComponents = a.includes('-components')
    const bIsComponents = b.includes('-components')
    if (aIsComponents && !bIsComponents) {
      return -1
    }
    if (!aIsComponents && bIsComponents) {
      return 1
    }

    return a.localeCompare(b)
  })
}

export default function eufemiaThemePlugin(): Plugin {
  let isBuild = false
  let usePrebuildStyles = false

  return {
    name: 'vite-plugin-eufemia-theme',

    configResolved(resolvedConfig) {
      isBuild = resolvedConfig.command === 'build'
      usePrebuildStyles = isBuild && hasPrebuild()
    },

    resolveId(id) {
      const config = getDefaultConfig(usePrebuildStyles)

      if (id === VIRTUAL_STYLES_ID) {
        return RESOLVED_VIRTUAL_STYLES_ID
      }
      // Resolve per-theme virtual modules (e.g. virtual:eufemia-theme-sbanken)
      if (id.startsWith(VIRTUAL_THEME_PREFIX)) {
        const themeName = id.slice(VIRTUAL_THEME_PREFIX.length)
        const allThemeNames = Object.keys(config.themes)
        if (allThemeNames.includes(themeName)) {
          return '\0' + id
        }
      }
    },

    load(id) {
      const config = getDefaultConfig(usePrebuildStyles)

      if (id === RESOLVED_VIRTUAL_STYLES_ID) {
        const files = collectThemeFiles(config)
        const themeMatchers = config.themeMatchers
        const themeNames = Object.keys(config.themes)

        // Categorize files: core (always loaded) vs theme-specific
        const coreFiles: string[] = []
        const themeFiles: Record<string, string[]> = {}
        for (const name of themeNames) {
          themeFiles[name] = []
        }

        for (const file of files) {
          let matched = false
          for (const re of themeMatchers) {
            const m = file.match(re)
            if (m && m[1] && themeNames.includes(m[1])) {
              themeFiles[m[1]].push(file)
              matched = true
              break
            }
          }
          if (!matched) {
            coreFiles.push(file)
          }
        }

        const coreImports = coreFiles.map(
          (f) => `import '${f.replace(/\\/g, '/')}';`
        )

        if (isBuild) {
          // Build mode: only load core styles statically.
          // ALL theme CSS (including default) is lazy-loaded via
          // dynamic import() into separate CSS chunks. This allows
          // clean theme switching while keeping the active theme enabled
          // until the replacement stylesheet is ready.
          const loaderEntries = themeNames
            .map(
              (name) =>
                `  ${name}: () => import('${VIRTUAL_THEME_PREFIX}${name}'),`
            )
            .join('\n')

          return `
// Auto-generated Eufemia theme style imports (build mode)
// Only core styles are loaded statically — theme CSS is lazy-loaded
${coreImports.join('\n')}

// All themes loaded on demand (including default)
if (typeof window !== 'undefined') {
  const themeLoaders = {
${loaderEntries}
  };

  // Map of theme name → <link> element for loaded themes.
  // We disable/enable links rather than removing them because
  // dynamic import() is cached — once a theme module has been
  // imported, re-importing it won't re-inject its <link>.
  const themeLinks = {};
  let requestedTheme;

  // Pick up theme links prepared before the first paint.
  document.querySelectorAll('link[data-eufemia-theme]').forEach(function(el) {
    themeLinks[el.getAttribute('data-eufemia-theme')] = el;
  });

  window.__loadEufemiaTheme = (name) => {
    const loader = themeLoaders[name];
    if (!loader) {
      return Promise.resolve();
    }
    requestedTheme = name;

    // If the theme's <link> is already in the DOM (pre-injected during
    // prerender), it may still be disabled and not yet fetched. Wait for
    // it to be ready before disabling the active theme.
    if (themeLinks[name]) {
      return waitForThemeLink(name);
    }

    // Otherwise, dynamically import the theme module. After import(),
    // the bundler injects a <link rel="stylesheet"> for the CSS chunk.
    // Wait for the link's load event before disabling the old theme,
    // so the user never sees unstyled content during the switch.
    return loader().then(() => {
      if (!themeLinks[name]) {
        var link = document.querySelector(
          'link[rel="stylesheet"][href*="eufemia-theme-' + name + '"]'
        );
        if (link) {
          themeLinks[name] = link;
        }
      }

      var newLink = themeLinks[name];
      if (!newLink) {
        activateTheme(name);
        return;
      }

      return waitForThemeLink(name);
    });
  };

  function waitForThemeLink(name) {
    var newLink = themeLinks[name];
    if (!newLink) {
      activateTheme(name);
      return Promise.resolve();
    }

    // If the stylesheet is already loaded (cached), activate now.
    if (newLink.sheet) {
      activateTheme(name);
      return Promise.resolve();
    }

    // Wait for the CSS to be fetched and applied before switching.
    return new Promise(function(resolve) {
      newLink.addEventListener('load', function onLoad() {
        newLink.removeEventListener('load', onLoad);
        activateTheme(name);
        resolve();
      });

      // Enable so the browser starts loading it.
      if (!newLink.hasAttribute('href') && newLink.dataset.eufemiaHref) {
        newLink.href = newLink.dataset.eufemiaHref;
      }
      newLink.disabled = false;
    });
  }

  function activateTheme(name) {
    if (name !== requestedTheme) {
      if (themeLinks[name]) {
        themeLinks[name].disabled = true;
      }
      return;
    }
    // Enable the new theme
    if (themeLinks[name]) {
      themeLinks[name].disabled = false;
    }

    // Disable all other themes
    for (var key in themeLinks) {
      if (key !== name && themeLinks[key]) {
        themeLinks[key].disabled = true;
      }
    }

    // Update body class for portal-scoped CSS
    var body = document.body;
    var themeClassRe = /\\beufemia-theme__(?!color-scheme)\\S+/g;
    body.className = body.className.replace(themeClassRe, '').trim();
    body.classList.add('eufemia-theme__' + name);
  }

  // Auto-load the active theme on startup so prerendered HTML
  // gets styled before React hydrates.
  try {
    var stored = JSON.parse(localStorage.getItem('eufemia-theme') || '{}');
    var params = new URLSearchParams(location.search);
    var initial = params.get('eufemia-theme') || stored.brand || stored.name || '${config.defaultTheme}';
    window.__loadEufemiaTheme(initial);
  } catch(e) {
    window.__loadEufemiaTheme('${config.defaultTheme}');
  }
}
`
        }

        // Dev mode: import ALL theme files and toggle style.disabled
        const allThemeImports = themeNames.flatMap((name) =>
          themeFiles[name].map((f) => `import '${f.replace(/\\/g, '/')}';`)
        )

        const themeFileMap: Record<string, string[]> = {}
        for (const name of themeNames) {
          themeFileMap[name] = themeFiles[name].map((f) =>
            f.replace(/\\/g, '/')
          )
        }

        return `
// Auto-generated Eufemia theme style imports (dev mode)
${coreImports.join('\n')}
${allThemeImports.join('\n')}

// Expose the theme-to-file mapping for runtime style toggling
if (typeof window !== 'undefined') {
  window.__EUFEMIA_THEME_FILES__ = ${JSON.stringify(themeFileMap)};
  window.__EUFEMIA_THEME_NAMES__ = ${JSON.stringify(themeNames)};
  window.__EUFEMIA_DEFAULT_THEME__ = ${JSON.stringify(config.defaultTheme)};

  // Apply initial theme: disable styles for non-active themes
  const getInitialTheme = () => {
    try {
      const data = localStorage.getItem('eufemia-theme');
      const stored = JSON.parse(data?.startsWith('{') ? data : '{}');
      const params = new URLSearchParams(location.search);
      return params.get('eufemia-theme') || stored?.brand || stored?.name || ${JSON.stringify(config.defaultTheme)};
    } catch { return ${JSON.stringify(config.defaultTheme)}; }
  };

  const applyThemeStyles = (activeTheme) => {
    const themeFiles = window.__EUFEMIA_THEME_FILES__;
    const allNames = window.__EUFEMIA_THEME_NAMES__;
    const allStyles = document.querySelectorAll('style[data-vite-dev-id]');

    for (const style of allStyles) {
      const devId = style.getAttribute('data-vite-dev-id') || '';
      for (const name of allNames) {
        const files = themeFiles[name];
        const isThisTheme = files.some(f => devId.includes(f) || f.includes(devId));
        if (isThisTheme) {
          style.disabled = (name !== activeTheme);
          break;
        }
      }
    }

    // Add brand class to <body> so theme-scoped CSS custom properties
    // (tokens, palette vars) resolve at the body level — needed for
    // background-color and other body-level styles that use CSS vars.
    var body = document.body;
    var themeClassRe = /\\beufemia-theme__(?!color-scheme)\\S+/g;
    body.className = body.className.replace(themeClassRe, '').trim();
    body.classList.add('eufemia-theme__' + activeTheme);
  };

  // Make this available globally for setTheme to call
  window.__applyEufemiaThemeStyles__ = applyThemeStyles;

  // Apply on first load — use requestAnimationFrame to ensure styles are injected
  requestAnimationFrame(() => {
    applyThemeStyles(getInitialTheme());
  });
}
`
      }

      // Handle per-theme virtual modules (e.g. virtual:eufemia-theme-sbanken)
      if (id.startsWith(RESOLVED_VIRTUAL_THEME_PREFIX)) {
        const themeName = id.slice(RESOLVED_VIRTUAL_THEME_PREFIX.length)
        const files = collectThemeFiles(config)
        const themeImports: string[] = []

        for (const file of files) {
          for (const re of config.themeMatchers) {
            const m = file.match(re)
            if (m && m[1] === themeName) {
              themeImports.push(`import '${file.replace(/\\/g, '/')}';`)
              break
            }
          }
        }

        return `// Auto-generated ${themeName} theme imports\n${themeImports.join('\n')}\n`
      }
    },

    /**
     * Inject FOUC-prevention scripts from the shared ColorSchemeScript
     * module into the HTML template.
     */
    transformIndexHtml(html) {
      // Keeps the portal light when the visitor picked "Light", also when
      // the browser offers to darken light pages (Safari's Adaptive Dark Mode)
      const lightOnlyScript = `(function(){try{if(JSON.parse(localStorage.getItem('eufemia-theme')||'{}').colorScheme==='light'){document.documentElement.style.setProperty('color-scheme','light only')}}catch(e){}})()`
      const headScript = `<script>${getHeadScript(SCOPE_HASH, LIGHT_ONLY_BRANDS)}</script>
<script>${lightOnlyScript}</script>
<script>${getTextScaleScript()}</script>`
      const bodyScript = `<script>${getBodyScript()}</script>`

      html = html.replace('</head>', `${headScript}\n</head>`)
      html = html.replace(
        '<body class="dnb-page-background">',
        `<body class="dnb-page-background">\n\t${bodyScript}`
      )

      return html
    },
  }
}

export { getDefaultConfig }
export type { ThemeConfig }
