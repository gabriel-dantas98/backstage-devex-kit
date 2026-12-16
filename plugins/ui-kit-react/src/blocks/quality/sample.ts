import type { QualityReportData } from './quality';

/** Fictional test run for the checkout retry pull request. */
export const sampleQualityReport: QualityReportData = {
  repository: 'platform/payments-api',
  pullRequest: 1842,
  duration: '38.2s',
  lineCoverage: 92.4,
  suites: [
    {
      name: 'Checkout retries',
      firstPass: 81,
      duration: '16.4s',
      exceptions: [
        {
          test: 'waits for backoff before the next attempt',
          outcome: 'passed',
          trace: `Expected delay ≥ 250ms, received 249ms
    at waitForBackoff (src/checkout/retry.ts:23:9)
    at tests/backoff.test.ts:47:12`,
        },
      ],
    },
    {
      name: 'Gateway responses',
      firstPass: 50,
      duration: '12.1s',
      exceptions: [
        {
          test: 'retries a transient 503 response',
          outcome: 'passed',
          trace: `Timeout waiting for the mock gateway after 1000ms
    at getResponse (tests/helpers/gateway.ts:31:8)
    at tests/gateway.test.ts:84:5`,
        },
      ],
    },
    { name: 'Payment validation', firstPass: 31, duration: '6.5s' },
    { name: 'Feature flags', firstPass: 22, duration: '3.2s' },
  ],
  checks: [
    { name: 'Build container', status: 'passed', detail: '1m 42s' },
    { name: 'Preview environment', status: 'running', detail: 'Deploying' },
  ],
};
