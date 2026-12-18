const isCICheck = () => {
  const ci = String(process.env.CI)
  return ci === 'true' || ci === '1'
}

// Vitest options that require a value. Written without "=", such as
// `-t "my test"`, their value is the next argument, not a file filter.
const flagsWithValue = new Set([
  '-t',
  '--testNamePattern',
  '-c',
  '--config',
  '-r',
  '--root',
  '--project',
  '--dir',
  '--reporter',
  '--outputFile',
  '--exclude',
  '--environment',
  '--pool',
  '--maxWorkers',
  '--testTimeout',
  '--hookTimeout',
  '--bail',
  '--retry',
  '--shard',
  '--mode',
])

const splitVitestArgs = (args) => {
  const filters = []
  const vitestArgs = []

  for (let index = 0; index < args.length; index++) {
    const arg = args[index]
    if (arg.startsWith('-')) {
      // Normalize bare --update/-u to --update=true so the flag
      // does not consume the next positional file argument.
      if (arg === '--update' || arg === '-u') {
        vitestArgs.push('--update=true')
      } else {
        vitestArgs.push(arg)
        if (flagsWithValue.has(arg) && index + 1 < args.length) {
          vitestArgs.push(args[++index])
        }
      }
    } else {
      filters.push(arg)
    }
  }

  return { filters, vitestArgs }
}

// Some Vitest options take an optional value, such as `--silent [value]`,
// `--changed [since]` and `--inspect [[host:]port]`. Vitest then reads a
// test file that follows them as their value: `--silent <file>` stops with
// "Unexpected value", and `--changed <file>` runs without the file filter.
// Put the test files first, so these options never come before a file.
const buildVitestCliArgs = (testFiles, vitestArgs) => {
  return [...testFiles, ...vitestArgs]
}

const matchFiltersToFiles = (filters, candidateFiles) => {
  return new Map(
    filters.map((filter) => {
      const lower = filter.toLowerCase()
      return [
        filter,
        candidateFiles.filter((f) => f.toLowerCase().includes(lower)),
      ]
    })
  )
}

const prepareVitestRun = (args, matchingFilesByFilter) => {
  const { filters, vitestArgs } = splitVitestArgs(args)
  const missingFilters = []
  const testFiles = new Set()

  for (const filter of filters) {
    const matchingFiles = matchingFilesByFilter.get(filter) || []

    if (matchingFiles.length === 0) {
      missingFilters.push(filter)
      continue
    }

    for (const file of matchingFiles) {
      testFiles.add(file)
    }
  }

  return {
    filters,
    vitestArgs,
    testFiles: Array.from(testFiles),
    missingFilters,
  }
}

exports.isCI = isCICheck()
exports.buildVitestCliArgs = buildVitestCliArgs
exports.isCICheck = isCICheck
exports.matchFiltersToFiles = matchFiltersToFiles
exports.prepareVitestRun = prepareVitestRun
exports.splitVitestArgs = splitVitestArgs
