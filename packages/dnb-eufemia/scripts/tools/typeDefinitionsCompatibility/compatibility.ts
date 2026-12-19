/**
 * Compares two trees of emitted type definitions (.d.ts) and reports changes
 * that could break consumers: removed modules or exports, exports whose types
 * are no longer equivalent, and lost `@deprecated` tags.
 *
 * The candidate tree only contains changed and added files. Their imports of
 * unchanged modules point to the baseline, so both trees share one declaration
 * of everything that did not change. Only changed modules are compared.
 */

import {
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

export type ChangedFiles = {
  changed: Array<string>
  removed: Array<string>
  added: Array<string>
}

export type Assertion = {
  line: number
  module: string
  exportName: string
}

export type ModuleAnalysis = {
  source: string
  assertions: Array<Assertion>
  removedExports: Array<string>
  addedExports: Array<string>
  lostDeprecations: Array<string>
  addedAny: Array<string>
  uncheckedModules: Array<string>
}

export type CompilerError = {
  file: string
  line: number
  message: string
}

const DECLARATION_FILE = /\.d\.(c|m)?ts$/

export function listDeclarationFiles(root: string): Array<string> {
  const files: Array<string> = []

  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const absolutePath = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(absolutePath)
      } else if (DECLARATION_FILE.test(entry.name)) {
        files.push(path.relative(root, absolutePath))
      }
    }
  }
  walk(root)

  return files.sort()
}

function tokenize(text: string) {
  const scanner = ts.createScanner(
    ts.ScriptTarget.Latest,
    false,
    ts.LanguageVariant.Standard,
    text
  )
  const tokens: Array<string> = []

  for (
    let kind = scanner.scan();
    kind !== ts.SyntaxKind.EndOfFileToken;
    kind = scanner.scan()
  ) {
    if (
      kind === ts.SyntaxKind.WhitespaceTrivia ||
      kind === ts.SyntaxKind.NewLineTrivia
    ) {
      continue
    }
    const isString =
      kind === ts.SyntaxKind.StringLiteral ||
      kind === ts.SyntaxKind.NoSubstitutionTemplateLiteral
    tokens.push(
      `${kind}:${isString ? scanner.getTokenValue() : scanner.getTokenText()}`
    )
  }

  return tokens
}

/**
 * Whether two declaration files have the same tokens and comments, so they
 * only differ in formatting, such as quote style.
 */
export function isSameDeclaration(a: string, b: string) {
  if (a === b) {
    return true
  }
  const tokensA = tokenize(a)
  const tokensB = tokenize(b)

  return (
    tokensA.length === tokensB.length &&
    tokensA.every((token, index) => token === tokensB[index])
  )
}

export function findChangedFiles(
  baselineDir: string,
  candidateDir: string
): ChangedFiles {
  const baseline = listDeclarationFiles(baselineDir)
  const candidate = new Set(listDeclarationFiles(candidateDir))
  const result: ChangedFiles = { changed: [], removed: [], added: [] }

  for (const file of baseline) {
    if (!candidate.has(file)) {
      result.removed.push(file)
    } else if (
      !isSameDeclaration(
        readFileSync(path.join(baselineDir, file), 'utf8'),
        readFileSync(path.join(candidateDir, file), 'utf8')
      )
    ) {
      result.changed.push(file)
    }
    candidate.delete(file)
  }
  result.added = [...candidate].sort()

  return result
}

function getModuleSpecifiers(sourceFile: ts.SourceFile) {
  const specifiers: Array<ts.StringLiteralLike> = []

  const visit = (node: ts.Node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteralLike(node.moduleSpecifier)
    ) {
      specifiers.push(node.moduleSpecifier)
    } else if (
      ts.isExternalModuleReference(node) &&
      ts.isStringLiteralLike(node.expression)
    ) {
      specifiers.push(node.expression)
    } else if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteralLike(node.argument.literal)
    ) {
      specifiers.push(node.argument.literal)
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)

  return specifiers
}

/**
 * Writes the changed and added candidate files to `outDir`. Relative imports
 * of unchanged modules are rewritten to point to the baseline files.
 */
