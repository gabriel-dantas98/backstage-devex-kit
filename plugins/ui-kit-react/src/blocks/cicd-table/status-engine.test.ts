import { createStatusEngine } from '../status-filters/status-engine';
import { pipelines, pipelineHealth } from './pipelines';
import { mockPipelineRuns } from './mock-pipelines';

describe('status engine', () => {
  it('supports other domains without pipeline fields or React', () => {
    const checks = createStatusEngine<
      { name: string; ok: boolean },
      'pass' | 'fail'
    >({
      statuses: {
        pass: { label: 'Healthy', tone: 'success' },
        fail: { label: 'Unhealthy', tone: 'danger' },
      },
      statusOf: check => (check.ok ? 'pass' : 'fail'),
      searchText: check => check.name,
    });
    const data = [
      { name: 'Api', ok: true },
      { name: 'Docs', ok: false },
    ];
    const found = checks.search(data, ' api ');
    expect(checks.summarize(found).counts).toEqual({ pass: 1, fail: 0 });
    expect(checks.filter(found, 'fail')).toEqual([]);
    expect(checks.filter(data, null)).toEqual(data);
  });
  it('counts all runs before pagination and limits totals to matching rows', () => {
    expect(pipelines.summarize(mockPipelineRuns).counts).toEqual({
      failed: 1,
      success: 3,
      running: 1,
      queued: 1,
      canceled: 1,
    });
    expect(
      pipelines.summarize(pipelines.search(mockPipelineRuns, 'infra')).total,
    ).toBe(2);
  });
  it('never reports empty, pending, or canceled runs as healthy', () => {
    expect(pipelineHealth([]).text).toBe('No pipeline runs');
    for (const status of ['queued', 'running', 'canceled'] as const) {
      expect(
        pipelineHealth(
          mockPipelineRuns.filter(
            run => run.status === status || run.status === 'success',
          ),
        ).text,
      ).toBe(`1 ${status}`);
    }
  });
});
