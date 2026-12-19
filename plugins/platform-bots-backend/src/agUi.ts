import { randomUUID } from 'node:crypto';
import { EventType, type RunAgentInput } from '@ag-ui/core';
import { InputError, ServiceUnavailableError } from '@backstage/errors';
import { createParser } from 'eventsource-parser';
import { z } from 'zod';
import type {
  BotTurnMetrics,
  ChatArtifact,
  ChatMessage,
  SendMessageResponse,
} from '@devex-kit/backstage-plugin-platform-bots-common';

const count = z.number().int().nonnegative();
const usage = z
  .array(
    z.object({
      inputTokens: count.optional(),
      outputTokens: count.optional(),
      totalTokens: count.optional(),
    }),
  )
  .min(1);
const label = z.string().trim().min(1).max(128);
const chart = z.object({
  id: label,
  title: label,
  kind: z.enum(['line', 'bar']),
  summary: z.string().max(500),
  rows: z
    .array(z.object({ label, value: z.number().finite() }))
    .min(1)
    .max(100),
});
const envelope = z.object({ type: z.string() }).passthrough();
const failure = () =>
  new ServiceUnavailableError(
    'Resposta AG-UI indisponível ou incompleta. Tente novamente.',
  );

function totals(value: unknown) {
  const parsed = usage.safeParse(value);
  if (!parsed.success) return {};
  const sum = (key: 'inputTokens' | 'outputTokens' | 'totalTokens') => {
    let total = 0;
    for (const entry of parsed.data) {
      const n =
        entry[key] ??
        (key === 'totalTokens' &&
        entry.inputTokens !== undefined &&
        entry.outputTokens !== undefined
          ? entry.inputTokens + entry.outputTokens
          : undefined);
      if (n === undefined || !Number.isSafeInteger(total + n)) return undefined;
      total += n;
    }
    return total;
  };
  return {
    inputTokens: sum('inputTokens'),
    outputTokens: sum('outputTokens'),
    totalTokens: sum('totalTokens'),
  };
}

// Only the answer, tool lifecycle and validated DevEx charts cross the browser boundary.
export async function runAgent(
  endpoint: URL,
  botId: string,
  text: string,
  transport: typeof fetch = fetch,
  now = () => performance.now(),
): Promise<SendMessageResponse> {
  if (!text.trim() || text.length > 4000)
    throw new InputError('Envie uma mensagem de até 4000 caracteres.');
  const message = (
    author: ChatMessage['author'],
    content: string,
  ): ChatMessage => ({
    author,
    botId,
    text: content,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    activity: [],
    artifacts: [],
    attachments: [],
    reactions: [],
  });
  const userMessage = message('user', text);
  const input: RunAgentInput = {
    threadId: randomUUID(),
    runId: randomUUID(),
    state: {},
    messages: [{ id: userMessage.id, role: 'user', content: text }],
    tools: [],
    context: [],
    forwardedProps: {},
  };
  const metrics: BotTurnMetrics = { calls: [], elapsedMs: 0 };
  const calls = new Map<string, number>();
  let answer = '';
  let finished = false;
  let artifacts: ChatArtifact[] = [];
  const start = now();
  const elapsed = () => Math.round(now() - start);
  const parser = createParser({
    onEvent({ data }) {
      if (finished || data === '[DONE]') return;
      const event = envelope.parse(JSON.parse(data));
      switch (event.type) {
        case EventType.TEXT_MESSAGE_CONTENT:
        case EventType.TEXT_MESSAGE_CHUNK: {
          const delta = z.string().optional().parse(event.delta);
          if (delta) {
            metrics.firstTextMs ??= elapsed();
            answer += delta;
          }
          break;
        }
        case EventType.TOOL_CALL_START: {
          const id = label.parse(event.toolCallId);
          if (calls.has(id) || calls.size >= 100) throw failure();
          calls.set(id, elapsed());
          metrics.calls.push({
            id,
            name: label.parse(event.toolCallName),
            status: 'pending',
          });
          break;
        }
        case EventType.TOOL_CALL_RESULT: {
          const call = metrics.calls.find(item => item.id === event.toolCallId);
          if (call && call.status === 'pending') {
            call.status = event.isError === true ? 'failed' : 'returned';
            call.durationMs = elapsed() - calls.get(call.id)!;
          }
          break;
        }
        case EventType.STATE_SNAPSHOT: {
          const state = z
            .object({ artifacts: z.array(z.unknown()).max(8) })
            .safeParse(event.snapshot);
          artifacts = state.success
            ? state.data.artifacts.flatMap(item => {
                const result = chart.safeParse(item);
                if (!result.success) return [];
                const { id, title, ...spec } = result.data;
                return [
                  {
                    id,
                    title,
                    kind: 'chart' as const,
                    body: spec.summary,
                    chart: spec,
                  },
                ];
              })
            : [];
          break;
        }
        case EventType.RUN_ERROR:
          throw failure();
        case EventType.RUN_FINISHED:
          if (event.runId !== input.runId || event.threadId !== input.threadId)
            throw failure();
          Object.assign(metrics, totals(event.usage));
          metrics.elapsedMs = elapsed();
          finished = true;
          break;
        default:
          break;
      }
    },
  });
  try {
    const response = await transport(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'text/event-stream',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(60000),
      redirect: 'error',
    });
    if (
      !response.ok ||
      !response.body ||
      !response.headers.get('content-type')?.startsWith('text/event-stream')
    )
      throw failure();
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let bytes = 0;
    try {
      while (!finished) {
        const chunk = await reader.read();
        if (chunk.done) break;
        bytes += chunk.value.byteLength;
        if (bytes > 1024 * 1024) throw failure();
        parser.feed(decoder.decode(chunk.value, { stream: true }));
      }
    } finally {
      await reader.cancel();
    }
    if (
      !finished ||
      (!answer.trim() && !artifacts.length && !metrics.calls.length)
    )
      throw failure();
    if (!answer.trim() && !artifacts.length)
      answer = 'Execução concluída sem resposta em texto.';
    return {
      userMessage,
      botMessage: { ...message('bot', answer), metrics, artifacts },
    };
  } catch {
    throw failure();
  }
}
