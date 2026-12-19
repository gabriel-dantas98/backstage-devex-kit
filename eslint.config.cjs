const { globSync } = require('node:fs');
const { dirname, join } = require('node:path');
const { fixupConfigRules } = require('@eslint/compat');
const { FlatCompat } = require('@eslint/eslintrc');
const { defineConfig, globalIgnores } = require('eslint/config');

// Translate each workspace's Backstage rules using the CLI's own plugins.
// The CLI still uses eslintrc internally, so keep a single policy source.
const pluginRoot = dirname(
  require.resolve('@backstage/cli-module-eslint/config/factory'),
);

module.exports = defineConfig(
  globalIgnores([
    'playwright.config.ts',
    'public/**',
    '**/dist/**',
    '**/dist-types/**',
  ]),
  globSync('plugins/*/package.json', { cwd: __dirname }).map(manifest => {
    const workspace = dirname(manifest);
    const baseDirectory = join(__dirname, workspace);
    const compat = new FlatCompat({
      baseDirectory,
      resolvePluginsRelativeTo: pluginRoot,
    });
    const rules = compat.config(require(join(baseDirectory, '.eslintrc.js')));
    return {
      basePath: workspace,
      files: ['**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}'],
      extends: fixupConfigRules(rules),
    };
  }),
);
