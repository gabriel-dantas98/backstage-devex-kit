import {
  normalizeEntityRef,
  type FeedItem,
  type PipelineRun,
} from '@devex-kit/backstage-plugin-ui-kit-react';

const action = { label: 'Review pipelines', href: '/ui-kit/pipelines' };

/** One item per pipeline whose latest finished run failed. */
export function pipelineItems(
  runs: readonly PipelineRun[],
  branches: readonly string[],
): FeedItem[] {
  const groups = new Map<string, PipelineRun[]>();
  for (const run of runs) {
    // Canceled runs prove neither a failure nor a recovery.
    if (run.status !== 'failed' && run.status !== 'success') continue;
    const service = run.entityRef ? normalizeEntityRef(run.entityRef) : '';
    const key = JSON.stringify([service, run.pipeline, run.branch]);
    const group = groups.get(key);
    if (group) group.push(run);
    else groups.set(key, [run]);
  }

  const items: FeedItem[] = [];
  let broken = 0;
  let latest = '';
  for (const [key, group] of groups) {
    group.sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
    const recovered = group.findIndex(run => run.status === 'success');
    const failures = recovered < 0 ? group.length : recovered;
    if (!failures) continue;
    const { pipeline, branch, entityRef, startedAt } = group[0];
    const needsAction = branches.includes(branch);
    if (needsAction) {
      broken += 1;
      if (!latest || Date.parse(startedAt) > Date.parse(latest))
        latest = startedAt;
    }
    if (!entityRef) continue;
    items.push({
      id: key,
      title: `${pipeline} failed ${
        failures === 1 ? 'once' : `${failures} times`
      } on ${branch}`,
      audience: { type: 'entity', entityRef },
      needsAction,
      tone: 'danger',
      occurredAt: startedAt,
      action,
    });
  }
  if (broken) {
    items.push({
      id: 'total',
      title: `${broken} ${
        broken === 1 ? 'pipeline is' : 'pipelines are'
      } failing on ${branches.join(' or ')}`,
      audience: { type: 'everyone' },
      tone: 'warning',
      occurredAt: latest,
      action,
    });
  }
  return items;
}
