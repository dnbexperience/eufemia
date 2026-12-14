/**
 * Checks that the type definitions emitted by the native TypeScript 7 compiler
 * (tsgo) are compatible with the ones we publish today (emitted by TypeScript 6).
 *
 * Usage: yarn workspace @dnb/eufemia test:types:compatibility [--candidate <absolute path to bin/tsc>] [--keep]
 */

import { spawn } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import ts from 'typescript'
import {
  analyzeModules,
  classifyErrors,
  copyHandWrittenDeclarations,
  createCandidateTree,
  findChangedFiles,
  listDeclarationFiles,
  listFilesToCheck,
  parseCompilerOutput,
} from './compatibility'

const packageRoot = path.resolve(__dirname, '..', '..', '..')
const workDir = path.join(packageRoot, '.type-compatibility')
const requireFromPackage = createRequire(
  path.join(packageRoot, 'package.json')
)

function readCompiler(
  packageJsonPath: string,
  bin = path.join(path.dirname(packageJsonPath), 'bin', 'tsc')
) {
  const { version } = JSON.parse(readFileSync(packageJsonPath, 'utf8'))

  return { bin, version: String(version) }
}

function run(bin: string, args: Array<string>) {
  return new Promise<{ code: number; output: string }>((resolve) => {
    const child = spawn(process.execPath, [bin, ...args], {
      cwd: packageRoot,
    })
    let output = ''
    child.stdout.on('data', (chunk) => (output += chunk))
    child.stderr.on('data', (chunk) => (output += chunk))
    child.on('close', (code) => resolve({ code: code ?? 1, output }))
  })
}

function emit(bin: string, declarationDir: string) {
  return run(bin, [
    '-p',
    'tsconfig.definitions.json',
    '--declarationDir',
    declarationDir,
    '--rootDir',
    'src',
    '--pretty',
    'false',
  ])
}

function printSection(title: string, items: Array<string>) {
  if (items.length === 0) {
    return
  }
  console.log(`\n${title} (${items.length}):`)
  for (const item of items) {
    console.log(`  - ${item}`)
  }
}

