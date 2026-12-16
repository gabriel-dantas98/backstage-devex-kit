export interface TopologyNode {
  id: string;
  name: string;
  kind:
    | 'gateway'
    | 'service'
    | 'database'
    | 'queue'
    | 'source'
    | 'build'
    | 'test'
    | 'deploy';
  status: 'healthy' | 'degraded' | 'failed' | 'running' | 'pending' | 'passed';
  metric?: string;
  description?: string;
}

export interface TopologyEdge {
  from: string;
  to: string;
}

export interface TopologyGraph {
  title: string;
  nodes: readonly TopologyNode[];
  edges: readonly TopologyEdge[];
  initialId?: string;
}

/** Rank a DAG by longest path. Stable sibling order follows the input. */
function rank(graph: TopologyGraph) {
  const links = new Map<string, string[]>();
  const incoming = new Map<string, number>();
  const levels = new Map<string, number>();
  for (const { id } of graph.nodes) {
    if (links.has(id)) throw new Error('Each node must have a unique ID.');
    links.set(id, []);
    incoming.set(id, 0);
    levels.set(id, 0);
  }
  for (const { from, to } of graph.edges) {
    const outgoing = links.get(from);
    const count = incoming.get(to);
    if (!outgoing || count === undefined)
      throw new Error('A connection references an unknown node.');
    outgoing.push(to);
    incoming.set(to, count + 1);
  }
  const ready = graph.nodes
    .filter(n => incoming.get(n.id) === 0)
    .map(n => n.id);
  for (const id of ready) {
    for (const to of links.get(id)!) {
      levels.set(to, Math.max(levels.get(to)!, levels.get(id)! + 1));
      const left = incoming.get(to)! - 1;
      incoming.set(to, left);
      if (left === 0) ready.push(to);
    }
  }
  if (ready.length !== graph.nodes.length)
    throw new Error('This diagram requires a graph without cycles.');
  const layers: TopologyNode[][] = [];
  for (const node of graph.nodes) {
    (layers[levels.get(node.id)!] ??= []).push(node);
  }
  return layers;
}

/** Lay out the same graph left to right or top to bottom without rotating text. */
export function layoutGraph(graph: TopologyGraph, vertical = false) {
  const layers = rank(graph);
  const nodeWidth = vertical ? 152 : 180;
  const nodeHeight = 78;
  const depth = vertical ? nodeHeight : nodeWidth;
  const breadth = vertical ? nodeWidth : nodeHeight;
  const gap = vertical ? 42 : 62;
  const sideGap = vertical ? 14 : 32;
  const padding = vertical ? 14 : 24;
  const rows = layers.reduce((max, layer) => Math.max(max, layer.length), 1);
  const length = Math.max(1, layers.length) * (depth + gap) - gap + padding * 2;
  const span = rows * (breadth + sideGap) - sideGap + padding * 2;
  const positions = new Map<string, { u: number; v: number; level: number }>();
  const nodes = layers.flatMap((layer, level) =>
    layer.map((node, index) => {
      const u = padding + level * (depth + gap);
      const v =
        padding + ((rows - layer.length) / 2 + index) * (breadth + sideGap);
      positions.set(node.id, { u, v: v + breadth / 2, level });
      return { node, x: vertical ? v : u, y: vertical ? u : v };
    }),
  );
  const pt = (u: number, v: number) => (vertical ? `${v},${u}` : `${u},${v}`);
  const paths = graph.edges.map(({ from, to }) => {
    const a = positions.get(from)!;
    const b = positions.get(to)!;
    const start = a.u + depth;
    const mid = start + gap / 2;
    const end = b.u - 5;
    // Bypass intermediate layers through the outer gutter.
    const d =
      b.level - a.level > 1
        ? `M${pt(start, a.v)} L${pt(mid, a.v)} L${pt(mid, padding / 2)} L${pt(
            end - gap / 2,
            padding / 2,
          )} L${pt(end - gap / 2, b.v)} L${pt(end, b.v)}`
        : `M${pt(start, a.v)} C${pt(mid, a.v)} ${pt(mid, b.v)} ${pt(end, b.v)}`;
    return { from, to, d };
  });
  return {
    nodes,
    paths,
    nodeWidth,
    nodeHeight,
    width: vertical ? span : length,
    height: vertical ? length : span,
  };
}
