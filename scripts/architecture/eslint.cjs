const createConfig = require('@backstage/cli-module-eslint/config/factory');
const { join } = require('node:path');

module.exports = dir => {
  const { backstage } = require(join(dir, 'package.json'));
  const library = backstage.role.endsWith('-library');
  return createConfig(dir, {
    rules: { '@backstage/no-mixed-plugin-imports': 'error' },
    overrides: [{ files: ['src/**/*'], noInlineConfig: true }],
    restrictedSrcImports: library
      ? [
          {
            name: '@backstage/frontend-plugin-api',
            importNames: ['createFrontendPlugin', 'createFrontendModule'],
            message: 'Register frontend features in the plugin or module.',
          },
          {
            name: '@backstage/backend-plugin-api',
            importNames: ['createBackendPlugin', 'createBackendModule'],
            message: 'Register backend features in the plugin or module.',
          },
        ]
      : [],
  });
};
