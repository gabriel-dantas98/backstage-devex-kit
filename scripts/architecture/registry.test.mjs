import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import test from 'node:test';
import ts from 'typescript';

const { items } = JSON.parse(readFileSync('registry.json', 'utf8'));

test('the copied Home widget resolves its imports without workspace packages', () => {
  const widget = items.find(item => item.name === 'pipelines-widget');
  assert.ok(widget.registryDependencies.includes('@devex-kit/cicd-table'));
  const files = [
    ...widget.files,
    ...items.find(item => item.name === 'cicd-table').files,
  ];
  const paths = new Set(
    files.map(({ target }) => target.replace(/\.tsx?$/, '')),
  );
  for (const { path, target } of files) {
    if (!path.endsWith('.tsx') && !path.endsWith('.ts')) continue;
    const source = readFileSync(path, 'utf8');
    for (const { fileName } of ts.preProcessFile(source).importedFiles) {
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