export function createCandidateTree({
  baselineDir,
  candidateDir,
  outDir,
  files,
  compilerOptions,
}: {
  baselineDir: string
  candidateDir: string
  outDir: string
  files: ChangedFiles
  compilerOptions: ts.CompilerOptions
}) {
  const fromCandidate = new Set([...files.changed, ...files.added])

  for (const file of fromCandidate) {
    const sourcePath = path.join(candidateDir, file)
    const targetPath = path.join(outDir, file)
    let text = readFileSync(sourcePath, 'utf8')
    const sourceFile = ts.createSourceFile(
      sourcePath,
      text,
      ts.ScriptTarget.Latest,
      true
    )

    const replacements = getModuleSpecifiers(sourceFile).flatMap(
      (literal) => {
        if (!literal.text.startsWith('.')) {
          return []
        }
        const resolved = ts.resolveModuleName(
          literal.text,
          sourcePath,
          compilerOptions,
          ts.sys
        ).resolvedModule?.resolvedFileName
        const relative = resolved && path.relative(candidateDir, resolved)
        if (
          !relative ||
          relative.startsWith('..') ||
          fromCandidate.has(relative)
        ) {
          return []
        }
        const baselineFile = path.join(baselineDir, relative)
        const specifier = toImportPath(
          path.dirname(targetPath),
          baselineFile
        )
        const keepJsExtension =
          literal.text.endsWith('.js') && baselineFile.endsWith('.d.ts')

        return [
          {
            start: literal.getStart(sourceFile) + 1,
            end: literal.getEnd() - 1,
            text: keepJsExtension ? `${specifier}.js` : specifier,
          },
        ]
      }
    )
    for (const { start, end, text: value } of replacements.reverse()) {
      text = text.slice(0, start) + value + text.slice(end)
    }

    mkdirSync(path.dirname(targetPath), { recursive: true })
    writeFileSync(targetPath, text)
  }
}

/**
 * Copies hand-written .d.ts files from `src` into an emitted tree, without
 * overwriting emitted files, like scripts/postbuild/copyTypeScriptFiles.js.
 */
export function copyHandWrittenDeclarations(
  srcDir: string,
  outDir: string
) {
  for (const file of listDeclarationFiles(srcDir)) {
    const target = path.join(outDir, file)
    mkdirSync(path.dirname(target), { recursive: true })
    try {
      writeFileSync(target, readFileSync(path.join(srcDir, file)), {
        flag: 'wx',
      })
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
        throw error
      }
    }
  }
}

function toImportPath(fromDir: string, file: string) {
  const relative = path
    .relative(fromDir, file)
    .split(path.sep)
    .join('/')
    .replace(/\.d\.cts$/, '.cjs')
    .replace(/\.d\.mts$/, '.mjs')
    .replace(/\.d\.ts$/, '')

  return relative.startsWith('.') ? relative : `./${relative}`
}

function resolveAlias(checker: ts.TypeChecker, symbol: ts.Symbol) {
  return symbol.flags & ts.SymbolFlags.Alias
    ? checker.getAliasedSymbol(symbol)
    : symbol
}

function isDeprecated(checker: ts.TypeChecker, symbol: ts.Symbol) {
  return [symbol, resolveAlias(checker, symbol)].some((s) =>
    (s.declarations ?? []).some(
      (declaration) => ts.getJSDocDeprecatedTag(declaration) !== undefined
    )
  )
}

function getTypeParameterCount(symbol: ts.Symbol) {
  return Math.max(
    0,
    ...(symbol.declarations ?? []).map((declaration) =>
      ts.isTypeAliasDeclaration(declaration) ||
      ts.isInterfaceDeclaration(declaration) ||
      ts.isClassDeclaration(declaration)
        ? (declaration.typeParameters?.length ?? 0)
        : 0
    )
  )
}

function getExportAssignment(moduleSymbol: ts.Symbol) {
  return moduleSymbol.exports?.get(ts.InternalSymbolName.ExportEquals)
}

