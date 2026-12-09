import { Component, type ReactNode } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Flex,
  Grid,
  Text,
} from '@backstage/ui';
import { z } from 'zod';
import { Chart } from '../chart/chart';
import { DataTable } from '../data-table/data-table';
import { sanitizeHref } from '../markdown/sanitize-href';
import { Stat } from '../stat/stat';
import { UiFallback } from './fallback';
import {
  alertNodeSchema,
  badgeNodeSchema,
  buttonNodeSchema,
  cardNodeSchema,
  catalogPath,
  chartNodeSchema,
  entityLinkNodeSchema,
  gridNodeSchema,
  parseUiSpec,
  progressNodeSchema,
  stackNodeSchema,
  statNodeSchema,
  tableNodeSchema,
  type AlertNode,
  type BadgeNode,
  type ButtonNode,
  type CardNode,
  type ChartNode,
  type EntityLinkNode,
  type GridNode,
  type ProgressNode,
  type StackNode,
  type StatNode,
  type TableNode,
  type UiAction,
} from './schema';
import './generative-ui.css';

const MAX_DEPTH = 8;
const GRID_COLUMNS = ['1', '2', '3', '4', '5', '6'] as const;

export interface UiRenderContext {
  node: unknown;
  renderNode: (node: unknown) => ReactNode;
  onAction?: (action: UiAction, label: string) => void;
}

export interface UiExtension {
  type: string;
  schema: z.ZodType<unknown>;
  render: (ctx: UiRenderContext) => ReactNode;
}

class NodeBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  state = { failed: false };

  render() {
    if (this.state.failed) {
      return <UiFallback reason="This component failed to render" />;
    }
    return this.props.children;
  }
}

const childrenOf = (
  nodes: unknown[],
  renderNode: (node: unknown) => ReactNode,
) => nodes.map((node, index) => <div key={index}>{renderNode(node)}</div>);

