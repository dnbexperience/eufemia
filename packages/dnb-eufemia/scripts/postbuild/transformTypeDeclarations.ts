/**
 * Adjusts the emitted type declarations so they work for consumers the same
 * way the published JavaScript does.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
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

function getRelativeSpecifiers(sourceFile: ts.SourceFile) {
  const specifiers: Array<ts.StringLiteralLike> = []

  const visit = (node: ts.Node) => {
    let literal: ts.Node | undefined
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      literal = node.moduleSpecifier
    } else if (ts.isExternalModuleReference(node)) {
      literal = node.expression
    } else if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument)
    ) {
      literal = node.argument.literal
    }
    if (
      literal &&
      ts.isStringLiteralLike(literal) &&
      /^\.\.?(\/|$)/.test(literal.text)
    ) {
      specifiers.push(literal)
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)

  return specifiers
}

/**
 * Adds the file extension to relative imports, like in the published
 * JavaScript. The package is an ES module package, so Node.js resolution
 * (`moduleResolution: node16` or `nodenext`) needs it. Without it, consumers
 * using that resolution get no types for the package.
 */
export function addImportExtensions(
  filePath: string,
  text: string,
  fileExists: (file: string) => boolean = existsSync
) {
  if (!filePath.endsWith('.d.ts')) {
    return text
  }

  const sourceFile = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true
  )
  const dir = path.dirname(filePath)
  let result = text

  for (const literal of getRelativeSpecifiers(sourceFile).reverse()) {
    const specifier = literal.text
    if (/\.(c|m)?js$|\.json$/.test(specifier)) {
      continue
    }

    const target = path.resolve(dir, specifier)
    const asDirectory = specifier.replace(/\/?$/, '/')
    const replacement =
      !/\/$|^\.\.?$/.test(specifier) && fileExists(`${target}.d.ts`)
        ? `${specifier}.js`
        : fileExists(path.join(target, 'index.d.ts'))
          ? `${asDirectory}index.js`
          : fileExists(`${target}.d.cts`)
            ? `${specifier}.cjs`
            : null
    if (replacement) {
      const start = literal.getStart(sourceFile) + 1
      result =
        result.slice(0, start) +
        replacement +
        result.slice(start + specifier.length)
    }
  }

  return result
}

export function transformTypeDeclaration(
  filePath: string,
  text: string,
  { esm }: { esm: boolean }
) {
  const fileName = path.basename(filePath)
  const result = removeStyleImports(fileName, text)

  return esm
    ? addImportExtensions(filePath, toEsmExports(fileName, result))
    : result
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
    const result = transformTypeDeclaration(file, text, { esm })
    if (result !== text) {
      writeFileSync(file, result)
    }
  }
}
