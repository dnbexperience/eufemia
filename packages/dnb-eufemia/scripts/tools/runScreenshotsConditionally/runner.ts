import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import path from 'node:path'
import { log } from '../../lib'
import {
  ASSETS_PATH_PREFIX,
  CI_ALWAYS_RUN_BRANCHES,
  MAX_SCREENSHOT_SHARDS,
  NON_VISUAL_SOURCE_FILES,
  NON_VISUAL_SOURCE_PATH_PREFIXES,
  PACKAGE_PREFIX,
  PORTAL_DOCS_REPO_PREFIX,
  RUN_ALL_COMMIT_FLAG,
  RUN_ALL_ENV_VAR,
  SCREENSHOT_FILES_PER_SHARD,
} from './config'
import { createContext } from './context'
import {
  findScssFilesReferencingAssets,
  loadScssDependencyMap,
  readScssFilesWithContent,
} from './dependencyMaps'
import { loadTsDependencyMap } from './tsDependencyGraph'
import {
  findCompositionImpactedTests,
  findPortalDocsImpactedTests,
  collectScreenshotTests,
} from './discovery'
import {
  getChangedFiles,
  getLatestCommitMessage,
  type ChangedFilesMode,
  shouldRunAll,
} from './git'
import {
  analyzeSelection,
  getGlobalImpactCauses,
  toPackageRelativePath,
} from './selection'
import type { RunnerContext } from './types'

type CliOptions = {
  shouldExplain: boolean
  isDryRun: boolean
  isPlan: boolean
  changedFilesMode: ChangedFilesMode
  themeArgs: string[]
}

const VISUAL_LOG_LABEL =
  '\x1b[1m\x1b[38;2;253;187;49mVisual Regression Tests\x1b[0m'

function logWithLabel(message: string): string {
  return `${VISUAL_LOG_LABEL} ${message}`
}

// Style files that load a changed asset with url() count as changed, so their screenshot tests run
function addScssFilesReferencingChangedAssets(
  context: RunnerContext,
  changedFiles: string[]
): string[] {
  const assetPaths = changedFiles
    .map((repoPath) => toPackageRelativePath(repoPath))
    .filter((packagePath) => packagePath?.startsWith(ASSETS_PATH_PREFIX))

  if (assetPaths.length === 0) {
    return changedFiles
  }

  const referencingFiles = findScssFilesReferencingAssets(
    readScssFilesWithContent(context),
    assetPaths
  )

  referencingFiles.forEach((scssFile) => {
    log.info(logWithLabel(`Changed assets are loaded by ${scssFile}.`))
  })

  return Array.from(
    new Set([
      ...changedFiles,
      ...referencingFiles.map(
        (scssFile) => `${PACKAGE_PREFIX}${scssFile}`
      ),
    ])
  )
}

function getCiBranchName(): string | null {
  const refName = process.env.GITHUB_REF_NAME
  if (refName) {
    return refName
  }

  const ref = process.env.GITHUB_REF
  if (!ref) {
    return null
  }

  const prefix = 'refs/heads/'
  if (ref.startsWith(prefix)) {
    return ref.slice(prefix.length)
  }

  return null
}

function shouldRunAllByBranch(): boolean {
  const branchName = getCiBranchName()
  return branchName ? CI_ALWAYS_RUN_BRANCHES.includes(branchName) : false
}

export function shouldRunAllByEnvironment(
  env: NodeJS.ProcessEnv = process.env
): boolean {
  return env[RUN_ALL_ENV_VAR] === 'true'
}

// Lets the CI workflow skip the portal build when no screenshot test can be affected
export function writeSkipPlan(
  outputFile: string | undefined = process.env.GITHUB_OUTPUT
) {
  if (outputFile) {
    appendFileSync(outputFile, 'skip=true\n')
  }
}

