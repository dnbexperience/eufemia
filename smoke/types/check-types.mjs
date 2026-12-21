/**
 * Type-checks every module of the installed @dnb/eufemia package, like a
 * consumer that doesn't skip library checks, with each TypeScript version we
 * support. The other fixtures only check the modules they import.
 */
import { spawnSync } from 'node:child_process'
import { readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const fixtureDir = import.meta.dirname
const packageDir = path.join(fixtureDir, 'node_modules/@dnb/eufemia')

// Copies of the same declarations, and modules that only run in Node.js.
const skippedDirs = new Set(['cjs', 'es', 'esm', 'node_modules'])
const nodeOnly = /^(cli|mcp|plugins|scripts)(\/|\.)/

function listModules(dir, relative = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.posix.join(relative, entry.name)
    if (entry.isDirectory()) {
      return relative === '' && skippedDirs.has(entry.name)
        ? []
        : listModules(path.join(dir, entry.name), file)
    }
    return /\.d\.(c|m)?ts$/.test(entry.name) && !nodeOnly.test(file)
      ? [file]
      : []
  })
}

const modules = listModules(packageDir)
if (modules.length === 0) {
  throw new Error(`No type declarations found in ${packageDir}`)
}

writeFileSync(
  path.join(fixtureDir, 'all-modules.generated.ts'),
  modules
    .map((file, index) => {
      const specifier = `@dnb/eufemia/${file
        .replace(/\.d\.cts$/, '.cjs')
        .replace(/\.d\.mts$/, '.mjs')
        .replace(/\.d\.ts$/, '')}`
      return `import type * as M${index} from '${specifier}'\nexport type { M${index} }`
    })
    .join('\n') + '\n'
)

const setups = [
  {
    name: 'TypeScript 5.9',
    compiler: 'typescript',
    config: 'tsconfig.json',
  },
  {
    name: 'TypeScript 6',
    compiler: 'typescript-6',
    config: 'tsconfig.json',
  },
  {
    name: 'TypeScript 7',
    compiler: 'typescript-7',
    config: 'tsconfig.json',
  },
  {
    name: 'TypeScript 5.9 with @types/react 19.0',
    compiler: 'typescript',
    config: 'tsconfig.react-19-0.json',
  },
]

let failed = false
for (const { name, compiler, config } of setups) {
  const result = spawnSync(
    process.execPath,
    [
      path.join(fixtureDir, 'node_modules', compiler, 'bin/tsc'),
      '-p',
      path.join(fixtureDir, config),
      '--pretty',
      'false',
    ],
    { encoding: 'utf8' }
  )
  const output = `${result.stdout}${result.stderr}`.trim()
  if (result.status === 0) {
    console.log(`${name} (${config}): ${modules.length} modules OK`)
  } else {
    failed = true
    console.error(`${name} (${config}) failed:\n${output}`)
  }
}

if (failed) {
  process.exitCode = 1
}
