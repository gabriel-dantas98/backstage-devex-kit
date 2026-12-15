#!/usr/bin/env node
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const read = path => readFileSync(path, 'utf8');
const root = JSON.parse(read('package.json'));
const plugin = JSON.parse(read('plugins/ui-kit/package.json'));
const versions = { ...plugin.dependencies, ...plugin.devDependencies };
const dependencies = { typescript: root.devDependencies.typescript };
for (const name of [
  '@backstage/frontend-defaults',
  '@backstage/frontend-plugin-api',
  '@backstage/plugin-home',
  '@backstage/plugin-home-react',
  '@backstage/ui',
  '@types/react',
  '@types/react-dom',
  'react',
  'react-dom',
  'react-router-dom',
]) {
  assert(versions[name], `Missing consumer dependency ${name}`);
  dependencies[name] = versions[name];
}

// Serve only the two built items on an OS-assigned loopback port.
const items = new Map(
  ['cicd-table', 'pipelines-widget'].map(name => {
    const path = `/r/${name}.json`;
    const item = read(`public${path}`);
    for (const { target } of JSON.parse(item).files) {
      assert.match(target, /^~\/src\/components\/devex-kit\/[\w-]+\/[\w.-]+$/);
    }
    return [path, item];
  }),
);
const server = createServer((req, res) => {
  if (!items.has(req.url)) return res.writeHead(404).end();
  res
    .writeHead(200, { 'Content-Type': 'application/json' })
    .end(items.get(req.url));
});

// No shared node_modules. Missing runtime imports must fail here.
const cwd = mkdtempSync(join(tmpdir(), 'devex-consumer-'));
const write = (path, value) =>
  writeFileSync(
    join(cwd, path),
    typeof value === 'string' ? value : JSON.stringify(value),
  );
const run = promisify(execFile);
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const config = JSON.parse(
    read('docs/registry.md').split('```json')[1].split('```')[0],
  );
  config.registries['@devex-kit'] = `http://127.0.0.1:${
    server.address().port
  }/r/{name}.json`;
  write('components.json', config);
  write('package.json', {
    name: 'devex-consumer',
    private: true,
    packageManager: root.packageManager,
    resolutions: root.resolutions,
    dependencies,
  });
  write('tsconfig.json', {
    compilerOptions: {
      strict: true,
      skipLibCheck: true,
      noEmit: true,
      jsx: 'react-jsx',
      target: 'ES2022',
      module: 'ESNext',
      moduleResolution: 'bundler',
      paths: { '@/*': ['./src/*'] },
    },
    include: ['src'],
  });
  // Keep Yarn's metadata refresh for public pull requests. Only the temporary
  // lockfile is pruned to the consumer's dependencies.
  copyFileSync('yarn.lock', join(cwd, 'yarn.lock'));
  write(
    '.yarnrc.yml',
    'nodeLinker: node-modules\nenableScripts: false\nnpmRegistryServer: "https://registry.npmjs.org/"\n',
  );
  mkdirSync(join(cwd, 'src'));
  const env = { ...process.env, YARN_ENABLE_IMMUTABLE_INSTALLS: 'false' };
  await run('yarn', ['install', '--mode=skip-build'], { cwd, env });
  await run('yarn', [
    'shadcn',
    'add',
    '@devex-kit/pipelines-widget',
    '--yes',
    '--cwd',
    cwd,
  ]);
  assert.doesNotMatch(read(join(cwd, 'package.json')), /@devex-kit\//);
  for (const item of items.values()) {
    for (const { target } of JSON.parse(item).files) {
      const content = read(join(cwd, target.slice(2)));
      assert(content.trim(), `Empty registry file ${target}`);
      assert.doesNotMatch(content, /@devex-kit\//);
      console.log(`Installed ${target}`);
    }
  }
  write(
    'src/index.tsx',
    `
    import { createApp } from '@backstage/frontend-defaults';
    import { createFrontendPlugin } from '@backstage/frontend-plugin-api';
    import home from '@backstage/plugin-home/alpha';
    import { pipelinesWidget, PipelinesSummary } from './components/devex-kit/pipelines-widget/pipelines-widget';
    import { CicdTable } from './components/devex-kit/cicd-table/cicd-table';

    const plugin = createFrontendPlugin({ pluginId: 'consumer', extensions: [pipelinesWidget] });
    export const app = createApp({ features: [home, plugin] });
    export const preview = <><CicdTable runs={[]} /><PipelinesSummary runs={[]} /></>;
  `,
  );
  await run('yarn', ['tsc', '--noEmit'], { cwd });
  console.log(
    'Backstage consumer typecheck passed without DevEx Kit packages.',
  );
} catch (error) {
  if (error.stdout) console.error(error.stdout);
  throw error;
} finally {
  server.close();
  rmSync(cwd, { recursive: true, force: true });
}
