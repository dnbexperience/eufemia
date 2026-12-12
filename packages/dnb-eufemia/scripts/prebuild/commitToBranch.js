/**
 * Git helpers for the prebuild and Figma scripts
 *
 */

const ora = require('ora')
const path = require('path')
const { simpleGit } = require('simple-git') // More info: https://github.com/steveukx/git-js#readme

try {
  process.loadEnvFile()
} catch {
  // .env is optional — CI provides env vars directly
}

const log = ora()

const getCurrentBranchName = async (repo = null) => {
  if (!repo) {
    repo = await getRepo()
  }
  return (await repo.branch()).current
}

const getRepo = async () => {
  const pathToRepo = path.resolve(__dirname, '../../../../')
  return simpleGit(pathToRepo)
}

const getRequiredBranchName = async ({
  repo = null,
  requiredBranch = null,
}) => {
  // in case we set the branch as an environment variable (see TravisCI config)
  const branchName =
    typeof process.env.BRANCH === 'string'
      ? process.env.BRANCH
      : await getCurrentBranchName(repo)

  if (!Array.isArray(requiredBranch)) {
    requiredBranch = [requiredBranch]
  }
  if (
    requiredBranch &&
    !requiredBranch.some((name) =>
      (name instanceof RegExp ? name : new RegExp(name)).test(branchName)
    )
  ) {
    log.fail(
      `The current branch (${branchName}) was not the required one: ${requiredBranch.join(
        ' or '
      )}`
    )
    return false
  }

  return branchName
}

exports.getRepo = getRepo
exports.getRequiredBranchName = getRequiredBranchName
exports.getCurrentBranchName = getCurrentBranchName
