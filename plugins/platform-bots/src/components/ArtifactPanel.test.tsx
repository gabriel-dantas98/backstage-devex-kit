import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ChatArtifact } from '@devex-kit/backstage-plugin-platform-bots-common';
import { ArtifactPanel } from './ArtifactPanel';

const report: ChatArtifact = {
  id: 'art-1',
  title: 'promote-1842.md',
  kind: 'markdown',
  body: '# Promote 1842\n\nServiço: payments-api',
};

describe('ArtifactPanel', () => {
  it('previews markdown and closes', async () => {
    const onClose = jest.fn();
    render(<ArtifactPanel artifact={report} onClose={onClose} />);
    expect(
      screen.getByRole('heading', { name: 'Promote 1842' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/payments-api/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('previews code', () => {
    render(
      <ArtifactPanel
        artifact={{
          id: 'art-2',
          title: 'plan.yaml',
          kind: 'code',
          language: 'yaml',
          body: 'kind: Agent',
        }}
        onClose={() => undefined}
      />,
    );
    expect(screen.getByText('kind: Agent')).toBeInTheDocument();
    expect(screen.getByText('yaml')).toBeInTheDocument();
  });
});
