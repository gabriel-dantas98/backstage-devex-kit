import type {
  A2APart,
  ChatMessage,
} from '@devex-kit/backstage-plugin-platform-bots-common';

const GIF = 'media/rollout.gif';
const VIDEO = 'media/rollout.mp4';
const CAPTIONS = 'media/rollout.vtt';

const markdown = [
  '**Plano do promote 1842**',
  '',
  '| Check | Estado |',
  '| --- | --- |',
  '| Pipeline | verde |',
  '| Owner | pendente |',
  '',
  '- [x] Build 1842',
  '- [ ] Ok do time de pagamentos',
  '',
  '```yaml',
  'service: payments-api',
  'build: 1842',
  '```',
  '',
  'Detalhes em [payments-api](https://example.com/payments-api).',
].join('\n');

const dashboard = {
  type: 'ui',
  version: 1,
  root: {
    type: 'card',
    title: 'Deploy / FinOps',
    children: [
      {
        type: 'grid',
        columns: 3,
        children: [
          {
            type: 'stat',
            label: 'Build',
            value: '1842',
            hint: 'payments-api',
          },
          {
            type: 'stat',
            label: 'Custo',
            value: '+18%',
            hint: 'semana',
            tone: 'warning',
          },
          { type: 'stat', label: 'Rollout', value: '72%', tone: 'info' },
        ],
      },
      {
        type: 'chart',
        kind: 'bar',
        title: 'Custo por dia',
        summary: 'Custo diário de payments-api na semana, pico na quinta.',
        series: [{ key: 'usd', label: 'USD' }],
        points: [
          { label: 'Seg', values: { usd: 120 } },
          { label: 'Ter', values: { usd: 132 } },
          { label: 'Qua', values: { usd: 128 } },
          { label: 'Qui', values: { usd: 180 } },
          { label: 'Sex', values: { usd: 140 } },
        ],
      },
      {
        type: 'table',
        caption: 'Serviços no promote',
        columns: ['Serviço', 'Status', 'Owner'],
        rows: [
          ['payments-api', 'pronto', 'team-payments'],
          ['checkout', 'aguardando', 'team-checkout'],
          ['ledger', 'pronto', 'team-payments'],
        ],
      },
    ],
  },
};

const card = {
  type: 'ui',
  version: 1,
  root: {
    type: 'card',
    title: 'Confirmar promote',
    children: [
      {
        type: 'alert',
        tone: 'warning',
        title: 'Janela',
        message: 'Produção só na sexta, depois das 16h.',
      },
      {
        type: 'stack',
        direction: 'horizontal',
        children: [
          { type: 'badge', label: 'sexta', tone: 'info' },
          {
            type: 'entityLink',
            ref: 'component:default/payments-api',
            label: 'payments-api',
          },
        ],
      },
      { type: 'progress', label: 'Checks', value: 2, max: 3 },
      {
        type: 'button',
        label: 'Pedir ok do owner',
        action: {
          type: 'deploy.request_approval',
          payload: { build: '1842' },
        },
      },
    ],
  },
};

const parts: A2APart[] = [
  { text: markdown },
  {
    url: GIF,
    mediaType: 'image/gif',
    filename: 'rollout.gif',
    metadata: {
      'devex-kit/alt': 'GIF do rollout do payments-api',
      'devex-kit/artifact-id': 'art-rollout-gif',
    },
  },
  {
    mediaType: 'video/mp4',
    filename: 'rollout.mp4',
    metadata: {
      'devex-kit/artifact-id': 'art-rollout-mp4',
      'devex-kit/alt': 'Vídeo curto do rollout',
      'devex-kit/captions': CAPTIONS,
      'devex-kit/captions-lang': 'pt',
      'devex-kit/captions-label': 'Português',
    },
  },
  {
    data: {
      name: 'k8s_get_resources',
      args: { namespace: 'demo-agente' },
    },
    metadata: { 'kagent.dev/a2a/part-type': 'function_call' },
  },
  { data: dashboard },
  { data: card },
];

export const richDeployMessage = (): ChatMessage => ({
  id: 'm-deploy-rich',
  botId: 'deploy-bot',
  author: 'bot',
  text: 'Plano do promote 1842, com mídia e o painel de custo.',
  createdAt: '2026-12-08T18:44:00.000Z',
  attachments: [],
  reactions: [],
  activity: [
    {
      id: 'a-deploy-rich',
      label: 'Pesquisando',
      detail: 'custo e rollout',
      status: 'done',
      technical: 'cost.query window=7d\nk8s.rollout payments-api',
    },
  ],
  artifacts: [
    {
      id: 'art-rollout-gif',
      title: 'rollout.gif',
      kind: 'image',
      body: GIF,
      mediaType: 'image/gif',
      alt: 'GIF do rollout do payments-api',
    },
    {
      id: 'art-rollout-mp4',
      title: 'rollout.mp4',
      kind: 'video',
      body: VIDEO,
      mediaType: 'video/mp4',
      alt: 'Vídeo curto do rollout',
    },
  ],
  parts,
});
