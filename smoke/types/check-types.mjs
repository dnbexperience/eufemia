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

// Copies of the same declarations. The CommonJS declarations in cjs/ differ
// (`export =`, no file extensions), so they are checked on their own.
const skippedDirs = new Set(['cjs', 'es', 'esm', 'node_modules'])
// Modules that only run in Node.js. The plugins are checked on their own.
const nodeOnly = /^(cli|mcp|plugins|scripts)(\/|\.)/
const plugins = /^plugins(\/|\.)/

function listModules(dir, relative = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.posix.join(relative, entry.name)
    if (entry.isDirectory()) {
      return relative === '' && skippedDirs.has(entry.name)
        ? []
        : listModules(path.join(dir, entry.name), file)
    }
    return /\.d\.(c|m)?ts$/.test(entry.name) ? [file] : []
  })
}

// Node.js resolution needs the file extension of the JavaScript module.
function writeImports(fileName, files, { extension }) {
  writeFileSync(
    path.join(fixtureDir, fileName),
    files
      .map((file, index) => {
        const specifier = `@dnb/eufemia/${file
          .replace(/\.d\.cts$/, '.cjs')
          .replace(/\.d\.mts$/, '.mjs')
          .replace(/\.d\.ts$/, extension ? '.js' : '')}`
        return `import type * as M${index} from '${specifier}'\nexport type { M${index} }`
      })
      .join('\n') + '\n'
  )
}

const allFiles = listModules(packageDir)
const modules = allFiles.filter((file) => !nodeOnly.test(file))
const pluginModules = allFiles.filter((file) => plugins.test(file))
const commonJsModules = listModules(path.join(packageDir, 'cjs'))
  .filter((file) => !nodeOnly.test(file) || plugins.test(file))
  .map((file) => `cjs/${file}`)
if (
  modules.length === 0 ||
  pluginModules.length === 0 ||
  commonJsModules.length === 0
) {
  throw new Error(`No type declarations found in ${packageDir}`)
}

writeImports('all-modules.generated.ts', modules, { extension: false })
writeImports('all-modules.nodenext.generated.ts', modules, {
  extension: true,
})
writeImports('plugins.generated.ts', pluginModules, { extension: true })
writeImports('cjs-modules.generated.cts', commonJsModules, {
  extension: false,
})

const setups = [
  {
    // The oldest version we support. Older versions fail on type definitions
    // that need newer features, such as NoInfer in zod.
    name: 'TypeScript 5.4',
    compiler: 'typescript-5.4',
    config: 'tsconfig.json',
  },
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
    name: 'TypeScript 5.9, Node.js resolution',
    compiler: 'typescript',
    config: 'tsconfig.nodenext.json',
  },
  {
    name: 'TypeScript 5.4, Node.js resolution',
    compiler: 'typescript-5.4',
    config: 'tsconfig.nodenext.json',
  },
  {
    name: 'TypeScript 7, Node.js resolution',
    compiler: 'typescript-7',
    config: 'tsconfig.nodenext.json',
  },
  {
    name: 'TypeScript 5.9 with @types/react 19.0',
    compiler: 'typescript',
    config: 'tsconfig.react-19-0.json',
  },
  {
    name: 'TypeScript 5.9, plugins',
    compiler: 'typescript',
    config: 'tsconfig.plugins.json',
  },
  {
    name: 'TypeScript 7, plugins',
    compiler: 'typescript-7',
    config: 'tsconfig.plugins.json',
  },
  {
    name: 'TypeScript 5.9, CommonJS',
    compiler: 'typescript',
    config: 'tsconfig.commonjs.json',
  },
  {
    name: 'TypeScript 5.4, CommonJS',
    compiler: 'typescript-5.4',
    config: 'tsconfig.commonjs.json',
  },
  {
    name: 'TypeScript 7, CommonJS',
    compiler: 'typescript-7',
    config: 'tsconfig.commonjs.json',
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
    console.log(`${name} (${config}): OK`)
  } else {
    failed = true
    console.error(`${name} (${config}) failed:\n${output}`)
  }
}

if (failed) {
  process.exitCode = 1
}
