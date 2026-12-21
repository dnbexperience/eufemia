const jsBundles = [
  { path: 'build/umd/dnb-ui-basis.min.js', maxSize: '5kB' },
  { path: 'build/umd/dnb-ui-components.min.js', maxSize: '290kB' },
  { path: 'build/umd/dnb-ui-elements.min.js', maxSize: '75kB' },
  { path: 'build/umd/dnb-ui-extensions.min.js', maxSize: '400kB' },
  { path: 'build/umd/dnb-ui-icons.min.js', maxSize: '5kB' },
  { path: 'build/umd/dnb-ui-lib.min.js', maxSize: '290kB' },
  { path: 'build/esm/dnb-ui-basis.min.mjs', maxSize: '5kB' },
  { path: 'build/esm/dnb-ui-components.min.mjs', maxSize: '290kB' },
  { path: 'build/esm/dnb-ui-elements.min.mjs', maxSize: '75kB' },
  { path: 'build/esm/dnb-ui-extensions.min.mjs', maxSize: '400kB' },
  { path: 'build/esm/dnb-ui-icons.min.mjs', maxSize: '5kB' },
  { path: 'build/esm/dnb-ui-lib.min.mjs', maxSize: '290kB' },
]

const cssBundles = [
  { path: 'build/style/dnb-ui-basis.min.css', maxSize: '5kB' },
  { path: 'build/style/dnb-ui-body.min.css', maxSize: '5kB' },
  { path: 'build/style/dnb-ui-components.min.css', maxSize: '68kB' },
  { path: 'build/style/dnb-ui-core.min.css', maxSize: '5kB' },
  { path: 'build/style/dnb-ui-document.min.css', maxSize: '2kB' },
  { path: 'build/style/dnb-ui-elements.min.css', maxSize: '10kB' },
  { path: 'build/style/dnb-ui-extensions.min.css', maxSize: '17.5kB' },
  { path: 'build/extensions/chat/style/dnb-chat.min.css', maxSize: '5kB' },
  { path: 'build/extensions/ai/style/dnb-ai.min.css', maxSize: '5kB' },
  { path: 'build/style/dnb-ui-forms.min.css', maxSize: '10kB' },
  { path: 'build/style/dnb-ui-fragments.min.css', maxSize: '5kB' },
  { path: 'build/style/dnb-ui-print.min.css', maxSize: '1kB' },
  { path: 'build/style/dnb-ui-quirks.min.css', maxSize: '1kB' },

  // Themes
  {
    path: 'build/style/themes/carnegie/carnegie-theme-basis.min.css',
    maxSize: '10kB',
  },
  {
    path: 'build/style/themes/carnegie/carnegie-theme-components.min.css',
    maxSize: '74kB',
  },
  {
    path: 'build/style/themes/carnegie/carnegie-theme-elements.min.css',
    maxSize: '10kB',
  },
  {
    path: 'build/style/themes/carnegie/carnegie-theme-extensions.min.css',
    maxSize: '17.5kB',
  },
  {
    path: 'build/style/themes/carnegie/carnegie-theme-forms.min.css',
    maxSize: '10kB',
  },
  {
    path: 'build/style/themes/eiendom/eiendom-theme-basis.min.css',
    maxSize: '10kB',
  },
  {
    path: 'build/style/themes/eiendom/eiendom-theme-components.min.css',
    maxSize: '74kB',
  },
  {
    path: 'build/style/themes/eiendom/eiendom-theme-elements.min.css',
    maxSize: '10kB',
  },
  {
    path: 'build/style/themes/eiendom/eiendom-theme-extensions.min.css',
    maxSize: '17.5kB',
  },
  {
    path: 'build/style/themes/eiendom/eiendom-theme-forms.min.css',
    maxSize: '10kB',
  },
  {
    path: 'build/style/themes/sbanken/sbanken-theme-basis.min.css',
    maxSize: '10kB',
  },
  {
    path: 'build/style/themes/sbanken/sbanken-theme-components.min.css',
    maxSize: '74kB',
  },
  {
    path: 'build/style/themes/sbanken/sbanken-theme-elements.min.css',
    maxSize: '10kB',
  },
  {
    path: 'build/style/themes/sbanken/sbanken-theme-extensions.min.css',
    maxSize: '17.5kB',
  },
  {
    path: 'build/style/themes/sbanken/sbanken-theme-forms.min.css',
    maxSize: '10kB',
  },
  // @deprecated Transitional "coconut" brand, removed later
  {
    path: 'build/style/themes/coconut/coconut-theme-basis.min.css',
    maxSize: '10kB',
  },
  // @deprecated Transitional "coconut" brand, removed later
  {
    path: 'build/style/themes/coconut/coconut-theme-components.min.css',
    maxSize: '74kB',
  },
  // @deprecated Transitional "coconut" brand, removed later
  {
    path: 'build/style/themes/coconut/coconut-theme-elements.min.css',
    maxSize: '10kB',
  },
  // @deprecated Transitional "coconut" brand, removed later
  {
    path: 'build/style/themes/coconut/coconut-theme-extensions.min.css',
    maxSize: '17.5kB',
  },
  // @deprecated Transitional "coconut" brand, removed later
  {
    path: 'build/style/themes/coconut/coconut-theme-forms.min.css',
    maxSize: '10kB',
  },
  {
    path: 'build/style/themes/ui/ui-theme-basis.min.css',
    maxSize: '10kB',
  },
  {
    path: 'build/style/themes/ui/ui-theme-components.min.css',
    maxSize: '74kB',
  },
  {
    path: 'build/style/themes/ui/ui-theme-elements.min.css',
    maxSize: '10kB',
  },
  {
    path: 'build/style/themes/ui/ui-theme-extensions.min.css',
    maxSize: '17.5kB',
  },
  {
    path: 'build/style/themes/ui/ui-theme-forms.min.css',
    maxSize: '10kB',
  },
  {
    path: 'build/style/themes/ui/ui-theme-properties.min.css',
    maxSize: '5kB',
  },
  {
    path: 'build/style/themes/birdhouse/birdhouse-theme-basis.min.css',
    maxSize: '10kB',
  },
  {
    path: 'build/style/themes/birdhouse/birdhouse-theme-components.min.css',
    maxSize: '74kB',
  },
  {
    path: 'build/style/themes/birdhouse/birdhouse-theme-elements.min.css',
    maxSize: '10kB',
  },
  {
    path: 'build/style/themes/birdhouse/birdhouse-theme-extensions.min.css',
    maxSize: '17.5kB',
  },
  {
    path: 'build/style/themes/birdhouse/birdhouse-theme-forms.min.css',
    maxSize: '10kB',
  },
]

module.exports = {
  defaultCompression: 'gzip',
  files: [...jsBundles, ...cssBundles],
  ci: {
    repoBranchBase:
      process.env.CI_BRANCH_BASE || process.env.GITHUB_BASE_REF || 'main',
    trackBranches: ['main'],
  },
}
