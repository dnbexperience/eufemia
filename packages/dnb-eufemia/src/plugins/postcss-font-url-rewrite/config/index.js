// Named exports instead of `module.exports = require(...)`, because "lebab"
// turns them into ES module exports for the ESM build. It would turn
// `module.exports = require(...)` into `export default require(...)`,
// which fails to load as an ES module.
const {
  getFontBasePath,
  getFontBasePaths,
} = require('./font-url-rewrite.config.js')

exports.getFontBasePath = getFontBasePath
exports.getFontBasePaths = getFontBasePaths
