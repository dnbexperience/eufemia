/**
 * Central config for conditional screenshot selection.
 * Keep all static knobs here so logic files stay focused on behavior.
 */

// These files can change screenshot behavior globally, so any change forces full visual coverage.
// Entries are matched against package-relative paths, so they need the extension.
export const GLOBAL_VISUAL_FILES = new Set([
  'package.json',
  'vitest.config.screenshots.mts',
])

// Shared style/test infra paths are cross-cutting; selective mapping is too error-prone here.
export const GLOBAL_VISUAL_PATH_PREFIXES = [
  'src/style/',
  'src/core/vitest-screenshots/',
]

// Theme fonts load on every page, so a changed font file can move any screenshot.
export const GLOBAL_VISUAL_FONT_PATTERN =
  /^assets\/fonts\/.+\.(woff2?|ttf|otf)$/

// Portal files that style or wrap every demo, so a change can move any screenshot (repository paths).
export const GLOBAL_VISUAL_PORTAL_FILES = new Set([
  'packages/dnb-design-system-portal/src/core/PortalLayout.module.scss',
  'packages/dnb-design-system-portal/src/shared/parts/Layout.module.scss',
  'packages/dnb-design-system-portal/src/shared/parts/PortalStyle.scss',
  'packages/dnb-design-system-portal/src/shared/parts/PortalStyle.mixins.scss',
  'packages/dnb-design-system-portal/src/shared/tags/CodeBlock.module.scss',
  'packages/dnb-design-system-portal/src/shared/tags/CodeBlock.tsx',
  'packages/dnb-design-system-portal/src/shared/tags/ComponentBox.tsx',
])

// Source paths that should not influence visual screenshot selection.
export const NON_VISUAL_SOURCE_PATH_PREFIXES = ['src/mcp/']

// Source files that should not trigger visual dependency expansion.
export const NON_VISUAL_SOURCE_FILES = new Set([])

// Protected branches always run full suite to maximize confidence before broad consumption.
export const CI_ALWAYS_RUN_BRANCHES = ['main', 'beta']

// Above this impact level, partial runs give little gain; full run is simpler and safer.
export const DEFAULT_IMPACTED_THRESHOLD = 0.4

// CI splits the selected screenshot test files into parallel runner jobs.
// A shard is only added per this many files, because each one spends a few minutes on setup.
export const SCREENSHOT_FILES_PER_SHARD = 15

// Caps the parallel macOS runner jobs per workflow run.
export const MAX_SCREENSHOT_SHARDS = 4

// Manual escape hatch to force full suite when selective logic is not desired.
export const RUN_ALL_COMMIT_FLAG = '--run-all'

// CI provides changed files through this environment variable.
export const CHANGED_FILES_ENV_VAR = 'VISUAL_TEST_CHANGED_FILES'

// CI sets this to 'true' when it cannot list all changed files.
export const RUN_ALL_ENV_VAR = 'VISUAL_TEST_RUN_ALL'

// Optional override for local/base ref selection when diffing a branch.
export const BASE_REF_ENV_VAR = 'VISUAL_TEST_BASE_REF'

// Default base refs used to find merge-base when no override is provided.
export const DEFAULT_BRANCH_BASE_REFS = ['origin/main', 'main']

// Adds support for release branches like v1, v2, etc. as potential bases.
export const VERSION_BRANCH_REF_PATTERN = /^(origin\/)?v[0-9]/

// Skips technical path segments when deriving component/entity names.
// Avoids matching generic folder names (style/hooks/__tests__) as entities, which would over-trigger unrelated composition impacts.
export const IGNORED_ENTITY_SEGMENTS = new Set([
  '__tests__',
  'style',
  'styles',
  'theme',
  'themes',
  'utils',
  'helpers',
  'hooks',
  'types',
])

// Docs name forms components with their namespace (Field.String), so a bare Forms or Field would match every forms demo.
export const NAMESPACED_ENTITY_PATH_PREFIX = 'src/extensions/forms/'

// Avoids exploding SCSS reverse deps through the global aggregate entrypoint.
export const SCSS_REVERSE_DEPENDENCY_EXCLUDED_SOURCES = new Set([
  'src/style/dnb-ui-components.scss',
])

// Defines repo root for package-relative path normalization.
export const PACKAGE_PREFIX = 'packages/dnb-eufemia/'

// Maps changed portal files to docs-relative paths for impact lookups.
export const PORTAL_DOCS_REPO_PREFIX =
  'packages/dnb-design-system-portal/src/docs/'

// Resolves portal docs root from packageRoot in context creation.
export const PORTAL_DOCS_ROOT_SEGMENTS = [
  '..',
  'dnb-design-system-portal',
  'src',
  'docs',
] as const

// Reads screenshot URL paths used inside screenshot test files.
export const PORTAL_DOCS_PATH_PREFIX = '/web/'

// Detects screenshot test files that are candidates for selective runs.
export const SCREENSHOT_FILE_PATTERN =
  /\.screenshot\.test\.(js|jsx|ts|tsx)$/

// Defines which docs files can influence visual composition matching.
export const PORTAL_FILE_PATTERN = /\.(mdx|tsx|ts|jsx|js)$/

// Parses the portal page paths inside test files, also from constants like `const url = '/web/...'`.
export const SCREENSHOT_URL_PATTERN =
  /['"`](\/(?:web|uilib)\/[^'"`]*)['"`]/g

// Parses both Sass syntaxes so dependency graph includes modern @use.
export const SCSS_IMPORT_PATTERN = /@(import|use)\s+([^;]+);/g

// Parses url() references, so a changed asset selects the styles that load it.
export const SCSS_URL_PATTERN = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g

// Package-relative directory of the assets that styles can load with url().
export const ASSETS_PATH_PREFIX = 'assets/'
