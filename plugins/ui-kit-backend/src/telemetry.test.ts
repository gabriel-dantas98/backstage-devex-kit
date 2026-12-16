import { ConfigReader } from '@backstage/config';
import { logs, metrics, trace } from './telemetry';

const now = 1767225600000;
const traceId = 'abcdef0123456789abcdef0123456789';

const matrix = (values: unknown[]) => ({
  status: 'success',
  data: { resultType: 'matrix', result: [{ values }] },
});

describe('Prometheus range adapter', () => {
  const config = new ConfigReader({
    latencyQuery: 'p95_ms',
    trafficQuery: 'rps',
  });

  it('joins two server-selected queries by timestamp and drops gaps and NaN', async () => {
    const read = jest
      .fn()
      .mockResolvedValueOnce(
        matrix([
          [1767225600, '12.5'],
          [1767225300, 'NaN'],
          [1767225000, '50'],
        ]),
      )
      .mockResolvedValueOnce(
        matrix([
          [1767224700, '34'],
          [1767225000, '0'],
          [1767225300, '45'],
          [1767225600, '20'],
        ]),
      );
    expect(await metrics(read, config, now)).toEqual([
      { timestamp: 1767225000000, latencyMs: 50, requestsPerSecond: 0 },
      { timestamp: now, latencyMs: 12.5, requestsPerSecond: 20 },
    ]);
    for (const query of ['rps', 'p95_ms']) {
      expect(read).toHaveBeenCalledWith('/api/v1/query_range', {
        query,
        start: '1767139200',
        end: '1767225600',
        step: '300',
      });
    }
  });

  it('distinguishes no data from an ambiguous query', async () => {
    const response = matrix([]);
    response.data.result = [];
    await expect(metrics(async () => response, config, now)).resolves.toEqual(
      [],
    );
    response.data.result = [{ values: [] }, { values: [] }];
    await expect(metrics(async () => response, config, now)).rejects.toThrow();
  });

  it('does not pass through upstream query errors', async () => {
    await expect(
      metrics(
        async () => ({ status: 'error', error: 'private query text' }),
        config,
        now,
      ),
    ).rejects.toThrow('Invalid telemetry response');
  });
});

describe('Loki streams', () => {
  const config = new ConfigReader({
    query: '{app="payments"}',
    service: 'payments',
  });
  const streams = (result: unknown[]) => ({
    status: 'success',
    data: { resultType: 'streams', result },
  });

  it('merges streams in timestamp order, preserving trace links and dropping unknown fields', async () => {
    const read = jest.fn().mockResolvedValue(
      streams([
        {
          stream: {
            service_name: 'checkout',
            pod: 'cart',
            secret: 'sensitive',
          },
          values: [
            [
              '1767225599999999999',
              JSON.stringify({
                msg: 'timeout',
                level: 'ERROR',
                traceId,
                secret: 'sensitive',
              }),
            ],
            [
              '1767225599999999996',
              'started',
              { trace_id: traceId, token: 'sensitive' },
            ],
          ],
        },
        {
          stream: { level: 'warning' },
          values: [['1767225599999999998', 'upstream slow']],
        },
      ]),
    );
    const rows = await logs(read, config, now);
    expect(read).toHaveBeenCalledWith('/loki/api/v1/query_range', {
      query: '{app="payments"}',
      limit: '200',
      direction: 'backward',
      start: '1767222000000000000',
      end: '1767225600000000000',
    });
    expect(rows.map(row => row.message)).toEqual([
      'started',
      'upstream slow',
      'timeout',
    ]);
    expect(rows[0].metadata?.trace_id).toBe(traceId);
    expect(rows[1]).toMatchObject({ service: 'payments', level: 'warn' });
    expect(rows[2]).toMatchObject({
      service: 'checkout',
      level: 'error',
      timestamp: '2025-12-31T23:59:59.999Z',
      metadata: { trace_id: traceId, pod: 'cart' },
    });
    expect(JSON.stringify(rows)).not.toContain('sensitive');
  });

  it('prefers collector metadata to application-provided trace links', async () => {
    const line = JSON.stringify({
      trace_id: 'a'.repeat(32),
      message: 'failed',
    });
    const fields = { trace_id: traceId.toUpperCase(), severity_text: 'ERROR' };
    const rows = await logs(
      async () => streams([{ stream: {}, values: [['1', line, fields]] }]),
      config,
      now,
    );
    expect(rows[0]).toMatchObject({
      level: 'error',
      metadata: { trace_id: traceId },
    });
  });

  it('redacts common credentials and ignores malformed trace IDs and partial JSON', async () => {
    const values = [
      'GET /?api_key=sensitive',
      'Authorization: Bearer sensitive',
      '{"msg":"sensitive"',
      '{"msg":"ok","traceId":"../private"}',
    ].map(line => ['1', line]);
    const rows = await logs(
      async () => streams([{ stream: {}, values }]),
      config,
      now,
    );
    expect(rows.map(row => row.message)).toEqual([
      '[redacted]',
      '[redacted]',
      '[no log message]',
      'ok',
    ]);
    expect(rows[3].metadata?.trace_id).toBeUndefined();
    expect(new Set(rows.map(row => row.id)).size).toBe(4);
  });

  it('rejects metric responses and enforces the total limit across streams', async () => {
    await expect(logs(async () => matrix([]), config, now)).rejects.toThrow();
    const stream = { stream: {}, values: Array(101).fill(['1', 'ok']) };
    await expect(
      logs(async () => streams([stream, stream]), config, now),
    ).rejects.toThrow();
  });
});