export function getShardCount(testCount: number): number {
  return Math.min(
    MAX_SCREENSHOT_SHARDS,
    Math.max(1, Math.ceil(testCount / SCREENSHOT_FILES_PER_SHARD))
  )
}

// Lets the CI workflow split the run into parallel shards. No tests means all of them.
export function writeRunPlan(
  testCount: number,
  tests: string[] = [],
  outputFile: string | undefined = process.env.GITHUB_OUTPUT
) {
  if (!outputFile) {
    return
  }

  const shardTotal = getShardCount(testCount)
  const shards = Array.from({ length: shardTotal }, (_, i) => i + 1)

  appendFileSync(
    outputFile,
    [
      `tests=${tests.join(',')}`,
      `shard-total=${shardTotal}`,
      `shards=${JSON.stringify(shards)}`,
      '',
    ].join('\n')
  )
}

export function resolveCliOptions(argv: string[]): CliOptions {
  let changedFilesMode: ChangedFilesMode = 'auto'
  const shouldExplain = argv.includes('--explain')
  const isPlan = argv.includes('--plan')
  const isDryRun = argv.includes('--dry-run') || shouldExplain || isPlan
  const themeArgs = argv.filter((argument) => /^theme=/i.test(argument))

  for (let i = 0; i < argv.length; i += 1) {
    const argument = argv[i]

    if (argument === '--uncommitted') {
      changedFilesMode = 'uncommitted'
      continue
    }

    if (argument === '--branch') {
      changedFilesMode = 'branch'
      continue
    }

    if (argument.startsWith('--changes=')) {
      const mode = argument.replace('--changes=', '')
      if (mode === 'auto' || mode === 'branch' || mode === 'uncommitted') {
        changedFilesMode = mode
      }
      continue
    }

    if (argument === '--changes') {
      const mode = argv[i + 1]
      if (mode === 'auto' || mode === 'branch' || mode === 'uncommitted') {
        changedFilesMode = mode
        i += 1
      }
    }
  }

  return {
    shouldExplain,
    isDryRun,
    isPlan,
    changedFilesMode,
    themeArgs,
  }
}

/**
 * Split a shell command string into tokens, respecting single and
 * double quotes so that e.g. `NODE_OPTIONS='--expose-gc --max=8192'`
 * stays as one token instead of being broken on the inner space.
 */
function tokenizeShellCommand(command: string): string[] {
  const tokens: string[] = []
  let current = ''
  let quote: string | null = null

  for (const ch of command) {
    if (quote) {
      if (ch === quote) {
        quote = null
      } else {
        current += ch
      }
    } else if (ch === "'" || ch === '"') {
      quote = ch
    } else if (ch === ' ') {
      if (current) {
        tokens.push(current)
        current = ''
      }
    } else {
      current += ch
    }
  }

  if (current) {
    tokens.push(current)
  }

  return tokens
}

function getBaseCommandTokens(
  packageJson: { scripts: Record<string, string> } | null,
  packageRoot: string
): string[] {
  const baseCommand = packageJson?.scripts?.['test:screenshots:ci']

  if (!baseCommand) {
    throw new Error(
      `Missing script "test:screenshots:ci" in ${path.join(
        packageRoot,
        'package.json'
      )}`
    )
  }

  return tokenizeShellCommand(baseCommand)
}

function runCommand(packageRoot: string, commandTokens: string[]) {
  // Separate leading KEY=value env-var assignments from the actual
  // command, because execFileSync does not use a shell and cannot
  // interpret inline env prefixes like `NODE_OPTIONS='...' vitest`.
  const envOverrides: Record<string, string> = {}
  let i = 0
  for (; i < commandTokens.length; i++) {
    const match = commandTokens[i].match(/^([A-Z_][A-Z0-9_]*)=(.*)$/)
    if (!match) {
      break
    }
    envOverrides[match[1]] = match[2]
  }
  const [command, ...args] = commandTokens.slice(i)

  log.info(
    logWithLabel(`Running command: ${[command, ...args].join(' ')}`)
  )

  execFileSync(command, args, {
    stdio: 'inherit',
    cwd: packageRoot,
    env: { ...process.env, ...envOverrides },
  })
}

