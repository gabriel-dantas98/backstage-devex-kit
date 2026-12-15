import type { BotReplyDraft } from './reply';

// Local rules only. The demo never contacts CI or executes remediation.
const rules = [
  {
    matches: /\b401 Unauthorized\b/i,
    finding:
      'O teste recebeu HTTP 401. A sessão de teste pode estar ausente ou expirada.',
    next: 'Confira como o teste inicializa a sessão e se o mock de autenticação está ativo. Depois, rode o teste isoladamente.',
  },
  {
    matches: /\bETIMEDOUT\b/i,
    finding: 'O tempo de espera da conexão foi excedido.',
    next: 'Verifique a disponibilidade do serviço no ambiente de teste e compare a duração com a última execução bem-sucedida.',
  },
];

export function investigate(text: string): BotReplyDraft {
  const evidence = /^Log:[ \t]*(.+)$/im.exec(text)?.[1];
  const rule = evidence && rules.find(item => item.matches.test(evidence));
  const finding = rule
    ? rule.finding
    : 'O trecho enviado não permite identificar a causa da falha.';
  const next = rule
    ? rule.next
    : 'Consulte o primeiro erro da etapa que falhou e compartilhe um trecho sem credenciais.';
  return {
    author: 'bot',
    text: `${finding}\n\n${next}`,
    attachments: [],
    reactions: [],
    activity: [
      {
        id: 'input',
        label: 'Analisou o pedido',
        detail: 'Simulação local',
        status: 'done',
        technical: evidence ?? 'Sem trecho de log',
      },
      {
        id: 'report',
        label: 'Gerou a análise',
        detail: 'investigacao.md',
        status: 'done',
      },
    ],
    artifacts: [
      {
        id: 'investigation',
        kind: 'markdown',
        title: 'investigacao.md',
        body: [
          '# Investigação de pipeline',
          text,
          '# Diagnóstico',
          finding,
          '# Próximo passo',
          next,
          'Simulação local. Nenhuma alteração foi executada.',
        ].join('\n\n'),
      },
    ],
  };
}
