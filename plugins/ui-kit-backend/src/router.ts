import { Router } from 'express';
import type {
  HttpAuthService,
  LoggerService,
} from '@backstage/backend-plugin-api';
import type { Config } from '@backstage/config';
import type {
  ConnectedService,
  Source,
  SourceData,
} from '@devex-kit/backstage-plugin-ui-kit-common';
import { reportsRouter } from './reports';
import { reader, type ReadJson } from './http';
import { application, pullRequest, workload } from './delivery';
import { logs, metrics, trace } from './telemetry';

type Readers = {
  [K in Exclude<Source, 'tempo'>]: (
    read: ReadJson,
    config: Config,
    now: number,
  ) => Promise<SourceData[K]>;
};
const providers: Readers = {
  kubernetes: workload,
  argo: application,
  github: pullRequest,
  prometheus: metrics,
  loki: logs,
};
const names: Source[] = [
  ...(Object.keys(providers) as (keyof Readers)[]),
  'tempo',
];

function directory(config: Config) {
  const seen = new Set<string>();
  return (config.getOptionalConfigArray('developerHub.services') ?? []).map(
    entry => {
      const id = entry.getString('id');
      if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(id) || seen.has(id))
        throw new Error('Invalid or duplicate developerHub service id');
      seen.add(id);
      const allowed = new Set(entry.getStringArray('allowedUsers'));
      const sources = names.filter(key => entry.has(key));
      if (
        !sources.length ||
        (sources.includes('tempo') && !sources.includes('loki'))
      )
        throw new Error(
          `Configure a source for ${id}. Tempo also requires Loki.`,
        );
      const service: ConnectedService = {
        id,
        name: entry.getString('name'),
        owner: entry.getString('owner'),
        environment: entry.getString('environment'),
        sources,
      };
      return { service, allowed, entry };
    },
  );
}

export function createRouter({
  config,
  httpAuth,
  logger,
}: {
  config: Config;
  httpAuth: HttpAuthService;
  logger: LoggerService;
}) {
  const entries = directory(config);
  const router = Router();
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    next();
  });
  router.use('/reports', reportsRouter(config, httpAuth));
  router.get(
    ['/services', '/services/:id/:provider', '/services/:id/tempo/:traceId'],
    async (req, res, next) => {
      try {
        const { principal } = await httpAuth.credentials(req, {
          allow: ['user'],
        });
        const services = entries.filter(row =>
          row.allowed.has(principal.userEntityRef),
        );
        const { id, provider, traceId } = req.params;
        if (!id) {
          res.json(services.map(row => row.service));
          return;
        }
        const row = services.find(item => item.service.id === id);
        const source = row?.service.sources.find(
          key => key === (traceId ? 'tempo' : provider),
        );
        if (!row || !source) {
          res.sendStatus(404);
          return;
        }
        try {
          const settings = row.entry.getConfig(source);
          const now = Date.now();
          if (source === 'tempo') {
            // A trace id alone is not a grant. Only follow a trace seen in this
            // service's server-scoped Loki result, including on a direct request.
            if (!traceId || !/^[0-9a-f]{32}$/i.test(traceId)) {
              res.sendStatus(404);
              return;
            }
            const loki = row.entry.getConfig('loki');
            const records = await logs(reader(loki), loki, now);
            if (
              !records.some(
                record => record.metadata?.trace_id === traceId.toLowerCase(),
              )
            ) {
              res.sendStatus(404);
              return;
            }
            res.json(await trace(reader(settings), traceId));
            return;
          }
          res.json(await providers[source](reader(settings), settings, now));
        } catch {
          // Upstream bodies and exception messages can contain credentials or logs.
          logger.warn(`Developer hub read failed for ${id}/${source}`);
          res.status(502).json({ error: 'Source unavailable' });
        }
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}
