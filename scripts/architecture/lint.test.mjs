import assert from 'node:assert/strict';
import test from 'node:test';
import { ESLint } from 'eslint';
import { checkSource } from './lint.mjs';

const file = 'plugins/platform-bots/src/index.ts';
const rule = '@backstage/no-mixed-plugin-imports';
const valid = "export { platformBotsPlugin as default } from './plugin';\n";

test('allows plugin registration and rejects direct plugin imports even with an inline disable', async () => {
  const eslint = new ESLint();
  assert.deepEqual(await checkSource(eslint, file, valid), []);
  const errors = await checkSource(
    eslint,
    file,
    `// eslint-disable-next-line ${rule}\nimport '@devex-kit/backstage-plugin-ui-kit';\n`,
  );
  assert.ok(
    errors.some(error => error.includes('noInlineConfig')),
    errors.join('\n'),
  );
  assert.ok(
    errors.some(error => error.endsWith(rule)),
    errors.join('\n'),
  );
});

test('rejects overrides, target exemptions and ignored source files', async () => {
  for (const value of [
    'off',
    'warn',
    ['error', { excludedTargetPackages: ['*'] }],
  ]) {
    const eslint = new ESLint({ overrideConfig: { rules: { [rule]: value } } });
    const errors = await checkSource(eslint, file, valid);
    assert.ok(errors.some(error => error.includes(rule)));
  }
  const ignored = new ESLint({ overrideConfig: { ignorePatterns: [file] } });
  assert.match((await checkSource(ignored, file, valid)).join(), /ignored/);
});

test('a library cannot register a plugin', async () => {
  const errors = await checkSource(
    new ESLint(),
    'plugins/ui-kit-react/src/index.ts',
    "import { createFrontendPlugin } from '@backstage/frontend-plugin-api';\n",
  );
  assert.ok(
    errors.some(error => error.includes('no-restricted-imports')),
    errors.join('\n'),
  );
});
