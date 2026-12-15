/**
 * Main Babel config
 *
 */

const basisPresets = [
  ['@babel/preset-react', { runtime: 'automatic' }],
  ['@babel/preset-typescript', { isTSX: true, allExtensions: true }],
]

const presetsGeneral =
  process.env.BABEL_ENV === 'es'
    ? basisPresets
    : [
        [
          // Using .browserslistrc for the targets
          '@babel/preset-env',
          {
            modules: ['esm', 'umd'].includes(process.env.BABEL_ENV)
              ? false
              : 'cjs',
          },
        ],

        ...basisPresets,
      ]

// Used for legacy builds
const legacyPresets =
  process.env.BABEL_ENV === 'es'
    ? []
    : [
        // Include the rest
        ...presetsGeneral,

        // Manipulate @babel/preset-env
        [
          presetsGeneral[0][0], // get preset id
          {
            ...presetsGeneral[0][1], // get preset options
            modules: false,
            bugfixes: true,
          },
        ],
      ]
        .slice(1) // remove the first "presetsGeneral"
        .reverse()

const testingPresets =
  process.env.BABEL_ENV === 'es'
    ? []
    : [
        // Include the rest
        ...presetsGeneral,

        // Manipulate @babel/preset-env
        [
          presetsGeneral[0][0], // get preset id
          {
            ...presetsGeneral[0][1], // get preset options
            targets: {
              node: 'current',
            },
          },
        ],
      ]
        .slice(1) // remove the first "presetsGeneral"
        .reverse()

const productionPlugins = [
  '@babel/plugin-transform-react-constant-elements',
  'babel-plugin-fully-specified',
]

productionPlugins.push([
  'babel-plugin-transform-next-use-client',
  {
    customClientImports: [
      'Context',
      'Provider',
      'useMedia',
      'useMediaQuery',
      'useTheme',
    ],
  },
])

if (typeof process.env.BABEL_ENV !== 'undefined') {
  productionPlugins.push([
    'babel-plugin-search-and-replace',
    {
      rules: [
        {
          search: /\/(.*)\.scss/g,
          replace: '/$1.min.css',
        },
      ],
    },
  ])
}

const basePlugins = [
  'babel-plugin-optimize-clsx',
  '@babel/plugin-transform-export-namespace-from',
  '@babel/plugin-transform-nullish-coalescing-operator',
]

const polyfillPlugin = [
  'polyfill-corejs3',
  {
    method: 'usage-pure',
    version: require('core-js-pure/package.json').version,
    // Every supported browser has these methods. The polyfills only fix rare
    // spec edge cases that Eufemia does not depend on.
    // The plugin uses the "esnext" name for JSON.parse.
    exclude: [
      'es.array.includes',
      'es.array.push',
      'es.array.unshift',
      'es.json.parse',
      'esnext.json.parse',
      'es.regexp.flags',
    ],
  },
]

const config = {
  presets: presetsGeneral,
  plugins: [
    ...basePlugins,
    ...(process.env.BABEL_ENV === 'es' ? [] : [polyfillPlugin]),
  ],
  sourceMaps: true,
  comments: false,
  ignore: ['node_modules/**'],
  env: {
    cjs: {
      presets: legacyPresets,
      plugins: productionPlugins.concat([
        [
          '@babel/plugin-transform-modules-commonjs',
          {
            // Only ICU formatting needs intl-messageformat, which is an ES
            // module. Requiring it on first use lets CommonJS environments
            // that can't require ES modules, such as Jest, load Eufemia.
            lazy: (source) => source === 'intl-messageformat',
          },
        ],
      ]),
    },
    esm: {
      presets: legacyPresets,
      plugins: [
        ...productionPlugins,
        ['@babel/plugin-transform-runtime', { useESModules: true }],
      ],
    },
    es: {
      plugins: [
        ...productionPlugins,
        ['@babel/plugin-transform-runtime', { useESModules: true }],
      ],
    },
    umd: {
      presets: legacyPresets,
      plugins: [
        ...productionPlugins,
        ['@babel/plugin-transform-runtime', { useESModules: true }],
      ],
    },
    production: {
      presets: legacyPresets,
      plugins: [
        ...productionPlugins,
        ['@babel/plugin-transform-runtime', { useESModules: true }],
      ],
    },
    development: { presets: presetsGeneral },
    test: {
      presets: testingPresets,
    },
  },
}

module.exports = config
