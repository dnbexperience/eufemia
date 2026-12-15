/**
 * In-iframe (browser-mode) theme selection helpers.
 *
 * `repo-utils` is CJS and cannot be served to the browser by Vite, so
 * this module reimplements the logic client-side. Inside CI we only
 * return `onMain` themes when on a release branch; outside CI we
 * always return them.
 */

type ThemeName = string
type MainOnlyCallback = () => void
type BranchScopedThemeGroups = {
  always?: ThemeName[]
  onMain?: ThemeName[]
}

const env: Record<string, string | undefined> | undefined =
  // @ts-expect-error -- the package tsconfig targets CommonJS
  import.meta.env

export const isCI = String(env?.CI) === 'true' || String(env?.CI) === '1'

const VERSION_BRANCH_PATTERN = /^v\d+/

const branchName: string | null = (() => {
  const ref = env?.GITHUB_REF_NAME ?? null
  if (ref) {
    return ref
  }

  const fullRef = env?.GITHUB_REF ?? ''
  const prefix = 'refs/heads/'
  if (fullRef.startsWith(prefix)) {
    return fullRef.slice(prefix.length)
  }

  return null
})()

const isMainOrVersionBranch = () => {
  if (!isCI) {
    return true
  }
  if (!branchName) {
    return false
  }
  return branchName === 'main' || VERSION_BRANCH_PATTERN.test(branchName)
}

export function onMain(callback: MainOnlyCallback): void
export function onMain(themeName: ThemeName): ThemeName
export function onMain(
  arg: ThemeName | MainOnlyCallback
): ThemeName | void {
  if (typeof arg === 'function') {
    if (isMainOrVersionBranch()) {
      arg()
    }
    return
  }
  return arg
}

export const runOnMain = onMain

export function selectThemes({
  always = [],
  onMain = [],
}: BranchScopedThemeGroups): ThemeName[] {
  if (isMainOrVersionBranch()) {
    return [...always, ...onMain]
  }
  return always
}