function countAnyKeywords(text: string) {
  const scanner = ts.createScanner(
    ts.ScriptTarget.Latest,
    true,
    ts.LanguageVariant.Standard,
    text
  )
  let count = 0
  for (
    let kind = scanner.scan();
    kind !== ts.SyntaxKind.EndOfFileToken;
    kind = scanner.scan()
  ) {
    if (kind === ts.SyntaxKind.AnyKeyword) {
      count++
    }
  }

  return count
}

/**
 * Collects the deprecated exports of a module, and the deprecated members of
 * each export (such as static sub-components), as `export` or `export.member`.
 */
function collectDeprecations(
  checker: ts.TypeChecker,
  moduleSymbol: ts.Symbol,
  treeDirs: Array<string>
) {
  const result = new Set<string>()
  // Unchanged members are declared in the baseline tree, also for the
  // candidate. Members from other packages, such as React, are skipped.
  const isInTree = (symbol: ts.Symbol) =>
    (symbol.declarations ?? []).some((declaration) => {
      const fileName = path.resolve(declaration.getSourceFile().fileName)
      return treeDirs.some((dir) =>
        fileName.startsWith(path.resolve(dir) + path.sep)
      )
    })

  const exportAssignment = getExportAssignment(moduleSymbol)
  const exportSymbols = [
    ...checker.getExportsOfModule(moduleSymbol),
    ...(exportAssignment ? [exportAssignment] : []),
  ]

  for (const exportSymbol of exportSymbols) {
    const name = exportSymbol.name
    if (isDeprecated(checker, exportSymbol)) {
      result.add(name)
    }

    const target = resolveAlias(checker, exportSymbol)
    const types: Array<ts.Type> = []
    if (target.flags & ts.SymbolFlags.Value) {
      types.push(checker.getTypeOfSymbol(target))
    }
    if (target.flags & ts.SymbolFlags.Type) {
      types.push(checker.getDeclaredTypeOfSymbol(target))
    }

    for (const type of types) {
      for (const member of checker.getPropertiesOfType(type)) {
        if (
          (isInTree(member) || isInTree(resolveAlias(checker, member))) &&
          isDeprecated(checker, member)
        ) {
          result.add(`${name}.${member.name}`)
        }
      }
    }
  }

  return result
}

function getExportNames(checker: ts.TypeChecker, moduleSymbol: ts.Symbol) {
  return new Set(
    checker.getExportsOfModule(moduleSymbol).map((symbol) => symbol.name)
  )
}

/**
 * Generates a TypeScript file that asserts, for every export of every changed
 * module, that the baseline and candidate types are mutually assignable.
 * Compile it with each compiler: an error on an assertion line means that the
 * export is not equivalent.
 */
