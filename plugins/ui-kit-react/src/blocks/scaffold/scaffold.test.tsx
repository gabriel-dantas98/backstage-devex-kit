import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { parse } from 'yaml';
import { ServiceScaffold } from './scaffold';
import { identifierError } from './manifests';

function readDownload(filename: string) {
  const link = screen.getByRole('link', { name: 'Download YAML' });
  expect(link).toHaveAttribute('download', filename);
  const content = decodeURIComponent(
    (link.getAttribute('href') ?? '').split(',')[1],
  );
  expect(screen.getByRole('textbox', { name: filename })).toHaveValue(content);
  return parse(content);
}

describe('ServiceScaffold', () => {
  it('keeps catalog metadata and infrastructure settings in sync with the form', async () => {
    const user = userEvent.setup();
    render(<ServiceScaffold />);
    expect(readDownload('catalog-info.yaml')).toMatchObject({
      kind: 'Component',
      metadata: { name: 'payments-api', tags: ['http-api'] },
      spec: { owner: 'group:default/team-payments', lifecycle: 'experimental' },
    });
    const team = screen.getByRole('textbox', { name: 'Owning team' });
    await user.clear(team);
    await user.type(team, 'team-billing');
    await user.click(screen.getByRole('radio', { name: /Queue worker/ }));
    await user.click(screen.getByRole('radio', { name: /production/i }));
    expect(readDownload('catalog-info.yaml')).toMatchObject({
      metadata: { tags: ['queue-worker'] },
      spec: { owner: 'group:default/team-billing', lifecycle: 'production' },
    });
    await user.click(screen.getByRole('button', { name: 'Infrastructure' }));
    expect(readDownload('infrastructure-request.yaml')).toMatchObject({
      kind: 'InfrastructureRequest',
      spec: {
        component: 'component:default/payments-api',
        owner: 'group:default/team-billing',
        environment: 'production',
        terraform: {
          module: 'queue-worker',
          inputs: { deadLetterQueue: true },
        },
      },
    });
  });

  it('removes stale previews and downloads until the name is valid again', async () => {
    const user = userEvent.setup();
    render(<ServiceScaffold defaultName="api" />);
    const field = screen.getByRole('textbox', { name: 'Service name' });
    await user.type(field, ': invalid');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(/Use lowercase letters/)).toBeVisible();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: 'catalog-info.yaml' }),
    ).not.toBeInTheDocument();
    await user.clear(field);
    await user.type(field, 'null');
    expect(readDownload('catalog-info.yaml').metadata.name).toBe('null');
  });

  it('supports customized defaults and exports schedules as strings', async () => {
    const user = userEvent.setup();
    render(
      <ServiceScaffold
        defaultTemplate="scheduled-job"
        defaultEnvironment="staging"
        defaultTeam="team-data"
        defaultName="nightly-report"
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Infrastructure' }));
    expect(readDownload('infrastructure-request.yaml').spec).toMatchObject({
      component: 'component:default/nightly-report',
      owner: 'group:default/team-data',
      environment: 'staging',
      terraform: { inputs: { schedule: '0 0 * * *' } },
    });
  });

  it.each([
    '',
    '-api',
    'teAm',
    'api--name',
    'name-',
    'bad\n---',
    'a'.repeat(64),
  ])('rejects invalid identifiers (%s)', value => {
    expect(identifierError(value)).toBeDefined();
  });
});
