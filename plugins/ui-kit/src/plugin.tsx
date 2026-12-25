import { Gallery } from './blocks/showcase/gallery';
import { ServicePage } from './blocks/showcase/service';
import {
  ThemeShowcase,
  PlatformIcon,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import {
  createFrontendPlugin,
  createExternalRouteRef,
  createRouteRef,
  PageBlueprint,
  useAppNavigate,
  useRouteRef,
} from '@backstage/frontend-plugin-api';
import type { BotDraft } from '@devex-kit/backstage-plugin-platform-bots-common';
import { pipelinesApi } from './extensions/pipelinesApi';
import { feedExtensions } from './feed/extensions';
import { pipelinesWidget } from './extensions/pipelinesWidget';
import {
  CicdTable,
  usePipelineRuns,
  type PipelineRun,
} from '@devex-kit/backstage-plugin-ui-kit-react';

const root = createRouteRef();
const service = createRouteRef();
const showcase = createRouteRef();
const bots = createExternalRouteRef();

const Workspace = ({ gallery = false }: { gallery?: boolean }) => {
  const route = useRouteRef(bots);
  const openService = useRouteRef(service);
  const openShowcase = useRouteRef(showcase);
  const navigate = useAppNavigate();
  const investigate = (text: string) => {
    if (!route) return;
    const botDraft: BotDraft = { botId: 'deploy-bot', text };
    navigate(route(), { state: { botDraft } });
  };
  if (gallery)
    return (
      <Gallery
        onOpen={openService ? () => navigate(openService()) : undefined}
      />
    );
  return (
    <ServicePage
      onExplore={openShowcase ? () => navigate(openShowcase()) : undefined}
      onInvestigate={route ? investigate : undefined}
    />
  );
};

const servicePage = PageBlueprint.make({
  name: 'service',
  params: {
    path: '/ui-kit/service',
    title: 'Developer hub',
    routeRef: service,
    icon: <PlatformIcon name="layers" size={20} />,
    noHeader: true,
    loader: async () => <Workspace />,
  },
});
const showcasePage = PageBlueprint.make({
  name: 'showcase',
  params: {
    path: '/ui-kit/showcase',
    title: 'UI Showcase',
    routeRef: showcase,
    icon: <PlatformIcon name="grid" size={20} />,
    noHeader: true,
    loader: async () => <Workspace gallery />,
  },
});

const PipelinesPage = () => {
  const route = useRouteRef(bots);
  const navigate = useAppNavigate();
  const { runs, demo, state, retry } = usePipelineRuns();
  const investigate = (run: PipelineRun) => {
    if (!route) return;
    const botDraft: BotDraft = {
      botId: 'deploy-bot',
      text: [
        `Investigue a falha de ${run.pipeline} (#${run.id}).`,
        `Branch ${run.branch} · commit ${run.commit}`,
        run.evidence && `Log: ${run.evidence}`,
        'Gere um relatório com o próximo passo.',
      ]
        .filter(Boolean)
        .join('\n'),
    };
    navigate(route(), { state: { botDraft } });
  };
  return (
    <div
      style={{
        padding: 'clamp(12px, 3vw, 40px)',
        maxWidth: 1340,
        marginInline: 'auto',
      }}
    >
      <CicdTable
        runs={runs}
        demo={demo}
        state={state}
        onRetry={retry}
        onInvestigate={route ? investigate : undefined}
      />
    </div>
  );
};

const pipelinesPage = PageBlueprint.make({
  name: 'pipelines',
  params: {
    path: '/ui-kit/pipelines',
    title: 'Pipelines',
    routeRef: root,
    icon: (
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <circle cx="5" cy="6" r="3" />
        <circle cx="19" cy="18" r="3" />
        <path d="M8 6h2a2 2 0 0 1 2 2v8a2 2 0 0 0 2 2h2" />
      </svg>
    ),
    noHeader: true,
    loader: async () => <PipelinesPage />,
  },
});

const themeShowcasePage = PageBlueprint.make({
  name: 'theme',
  params: {
    path: '/ui-kit/theme',
    title: 'Theme controls',
    loader: async () => <ThemeShowcase />,
  },
});

const richPage = PageBlueprint.make({
  name: 'rich',
  params: {
    path: '/ui-kit/rich',
    loader: () =>
      import('./blocks/showcase/showcase').then(m => <m.RichShowcasePage />),
  },
});

export const uiKitPlugin = createFrontendPlugin({
  pluginId: 'ui-kit',
  routes: { root, service, showcase },
  externalRoutes: { bots },
  extensions: [
    pipelinesApi,
    ...feedExtensions,
    servicePage,
    showcasePage,
    pipelinesPage,
    richPage,
    themeShowcasePage,
    pipelinesWidget,
  ],
});
