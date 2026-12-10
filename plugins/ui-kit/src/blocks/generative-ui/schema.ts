import { z } from 'zod';

export const toneSchema = z.enum([
  'neutral',
  'info',
  'success',
  'warning',
  'danger',
]);

export const uiActionSchema = z
  .object({
    type: z.string().min(1).max(80),
    payload: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

const children = z.array(z.unknown()).max(24);

export const cardNodeSchema = z.object({
  type: z.literal('card'),
  title: z.string().max(200).optional(),
  children,
});

export const stackNodeSchema = z.object({
  type: z.literal('stack'),
  direction: z.enum(['vertical', 'horizontal']).optional(),
  children,
});

export const gridNodeSchema = z.object({
  type: z.literal('grid'),
  columns: z.number().int().min(1).max(6).optional(),
  children,
});

export const statNodeSchema = z.object({
  type: z.literal('stat'),
  label: z.string().min(1).max(80),
  value: z.string().min(1).max(80),
  hint: z.string().max(120).optional(),
  tone: toneSchema.optional(),
});

export const tableNodeSchema = z.object({
  type: z.literal('table'),
  caption: z.string().max(200).optional(),
  columns: z.array(z.string().min(1).max(80)).min(1).max(8),
  rows: z.array(z.array(z.string().max(200)).max(8)).max(50),
});

export const badgeNodeSchema = z.object({
  type: z.literal('badge'),
  label: z.string().min(1).max(40),
  tone: toneSchema.optional(),
});

export const buttonNodeSchema = z.object({
  type: z.literal('button'),
  label: z.string().min(1).max(80),
  action: uiActionSchema,
});

export const progressNodeSchema = z.object({
  type: z.literal('progress'),
  label: z.string().min(1).max(80),
  value: z.number().min(0),
  max: z.number().positive().optional(),
});

export const alertNodeSchema = z.object({
  type: z.literal('alert'),
  tone: z.enum(['info', 'success', 'warning', 'danger']),
  title: z.string().max(120).optional(),
  message: z.string().min(1).max(500),
});

export const chartNodeSchema = z.object({
  type: z.literal('chart'),
  kind: z.enum(['line', 'bar', 'area', 'pie']),
  title: z.string().max(120).optional(),
  summary: z.string().min(1).max(400),
  series: z
    .array(
      z.object({
        key: z.string().min(1).max(40),
        label: z.string().min(1).max(80),
      }),
    )
    .min(1)
    .max(6),
  points: z
    .array(
      z.object({
        label: z.string().min(1).max(40),
        values: z.record(z.string(), z.number()),
      }),
    )
    .min(1)
    .max(24),
});

const entityRef = /^[a-z0-9-]+:[a-z0-9-]+\/[A-Za-z0-9._-]+$/;

export const entityLinkNodeSchema = z.object({
  type: z.literal('entityLink'),
  ref: z.string().regex(entityRef),
  label: z.string().max(120).optional(),
  href: z.string().max(500).optional(),
});

export const uiSpecSchema = z.object({
  type: z.literal('ui'),
  version: z.literal(1),
  root: z.unknown(),
});

export type UiSpec = z.infer<typeof uiSpecSchema>;
export type UiAction = z.infer<typeof uiActionSchema>;
export type CardNode = z.infer<typeof cardNodeSchema>;
export type StackNode = z.infer<typeof stackNodeSchema>;
export type GridNode = z.infer<typeof gridNodeSchema>;
export type StatNode = z.infer<typeof statNodeSchema>;
export type TableNode = z.infer<typeof tableNodeSchema>;
export type BadgeNode = z.infer<typeof badgeNodeSchema>;
export type ButtonNode = z.infer<typeof buttonNodeSchema>;
export type ProgressNode = z.infer<typeof progressNodeSchema>;
export type AlertNode = z.infer<typeof alertNodeSchema>;
export type ChartNode = z.infer<typeof chartNodeSchema>;
export type EntityLinkNode = z.infer<typeof entityLinkNodeSchema>;

export const parseUiSpec = (value: unknown) => uiSpecSchema.safeParse(value);

/** Catalog path built only from a validated `kind:namespace/name` ref. */
export const catalogPath = (ref: string): string | undefined => {
  const match = entityRef.exec(ref);
  if (!match) return undefined;
  const [kind, namespace, name] = match[0].split(/[:/]/);
  if (!kind || !namespace || !name) return undefined;
  return `/catalog/${namespace}/${kind}/${name}`;
};