describe('Tempo trace adapter', () => {
  const parent = {
    traceId,
    spanId: 'abcdeffedcba1234',
    name: 'POST /checkout',
    startTimeUnixNano: '1767225600000000000',
    endTimeUnixNano: '1767225600001000000',
  };
  const batch = (service: string, spans: unknown[]) => ({
    resource: {
      attributes: [{ key: 'service.name', value: { stringValue: service } }],
    },
    scopeSpans: [{ spans }],
  });
  const base64 = (hex: string) => Buffer.from(hex, 'hex').toString('base64');

  it('links out-of-order OTLP spans across services with sub-millisecond timing', async () => {
    const child = {
      traceId,
      spanId: '0123456789abcdff',
      parentSpanId: parent.spanId,
      name: 'GET /check',
      status: { code: 2 },
      startTimeUnixNano: '1767225600000000123',
      endTimeUnixNano: '1767225600000800123',
      attributes: [
        { key: 'http.response.status_code', value: { intValue: '504' } },
        {
          key: 'http.request.header.authorization',
          value: { stringValue: 'sensitive' },
        },
      ],
    };
    const read = jest.fn().mockResolvedValue({
      resourceSpans: [batch('gateway', [child]), batch('payments', [parent])],
    });
    const request = await trace(read, traceId.toUpperCase());
    expect(read).toHaveBeenCalledWith(`/api/traces/${traceId}`);
    expect(request).toMatchObject({
      id: traceId,
      spans: [
        {
          id: parent.spanId,
          service: 'payments',
          startMs: 0,
          durationMs: 1,
          status: 'ok',
          children: [
            {
              id: child.spanId,
              service: 'gateway',
              startMs: 0.000123,
              durationMs: 0.8,
              status: 'error',
              attributes: { 'http.response.status_code': '504' },
            },
          ],
        },
      ],
    });
    expect(JSON.stringify(request)).not.toContain('sensitive');
  });

  it('supports legacy Tempo batches with protobuf byte IDs and missing parents', async () => {
    const legacy = {
      ...parent,
      traceId: base64(traceId),
      spanId: base64(parent.spanId),
      parentSpanId: base64('0123456789abcdef'),
      status: { code: 'STATUS_CODE_ERROR' },
    };
    const request = await trace(
      async () => ({
        batches: [{ instrumentationLibrarySpans: [{ spans: [legacy] }] }],
      }),
      traceId,
    );
    expect(request.spans[0]).toMatchObject({
      id: parent.spanId,
      status: 'error',
    });
  });

  it('rejects invalid IDs before issuing any request', async () => {
    const read = jest.fn();
    for (const id of [
      `${traceId}/../private`,
      `${traceId}?query=x`,
      '0'.repeat(32),
      'nonhex',
    ]) {
      await expect(trace(read, id)).rejects.toThrow();
    }
    expect(read).not.toHaveBeenCalled();
  });

  it('rejects mismatched trace IDs, duplicate spans, cycles and negative durations', async () => {
    for (const spans of [
      [{ ...parent, traceId: '1'.repeat(32) }],
      [parent, parent],
      [{ ...parent, parentSpanId: parent.spanId }],
      [{ ...parent, endTimeUnixNano: '2' }],
    ]) {
      await expect(
        trace(
          async () => ({ resourceSpans: [batch('payments', spans)] }),
          traceId,
        ),
      ).rejects.toThrow();
    }
  });
});
