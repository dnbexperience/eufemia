// Named exports instead of `module.exports = require(...)`, because "lebab"
// turns them into ES module exports for the ESM build.
const {
  getFontBasePath,
  getFontBasePaths,
} = require('./font-url-rewrite.config.js')

exports.getFontBasePath = getFontBasePath
exports.getFontBasePaths = getFontBasePaths