const builtin = (): UiExtension[] => [
  {
    type: 'card',
    schema: cardNodeSchema,
    render: ctx => {
      const node = ctx.node as CardNode;
      return (
        <Card>
          {node.title ? (
            <CardHeader>
              <Text as="h3" variant="title-small" weight="bold">
                {node.title}
              </Text>
            </CardHeader>
          ) : null}
          <CardBody>
            <Flex direction="column" gap="3">
              {childrenOf(node.children, ctx.renderNode)}
            </Flex>
          </CardBody>
        </Card>
      );
    },
  },
  {
    type: 'stack',
    schema: stackNodeSchema,
    render: ctx => {
      const node = ctx.node as StackNode;
      return (
        <Flex
          direction={node.direction === 'horizontal' ? 'row' : 'column'}
          gap="3"
          align="start"
        >
          {childrenOf(node.children, ctx.renderNode)}
        </Flex>
      );
    },
  },
  {
    type: 'grid',
    schema: gridNodeSchema,
    render: ctx => {
      const node = ctx.node as GridNode;
      const columns = GRID_COLUMNS[(node.columns ?? 2) - 1] ?? '2';
      return (
        <Grid.Root columns={columns} gap="3">
          {node.children.map((child, index) => (
            <Grid.Item key={index}>{ctx.renderNode(child)}</Grid.Item>
          ))}
        </Grid.Root>
      );
    },
  },
  {
    type: 'stat',
    schema: statNodeSchema,
    render: ctx => {
      const node = ctx.node as StatNode;
      return (
        <Stat
          label={node.label}
          value={node.value}
          hint={node.hint}
          tone={node.tone}
        />
      );
    },
  },
  {
    type: 'table',
    schema: tableNodeSchema,
    render: ctx => {
      const node = ctx.node as TableNode;
      return (
        <DataTable
          columns={node.columns}
          rows={node.rows}
          caption={node.caption}
        />
      );
    },
  },
  {
    type: 'badge',
    schema: badgeNodeSchema,
    render: ctx => {
      const node = ctx.node as BadgeNode;
      return (
        <Badge className="dk-badge" data-tone={node.tone ?? 'neutral'}>
          {node.label}
        </Badge>
      );
    },
  },
  {
    type: 'button',
    schema: buttonNodeSchema,
    render: ctx => {
      const node = ctx.node as ButtonNode;
      return (
        <Button
          variant="secondary"
          onPress={() => ctx.onAction?.(node.action, node.label)}
        >
          {node.label}
        </Button>
      );
    },
  },
  {
    type: 'progress',
    schema: progressNodeSchema,
    render: ctx => {
      const node = ctx.node as ProgressNode;
      const max = node.max ?? 100;
      const pct = Math.max(0, Math.min(100, (node.value / max) * 100));
      return (
        <div
          className="dk-progress"
          role="progressbar"
          aria-valuenow={node.value}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-label={node.label}
        >
          <Text as="span" variant="body-x-small" color="secondary">
            {node.label}
          </Text>
          <div className="dk-progress-track">
            <div className="dk-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      );
    },
  },
  {
    type: 'alert',
    schema: alertNodeSchema,
    render: ctx => {
      const node = ctx.node as AlertNode;
      return (
        <Alert
          status={node.tone}
          icon
          title={node.title}
          description={node.message}
        />
      );
    },
  },
  {
    type: 'chart',
    schema: chartNodeSchema,
    render: ctx => {
      const node = ctx.node as ChartNode;
      return (
        <Chart
          kind={node.kind}
          title={node.title}
          summary={node.summary}
          series={node.series}
          points={node.points}
        />
      );
    },
  },
  {
    type: 'entityLink',
    schema: entityLinkNodeSchema,
    render: ctx => {
      const node = ctx.node as EntityLinkNode;
      const label = node.label ?? node.ref;
      const external = sanitizeHref(node.href);
      const href = external ?? catalogPath(node.ref);
      if (!href) return <span>{label}</span>;
      return (
        <a
          href={href}
          rel="noopener noreferrer"
          {...(external ? { target: '_blank' } : {})}
        >
          {label}
        </a>
      );
    },
  },
];

const registryFor = (extensions?: readonly UiExtension[]) => {
  const map = new Map<string, UiExtension>();
  for (const item of builtin()) map.set(item.type, item);
  for (const item of extensions ?? []) map.set(item.type, item);
  return map;
};

const renderNode = (
  node: unknown,
  registry: Map<string, UiExtension>,
  onAction: UiRenderContext['onAction'],
  depth: number,
): ReactNode => {
  if (depth > MAX_DEPTH) return <UiFallback reason="UI spec is too deep" />;
  if (typeof node !== 'object' || node === null || Array.isArray(node)) {
    return <UiFallback reason="Invalid component" />;
  }
  const type = (node as { type?: unknown }).type;
  if (typeof type !== 'string')
    return <UiFallback reason="Invalid component" />;
  const extension = registry.get(type);
  if (!extension) return <UiFallback reason={`Unknown component: ${type}`} />;
  const parsed = extension.schema.safeParse(node);
  if (!parsed.success) return <UiFallback reason="Invalid component" />;
  const next = (child: unknown) =>
    renderNode(child, registry, onAction, depth + 1);
  return (
    <NodeBoundary>
      {extension.render({ node: parsed.data, renderNode: next, onAction })}
    </NodeBoundary>
  );
};

export interface GenerativeUiProps {
  spec: unknown;
  extensions?: readonly UiExtension[];
  onAction?: (action: UiAction, label: string) => void;
}

/** Whitelisted declarative UI. Unknown nodes fall back. Actions are data. */
export const GenerativeUi = ({
  spec,
  extensions,
  onAction,
}: GenerativeUiProps) => {
  const parsed = parseUiSpec(spec);
  if (!parsed.success) return <UiFallback reason="Invalid UI spec" />;
  return (
    <div className="dk-ui" data-testid="generative-ui">
      {renderNode(parsed.data.root, registryFor(extensions), onAction, 0)}
    </div>
  );
};
