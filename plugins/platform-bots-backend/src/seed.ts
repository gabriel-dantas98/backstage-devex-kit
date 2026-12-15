import { grantsFor } from '@devex-kit/backstage-plugin-platform-bots-common';
import { richDeployMessage } from './rich-thread';
import type {
  BotConnection,
  BotGroup,
  BotMemory,
  BotRoutine,
  ChatMessage,
  PlatformBot,
} from '@devex-kit/backstage-plugin-platform-bots-common';

const DEV_PLACEMENT = { cluster: 'dev', namespace: 'platform-bots' } as const;

const withRuntime = (bot: PlatformBot): PlatformBot => ({
  ...bot,
  modelConfig: { name: bot.model },
  placement: { ...DEV_PLACEMENT },
  toolSources: [
    {
      id: `${bot.id}-mcp`,
      kind: 'mcp',
      name: 'backstage',
      serverKind: 'RemoteMCPServer',
      toolNames: bot.tools.filter(tool => tool.enabled).map(tool => tool.id),
    },
  ],
});

export interface PlatformBotsSeed {
  bots: PlatformBot[];
  groups: BotGroup[];
  messages: ChatMessage[];
  memories: BotMemory[];
  routines: BotRoutine[];
  connections: BotConnection[];
}

const tool = (...ids: string[]) => grantsFor(ids);

