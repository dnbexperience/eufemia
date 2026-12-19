// Named exports instead of `module.exports = require(...)`, because "lebab"
// turns them into ES module exports for the ESM build.
const {
  enablePortalStyleScope,
  enableBuildStyleScope,
} = require('./style-scope.config.js')

exports.enablePortalStyleScope = enablePortalStyleScope
exports.enableBuildStyleScope = enableBuildStyleScope
