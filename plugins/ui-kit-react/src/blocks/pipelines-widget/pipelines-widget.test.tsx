import { render, screen } from '@testing-library/react';
import { PipelinesSummary } from './pipelines-widget';
import { mockPipelineRuns } from '../cicd-table/mock-pipelines';

describe('PipelinesSummary', () => {
  it('shows failed count and limited rows', () => {
    render(<PipelinesSummary runs={mockPipelineRuns} limit={2} />);
    expect(screen.getByText('1 failed')).toBeInTheDocument();
    expect(screen.getByText(mockPipelineRuns[0].pipeline)).toBeInTheDocument();
    expect(
      screen.queryByText(mockPipelineRuns[2].pipeline),
    ).not.toBeInTheDocument();
  });
  it('all green when every run succeeded', () => {
    render(
      <PipelinesSummary
        runs={mockPipelineRuns.filter(r => r.status === 'success')}
      />,
    );
    expect(screen.getByText('All green')).toBeInTheDocument();
  });
});
