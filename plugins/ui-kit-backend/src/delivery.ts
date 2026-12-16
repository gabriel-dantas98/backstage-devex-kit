import type { Config } from '@backstage/config';
import type {
  Application,
  PullRequest,
  Workload,
} from '@devex-kit/backstage-plugin-ui-kit-common';
import type { ReadJson } from './http';

function requireValid(condition: unknown): asserts condition {
  if (!condition) throw new Error('Invalid delivery resource');
}

function record(value: unknown): Record<string, unknown> {
  requireValid(value && typeof value === 'object' && !Array.isArray(value));
  return value as Record<string, unknown>;
}

function text(value: unknown) {
  requireValid(typeof value === 'string' && value.trim());
  return value;
}

function count(value: unknown) {
  requireValid(
    typeof value === 'number' && Number.isSafeInteger(value) && value >= 0,
  );
  return value;
}

function resourceName(name: string) {
  requireValid(
    name.length <= 253 &&
      name
        .split('.')
        .every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)),
  );
  return name;
}

export async function workload(
  read: ReadJson,
  config: Config,
): Promise<Workload> {
  const namespace = resourceName(config.getString('namespace'));
  requireValid(!namespace.includes('.'));
  const name = resourceName(config.getString('deployment'));
  const result = record(
    await read(`/apis/apps/v1/namespaces/${namespace}/deployments/${name}`),
  );
  const metadata = record(result.metadata);
  requireValid(metadata.name === name && metadata.namespace === namespace);
  const spec = record(result.spec);
  const containers = record(record(spec.template).spec).containers;
  requireValid(Array.isArray(containers) && containers.length);
  const status = record(result.status === undefined ? {} : result.status);
  return {
    namespace,
    name,
    // Kubernetes defaults spec.replicas to one and omits zero status counters.
    desired: count(spec.replicas === undefined ? 1 : spec.replicas),
    ready: count(status.readyReplicas === undefined ? 0 : status.readyReplicas),
    updated: count(
      status.updatedReplicas === undefined ? 0 : status.updatedReplicas,
    ),
    images: containers.map(container => text(record(container).image)),
  };
}

export async function application(
  read: ReadJson,
  config: Config,
): Promise<Application> {
  const name = resourceName(config.getString('application'));
  const result = record(await read(`/api/v1/applications/${name}`));
  requireValid(record(result.metadata).name === name);
  const status = record(result.status);
  const sync = record(status.sync);
  const health = record(status.health);
  let revision = 'Unknown';
  if (sync.revision !== undefined && sync.revision !== '')
    revision = text(sync.revision);
  else if (Array.isArray(sync.revisions) && sync.revisions.length) {
    revision = sync.revisions.map(text).join(', ');
  }
  return {
    name,
    sync: text(sync.status),
    health: text(health.status),
    revision,
  };
}

const fileLimit = 30;
const patchLimit = 24_000;
const totalLimit = 120_000;

function preview(data: unknown, changedFiles: unknown) {
  requireValid(Array.isArray(data));
  let partial =
    data.length > fileLimit ||
    (changedFiles !== undefined && count(changedFiles) > data.length);
  let remaining = totalLimit;
  const files = data.slice(0, fileLimit).map(item => {
    const file = record(item);
    const path = text(file.filename);
    if (file.patch === undefined || file.patch === null) {
      // Binary files and large diffs can lack a patch in GitHub's response.
      partial = true;
      return { path };
    }
    requireValid(typeof file.patch === 'string');
    const limit = Math.min(remaining, patchLimit);
    if (file.patch.length > limit) {
      partial = true;
      // Keep whole lines only, never an incomplete line of source code.
      const end = file.patch.lastIndexOf('\n', limit);
      if (end <= 0) return { path };
      remaining -= end;
      return { path, patch: file.patch.slice(0, end) };
    }
    remaining -= file.patch.length;
    return { path, patch: file.patch };
  });
  return { files, partial };
}

function pullState(pr: Record<string, unknown>): PullRequest['state'] {
  requireValid(pr.state === 'open' || pr.state === 'closed');
  requireValid(pr.draft === undefined || typeof pr.draft === 'boolean');
  requireValid(pr.merged === undefined || typeof pr.merged === 'boolean');
  requireValid(
    pr.merged_at === undefined ||
      pr.merged_at === null ||
      typeof pr.merged_at === 'string',
  );
  if (pr.state === 'closed') {
    return pr.merged === true || pr.merged_at ? 'merged' : 'closed';
  }
  return pr.draft === true ? 'draft' : 'open';
}

export async function pullRequest(
  read: ReadJson,
  config: Config,
): Promise<PullRequest | null> {
  const repository = config.getString('repository');
  requireValid(
    /^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}\/(?!\.{1,2}$)[a-zA-Z0-9_.-]{1,100}$/.test(
      repository,
    ),
  );
  const base = `/repos/${repository}/pulls`;
  const requested = config.getOptionalNumber('number');
  let pr: Record<string, unknown>;
  if (requested === undefined) {
    const candidates = await read(base, {
      state: 'open',
      sort: 'updated',
      direction: 'desc',
      per_page: '1',
    });
    requireValid(Array.isArray(candidates));
    if (!candidates.length) return null;
    pr = record(candidates[0]);
    requireValid(pr.state === 'open');
  } else {
    requireValid(count(requested) > 0);
    pr = record(await read(`${base}/${requested}`));
    requireValid(pr.number === requested);
  }

  const number = count(pr.number);
  requireValid(number > 0);
  const user = pr.user;
  requireValid(
    pr.body === undefined || pr.body === null || typeof pr.body === 'string',
  );
  const summary = {
    repository,
    number,
    title: text(pr.title),
    state: pullState(pr),
    author: user === null ? 'ghost' : text(record(user).login),
    source: text(record(pr.head).ref),
    target: text(record(pr.base).ref),
    description: pr.body?.trim() || undefined,
  };
  // Never follow URLs from a PR payload. One extra item detects pagination.
  const files = await read(`${base}/${number}/files`, {
    per_page: String(fileLimit + 1),
  });
  return { ...summary, ...preview(files, pr.changed_files) };
}
