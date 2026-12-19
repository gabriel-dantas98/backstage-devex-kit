import { useState } from 'react';
import { Link } from 'react-router-dom';
import { YamlViewer } from '@devex-kit/backstage-plugin-ui-kit-react';

const example = [
  'apiVersion: backstage.io/v1alpha1',
  'kind: Component',
  'metadata:',
  '  name: ${{ values.name }}',
  'spec:',
  '  type: service',
  '  lifecycle: experimental',
  '  owner: group:default/${{ values.team }}',
].join('\n');

function Editor() {
  const [draft, setDraft] = useState(example);
  const preview = draft
    .replaceAll('${{ values.name }}', 'refunds-api')
    .replaceAll('${{ values.team }}', 'team-payments');
  return (
    <div className="dx-demo">
      <p>
        Preview local substitutions for refunds-api and team-payments. No
        actions are executed.
      </p>
      <div className="demo-grid">
        <textarea
          aria-label="Template YAML"
          spellCheck={false}
          value={draft}
          onChange={e => setDraft(e.target.value)}
        />
        <YamlViewer filename="catalog-info.yaml" value={preview} />
      </div>
      <div className="demo-controls">
        <button
          type="button"
          className="hub-button"
          onClick={() => setDraft(example)}
        >
          Reset example
        </button>
        <a
          className="hub-button primary"
          download="template.yaml"
          href={`data:application/yaml;charset=utf-8,${encodeURIComponent(
            draft,
          )}`}
        >
          Download template
        </a>
      </div>
    </div>
  );
}

export function TemplateTools({
  section,
  tasks,
}: {
  section: string;
  tasks: string[];
}) {
  if (section === 'edit') return <Editor />;
  if (section === 'tasks')
    return (
      <section className="dx-demo">
        <h2>Local tasks</h2>
        <p>Download requests in this tab. No services are provisioned.</p>
        {!tasks.length ? (
          <Link to="/create/templates" className="hub-link">
            Choose a template
          </Link>
        ) : (
          <ol>
            {tasks.map((task, i) => (
              <li key={tasks.length - i}>{task}</li>
            ))}
          </ol>
        )}
      </section>
    );
  const actions = section === 'actions';
  const items = actions
    ? [
        [
          'catalog-info.yaml',
          'Generate a Component descriptor with its owner, workload type and lifecycle.',
        ],
        [
          'infrastructure-request.yaml',
          'Prepare a review request with the Terraform module and environment.',
        ],
      ]
    : [
        [
          '${{ values.name }}',
          'Substitute the component name, for example refunds-api.',
        ],
        [
          '${{ values.team }}',
          'Substitute the owning team, for example team-payments.',
        ],
      ];
  return (
    <div className="dx-demo">
      <div className="demo-panel">
        {items.map(([title, detail]) => (
          <div className="demo-choice" key={title}>
            <span>
              <strong>{title}</strong>
              <small>{detail}</small>
            </span>
          </div>
        ))}
      </div>
      <Link
        to={actions ? '/create/templates' : '/create/edit'}
        className="hub-link"
      >
        {actions ? 'Choose a template' : 'Open template editor'}
      </Link>
    </div>
  );
}
