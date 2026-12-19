import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const temp = mkdtempSync(join(tmpdir(), 'devex-backstage-'));
const app = join(temp, 'devex-consumer');
console.log('Temporary Backstage consumer', app);
const run = (cwd, command, ...args) =>
  execFileSync(command, args, { cwd, stdio: 'inherit' });
execFileSync(
  'npm',
  [
    'exec',
    '--yes',
    '--package=@backstage/create-app@0.9.4',
    '--',
    'backstage-create-app',
    '--skip-install',
    '--path',
    'devex-consumer',
  ],
  {
    cwd: temp,
    input: 'devex-consumer\n',
    stdio: ['pipe', 'inherit', 'inherit'],
  },
);
const packages = [
  'ui-kit',
  'ui-kit-react',
  'ui-kit-common',
  'ui-kit-backend',
  'platform-bots',
  'platform-bots-common',
  'platform-bots-backend',
  'theme-customizer',
];
const full = name => `@devex-kit/backstage-plugin-${name}`;
const archive = join(app, 'devex-packages');
mkdirSync(archive);
for (const name of packages)
  run(
    root,
    'yarn',
    'workspace',
    full(name),
    'pack',
    '--out',
    join(archive, `${name}.tgz`),
  );

function configure(file, update) {
  const path = join(app, file);
  writeFileSync(path, update(readFileSync(path, 'utf8')));
}
for (const file of [
  'package.json',
  'packages/app/package.json',
  'packages/backend/package.json',
]) {
  configure(file, text => {
    const pkg = JSON.parse(text);
    if (file === 'package.json') {
      // The generator's CLI range can resolve incompatible command definitions.
      pkg.devDependencies['@backstage/cli'] = '0.37.0';
      pkg.resolutions[
        '@backstage/cli-defaults/@backstage/cli-module-package-manager-yarn'
      ] = '0.1.5';
    }
    for (const name of packages) {
      if (file === 'package.json')
        pkg.resolutions[full(name)] = `file:./devex-packages/${name}.tgz`;
      else if (
        !/-(common|react)$/.test(name) &&
        file.includes('backend') === name.endsWith('-backend')
      )
        pkg.dependencies[full(name)] = JSON.parse(
          readFileSync(join(root, 'plugins', name, 'package.json'), 'utf8'),
        ).version;
    }
    return JSON.stringify(pkg, null, 2) + '\n';
  });
}
copyFileSync(
  join(import.meta.dirname, 'App.tsx.txt'),
  join(app, 'packages/app/src/App.tsx'),
);
configure('packages/backend/src/index.ts', text =>
  text.replace(
    'backend.start();',
    `backend.add(import('@devex-kit/backstage-plugin-ui-kit-backend'));
backend.add(import('@devex-kit/backstage-plugin-platform-bots-backend'));
backend.start();`,
  ),
);
configure('app-config.yaml', text =>
  text
    .replace('          path: /\n', '          path: /catalog\n')
    .replace('          # path: /\n', '          path: /\n'),
);
writeFileSync(
  join(app, 'app-config.local.yaml'),
  `app:
  baseUrl: http://localhost:3016
backend:
  baseUrl: http://localhost:7016
  listen:
    port: 7016
    host: localhost
  cors:
    origin: http://localhost:3016
`,
);
run(app, 'yarn', 'install', '--no-immutable');
run(app, 'yarn', 'install', '--immutable');
run(app, 'yarn', 'tsc', '--noEmit', '--incremental', 'false');
console.log('Start this app with yarn start in', app);
