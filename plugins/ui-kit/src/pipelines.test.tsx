import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfigReader } from '@backstage/config';
import { createApp } from '@backstage/frontend-defaults';
import {
  ApiBlueprint,
  createFrontendModule,
} from '@backstage/frontend-plugin-api';
import {
  pipelinesApiRef,
  type PipelinesApi,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import uiKitPlugin from '.';

const config = new ConfigReader({
  app: { title: 'Test', extensions: [{ 'sign-in-page:app': false }] },
  backend: { baseUrl: 'http://localhost:7007' },
});

const hostModule = (api: PipelinesApi) =>
  createFrontendModule({
    pluginId: 'ui-kit',
    extensions: [
      ApiBlueprint.make({
        name: 'pipelines',
        params: defineParams =>
          defineParams({ api: pipelinesApiRef, deps: {}, factory: () => api }),
      }),
    ],
  });

const open = (...modules: ReturnType<typeof hostModule>[]) => {
  window.history.replaceState({}, '', '/ui-kit/pipelines');
  const app = createApp({
    features: [uiKitPlugin, ...modules],
    advanced: { configLoader: async () => ({ config }) },
  });
  render(app.createRoot());
};

describe('pipelines page', () => {
  it('labels the built-in sample runs', async () => {
    open();
    expect(await screen.findByText('api / build-and-test')).toBeInTheDocument();
    expect(screen.getByText('Demo data')).toBeInTheDocument();
  });

  it('shows runs from the host API, without demo data', async () => {
    const listRuns = jest.fn(async () => ({
      runs: [
        {
          id: '42',
          pipeline: 'checkout / release',
          branch: 'main',
          commit: 'abc1234',
          actor: 'eva',
          status: 'success' as const,
          durationSec: 60,
          startedAt: '2026-12-20T10:00:00Z',
        },
      ],
    }));
    open(hostModule({ listRuns }));
    expect(await screen.findByText('checkout / release')).toBeInTheDocument();
    expect(screen.queryByText('Demo data')).not.toBeInTheDocument();
    expect(screen.queryByText('api / build-and-test')).not.toBeInTheDocument();
  });

  it('reports a failure instead of falling back to samples, then retries', async () => {
    const listRuns = jest
      .fn()
      .mockRejectedValueOnce(new Error('token expired'))
      .mockResolvedValue({ runs: [] });
    open(hostModule({ listRuns }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load pipeline runs.',
    );
    expect(screen.queryByText(/token expired/)).not.toBeInTheDocument();
    expect(screen.queryByText('api / build-and-test')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(
      await screen.findByText('No pipeline runs found'),
    ).toBeInTheDocument();
  });
});
