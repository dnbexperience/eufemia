const assert = require('assert')
const {
  buildVitestCliArgs,
  isCI,
  matchFiltersToFiles,
  prepareVitestRun,
  splitVitestArgs,
} = require('./node-utils')

assert.strictEqual(typeof isCI, 'boolean', 'isCI should be a boolean')

// matchFiltersToFiles
assert.deepStrictEqual(
  matchFiltersToFiles(
    ['button', 'missing'],
    [
      'src/components/button/__tests__/Button.test.tsx',
      'src/components/slider/__tests__/Slider.test.tsx',
    ]
  ),
  new Map([
    ['button', ['src/components/button/__tests__/Button.test.tsx']],
    ['missing', []],
  ])
)

// matchFiltersToFiles is case-insensitive
assert.deepStrictEqual(
  matchFiltersToFiles(
    ['Button'],
    ['src/components/button/__tests__/Button.test.tsx']
  ),
  new Map([
    ['Button', ['src/components/button/__tests__/Button.test.tsx']],
  ])
)

assert.deepStrictEqual(splitVitestArgs(['--update=true', 'button']), {
  filters: ['button'],
  vitestArgs: ['--update=true'],
})

// bare --update and -u are normalized to --update=true
assert.deepStrictEqual(splitVitestArgs(['--update', 'button']), {
  filters: ['button'],
  vitestArgs: ['--update=true'],
})

assert.deepStrictEqual(splitVitestArgs(['-u', 'button']), {
  filters: ['button'],
  vitestArgs: ['--update=true'],
})

// a flag that requires a value keeps it, so the value is not a file filter
assert.deepStrictEqual(
  splitVitestArgs(['button', '-t', 'has to render', 'slider']),
  {
    filters: ['button', 'slider'],
    vitestArgs: ['-t', 'has to render'],
  }
)

assert.deepStrictEqual(
  splitVitestArgs(['--testNamePattern', 'has to render', 'button']),
  {
    filters: ['button'],
    vitestArgs: ['--testNamePattern', 'has to render'],
  }
)

assert.deepStrictEqual(
  splitVitestArgs(['--testNamePattern=has to render', 'button']),
  {
    filters: ['button'],
    vitestArgs: ['--testNamePattern=has to render'],
  }
)

// a flag without a value does not take the next filter
assert.deepStrictEqual(splitVitestArgs(['--silent', 'button']), {
  filters: ['button'],
  vitestArgs: ['--silent'],
})

assert.deepStrictEqual(splitVitestArgs(['button', '-t']), {
  filters: ['button'],
  vitestArgs: ['-t'],
})

assert.deepStrictEqual(
  prepareVitestRun(
    ['--update=true', 'button', 'missing'],
    new Map([
      ['button', ['src/components/button/__tests__/Button.test.tsx']],
      ['missing', []],
    ])
  ),
  {
    filters: ['button', 'missing'],
    vitestArgs: ['--update=true'],
    testFiles: ['src/components/button/__tests__/Button.test.tsx'],
    missingFilters: ['missing'],
  }
)

// test files come before the Vitest args, so an option with an optional
// value, such as --silent, cannot take a test file as its value
assert.deepStrictEqual(
  buildVitestCliArgs(['src/a.test.ts', 'src/b.test.ts'], ['--silent']),
  ['src/a.test.ts', 'src/b.test.ts', '--silent']
)

// The ES module copy is what the test runners import, so it must split
// arguments the same way
import('./node-utils.mjs').then((esm) => {
  for (const args of [
    ['--update', 'button'],
    ['button', '-t', 'has to render', 'slider'],
    ['--testNamePattern', 'has to render', 'button'],
    ['--silent', 'button'],
    ['button', '-t'],
  ]) {
    assert.deepStrictEqual(
      esm.splitVitestArgs(args),
      splitVitestArgs(args)
    )
  }

  assert.deepStrictEqual(
    esm.buildVitestCliArgs(['src/a.test.ts'], ['--silent']),
    buildVitestCliArgs(['src/a.test.ts'], ['--silent'])
  )
})
