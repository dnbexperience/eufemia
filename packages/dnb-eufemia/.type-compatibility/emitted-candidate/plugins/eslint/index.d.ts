export = eslintPlugin;
/**
 * Inline the type, because the recommended config refers back to the plugin
 * it belongs to, which TypeScript cannot describe on its own here.
 *
 * @type {import('eslint').ESLint.Plugin & {
 *   reviewRules: Record<string, import('../review-rules.js').ReviewRuleMetadata>
 *   configs: { recommended: import('eslint').Linter.Config }
 *   recommended: import('eslint').Linter.Config
 * }}
 */
declare const eslintPlugin: import('eslint').ESLint.Plugin & {
    reviewRules: Record<string, import('../review-rules.js').ReviewRuleMetadata>;
    configs: {
        recommended: import('eslint').Linter.Config;
    };
    recommended: import('eslint').Linter.Config;
};