export const createSeed = (): PlatformBotsSeed => {
  const bots: PlatformBot[] = [
    {
      id: 'deploy-bot',
      name: 'Deploy',
      role: 'Release',
      description: 'Promove builds entre ambientes',
      instructions:
        'Promove builds entre ambientes. Produção só na sexta, depois das 16h, e só com o ok do owner do serviço.',
      model: 'grok-4',
      status: 'active',
      tools: tool('catalog.search', 'github.prs', 'k8s.rollout'),
      unreadCount: 0,
      groupId: 'entrega',
      lastRunAt: '2026-12-08T18:42:00.000Z',
      avatarPreset: 'antena',
    },
    {
      id: 'docs-bot',
      name: 'Docs',
      role: 'TechDocs',
      description: 'Mantém o catálogo e os TechDocs alinhados',
      instructions:
        'Escreve e revisa TechDocs. Não publica sem o owner do componente confirmar o diff.',
      model: 'claude-sonnet',
      status: 'paused',
      tools: tool('catalog.search', 'docs.write'),
      unreadCount: 0,
      groupId: 'entrega',
      lastRunAt: '2026-12-06T11:05:00.000Z',
      avatarPreset: 'crt',
    },
    {
      id: 'cost-bot',
      name: 'Custo',
      role: 'FinOps',
      description: 'Digest semanal de custo de cloud',
      instructions:
        'Toda segunda resume o custo por sistema. Destaca o que passou de 15% semana contra semana.',
      model: 'gemini-2.5',
      status: 'active',
      tools: tool('cost.query', 'catalog.search'),
      unreadCount: 2,
      groupId: 'finops',
      lastRunAt: '2026-12-08T09:00:00.000Z',
      avatarPreset: 'capsula',
    },
    {
      id: 'drift-bot',
      name: 'Drift',
      role: 'Infra',
      description: 'Detecta drift de IaC',
      instructions:
        'Compara o estado aplicado com o Terraform do repositório. Abre um resumo quando o plan não está limpo.',
      model: 'gpt-4.1',
      status: 'error',
      tools: tool('github.prs', 'k8s.rollout'),
      unreadCount: 1,
      groupId: 'plataforma',
      lastRunAt: '2026-12-07T22:10:00.000Z',
      avatarPreset: 'esteira',
    },
    {
      id: 'plantao-bot',
      name: 'Plantão',
      role: 'SRE',
      description: 'Triagem de incidentes',
      instructions:
        'Faz a primeira leitura do incidente: serviço, impacto e o último deploy. Não escala sozinho.',
      model: 'grok-4',
      status: 'active',
      tools: tool('pagerduty.incidents', 'catalog.search', 'k8s.rollout'),
      unreadCount: 0,
      groupId: 'plataforma',
      lastRunAt: '2026-12-08T21:16:00.000Z',
      avatarPreset: 'sirene',
    },
  ];

  const groups: BotGroup[] = [
    { id: 'entrega', name: 'Entrega' },
    { id: 'finops', name: 'FinOps' },
    { id: 'plataforma', name: 'Plataforma' },
  ];

  const messages: ChatMessage[] = [
    {
      id: 'm-deploy-1',
      botId: 'deploy-bot',
      author: 'user',
      text: 'Promove o build 1842 de payments-api para produção?',
      createdAt: '2026-12-08T18:40:00.000Z',
      attachments: [],
      reactions: [],
      activity: [],
      artifacts: [],
    },
    {
      id: 'm-deploy-2',
      botId: 'deploy-bot',
      author: 'bot',
      text: 'A janela de produção é sexta, depois das 16h. O owner de payments-api é o time de pagamentos. Deixei o plano de promote no relatório.',
      createdAt: '2026-12-08T18:42:00.000Z',
      attachments: [],
      reactions: [{ emoji: '👍', count: 1, reactedByMe: false }],
      activity: [
        {
          id: 'a-deploy-1',
          label: 'Pesquisando',
          detail: '3 fontes no catálogo',
          status: 'done',
          technical:
            'catalog.search q="payments-api"\nowners: team-payments\npipeline: payments-api / release',
        },
        {
          id: 'a-deploy-2',
          label: 'Consultou a memória',
          detail: 'janela de sexta',
          status: 'done',
          technical: 'search_memory q="produção sexta" hits=1',
        },
        {
          id: 'a-deploy-3',
          label: 'Criou o relatório',
          detail: 'promote-1842.md',
          status: 'done',
          technical: 'artifact.write promote-1842.md',
        },
      ],
      artifacts: [
        {
          id: 'art-1842',
          title: 'promote-1842.md',
          kind: 'markdown',
          body: [
            '# Promote 1842',
            '',
            'Serviço: payments-api',
            'Build: 1842',
            'Janela: sexta, depois das 16h',
            '',
            '1. Confirmar o pipeline verde',
            '2. Avisar o time de pagamentos',
            '3. Promover para produção',
          ].join('\n'),
        },
      ],
    },
    {
      id: 'm-docs-1',
      botId: 'docs-bot',
      author: 'user',
      text: 'O README do catálogo de payments-api está defasado.',
      createdAt: '2026-12-06T11:02:00.000Z',
      attachments: [],
      reactions: [],
      activity: [],
      artifacts: [],
    },
    {
      id: 'm-docs-2',
      botId: 'docs-bot',
      author: 'bot',
      text: 'Separei um diff de TechDocs. Não publico até o owner confirmar.',
      createdAt: '2026-12-06T11:05:00.000Z',
      attachments: [],
      reactions: [],
      activity: [
        {
          id: 'a-docs-1',
          label: 'Pesquisando',
          detail: 'TechDocs de payments-api',
          status: 'done',
          technical: 'docs.read component=payments-api',
        },
      ],
      artifacts: [],
    },
    {
      id: 'm-cost-1',
      botId: 'cost-bot',
      author: 'bot',
      text: 'O digest de segunda está pronto. payments-api subiu 18% na semana.',
      createdAt: '2026-12-08T09:00:00.000Z',
      attachments: [],
      reactions: [],
      activity: [
        {
          id: 'a-cost-1',
          label: 'Pesquisando',
          detail: '4 contas na semana',
          status: 'done',
          technical: 'cost.query window=7d group=system',
        },
      ],
      artifacts: [],
    },
    {
      id: 'm-drift-1',
      botId: 'drift-bot',
      author: 'bot',
      text: 'O plan de network-baseline falhou. Parei antes de abrir o PR.',
      createdAt: '2026-12-07T22:10:00.000Z',
      attachments: [],
      reactions: [],
      activity: [
        {
          id: 'a-drift-1',
          label: 'Pesquisando',
          detail: 'plan com erro',
          status: 'error',
          technical: 'terraform plan network-baseline exit=1',
        },
      ],
      artifacts: [],
    },
    {
      id: 'm-plantao-1',
      botId: 'plantao-bot',
      author: 'user',
      text: 'Tem um incidente aberto no checkout.',
      createdAt: '2026-12-08T21:14:00.000Z',
      attachments: [],
      reactions: [],
      activity: [],
      artifacts: [],
    },
    {
      id: 'm-plantao-2',
      botId: 'plantao-bot',
      author: 'bot',
      text: 'Checkout está degradado desde 21:02. O último deploy foi o 1840, há 40 minutos. Não escalonei.',
      createdAt: '2026-12-08T21:16:00.000Z',
      attachments: [],
      reactions: [],
      activity: [
        {
          id: 'a-plantao-1',
          label: 'Pesquisando',
          detail: 'incidente e último deploy',
          status: 'done',
          technical:
            'pagerduty.incidents service=checkout\nk8s.rollout checkout 1840',
        },
      ],
      artifacts: [],
    },
    richDeployMessage(),
  ];

  const memories: BotMemory[] = [
    {
      id: 'mem-deploy-1',
      botId: 'deploy-bot',
      text: 'Produção só recebe promote na sexta, depois das 16h.',
      createdAt: '2026-11-02T15:00:00.000Z',
    },
    {
      id: 'mem-deploy-2',
      botId: 'deploy-bot',
      text: 'payments-api pertence ao time de pagamentos.',
      createdAt: '2026-11-12T15:00:00.000Z',
    },
    {
      id: 'mem-docs-1',
      botId: 'docs-bot',
      text: 'TechDocs só publicam com o ok do owner.',
      createdAt: '2026-10-01T12:00:00.000Z',
    },
    {
      id: 'mem-cost-1',
      botId: 'cost-bot',
      text: 'Alerta de custo quando a semana passa de 15%.',
      createdAt: '2026-09-20T12:00:00.000Z',
    },
    {
      id: 'mem-drift-1',
      botId: 'drift-bot',
      text: 'network-baseline é o stack que mais diverge.',
      createdAt: '2026-08-14T12:00:00.000Z',
    },
    {
      id: 'mem-plantao-1',
      botId: 'plantao-bot',
      text: 'Checkout escala para o time de pagamentos, não para a plataforma.',
      createdAt: '2026-07-04T12:00:00.000Z',
    },
  ];

  const routines: BotRoutine[] = [
    {
      id: 'rot-deploy-1',
      botId: 'deploy-bot',
      name: 'Janela de sexta',
      scheduleLabel: 'Sexta, 16:00',
      prompt:
        'Lista o que está pronto para promover e o que ainda espera owner.',
      enabled: true,
      nextRunAt: '2026-12-12T16:00:00.000Z',
    },
    {
      id: 'rot-cost-1',
      botId: 'cost-bot',
      name: 'Digest de segunda',
      scheduleLabel: 'Segunda, 09:00',
      prompt: 'Resume o custo da semana por sistema.',
      enabled: true,
      nextRunAt: '2026-12-15T09:00:00.000Z',
    },
    {
      id: 'rot-drift-1',
      botId: 'drift-bot',
      name: 'Plan da manhã',
      scheduleLabel: 'Dias úteis, 08:30',
      prompt: 'Roda o plan dos stacks marcados e resume o drift.',
      enabled: false,
      nextRunAt: '2026-12-10T08:30:00.000Z',
    },
    {
      id: 'rot-plantao-1',
      botId: 'plantao-bot',
      name: 'Varredura de incidentes',
      scheduleLabel: 'A cada hora',
      prompt: 'Lista incidentes abertos sem dono.',
      enabled: true,
      nextRunAt: '2026-12-09T01:00:00.000Z',
    },
  ];

  const connections: BotConnection[] = [
    {
      id: 'con-deploy-gh',
      botId: 'deploy-bot',
      name: 'GitHub',
      kind: 'Repositórios',
      status: 'connected',
    },
    {
      id: 'con-deploy-k8s',
      botId: 'deploy-bot',
      name: 'Kubernetes',
      kind: 'Clusters',
      status: 'connected',
    },
    {
      id: 'con-deploy-slack',
      botId: 'deploy-bot',
      name: 'Slack',
      kind: 'Avisos',
      status: 'disconnected',
    },
    {
      id: 'con-docs-gh',
      botId: 'docs-bot',
      name: 'GitHub',
      kind: 'TechDocs',
      status: 'connected',
    },
    {
      id: 'con-cost-aws',
      botId: 'cost-bot',
      name: 'Cloud billing',
      kind: 'Custos',
      status: 'connected',
    },
    {
      id: 'con-drift-gh',
      botId: 'drift-bot',
      name: 'GitHub',
      kind: 'Terraform',
      status: 'connected',
    },
    {
      id: 'con-plantao-pd',
      botId: 'plantao-bot',
      name: 'PagerDuty',
      kind: 'Incidentes',
      status: 'connected',
    },
    {
      id: 'con-plantao-slack',
      botId: 'plantao-bot',
      name: 'Slack',
      kind: 'Plantão',
      status: 'connected',
    },
  ];

  return {
    bots: bots.map(withRuntime),
    groups,
    messages: messages.map(message => ({
      ...message,
      parts: message.parts ?? (message.text ? [{ text: message.text }] : []),
    })),
    memories,
    routines,
    connections,
  };
};
