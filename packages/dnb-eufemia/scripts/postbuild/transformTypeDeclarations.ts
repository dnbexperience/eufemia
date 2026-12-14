/**
 * Adjusts the emitted type declarations so they work for consumers the same
 * way the published JavaScript does.
 */

import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import globby from 'globby'
import ts from 'typescript'

const STYLE_IMPORT =
  /^import\s+(['"])[^'"\n]+\.(?:s?css|sass)\1;?[ \t]*(?:\r?\n|$)/gm

/**
 * Removes side-effect imports of style files. Declarations can't resolve them,
 * so consumers with `noUncheckedSideEffectImports` (the default since
 * TypeScript 6) get errors. A file that is left without imports or exports
 * stays a module.
 */
export function removeStyleImports(fileName: string, text: string) {
  const result = text.replace(STYLE_IMPORT, '')
  if (result === text) {
    return text
  }

  const sourceFile = ts.createSourceFile(
    fileName,
    result,
    ts.ScriptTarget.Latest
  )

  return ts.isExternalModule(sourceFile)
    ? result
    : `${result.trimEnd()}\nexport {};\n`
}

const EXPORT_ASSIGNMENT = /^export = ([\w$]+);/gm
const IMPORT_REQUIRE =
  /^import ([\w$]+) = require\((['"][^'"\n]+['"])\);/gm

/**
 * The published JavaScript of CommonJS sources, such as the plugins, is
 * converted to ES modules (`export default`). This makes their declarations
 * match, because `export =` isn't valid in an ES module declaration.
 */
export function toEsmExports(fileName: string, text: string) {
  if (!fileName.endsWith('.d.ts')) {
    return text
  }

  return text
    .replace(EXPORT_ASSIGNMENT, 'export default $1;')
    .replace(IMPORT_REQUIRE, 'import $1 from $2;')
}

export function transformTypeDeclaration(
  fileName: string,
  text: string,
  { esm }: { esm: boolean }
) {
  const result = removeStyleImports(fileName, text)

  return esm ? toEsmExports(fileName, result) : result
}

/**
 * Pass `esm: false` for the CommonJS output (`cjs/`).
 */
export async function transformTypeDeclarations(
  dir: string,
  { esm }: { esm: boolean }
) {
  const files = await globby(['**/*.d.ts', '**/*.d.cts', '**/*.d.mts'], {
    cwd: dir,
    absolute: true,
  })

  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    const result = transformTypeDeclaration(path.basename(file), text, {
      esm,
    })
    if (result !== text) {
      writeFileSync(file, result)
    }
  }
}
