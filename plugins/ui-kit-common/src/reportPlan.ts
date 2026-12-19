import { z } from 'zod';

export const catalogReport = z.strictObject({
  group: z.enum(['owner', 'type', 'lifecycle']),
  services: z.boolean(),
  production: z.boolean(),
  view: z.enum(['bars', 'table', 'total']),
});

export const reportPlan = z.strictObject({
  reports: z.array(catalogReport).max(3),
});

export const reportPlanSchema = z.toJSONSchema(reportPlan, {
  target: 'draft-7',
});
export type CatalogReport = z.infer<typeof catalogReport>;