export function analyzeModules({
  baselineDir,
  candidateTree,
  files,
  assertionsDir,
  compilerOptions,
}: {
  baselineDir: string
  candidateTree: string
  files: Array<string>
  assertionsDir: string
  compilerOptions: ts.CompilerOptions
}): ModuleAnalysis {
  const roots = files.flatMap((file) => [
    path.join(baselineDir, file),
    path.join(candidateTree, file),
  ])
  const program = ts.createProgram(roots, {
    ...compilerOptions,
    noEmit: true,
  })
  const checker = program.getTypeChecker()

  const lines = [
    '// Generated by typeDefinitionsCompatibility. Do not edit.',
    'type Equals<X, Y> = [X] extends [Y] ? ([Y] extends [X] ? true : false) : false',
    'type PublicShape<T> = { [K in keyof T]: T[K] }',
  ]
  const analysis: ModuleAnalysis = {
    source: '',
    assertions: [],
    removedExports: [],
    addedExports: [],
    lostDeprecations: [],
    addedAny: [],
    uncheckedModules: [],
  }

  const assert = (module: string, exportName: string, check: string) => {
    lines.push(
      `export const check${analysis.assertions.length}: ${check} = true`
    )
    analysis.assertions.push({ line: lines.length, module, exportName })
  }

  const assertValue = (
    module: string,
    exportName: string,
    target: ts.Symbol,
    valueA: string,
    valueB: string
  ) => {
    if (target.flags & ts.SymbolFlags.Class) {
      // Classes with private members are nominal, so compare the public
      // instance shape, the static members and the constructor parameters.
      const ctorA = `typeof ${valueA}`
      const ctorB = `typeof ${valueB}`
      assert(
        module,
        exportName,
        `Equals<PublicShape<InstanceType<${ctorA}>>, PublicShape<InstanceType<${ctorB}>>>`
      )
      assert(
        module,
        `${exportName} (static members)`,
        `Equals<PublicShape<Omit<${ctorA}, 'prototype'>>, PublicShape<Omit<${ctorB}, 'prototype'>>>`
      )
      assert(
        module,
        `${exportName} (constructor)`,
        `Equals<ConstructorParameters<${ctorA}>, ConstructorParameters<${ctorB}>>`
      )
    } else if (target.flags & ts.SymbolFlags.Value) {
      assert(
        module,
        exportName,
        `Equals<typeof ${valueA}, typeof ${valueB}>`
      )
    }
  }

  files.forEach((file, index) => {
    const getModule = (dir: string) => {
      const sourceFile = program.getSourceFile(path.join(dir, file))
      return sourceFile && checker.getSymbolAtLocation(sourceFile)
    }
    const baselineModule = getModule(baselineDir)
    const candidateModule = getModule(candidateTree)
    if (!baselineModule || !candidateModule) {
      analysis.uncheckedModules.push(file)
      return
    }

    const readText = (dir: string) =>
      program.getSourceFile(path.join(dir, file))?.text ?? ''
    const baselineAny = countAnyKeywords(readText(baselineDir))
    const candidateAny = countAnyKeywords(readText(candidateTree))
    if (candidateAny > baselineAny) {
      analysis.addedAny.push(`${file}: ${baselineAny} → ${candidateAny}`)
    }

    const a = `Baseline${index}`
    const b = `Candidate${index}`
    const baselinePath = toImportPath(
      assertionsDir,
      path.join(baselineDir, file)
    )
    const candidatePath = toImportPath(
      assertionsDir,
      path.join(candidateTree, file)
    )
    const baselineNames = getExportNames(checker, baselineModule)
    const candidateNames = getExportNames(checker, candidateModule)
    const exportAssignment = getExportAssignment(baselineModule)
    const usesExportAssignment = Boolean(exportAssignment)

    if (exportAssignment) {
      lines.push(
        `import ${a} = require('${baselinePath}')`,
        `import ${b} = require('${candidatePath}')`
      )
      if (!getExportAssignment(candidateModule)) {
        analysis.removedExports.push(`${file}: export=`)
      } else {
        assertValue(
          file,
          'export=',
          resolveAlias(checker, exportAssignment),
          a,
          b
        )
      }
    } else {
      lines.push(
        `import * as ${a} from '${baselinePath}'`,
        `import * as ${b} from '${candidatePath}'`
      )
    }

    for (const name of candidateNames) {
      if (!baselineNames.has(name)) {
        analysis.addedExports.push(`${file}: ${name}`)
      }
    }

    for (const exportSymbol of checker.getExportsOfModule(
      baselineModule
    )) {
      const name = exportSymbol.name
      if (name === 'export=') {
        continue
      }
      if (!candidateNames.has(name)) {
        analysis.removedExports.push(`${file}: ${name}`)
        continue
      }
      if (usesExportAssignment) {
        continue
      }

      const target = resolveAlias(checker, exportSymbol)
      if (!(target.flags & (ts.SymbolFlags.Value | ts.SymbolFlags.Type))) {
        // A namespace that only holds types has no value or type to compare.
        analysis.uncheckedModules.push(`${file}: ${name}`)
        continue
      }
      if (target.flags & ts.SymbolFlags.Namespace) {
        // Types inside a namespace that also holds values are not compared.
        for (const member of checker.getExportsOfModule(target)) {
          const memberTarget = resolveAlias(checker, member)
          if (
            memberTarget.flags & ts.SymbolFlags.Type &&
            !(memberTarget.flags & ts.SymbolFlags.Value)
          ) {
            analysis.uncheckedModules.push(
              `${file}: ${name}.${member.name}`
            )
          }
        }
      }
      const typeArguments = getTypeParameterCount(target)
      const instantiate = (ref: string) =>
        typeArguments > 0
          ? `${ref}<${Array(typeArguments).fill('any').join(', ')}>`
          : ref

      assertValue(file, name, target, `${a}['${name}']`, `${b}['${name}']`)
      if (target.flags & ts.SymbolFlags.Class) {
        continue
      }
      if (target.flags & ts.SymbolFlags.Type) {
        assert(
          file,
          `${name} (type)`,
          `Equals<${instantiate(`${a}.${name}`)}, ${instantiate(`${b}.${name}`)}>`
        )
      }
    }

    const treeDirs = [baselineDir, candidateTree]
    const candidateDeprecations = collectDeprecations(
      checker,
      candidateModule,
      treeDirs
    )
    for (const name of collectDeprecations(
      checker,
      baselineModule,
      treeDirs
    )) {
      if (!candidateDeprecations.has(name)) {
        analysis.lostDeprecations.push(`${file}: ${name}`)
      }
    }
  })

  analysis.source = lines.join('\n') + '\n'

  return analysis
}

