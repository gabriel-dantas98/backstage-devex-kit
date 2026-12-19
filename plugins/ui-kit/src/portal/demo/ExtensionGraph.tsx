import { useEffect, useRef, useState } from 'react';
import { PlatformIcon } from '@devex-kit/backstage-plugin-ui-kit-react';
import { SearchBox } from './shared';
import { extensionTree, type Extension } from './extensionTree';
import './extensionGraph.css';

export function ExtensionGraph({
  nodes,
  root,
}: {
  nodes: Extension[];
  root: string;
}) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(new Set<string>());
  const [selection, select] = useState(root);
  const [zoom, scale] = useState<number>();
  const [size, resize] = useState({ width: 0, height: 0 });
  const container = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number }>();
  const graph = extensionTree(nodes, root, query, expanded);
  const fit = Math.min(1, size.width / graph.width, size.height / graph.height);
  const ratio =
    zoom ??
    (expanded.size === graph.groups.length && !query.trim()
      ? fit
      : Math.max(0.72, fit));
  const all = graph.groups.every(id => expanded.has(id));
  const current = graph.cards.find(c => c.key === selection)?.extension;
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      resize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );
    observer.observe(viewport.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const term = query.trim().toLowerCase();
    if (!term) return;
    const match =
      nodes.find(n => n.id.toLowerCase() === term) ??
      nodes.find(n => n.id.toLowerCase().includes(term));
    if (match) {
      select(match.id);
      Array.from(viewport.current?.querySelectorAll('button') ?? [])
        .find(el => el.dataset.key === match.id)
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [query, nodes]);
  function reset(value?: number) {
    scale(value);
    viewport.current?.scrollTo(0, 0);
  }
  function changeZoom(next: number) {
    const panel = viewport.current!;
    const center = (offset: number, span: number, extent: number) =>
      Math.min((offset + span / 2) / ratio, extent / 2 + offset / ratio) *
        next -
      span / 2;
    const x = center(panel.scrollLeft, panel.clientWidth, graph.width);
    const y = center(panel.scrollTop, panel.clientHeight, graph.height);
    scale(next);
    requestAnimationFrame(() => panel.scrollTo(x, y));
  }
  function activate(key: string, group: boolean) {
    if (!group) {
      select(key);
      return;
    }
    const next = new Set(expanded);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setExpanded(next);
    requestAnimationFrame(() => {
      const anchor = Array.from(
        viewport.current?.querySelectorAll('button') ?? [],
      ).find(el => el.dataset.key === key);
      anchor?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }
  return (
    <div ref={container} className="demo-panel dx-graph">
      <div className="dx-graph-bar">
        <SearchBox
          label="Find extension"
          value={query}
          onChange={value => {
            setQuery(value);
            reset();
          }}
        />
        <button
          type="button"
          className="hub-button"
          disabled={!!query.trim()}
          onClick={() => {
            setExpanded(new Set(all ? [] : graph.groups));
            reset();
          }}
        >
          {all ? 'Collapse groups' : 'Expand all'}
        </button>
        <button
          className="hub-button"
          type="button"
          aria-label="Zoom out"
          disabled={ratio <= 0.08}
          onClick={() => changeZoom(ratio / 1.3)}
        >
          <PlatformIcon name="minus" size={16} />
        </button>
        <span>{Math.round(100 * ratio)}%</span>
        <button
          className="hub-button"
          type="button"
          aria-label="Zoom in"
          disabled={ratio >= 2}
          onClick={() => changeZoom(ratio * 1.3)}
        >
          <PlatformIcon name="plus" size={16} />
        </button>
        <button
          className="hub-button"
          aria-label="Fit graph"
          type="button"
          disabled={!graph.cards.length}
          onClick={() => reset(fit)}
        >
          Fit
        </button>
        {document.fullscreenEnabled && (
          <button
            className="hub-button"
            type="button"
            aria-label="Toggle fullscreen"
            onClick={() =>
              document.fullscreenElement
                ? document.exitFullscreen()
                : container.current?.requestFullscreen()
            }
          >
            <PlatformIcon name="arrow-up-right" size={16} />
          </button>
        )}
      </div>
      <div
        className="dx-graph-view"
        ref={viewport}
        role="region"
        aria-label="Extension graph"
        onPointerDown={e => {
          if (
            e.pointerType !== 'mouse' ||
            e.button !== 0 ||
            (e.target as Element).closest('button')
          )
            return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            x: e.clientX + e.currentTarget.scrollLeft,
            y: e.clientY + e.currentTarget.scrollTop,
          };
        }}
        onPointerMove={e => {
          if (drag.current)
            e.currentTarget.scrollTo(
              drag.current.x - e.clientX,
              drag.current.y - e.clientY,
            );
        }}
        onLostPointerCapture={() => {
          drag.current = undefined;
        }}
      >
        {!graph.cards.length ? (
          <p role="status">No matching extensions.</p>
        ) : (
          <div
            style={{
              width: graph.width * ratio,
              height: graph.height * ratio,
              margin: 'auto',
              flexShrink: 0,
              overflow: 'clip',
            }}
          >
            <div
              className="dx-graph-stage"
              style={{
                width: graph.width,
                height: graph.height,
                transform: `scale(${ratio})`,
              }}
            >
              <svg width={graph.width} height={graph.height} aria-hidden="true">
                {graph.links.map(edge => (
                  <path
                    key={edge.to}
                    d={edge.d}
                    data-active={
                      selection === edge.from || selection === edge.to
                    }
                  />
                ))}
              </svg>
              {graph.cards.map(card => {
                const n = card.extension;
                const group = !!card.groupSize;
                const open = card.children.length > 0;
                return (
                  <button
                    key={card.key}
                    data-key={card.key}
                    type="button"
                    className="dx-graph-node"
                    title={card.label}
                    aria-label={
                      group
                        ? `${card.label} · ${card.groupSize} extensions`
                        : card.label
                    }
                    aria-expanded={group ? open : undefined}
                    aria-pressed={group ? undefined : selection === card.key}
                    aria-disabled={group && !!query.trim()}
                    onClick={() => {
                      if (!group || !query.trim()) activate(card.key, group);
                    }}
                    style={{
                      left: card.x,
                      top: card.y - 24,
                      width: card.width,
                    }}
                  >
                    <PlatformIcon name={group ? 'layers' : 'box'} size={15} />
                    <span>
                      {card.label}
                      <small>
                        {n?.plugin ?? `${card.groupSize} extensions`}
                      </small>
                    </span>
                    {group && (
                      <PlatformIcon name={open ? 'minus' : 'plus'} size={14} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <div className="dx-graph-info" role="status">
        {current ? (
          <>
            <strong>{current.id}</strong>
            <span>{current.state}</span>
            <span>Plugin · {current.plugin}</span>
            {current.parent && (
              <span>
                {current.parent} → {current.input}
              </span>
            )}
          </>
        ) : (
          <span>Select an extension to inspect it.</span>
        )}
      </div>
    </div>
  );
}
