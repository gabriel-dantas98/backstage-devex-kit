// ui-kit is a frontend-plugin because it also ships pages, and this plugin's
// only job is to compose those exports. The mixed-plugin rule flags that.
module.exports = require('@backstage/cli/config/eslint-factory')(__dirname, {
  rules: {
    '@backstage/no-mixed-plugin-imports': 'off',
  },
});
