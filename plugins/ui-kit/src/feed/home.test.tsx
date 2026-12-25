import { useEffect } from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfigReader } from '@backstage/config';
import { createApp } from '@backstage/frontend-defaults';
import {
  ApiBlueprint,
  createFrontendModule,
  createFrontendPlugin,
  type IdentityApi,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import { SignInPageBlueprint } from '@backstage/plugin-app-react';
import {
  catalogApiRef,
  MockStarredEntitiesApi,
  starredEntitiesApiRef,
} from '@backstage/plugin-catalog-react';
import {
  FeedSourceBlueprint,
  type FeedItem,
  type FeedSource,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import uiKitPlugin, { devexPages } from '..';
import { SOURCE_TIMEOUT_MS } from './useFeed';

const component = (name: string) => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name, namespace: 'default' },
  spec: { type: 'service' },
});
const refOf = (name: string) => `component:default/${name}`;
const item = (id: string, over: Partial<FeedItem> = {}): FeedItem => ({
  id,
  title: id,
  audience: { type: 'everyone' },
  action: { label: 'Open', href: '/catalog' },
  ...over,
});

const signInAs = (identity: IdentityApi) =>
  function SignIn({
    onSignInSuccess,
  }: {
    onSignInSuccess: (identity: IdentityApi) => void;
  }) {
    useEffect(() => onSignInSuccess(identity), [onSignInSuccess]);
    return null;
  };

interface Options {
  sources?: FeedSource[];
  teams?: string[];
  starred?: string[];
  queryEntities?: jest.Mock;
  extensions?: unknown[];
}

async function open({
  sources = [],
  teams = ['group:default/team-payments'],
  starred = [],
  queryEntities = jest.fn(async () => ({
    items: [component('payments-api')],
    totalItems: 1,
  })),
  extensions = [],
}: Options = {}) {
  window.history.replaceState({}, '', '/');
  const stars = new MockStarredEntitiesApi();
  for (const name of starred) await stars.toggleStarred(refOf(name));
  const catalog = {
    queryEntities,
    getEntitiesByRefs: async ({ entityRefs }: { entityRefs: string[] }) => ({
      items: entityRefs.map(ref => component(ref.split('/')[1])),
    }),
  };
  const identity = {
    getBackstageIdentity: async () => ({
      type: 'user' as const,
      userEntityRef: 'user:default/eva',
      ownershipEntityRefs: teams,
    }),
    getProfileInfo: async () => ({}),
    getCredentials: async () => ({}),
    signOut: async () => {},
  };
  const app = createApp({
    features: [
      uiKitPlugin,
      createFrontendPlugin({
        pluginId: 'home',
        extensions: [PageBlueprint.make({ params: devexPages.home })],
      }),
      createFrontendPlugin({
        pluginId: 'catalog',
        extensions: [
          ApiBlueprint.make({
            name: 'catalog',
            params: define =>
              define({
                api: catalogApiRef,
                deps: {},
                factory: () => catalog as unknown as typeof catalogApiRef.T,
              }),
          }),
          ApiBlueprint.make({
            name: 'starred-entities',
            params: define =>
              define({
                api: starredEntitiesApiRef,
                deps: {},
                factory: () => stars,
              }),
          }),
        ],
      }),
      createFrontendModule({
        pluginId: 'app',
        extensions: [
          SignInPageBlueprint.make({
            params: { loader: async () => signInAs(identity) },
          }),
        ],
      }),
      // A host plugin adds its sources without touching ui-kit.
      createFrontendPlugin({
        pluginId: 'host',
        extensions: sources.map((source, index) =>
          FeedSourceBlueprint.make({ name: `s${index}`, params: { source } }),
        ),
      }),
    ],
    advanced: {
      configLoader: async () => ({
        config: new ConfigReader({
          app: {
            title: 'Test',
            extensions: [
              { 'home-page-widget:ui-kit/devex-kit-pipelines': false },
              { 'feed-source:ui-kit/pipelines': false },
              ...extensions,
            ] as never,
          },
          backend: { baseUrl: 'http://localhost:7007' },
        }),
      }),
    },
  });
  render(app.createRoot());
  await screen.findByRole('heading', { name: 'Developer home' });
}

const region = (name: string) => screen.findByRole('region', { name });
const source = (id: string, load: FeedSource['load']): FeedSource => ({
  id,
  title: id,
  load,
});
const failure = item('Checkout is failing', {
  audience: { type: 'entity', entityRef: 'payments-api' },
  needsAction: true,
});

