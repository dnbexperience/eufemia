const stableFontBasePath = 'https://assets.eufemia.dnb.no/fonts/'
const { getVersion } = require('../../../shared/build-info/BuildInfo.cjs')

function getFontBasePath(version) {
  const releaseVersion = version || getVersion()

  // eslint-disable-next-line security/detect-unsafe-regex -- the optional group does not repeat
  if (/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(releaseVersion)) {
    return `https://assets.eufemia.dnb.no/v${releaseVersion}/fonts/`
  }

  return stableFontBasePath
}

/**
 * The immutable version path is published after the package, so a release
 * build emits the stable alias as a `src` fallback next to it.
 */
function getFontBasePaths(version) {
  const basePath = getFontBasePath(version)

  return {
    basePath,
    fallbackBasePath:
      basePath === stableFontBasePath ? undefined : stableFontBasePath,
  }
}

exports.getFontBasePath = getFontBasePath
exports.getFontBasePaths = getFontBasePaths
