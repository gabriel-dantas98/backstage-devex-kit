import { json, Router } from 'express';
import type { HttpAuthService } from '@backstage/backend-plugin-api';
import type { Config } from '@backstage/config';
import {
  reportPlan,
  reportPlanSchema,
} from '@devex-kit/backstage-plugin-ui-kit-common';

const instructions = [
  'Plan up to three different Backstage catalog reports in response to the user.',
  'Only component counts are available. Group by owner, lifecycle or type.',
  'services means restrict to services. production means restrict to production.',
  'Choose bars for comparisons, table for lists of counts and total for a single number.',
  'For a total use group type. Return an empty reports array for unsupported requests.',
  'Never invent catalog data, filters or values.',
].join(' ');

export function reportsRouter(config: Config, httpAuth: HttpAuthService) {
  const router = Router();
  const apiKey = config.getOptionalString('homeReports.openRouterApiKey');
  const allowed = new Set(
    config.getOptionalStringArray('homeReports.allowedUsers') ?? [],
  );
  router.use(async (req, res, next) => {
    try {
      const { principal } = await httpAuth.credentials(req, {
        allow: ['user'],
      });
      const enabled = Boolean(apiKey) && allowed.has(principal.userEntityRef);
      if (req.method === 'GET' && req.path === '/status') {
        res.json({ enabled });
        return;
      }
      if (!enabled) {
        res.sendStatus(403);
        return;
      }
      next();
    } catch (error) {
      next(error);
    }
  });
  router.post('/plan', json({ limit: '4kb' }), async (req, res) => {
    const prompt: unknown = req.body?.prompt;
    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 600) {
      res.sendStatus(400);
      return;
    }
    try {
      const response = await fetch(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          method: 'POST',
          redirect: 'error',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          signal: AbortSignal.timeout(30000),
          body: JSON.stringify({
            model: 'openrouter/free',
            provider: { require_parameters: true },
            messages: [
              { role: 'system', content: instructions },
              { role: 'user', content: prompt.trim() },
            ],
            response_format: {
              type: 'json_schema',
              json_schema: {
                name: 'catalog_reports',
                strict: true,
                schema: reportPlanSchema,
              },
            },
            // Keep the completion budget available for the small JSON plan.
            reasoning: { effort: 'none' },
            max_tokens: 1000,
          }),
        },
      );
      if (!response.ok) {
        res.sendStatus(response.status === 429 ? 429 : 502);
        return;
      }
      const body = await response.json();
      const content: unknown = body?.choices?.[0]?.message?.content;
      if (typeof content !== 'string') throw new Error('Missing plan');
      res.json(reportPlan.parse(JSON.parse(content)));
    } catch {
      res.sendStatus(502);
    }
  });
  return router;
}