it('shows an item from a source another plugin registered', async () => {
  await open({
    sources: [source('Deploys', async () => ({ items: [failure] }))],
  });
  const needsYou = within(await region('Needs you'));
  expect(needsYou.getByText('Checkout is failing')).toBeInTheDocument();
  expect(needsYou.getByText('Your team owns payments-api')).toBeInTheDocument();
  const services = within(await region('Your services'));
  expect(
    services.getByRole('link', { name: /payments-api.*Needs you/ }),
  ).toBeInTheDocument();
});

it('reads announcements from the extension config', async () => {
  await open({
    extensions: [
      {
        'feed-source:ui-kit/announcements': {
          config: {
            items: [
              {
                title: 'Node 22 leaves support',
                href: 'https://example.com',
                publishedAt: '2026-01-01T00:00:00Z',
              },
            ],
          },
        },
      },
    ],
  });
  const news = within(await region('Across engineering'));
  expect(
    news.getByRole('link', { name: 'Read more: Node 22 leaves support' }),
  ).toHaveAttribute('href', 'https://example.com/');
});

it('keeps other sources when one fails, and retries only that one', async () => {
  const good = jest.fn(async () => ({ items: [item('All good')] }));
  const bad = jest
    .fn()
    .mockRejectedValueOnce(new Error('secret detail'))
    .mockResolvedValue({ items: [item('Back again')] });
  await open({ sources: [source('Good', good), source('Bad', bad)] });
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Could not load Bad. The feed is incomplete.',
  );
  expect(screen.getByText('All good')).toBeInTheDocument();
  expect(screen.queryByText(/secret detail/)).not.toBeInTheDocument();
  expect(screen.queryByText(/caught up/)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Back again')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(good).toHaveBeenCalledTimes(1);
});

it('gives up on a slow source and aborts it', async () => {
  jest.useFakeTimers({ advanceTimers: true });
  try {
    let signal: AbortSignal | undefined;
    await open({
      sources: [
        source('Slow', context => {
          signal = context.signal;
          return new Promise(() => {});
        }),
      ],
    });
    expect(await screen.findByText('Loading Slow…')).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(SOURCE_TIMEOUT_MS);
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load Slow.',
    );
    expect(signal!.aborted).toBe(true);
  } finally {
    jest.useRealTimers();
  }
});

it('says caught up when every source answered with nothing', async () => {
  await open();
  expect(await screen.findByText("You're all caught up")).toBeInTheDocument();
});

it('invites someone without a team or stars to follow services', async () => {
  await open({
    teams: [],
    sources: [
      source('News', async () => ({ items: [failure, item('News 1')] })),
    ],
  });
  expect(await screen.findByText('News 1')).toBeInTheDocument();
  expect(screen.queryByText('Checkout is failing')).not.toBeInTheDocument();
  expect(
    within(await region('Your services')).getByText(/Star services in the/),
  ).toBeInTheDocument();
});

it('keeps starred and shared items when owned services fail to load', async () => {
  const queryEntities = jest
    .fn()
    .mockRejectedValueOnce(new Error('down'))
    .mockResolvedValue({ items: [component('payments-api')], totalItems: 1 });
  await open({
    queryEntities,
    starred: ['payments-api'],
    sources: [
      source('News', async () => ({ items: [failure, item('News 1')] })),
    ],
  });
  const services = within(await region('Your services'));
  expect(await services.findByRole('alert')).toHaveTextContent(
    'Could not load your services.',
  );
  expect(await screen.findByText('News 1')).toBeInTheDocument();
  expect(screen.getByText('You starred payments-api')).toBeInTheDocument();
  expect(screen.getByText('The feed is incomplete.')).toBeInTheDocument();
  await userEvent.click(services.getByRole('button', { name: 'Try again' }));
  expect(
    await screen.findByText('Your team owns payments-api'),
  ).toBeInTheDocument();
});

it('says when the teams own more components than the feed reads', async () => {
  await open({
    queryEntities: jest.fn(async () => ({
      items: [component('payments-api')],
      totalItems: 140,
    })),
  });
  expect(
    await screen.findByText(
      /own 140 components. The feed covers the first 100/,
    ),
  ).toBeInTheDocument();
});

it('keeps the first of two sources with the same id and reports it', async () => {
  await open({
    sources: [
      source('same', async () => ({ items: [item('First')] })),
      source('same', async () => ({ items: [item('Second')] })),
    ],
  });
  expect(await screen.findByText('First')).toBeInTheDocument();
  expect(screen.queryByText('Second')).not.toBeInTheDocument();
  expect(
    await screen.findByText('Feed source "same" is registered twice.'),
  ).toBeInTheDocument();
});