/**
 * Reads `--keep` and `--candidate <path>` (or `--candidate=<path>`).
 */
export function parseCliArguments(args: Array<string>): {
  keep: boolean
  valid: boolean
  candidatePath?: string
} {
  const keep = args.includes('--keep')
  const index = args.findIndex(
    (arg) => arg === '--candidate' || arg.startsWith('--candidate=')
  )

  if (index < 0) {
    return { keep, valid: true }
  }

  const candidatePath = args[index].startsWith('--candidate=')
    ? args[index].slice('--candidate='.length)
    : args[index + 1]

  if (!candidatePath || candidatePath.startsWith('--')) {
    return { keep, valid: false }
  }

  return { keep, valid: true, candidatePath }
}

/**
 * Parses `tsc --pretty false` output into errors.
 */
export function parseCompilerOutput(output: string): Array<CompilerError> {
  const errors: Array<CompilerError> = []
  const pattern = /^(.+?)\((\d+),\d+\): error (TS\d+: .*)$/

  for (const line of output.split('\n')) {
    const match = line.match(pattern)
    if (match) {
      errors.push({
        file: match[1],
        line: Number(match[2]),
        message: match[3],
      })
    } else if (/^error TS\d+/.test(line)) {
      errors.push({ file: '', line: 0, message: line })
    }
  }

  return errors
}

/**
 * Splits compiler errors into failed assertions and other errors, such as
 * errors in the emitted type definitions themselves.
 */
export function classifyErrors({
  errors,
  assertions,
  assertionsFile,
}: {
  errors: Array<CompilerError>
  assertions: Array<Assertion>
  assertionsFile: string
}) {
  const byLine = new Map(
    assertions.map((assertion) => [assertion.line, assertion])
  )
  const incompatible = new Set<string>()
  const other: Array<string> = []

  for (const error of errors) {
    const assertion =
      error.file &&
      path.basename(error.file) === path.basename(assertionsFile)
        ? byLine.get(error.line)
        : undefined
    if (assertion) {
      incompatible.add(`${assertion.module}: ${assertion.exportName}`)
    } else {
      other.push(
        error.file
          ? `${error.file}(${error.line}): ${error.message}`
          : error.message
      )
    }
  }

  return { incompatible: [...incompatible].sort(), other }
}

/**
 * Lists the files to type-check: the assertions, and the added candidate
 * files, which the assertions do not import.
 */
export function listFilesToCheck({
  assertionsFile,
  candidateTree,
  files,
}: {
  assertionsFile: string
  candidateTree: string
  files: ChangedFiles
}) {
  return [
    assertionsFile,
    ...files.added.map((file) => path.join(candidateTree, file)),
  ]
}
