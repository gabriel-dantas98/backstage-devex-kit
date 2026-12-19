import { useState } from 'react';
import { coreApis, useApi, type AppNode } from '@backstage/frontend-plugin-api';
import { extensionForest } from './extensionTree';
import { ExtensionGraph } from './ExtensionGraph';
import { Page, SearchBox, Sections, useSection } from './shared';

function ExtensionList({
  items,
}: {
  items: ReturnType<typeof extensionForest>['forest'];
}) {
  return (
    <ul className="demo-extension-list">
      {items.map(({ key, label, extension, children }) => (
        <li key={key}>
          <div className="demo-choice">
            <span>
              <strong>{label}</strong>
              <small>
                {extension?.input ?? 'Root'} · {extension?.plugin}
              </small>
              {extension?.refs?.map(ref => (
                <code key={ref}>{ref}</code>
              ))}
            </span>
            <span>{extension?.state}</span>
          </div>
          {children.length > 0 && <ExtensionList items={children} />}
        </li>
      ))}
    </ul>
  );
}
function inactiveState(node: AppNode) {
  return node.spec.disabled ? 'Disabled' : 'Inactive';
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
    refs: Array.from(node.instance?.getDataRefs() ?? [], ref => ref.id),
    state: node.instance ? 'Active' : inactiveState(node),
  }));
  const { forest } = extensionForest(nodes, tree.root.spec.id, query);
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
        <ExtensionGraph nodes={nodes} root={tree.root.spec.id} />
      )}
      {view === 'details' && (
        <>
          <SearchBox label="Find extension" value={query} onChange={setQuery} />
          <div className="demo-panel">
            <ExtensionList items={forest} />
            {!forest.length && <p>No matching extensions.</p>}
          </div>
        </>
      )}
      {view === 'text' && <pre className="demo-panel demo-code">{json}</pre>}
    </Page>
  );
}
