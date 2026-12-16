import { useState } from 'react';
import { sampleQualityReport } from './sample';
import './quality.css';

export { sampleQualityReport };

export interface QualitySuite {
  name: string;
  duration: string;
  /** Tests that passed on their first attempt. */
  firstPass: number;
  /** One entry per remaining test, with the original failure and final result. */
  exceptions?: readonly {
    test: string;
    trace: string;
    outcome: 'passed' | 'failed';
  }[];
}

type Status = 'passed' | 'failed' | 'running' | 'pending';

export interface QualityReportData {
  repository: string;
  pullRequest: number;
  duration: string;
  /** Percentage of lines covered, between 0 and 100. */
  lineCoverage?: number;
  suites: readonly QualitySuite[];
  /** Additional readiness checks. Unit test status comes from the suites. */
  checks?: readonly { name: string; status: Status; detail?: string }[];
}

export interface QualityReportProps {
  report?: QualityReportData;
}

const symbols = {
  passed: 'm4 12 5 5 11-11',
  failed: 'M6 6l12 12M18 6 6 18',
  running: 'M12 7v5l3 2M21 12a9 9 0 1 1-9-9',
  pending: 'M5 12h14',
  retry: 'M4 10a8 8 0 1 1 1 7m-1-7V4m0 6h6',
};

function Mark({ state }: { state: Status | 'retry' }) {
  return (
    <span className="dx-qa-mark" data-qa={state} aria-hidden="true">
      <svg width="14" height="14" fill="none" viewBox="0 0 24 24">
        <path
          d={symbols[state]}
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function results({ firstPass, exceptions = [] }: QualitySuite) {
  const failed = exceptions.filter(t => t.outcome === 'failed').length;
  const total = firstPass + exceptions.length;
  return {
    total,
    passed: total - failed,
    retried: exceptions.length - failed,
    failed,
  };
}

function suiteSummary({ total, failed, retried }: ReturnType<typeof results>) {
  if (failed) return { state: 'failed', label: `${failed} failed` } as const;
  if (retried) return { state: 'retry', label: `${retried} retried` } as const;
  if (total) return { state: 'passed', label: 'Passed' } as const;
  return { state: 'pending', label: 'No tests' } as const;
}

function SuiteRow({
  suite,
  expanded,
}: {
  suite: QualitySuite;
  expanded: boolean;
}) {
  const [open, setOpen] = useState(expanded);
  const counts = results(suite);
  const { total, passed } = counts;
  const { state, label } = suiteSummary(counts);
  const summary = (
    <>
      <Mark state={state} />
      <span>{suite.name}</span>
      <span className="dx-qa-outcome" data-qa={state}>
        {label}
      </span>
      <span className="dx-qa-total">
        {passed}/{total}
      </span>
      <span className="dx-qa-time">{suite.duration}</span>
    </>
  );
  return (
    <li>
      {suite.exceptions?.length ? (
        <>
          <button
            className="dx-qa-row"
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {summary}
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16">
              <path
                d="m5 3 5 5-5 5"
                stroke="currentColor"
                strokeWidth="1.5"
                fill="none"
              />
            </svg>
          </button>
          {open &&
            suite.exceptions.map(item => (
              <div className="dx-qa-error" key={item.test}>
                <div>
                  <strong>{item.test}</strong>
                  <span data-qa={item.outcome}>
                    {item.outcome === 'passed' ? 'Passed on retry' : 'Failed'}
                  </span>
                </div>
                <pre>
                  <code>{item.trace}</code>
                </pre>
              </div>
            ))}
        </>
      ) : (
        <div className="dx-qa-row">{summary}</div>
      )}
    </li>
  );
}

export function QualityReport({
  report = sampleQualityReport,
}: QualityReportProps) {
  const [onlyIssues, setOnlyIssues] = useState(false);
  const { suites, lineCoverage } = report;
  const { total, passed, retried, failed } = suites.reduce(
    (sum, suite) => {
      const result = results(suite);
      return {
        total: sum.total + result.total,
        passed: sum.passed + result.passed,
        retried: sum.retried + result.retried,
        failed: sum.failed + result.failed,
      };
    },
    { total: 0, passed: 0, retried: 0, failed: 0 },
  );
  const issues = suites.filter(suite => suite.exceptions?.length);
  const completed: Status = failed ? 'failed' : 'passed';
  const checks = [
    {
      name: 'Unit tests',
      status: total ? completed : ('pending' as const),
      detail: total ? report.duration : 'No results',
    },
    ...(report.checks ?? []),
  ];
  return (
    <section className="dx-qa" aria-label="Quality report">
      <header>
        <div>
          <span>
            {report.repository} · PR #{report.pullRequest}
          </span>
          <h3>
            {total ? `${passed} of ${total} tests passed` : 'No tests reported'}
          </h3>
          <div className="dx-qa-outcomes">
            <span data-qa="passed">{passed - retried} first try</span>
            <span data-qa="retry">{retried} passed on retry</span>
            <span data-qa="failed">{failed} failed</span>
            <span>{report.duration}</span>
          </div>
        </div>
        {lineCoverage !== undefined && (
          <div className="dx-qa-coverage">
            <svg
              aria-hidden="true"
              width="48"
              height="48"
              viewBox="0 0 44 44"
              fill="none"
              strokeWidth="4"
            >
              <circle cx="22" cy="22" r="19" stroke="var(--bui-border-1)" />
              <circle
                cx="22"
                cy="22"
                r="19"
                pathLength="100"
                transform="rotate(-90 22 22)"
                stroke="currentColor"
                strokeLinecap="round"
                strokeDasharray={`${lineCoverage} 100`}
              />
            </svg>
            <div>
              <strong>{lineCoverage}%</strong>Line coverage
            </div>
          </div>
        )}
      </header>
      <div className="dx-qa-content">
        <div>
          <div className="dx-qa-toolbar">
            <h4>Test suites</h4>
            {!!issues.length && (
              <button
                type="button"
                aria-pressed={onlyIssues}
                onClick={() => setOnlyIssues(!onlyIssues)}
              >
                Failures &amp; retries ({issues.length})
              </button>
            )}
          </div>
          <ul>
            {(onlyIssues && issues.length ? issues : suites).map(suite => (
              <SuiteRow
                key={suite.name}
                suite={suite}
                expanded={suite === issues[0]}
              />
            ))}
          </ul>
        </div>
        <div className="dx-qa-checks">
          <div className="dx-qa-toolbar">
            <h4>Merge checks</h4>
            <span>
              {checks.filter(c => c.status === 'passed').length} of{' '}
              {checks.length} passed
            </span>
          </div>
          <ul>
            {checks.map(check => (
              <li key={check.name}>
                <Mark state={check.status} />
                <div>
                  <strong>{check.name}</strong>
                  <div>
                    <span data-qa={check.status}>{check.status}</span>
                    {check.detail && <span> · {check.detail}</span>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
