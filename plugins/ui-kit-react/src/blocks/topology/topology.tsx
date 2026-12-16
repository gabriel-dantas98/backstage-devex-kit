import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  layoutGraph,
  type TopologyNode,
  type TopologyGraph,
  type TopologyEdge,
} from './layout';
import './topology.css';

export { serviceGraph, deploymentGraph } from './examples';
export {
  layoutGraph,
  type TopologyEdge,
  type TopologyGraph,
  type TopologyNode,
} from './layout';

export interface TopologyProps {
  graph: TopologyGraph;
  onInspect?: (node: TopologyNode) => void;
}

const symbols: Record<
  TopologyNode['kind'] | 'fit' | 'plus' | 'minus' | 'arrow',
  string
> = {
  gateway: 'M2 12h7m-3-3 3 3-3 3M12 3h9v18h-9M16 8v8',
  service: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M7 5l9 5',
  database:
    'M4 6a8 3 0 1 0 16 0a8 3 0 1 0 -16 0M4 6v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
  queue: 'M3 5h18v4H3zM3 15h18v4H3zM7 7h.2M7 17h.2',
  source:
    'M6 3v13m0 0a3 3 0 1 0 0 6 3 3 0 1 0 0-6m0 0c0-6 12-1 12-8m0 0a3 3 0 1 0 0-6 3 3 0 1 0 0 6',
  build: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  test: 'M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M8 14h8',
  deploy:
    'M5 13l6-6q4-4 10-4 0 6-4 10l-6 6zM8 10H3l-1 5 4-1m8 2v5l-5 1 1-4m-4-1-3 4M15 8a1 1 0 1 0 1 1',
  fit: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
};
const Icon = ({ name }: { name: keyof typeof symbols }) => (
  <svg
    aria-hidden="true"
    width="17"
    height="17"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={symbols[name]} />
  </svg>
);

