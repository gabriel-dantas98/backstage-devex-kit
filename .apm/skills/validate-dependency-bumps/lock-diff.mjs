// Compare Yarn 4 resolution records without loading packages from either tree.
import { execFileSync } from 'node:child_process';

function readLock(ref) {
  const git = (...args) =>
    execFileSync('git', args, {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    });
  const sha = git(
    'rev-parse',
    '--verify',
    '--end-of-options',
    ref + '^{commit}',
  ).trim();
  const lock = git('show', sha + ':yarn.lock');
  const npm = new Set();
  const other = new Set();
  for (const line of lock.split('\n')) {
    if (!line.startsWith('  resolution:')) continue;
    const locator = JSON.parse(line.slice('  resolution:'.length));
    if (typeof locator !== 'string')
      throw new Error('Invalid resolution in ' + sha);
    if (/^(@[^/]+\/)?[^@]+@npm:/.test(locator)) npm.add(locator);
    else if (!/^(@[^/]+\/)?[^@]+@workspace:/.test(locator)) other.add(locator);
  }
  if (!npm.size) throw new Error('No Yarn npm resolutions found in ' + sha);
  return { sha, npm, other };
}

function difference(left, right) {
  return [...left].filter(entry => !right.has(entry)).sort();
}

const args = process.argv.slice(2);
if (args.length !== 2) {
  console.error('Usage: node lock-diff.mjs BASE HEAD');
  process.exit(1);
}

const base = readLock(args[0]);
const head = readLock(args[1]);
console.log(
  JSON.stringify(
    {
      base: base.sha,
      head: head.sha,
      added: difference(head.npm, base.npm),
      removed: difference(base.npm, head.npm),
      otherAdded: difference(head.other, base.other),
      otherRemoved: difference(base.other, head.other),
    },
    null,
    2,
  ),
);
