// Named exports instead of `module.exports = require(...)`, because "lebab"
// turns them into ES module exports for the ESM build. It would turn
// `module.exports = require(...)` into `export default require(...)`,
// which fails to load as an ES module.
const {
  enablePortalStyleScope,
  enableBuildStyleScope,
} = require('./style-scope.config.js')

exports.enablePortalStyleScope = enablePortalStyleScope
exports.enableBuildStyleScope = enableBuildStyleScope