function printExplainOutput(
  changedFilesMode: ChangedFilesMode,
  changedFiles: string[],
  selectedTests: string[],
  testCauses: Record<string, string[]>
) {
  log.info(logWithLabel(`Change scope: ${changedFilesMode}`))
  log.info(logWithLabel('Changed files:'))
  changedFiles.forEach((filePath) => {
    log.info(`- ${filePath}`)
  })

  log.info(logWithLabel('Impacted tests and causes:'))
  selectedTests.forEach((testPath) => {
    const causes = testCauses[testPath] || ['Unknown']
    log.info(`- ${testPath}`)
    causes.forEach((cause) => {
      log.info(`  - ${cause}`)
    })
  })

  if (selectedTests.length === 0) {
    log.info('- none')
  }
}

function printGlobalImpactCauses(
  causes: Array<{ filePath: string; reason: string }>
) {
  if (causes.length === 0) {
    return
  }

  log.info(logWithLabel('Global impact triggers:'))
  causes.forEach((cause) => {
    log.info(`- ${cause.filePath}`)
    log.info(`  - ${cause.reason}`)
  })
}

export async function runScreenshotsTests() {
  const context = createContext()
  const cliOptions = resolveCliOptions(process.argv.slice(2))
  const { changedFilesMode, shouldExplain, isDryRun, isPlan, themeArgs } =
    cliOptions

  const commitMessage = await getLatestCommitMessage(context)
  const runAllFromCommit = shouldRunAll(commitMessage)
  const runAllFromBranch = shouldRunAllByBranch()
  const runAllFromEnvironment = shouldRunAllByEnvironment()
  const runAll =
    runAllFromCommit || runAllFromBranch || runAllFromEnvironment
  const commandTokens = [
    ...getBaseCommandTokens(context.packageJson, context.packageRoot),
    ...themeArgs,
  ]

  if (runAll) {
    const reason = runAllFromCommit
      ? `because ${RUN_ALL_COMMIT_FLAG} was found in the commit message`
      : runAllFromBranch
        ? `because branch "${getCiBranchName()}" always runs all screenshot tests`
        : `because CI could not list all changed files (${RUN_ALL_ENV_VAR})`

    log.info(logWithLabel(`Running all screenshot tests ${reason}.`))
    if (isPlan) {
      writeRunPlan(collectScreenshotTests(context).length)
    }
    if (!isDryRun) {
      runCommand(context.packageRoot, commandTokens)
    }
    return
  }

  const changedFiles = addScssFilesReferencingChangedAssets(
    context,
    await getChangedFiles(context, changedFilesMode)
  )

  if (changedFiles.length === 0) {
    log.info(
      logWithLabel('No changed files resolved. Skipping screenshot tests.')
    )

    if (shouldExplain) {
      printExplainOutput(changedFilesMode, [], [], {})
    }

    if (isPlan) {
      writeSkipPlan()
    }

    return
  }

  const packageRelativeEntries = changedFiles
    .map((repoPath) => {
      return {
        repoPath,
        packagePath: toPackageRelativePath(repoPath),
      }
    })
    .filter((entry) => entry.packagePath !== null)
    .map((entry) => {
      return {
        repoPath: entry.repoPath,
        packagePath: entry.packagePath as string,
      }
    })

  const sourceChanges = packageRelativeEntries
    .map((entry) => entry.packagePath)
    .filter((packagePath) => {
      if (!packagePath.startsWith('src/')) {
        return false
      }

      if (NON_VISUAL_SOURCE_FILES.has(packagePath)) {
        return false
      }

      return !NON_VISUAL_SOURCE_PATH_PREFIXES.some((prefix) => {
        return packagePath.startsWith(prefix)
      })
    })
  const hasPortalDocsChanges = changedFiles.some((filePath) => {
    return filePath.startsWith(PORTAL_DOCS_REPO_PREFIX)
  })

  const globalImpactCauses = getGlobalImpactCauses(changedFiles)
  const hasGlobalImpact = globalImpactCauses.length > 0

  if (hasGlobalImpact) {
    log.info(
      logWithLabel(
        `Global visual impact detected (${
          globalImpactCauses.length
        } trigger${
          globalImpactCauses.length === 1 ? '' : 's'
        }). Running all screenshot tests.`
      )
    )

    printGlobalImpactCauses(globalImpactCauses)

    if (shouldExplain) {
      printExplainOutput(changedFilesMode, changedFiles, [], {})
    }

    if (isPlan) {
      writeRunPlan(collectScreenshotTests(context).length)
    }

    if (isDryRun) {
      return
    }

    runCommand(context.packageRoot, commandTokens)
    return
  }

  if (sourceChanges.length === 0 && !hasPortalDocsChanges) {
    log.info(
      logWithLabel(
        'No visual source changes detected. Skipping screenshot tests.'
      )
    )

    if (shouldExplain) {
      printExplainOutput(changedFilesMode, changedFiles, [], {})
    }

    if (isPlan) {
      writeSkipPlan()
    }

    return
  }

  const allScreenshotTests = collectScreenshotTests(context)
  const portalDocsImpactedTests = hasPortalDocsChanges
    ? findPortalDocsImpactedTests(
        context,
        changedFiles,
        allScreenshotTests
      )
    : []

  if (sourceChanges.length === 0 && portalDocsImpactedTests.length === 0) {
    log.info(
      logWithLabel(
        'No visual source changes detected. Skipping screenshot tests.'
      )
    )

    if (shouldExplain) {
      printExplainOutput(changedFilesMode, changedFiles, [], {})
    }

    if (isPlan) {
      writeSkipPlan()
    }

    return
  }

  const hasScssSourceChanges = sourceChanges.some((filePath) => {
    return filePath.endsWith('.scss')
  })

  // Style changes also need the code graph to find the components that render the styled one
  const dependencyMap =
    sourceChanges.length > 0
      ? loadTsDependencyMap(context)
      : new Map<string, string[]>()
  const scssDependencyMap = hasScssSourceChanges
    ? loadScssDependencyMap(context)
    : new Map<string, string[]>()
  const compositionImpactedTests = findCompositionImpactedTests(
    context,
    sourceChanges,
    allScreenshotTests
  )

  const analysis = analyzeSelection({
    changedRepoFiles: changedFiles,
    allScreenshotTests,
    dependencyMap,
    scssDependencyMap,
    compositionImpactedTests,
    portalDocsImpactedTests,
  })

  const { selection, details } = analysis

  log.info(logWithLabel(selection.reason))

  if (shouldExplain) {
    printExplainOutput(
      changedFilesMode,
      details.changedFiles,
      selection.tests,
      details.testCauses
    )
  }

  if (isPlan) {
    if (selection.mode === 'skip') {
      writeSkipPlan()
    } else if (selection.mode === 'all') {
      writeRunPlan(allScreenshotTests.length)
    } else {
      writeRunPlan(selection.tests.length, selection.tests)
    }
  }

  if (isDryRun || selection.mode === 'skip') {
    return
  }

  if (selection.mode === 'all') {
    runCommand(context.packageRoot, commandTokens)
    return
  }

  runCommand(context.packageRoot, [...commandTokens, ...selection.tests])
}

export async function runScreenshotsCli() {
  try {
    await runScreenshotsTests()
  } catch (error) {
    const details =
      error instanceof Error ? error.stack || error.message : String(error)
    log.fail(logWithLabel(`Screenshot tests failed\n${details}`))
    process.exit(1)
  }
}
