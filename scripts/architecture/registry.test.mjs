import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';
import test from 'node:test';
import { API } from 'typescript/unstable/sync';

const { items } = JSON.parse(readFileSync('registry.json', 'utf8'));

test('the copied Home widget resolves its imports without workspace packages', t => {
  const widget = items.find(item => item.name === 'pipelines-widget');
  assert.ok(widget.registryDependencies.includes('@devex-kit/cicd-table'));
  const files = [
    ...widget.files,
    ...items.find(item => item.name === 'cicd-table').files,
  ];
  const paths = new Set(
    files.map(({ target }) => target.replace(/\.tsx?$/, '')),
  );
  const api = new API();
  t.after(() => api.close());
  const config = resolve('tsconfig.json');
  const snapshot = api.updateSnapshot({ openProjects: [config] });
  const { program } = snapshot.getProject(config);
  for (const { path, target } of files) {
    if (!path.endsWith('.tsx') && !path.endsWith('.ts')) continue;
    const source = program.getSourceFile(resolve(path));
    assert.ok(source, `Missing ${path} in the TypeScript project`);
    for (const { text: fileName } of source.imports) {
      assert.ok(
        !fileName.startsWith('@devex-kit/'),
        `${path} imports ${fileName}`,
      );
      if (fileName.startsWith('.')) {
        assert.ok(
          paths.has(posix.join(posix.dirname(target), fileName)),
          `${target} cannot resolve ${fileName}`,
        );
      }
    }
  }
});