const Canvas = ({ graph, onInspect }: TopologyProps) => {
  const host = useRef<HTMLDivElement>(null);
  const marker = useId().replace(/:/g, '');
  const [width, setWidth] = useState(960);
  const [zoom, setZoom] = useState(1);
  const [selected, setSelected] = useState(graph.initialId);
  const drag = useRef<{ id: number; x: number; y: number } | undefined>(
    undefined,
  );
  const vertical = width < 710;
  const result = useMemo(() => {
    try {
      return layoutGraph(graph, vertical);
    } catch (error) {
      return error instanceof Error
        ? error.message
        : 'Unable to draw this graph.';
    }
  }, [graph, vertical]);
  const current = graph.nodes.find(n => n.id === selected) ?? graph.nodes[0];
  const visible = Boolean(current) && typeof result !== 'string';
  useEffect(() => {
    const view = host.current;
    if (!view || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width) setWidth(entry.contentRect.width);
    });
    observer.observe(view);
    return () => observer.disconnect();
  }, [visible]);
  // Preserve the offset from center when zooming a panned map.
  const previous = useRef({ zoom: 1, width: 0, height: 0 });
  useEffect(() => {
    const view = host.current;
    if (!view) return;
    const last = previous.current;
    const ratio = zoom / last.zoom;
    const offset = (
      scroll: number,
      size: number,
      before: number,
      after: number,
    ) => {
      const delta = scroll - Math.max(0, before - size) / 2;
      return zoom === 1 ? 0 : (after - size) / 2 + ratio * delta;
    };
    view.scrollLeft = offset(
      view.scrollLeft,
      view.clientWidth,
      last.width,
      view.scrollWidth,
    );
    view.scrollTop = offset(
      view.scrollTop,
      view.clientHeight,
      last.height,
      view.scrollHeight,
    );
    previous.current = {
      zoom,
      width: view.scrollWidth,
      height: view.scrollHeight,
    };
  }, [zoom, visible, width]);
  if (!current || typeof result === 'string')
    return (
      <p role="status">
        {typeof result === 'string' ? result : 'No nodes to display.'}
      </p>
    );
  const fit = Math.min(1, width / result.width, 528 / result.height);
  const scale = fit * zoom;
  const isActive = (edge: TopologyEdge) =>
    edge.from === current.id || edge.to === current.id;
  const connections = result.paths.filter(isActive);
  // Paint highlighted arrows last when several edges share a destination.
  const paths = result.paths
    .filter(edge => !isActive(edge))
    .concat(connections);
  const connected = new Set(connections.flatMap(({ from, to }) => [from, to]));
  const destinationNames = graph.nodes
    .filter(n => connections.some(p => p.from === current.id && p.to === n.id))
    .map(n => n.name);
  const height = Math.max(270, result.height * fit + 12);
  return (
    <section className="dx-topology" aria-label={graph.title}>
      <div className="dx-topology-bar">
        <strong>{graph.title}</strong>
        <div className="dx-topology-controls">
          <button
            type="button"
            title="Zoom out"
            aria-label="Zoom out"
            disabled={zoom <= 0.75}
            onClick={() => setZoom(zoom - 0.25)}
          >
            <Icon name="minus" />
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            title="Zoom in"
            aria-label="Zoom in"
            disabled={zoom >= 2}
            onClick={() => setZoom(zoom + 0.25)}
          >
            <Icon name="plus" />
          </button>
          <button
            type="button"
            title="Fit graph"
            aria-label="Fit graph"
            onClick={() => setZoom(1)}
          >
            <Icon name="fit" />
          </button>
        </div>
      </div>
      <div
        ref={host}
        className="dx-topology-viewport"
        style={{ height }}
        data-zoomed={zoom > 1}
        onPointerDown={event => {
          const el = event.currentTarget;
          if (
            event.pointerType !== 'mouse' ||
            event.button !== 0 ||
            (event.target as Element).closest('button')
          )
            return;
          el.setPointerCapture(event.pointerId);
          drag.current = {
            id: event.pointerId,
            x: event.clientX + el.scrollLeft,
            y: event.clientY + el.scrollTop,
          };
        }}
        onPointerMove={event => {
          const origin = drag.current;
          if (origin?.id !== event.pointerId) return;
          event.currentTarget.scrollLeft = origin.x - event.clientX;
          event.currentTarget.scrollTop = origin.y - event.clientY;
        }}
        onLostPointerCapture={() => {
          drag.current = undefined;
        }}
      >
        <div
          className="dx-topology-stage"
          style={{ width: result.width * scale, height: result.height * scale }}
        >
          <div
            className="dx-topology-map"
            style={{
              width: result.width,
              height: result.height,
              transform: `scale(${scale})`,
            }}
          >
            <svg
              aria-hidden="true"
              width={result.width}
              height={result.height}
              fill="none"
            >
              <defs>
                {['muted', 'active'].map(tone => (
                  <marker
                    key={tone}
                    id={marker + tone}
                    viewBox="0 0 8 8"
                    refX="3"
                    refY="4"
                    markerWidth="8"
                    markerHeight="8"
                    markerUnits="userSpaceOnUse"
                    orient="auto"
                  >
                    <path
                      className={`dx-edge-${tone}`}
                      d="M0 0l8 4-8 4z"
                      fill="currentColor"
                    />
                  </marker>
                ))}
              </defs>
              {paths.map(({ from, to, d }, i) => {
                const tone =
                  from === current.id || to === current.id ? 'active' : 'muted';
                return (
                  <path
                    key={i}
                    className={`dx-edge-${tone}`}
                    d={d}
                    stroke="currentColor"
                    strokeWidth={tone === 'active' ? 2 : 1.5}
                    strokeLinejoin="round"
                    markerEnd={`url(#${marker + tone})`}
                  />
                );
              })}
            </svg>
            {result.nodes.map(({ node, x, y }) => (
              <button
                type="button"
                className="dx-topology-node"
                key={node.id}
                style={{
                  left: x,
                  top: y,
                  width: result.nodeWidth,
                  height: result.nodeHeight,
                }}
                data-status={node.status}
                data-linked={connected.has(node.id)}
                aria-pressed={node === current}
                onClick={() => setSelected(node.id)}
              >
                <span className="dx-topology-node-title">
                  <Icon name={node.kind} />
                  <strong title={node.name}>{node.name}</strong>
                </span>
                <span className="dx-topology-metrics">
                  <span>{node.status}</span>
                  <code>{node.metric}</code>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="dx-topology-info">
        <div aria-live="polite">
          <strong>{current.name}</strong>
          <p>{current.description ?? current.status}</p>
          {destinationNames.length > 0 && (
            <small>Connects to {destinationNames.join(', ')}</small>
          )}
        </div>
        {onInspect && (
          <button type="button" onClick={() => onInspect(current)}>
            View logs <Icon name="arrow" />
          </button>
        )}
      </div>
    </section>
  );
};

export const Topology = (props: TopologyProps) => (
  <Canvas key={props.graph.title} {...props} />
);
