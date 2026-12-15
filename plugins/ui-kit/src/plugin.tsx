import {ThemeShowcase} from '@devex-kit/backstage-plugin-ui-kit-react';
import {
  createFrontendPlugin,
  createExternalRouteRef,
  createRouteRef,
  PageBlueprint,
  useAppNavigate,
  useRouteRef,
} from '@backstage/frontend-plugin-api';
import type { BotDraft } from '@devex-kit/backstage-plugin-platform-bots-common';
import { pipelinesWidget } from './extensions/pipelinesWidget';
import { CicdTable, type PipelineRun } from '@devex-kit/backstage-plugin-ui-kit-react';

const root = createRouteRef();
const bots = createExternalRouteRef();

const PipelinesPage = () => {
  const route = useRouteRef(bots);
  const navigate = useAppNavigate();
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
      <CicdTable onInvestigate={route ? investigate : undefined} />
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
  routes: { root },
  externalRoutes: { bots },
  extensions: [pipelinesPage, richPage, themeShowcasePage, pipelinesWidget],
});
