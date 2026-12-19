import { useState } from 'react';
import { coreApis, useApi, type AppNode } from '@backstage/frontend-plugin-api';
import { Page, SearchBox, Sections, useSection } from './shared';

function inactiveState(node: AppNode) {
  return node.spec.disabled ? 'Disabled' : 'Inactive';
}
function Branch({ node, level = 0 }: { node: AppNode; level?: number }) {
  const children = [...node.edges.attachments.values()].flat();
  const label = <code>{node.spec.id}</code>;
  if (!children.length) return <li>{label}</li>;
  return (
    <li>
      <details open={level < 2}>
        <summary>
          {label} <small>{children.length}</small>
        </summary>
        <ul>
          {children.map(child => (
            <Branch key={child.spec.id} node={child} level={level + 1} />
          ))}
        </ul>
      </details>
    </li>
  );
}

export function Visualizer() {
  const { tree } = useApi(coreApis.appTree).getTree();
  const view = useSection('tree');
  const [query, setQuery] = useState('');
  const [copy, setCopy] = useState('Copy as JSON');
  const nodes = Array.from(tree.nodes.values(), node => ({
    id: node.spec.id,
    plugin: node.spec.plugin.pluginId,
    parent: node.edges.attachedTo?.node.spec.id,
    input: node.edges.attachedTo?.input,
    state: node.instance ? 'Active' : inactiveState(node),
  }));
  const filtered = nodes.filter(n =>
    n.id.toLowerCase().includes(query.toLowerCase()),
  );
  const json = JSON.stringify(nodes, null, 2);
  return (
    <Page
      title="Visualizer"
      subtitle={`${nodes.length} extensions in this Backstage app. Configuration values are excluded.`}
      action={
        <button
          className="hub-button"
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(json);
              setCopy('Copied');
            } catch {
              setCopy('Copy unavailable');
            }
          }}
        >
          {copy}
        </button>
      }
    >
      <Sections
        base="/visualizer"
        items={{ tree: 'Tree', details: 'Detailed', text: 'Text' }}
      />
      {view === 'tree' && (
        <div className="demo-panel demo-tree">
          <ul>
            <Branch node={tree.root} />
          </ul>
        </div>
      )}
      {view === 'details' && (
        <>
          <SearchBox label="Find extension" value={query} onChange={setQuery} />
          <div className="demo-panel">
            {filtered.map(n => (
              <div className="demo-choice" key={n.id}>
                <span>
                  <strong>{n.id}</strong>
                  <small>
                    {n.parent ?? 'Root'} · {n.input ?? n.plugin}
                  </small>
                </span>
                <span>{n.state}</span>
              </div>
            ))}
            {!filtered.length && <p>No matching extensions.</p>}
          </div>
        </>
      )}
      {view === 'text' && <pre className="demo-panel demo-code">{json}</pre>}
    </Page>
  );
}
