import assert from 'node:assert/strict';
import test from 'node:test';
import { validatePackages } from './packages.mjs';

function fixtures() {
  const packages = [
    ['kit', 'frontend-plugin'],
    ['kit-react', 'web-library'],
    ['kit-common', 'common-library'],
    ['kit-node', 'node-library'],
    ['kit-backend', 'backend-plugin'],
    ['kit-backend-module-provider', 'backend-plugin-module'],
    ['kit-module-home', 'frontend-plugin-module'],
  ].map(([directory, role]) => ({
    name: `@devex-kit/backstage-plugin-${directory}`,
    directory,
    backstage: { pluginId: 'kit', role },
  }));
  for (const pkg of packages)
    pkg.backstage.pluginPackages = packages.map(p => p.name);
  return packages;
}

test('accepts frontend and backend libraries, modules and dev-only composition', () => {
  const packages = fixtures();
  const [plugin, react, common, node, backend, provider] = packages;
  plugin.dependencies = { [react.name]: 'workspace:^' };
  react.dependencies = { [common.name]: 'workspace:^' };
  provider.dependencies = { [node.name]: 'workspace:^' };
  node.devDependencies = { [backend.name]: 'workspace:^' };
  assert.deepEqual(validatePackages(packages), []);
});

test('rejects relabeling a plugin as a web library and missing siblings', () => {
  const packages = fixtures();
  packages[0].backstage.role = 'web-library';
  packages[1].backstage.pluginPackages = [];
  const errors = validatePackages(packages);
  assert.match(errors[0], /role/);
  assert.match(errors[1], /pluginPackages/);
});

test('rejects implementation, cross-runtime and undeclared workspace dependencies', () => {
  const packages = fixtures();
  const [plugin, react, common, node, backend] = packages;
  plugin.dependencies = { [node.name]: '*' };
  react.peerDependencies = { [plugin.name]: '*' };
  backend.optionalDependencies = { [react.name]: '*' };
  common.dependencies = { [node.name]: '*', [plugin.name + '-missing']: '*' };
  const errors = validatePackages(packages);
  assert.equal(errors.length, 5);
  for (const error of errors) assert.match(error, /cannot depend/);
});
