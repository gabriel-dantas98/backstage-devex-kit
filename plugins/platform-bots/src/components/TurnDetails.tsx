import type { BotTurnMetrics } from '@devex-kit/backstage-plugin-platform-bots-common';

const format = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const value = (n?: number) => (n === undefined ? '—' : format.format(n));
function duration(n?: number) {
  if (n === undefined) return '—';
  return n < 1000 ? `${n} ms` : `${value(n / 1000)} s`;
}
const labels = {
  pending: 'Sem retorno',
  returned: 'Retornou',
  failed: 'Falhou',
};

export function TurnDetails({ metrics }: { metrics: BotTurnMetrics }) {
  const {
    elapsedMs,
    firstTextMs,
    outputTokens,
    inputTokens,
    totalTokens,
    calls,
  } = metrics;
  const rate =
    elapsedMs > 0 && outputTokens !== undefined
      ? (outputTokens * 1000) / elapsedMs
      : undefined;
  return (
    <section className="pb-turn" aria-label="Execução da resposta">
      <dl>
        <div>
          <dt>Tokens</dt>
          <dd>{value(totalTokens)}</dd>
        </div>
        <div>
          <dt>Entrada / saída</dt>
          <dd>
            {value(inputTokens)} / {value(outputTokens)}
          </dd>
        </div>
        <div>
          <dt>Tokens/s</dt>
          <dd>{value(rate)}</dd>
        </div>
        <div>
          <dt>TTFT</dt>
          <dd>{duration(firstTextMs)}</dd>
        </div>
        <div>
          <dt>Duração</dt>
          <dd>{duration(elapsedMs)}</dd>
        </div>
      </dl>
      <details>
        <summary>
          {calls.length === 1
            ? '1 chamada de função'
            : `${calls.length} chamadas de função`}{' '}
          · Detalhes
        </summary>
        {calls.length > 0 && (
          <ol>
            {calls.map(c => (
              <li key={c.id}>
                <code>{c.name}</code>
                <span>
                  {labels[c.status]} · {duration(c.durationMs)}
                </span>
              </li>
            ))}
          </ol>
        )}
        <p>
          TTFT mede até o primeiro trecho de texto recebido pelo backend. A
          média divide os tokens de saída pela duração total, incluindo
          ferramentas. O traço indica dado indisponível.
        </p>
      </details>
    </section>
  );
}