async function main() {
  const args = process.argv.slice(2)
  const usage =
    'Usage: yarn workspace @dnb/eufemia test:types:compatibility [--candidate <absolute path to bin/tsc>] [--keep]'
  const keep = args.includes('--keep')
  const candidateIndex = args.findIndex(
    (arg) => arg === '--candidate' || arg.startsWith('--candidate=')
  )
  const candidateArg = args[candidateIndex] ?? ''
  const candidatePath = candidateArg.startsWith('--candidate=')
    ? candidateArg.slice('--candidate='.length)
    : args[candidateIndex + 1]

  if (
    candidateIndex >= 0 &&
    (!candidatePath || candidatePath.startsWith('--'))
  ) {
    console.error(usage)
    process.exitCode = 1
    return // stop here
  }

  // `yarn workspace` runs in the package folder, so a relative path would
  // resolve from there. Symlinks such as node_modules/.bin/tsc are followed.
  const candidateBin =
    candidatePath && existsSync(candidatePath)
      ? realpathSync(candidatePath)
      : undefined
  if (candidatePath && !candidateBin) {
    console.error(`No compiler found at ${candidatePath}.\n${usage}`)
    process.exitCode = 1
    return // stop here
  }

  const baseline = readCompiler(
    requireFromPackage.resolve('typescript/package.json')
  )
  // --candidate takes the bin/tsc of another TypeScript 7 package, such as a beta
  const candidate = candidateBin
    ? readCompiler(
        path.resolve(candidateBin, '..', '..', 'package.json'),
        candidateBin
      )
    : readCompiler(
        requireFromPackage.resolve('typescript-native/package.json')
      )

  console.log(
    `Comparing type definitions: TypeScript ${baseline.version} (baseline) and ${candidate.version} (candidate)`
  )

  rmSync(workDir, { recursive: true, force: true })
  mkdirSync(workDir, { recursive: true })

  const baselineDir = path.join(workDir, 'baseline')
  const emittedDir = path.join(workDir, 'emitted-candidate')
  const candidateTree = path.join(workDir, 'candidate')

  const emits = await Promise.all([
    emit(baseline.bin, baselineDir),
    emit(candidate.bin, emittedDir),
  ])
  for (const result of emits) {
    if (result.code !== 0) {
      console.error(result.output)
      throw new Error('Emitting type definitions failed.')
    }
  }

  const srcDir = path.join(packageRoot, 'src')
  copyHandWrittenDeclarations(srcDir, baselineDir)
  copyHandWrittenDeclarations(srcDir, emittedDir)

  const definitionsCheckConfig = path.join(
    packageRoot,
    'tsconfig.definitions-check.json'
  )
  const { options } = ts.parseJsonConfigFileContent(
    ts.readConfigFile(definitionsCheckConfig, ts.sys.readFile).config,
    ts.sys,
    packageRoot
  )

  const files = findChangedFiles(baselineDir, emittedDir)
  createCandidateTree({
    baselineDir,
    candidateDir: emittedDir,
    outDir: candidateTree,
    files,
    compilerOptions: options,
  })
  const analysis = analyzeModules({
    baselineDir,
    candidateTree,
    files: files.changed,
    assertionsDir: workDir,
    compilerOptions: options,
  })

  const assertionsFile = path.join(workDir, 'assertions.ts')
  writeFileSync(assertionsFile, analysis.source)
  writeFileSync(
    path.join(workDir, 'tsconfig.json'),
    JSON.stringify({
      extends: '../tsconfig.definitions-check.json',
      include: [],
      files: listFilesToCheck({ assertionsFile, candidateTree, files }),
    })
  )

  // Consumers may use either compiler, so the assertions must hold in both.
  const compilers = [
    { label: `TypeScript ${baseline.version}`, bin: baseline.bin },
    { label: `tsgo ${candidate.version}`, bin: candidate.bin },
  ]
  const results = await Promise.all(
    compilers.map(({ bin }) =>
      run(bin, [
        '-p',
        path.join(workDir, 'tsconfig.json'),
        '--pretty',
        'false',
      ])
    )
  )

  const incompatible = new Set<string>()
  const errors = new Map<string, Array<string>>()
  results.forEach((result, index) => {
    const parsed = parseCompilerOutput(result.output)
    if (result.code !== 0 && parsed.length === 0) {
      console.error(result.output)
      throw new Error(
        `${compilers[index].label} failed without type errors.`
      )
    }
    const classified = classifyErrors({
      errors: parsed,
      assertions: analysis.assertions,
      assertionsFile,
    })
    classified.incompatible.forEach((item) => incompatible.add(item))
    for (const item of classified.other) {
      errors.set(item, [
        ...(errors.get(item) ?? []),
        compilers[index].label,
      ])
    }
  })
  const formatErrors = (inCandidate: boolean) =>
    [...errors]
      .filter(
        ([item]) =>
          item.includes(`${path.sep}candidate${path.sep}`) === inCandidate
      )
      .map(([item, labels]) => `${item} (${labels.join(', ')})`)

  const total = listDeclarationFiles(baselineDir).length
  console.log(
    `Compared ${files.changed.length} changed of ${total} files (${analysis.assertions.length} export checks).`
  )

  const problems = {
    'Removed modules': files.removed,
    'Removed exports': analysis.removedExports,
    'Exports whose types are not equivalent': [...incompatible].sort(),
    'Lost @deprecated tags': analysis.lostDeprecations,
    'Files with more `any` types': analysis.addedAny,
    'Changed files and exports that could not be compared':
      analysis.uncheckedModules,
    'Errors in the candidate type definitions': formatErrors(true),
    'Errors in the compatibility check': formatErrors(false),
  }
  for (const [title, items] of Object.entries(problems)) {
    printSection(title, items)
  }
  printSection('Added modules (not breaking)', files.added)
  printSection('Added exports (not breaking)', analysis.addedExports)

  if (!keep) {
    rmSync(workDir, { recursive: true, force: true })
  }

  const count = Object.values(problems).reduce(
    (sum, items) => sum + items.length,
    0
  )
  if (count > 0) {
    console.log(
      `\nFound ${count} changes that could break consumers. Run with --keep to inspect ${path.relative(packageRoot, workDir)}/.`
    )
    process.exitCode = 1
  } else {
    console.log('\nNo changes that could break consumers were found.')
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
