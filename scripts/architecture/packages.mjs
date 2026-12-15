import { globSync, readFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

const prefix = '@devex-kit/backstage-plugin-';
const web = ['web-library', 'common-library'];
const node = ['node-library', 'common-library'];

// ADR011 suffixes and the DevEx Kit runtime dependency policy.
// Dev apps and test fixtures may compose plugins via devDependencies.
const roles = new Map([
  ['frontend-plugin', [/^$/, web]],
  ['frontend-plugin-module', [/^-module-.+$/, web]],
  ['backend-plugin', [/^-backend$/, node]],
  ['backend-plugin-module', [/^-backend-module-.+$/, node]],
  ['web-library', [/^-react$/, web]],
  ['node-library', [/^-node$/, node]],
  ['common-library', [/^-common$/, ['common-library']]],
]);

export function validatePackages(packages) {
  const errors = [];
  const byName = new Map(packages.map(pkg => [pkg.name, pkg]));
  for (const pkg of packages) {
    const { directory, name, backstage } = pkg;
    const { role, pluginId, pluginPackages } = backstage ?? {};
    const report = message =>
      errors.push(`plugins/${directory}/package.json: ${message}`);
    const [suffix, allowed] = roles.get(role) ?? [];
    if (name !== prefix + directory)
      report(`expected name ${prefix + directory}`);
    if (
      !pluginId ||
      !directory.startsWith(pluginId) ||
      !suffix?.test(directory.slice(pluginId.length))
    ) {
      report(`check pluginId "${pluginId}" and role "${role}" against ADR011`);
    }
    const family = packages
      .filter(p => p.backstage?.pluginId === pluginId)
      .map(p => p.name)
      .sort();
    if (
      !Array.isArray(pluginPackages) ||
      !isDeepStrictEqual([...pluginPackages].sort(), family)
    ) {
      report(`expected pluginPackages ${JSON.stringify(family)}`);
    }
    for (const dep of Object.keys({
      ...pkg.dependencies,
      ...pkg.peerDependencies,
      ...pkg.optionalDependencies,
    })) {
      if (!dep.startsWith(prefix)) continue;
      const target = byName.get(dep);
      if (
        !target ||
        dep === name ||
        !allowed?.includes(target.backstage?.role)
      ) {
        report(
          `${role} cannot depend on ${dep} (${
            target?.backstage?.role ?? 'unknown workspace'
          }). Use ${allowed?.join(' or ') ?? 'a library'}.`,
        );
      }
    }
  }
  return errors;
}

if (import.meta.main) {
  const packages = globSync('plugins/*/package.json').map(file => ({
    ...JSON.parse(readFileSync(file, 'utf8')),
    directory: basename(dirname(file)),
  }));
  if (!packages.length) throw new Error('No plugin packages found');
  const errors = validatePackages(packages);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(
      `Validated roles, package families and runtime dependencies for ${packages.length} workspaces.`,
    );
  }
}
