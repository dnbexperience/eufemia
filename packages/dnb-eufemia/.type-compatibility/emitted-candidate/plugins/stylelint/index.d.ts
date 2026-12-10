export = pluginPack;
/**
 * Inline the type, because a named typedef is not emitted into the
 * declaration file and would leave it referencing an undeclared name.
 *
 * @type {import('stylelint').Plugin[] & {
 *   reviewRules: Record<string, import('../review-rules.js').ReviewRuleMetadata>
 *   recommended: import('stylelint').Config
 * }}
 */
declare const pluginPack: import('stylelint').Plugin[] & {
    reviewRules: Record<string, import('../review-rules.js').ReviewRuleMetadata>;
    recommended: import('stylelint').Config;
};
