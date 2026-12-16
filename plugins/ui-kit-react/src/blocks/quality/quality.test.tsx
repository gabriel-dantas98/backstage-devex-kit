import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QualityReport, sampleQualityReport } from './quality';

describe('QualityReport', () => {
  it('counts recovered tests once and keeps merge checks independent', () => {
    render(<QualityReport />);
    expect(screen.getByText('186 of 186 tests passed')).toBeVisible();
    expect(screen.getByText('184 first try')).toBeVisible();
    expect(screen.getByText('2 passed on retry')).toBeVisible();
    expect(screen.getByText('2 of 3 passed')).toBeVisible();
    expect(screen.getByText('running')).toBeVisible();
  });
  it('filters suites and opens the original stack traces', async () => {
    const user = userEvent.setup();
    render(<QualityReport />);
    const filter = screen.getByRole('button', { name: /Failures & retries/ });
    await user.click(filter);
    expect(screen.queryByText('Feature flags')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Checkout retries/ }));
    expect(screen.queryByText(/waitForBackoff/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Gateway responses/ }));
    expect(screen.getByText(/tests\/gateway.test.ts:84:5/)).toBeVisible();
    await user.click(filter);
    expect(screen.getByText('Feature flags')).toBeVisible();
  });
  it('reports failures, zero coverage and missing results without false passes', () => {
    const report = {
      ...sampleQualityReport,
      checks: [],
      lineCoverage: 0,
      suites: [
        {
          name: 'Unit',
          firstPass: 0,
          duration: '3s',
          exceptions: [
            {
              test: 'declines',
              trace: '<img src=x>',
              outcome: 'failed' as const,
            },
          ],
        },
      ],
    };
    const { rerender } = render(<QualityReport report={report} />);
    expect(screen.getByText('0 of 1 tests passed')).toBeVisible();
    expect(screen.getByText('0%')).toBeVisible();
    expect(screen.getByText('<img src=x>')).toBeVisible();
    expect(screen.getByText('failed')).toBeVisible();
    rerender(<QualityReport report={{ ...report, suites: [] }} />);
    expect(screen.getByText('No tests reported')).toBeVisible();
    expect(screen.getByText('pending')).toBeVisible();
    expect(screen.queryByText(/Failures & retries/)).not.toBeInTheDocument();
  });
});
