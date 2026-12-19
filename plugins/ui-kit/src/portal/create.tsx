import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ensureFont,
  PlatformIcon,
  ServiceScaffold,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import '../blocks/showcase/workspace.css';
import { Sections, useSection } from './demo/shared';
import { TemplateTools } from './demo/templates';
import './create.css';

export function CreateComponent() {
  const section = useSection('templates');
  const [tasks, setTasks] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(
        window.sessionStorage.getItem('devex.create.tasks') ?? '[]',
      );
      return Array.isArray(saved)
        ? saved.filter((s): s is string => typeof s === 'string')
        : [];
    } catch {
      return [];
    }
  });
  function recordDownload(filename: string, name: string) {
    const next = [`${name} · ${filename}`, ...tasks].slice(0, 20);
    setTasks(next);
    try {
      window.sessionStorage.setItem('devex.create.tasks', JSON.stringify(next));
    } catch {
      /* Private browsing can disable storage. */
    }
  }
  useEffect(() => ensureFont('inter'), []);
  return (
    <div className="hub-shell dx-portal-page">
      <div className="hub-body dx-create">
        <div className="hub-crumb">
          <Link className="hub-link" to="/catalog">
            <PlatformIcon name="layers" size={15} />
            Software catalog
          </Link>
          <PlatformIcon name="chevron-right" size={14} />
          New component
        </div>
        <div className="hub-heading">
          <h1>Create component</h1>
          <Link
            className="hub-button"
            to="/catalog?kind=Group"
            target="_blank"
            rel="noopener noreferrer"
          >
            <PlatformIcon name="users" size={16} />
            Find a team
            <PlatformIcon name="arrow-up-right" size={14} />
          </Link>
        </div>
        <Sections
          base="/create"
          items={{
            templates: 'Templates',
            tasks: 'Tasks',
            actions: 'Actions',
            edit: 'Template Editor',
            'templating-extensions': 'Templating Extensions',
          }}
        />
        {section === 'templates' ? (
          <>
            <p className="hub-sub">
              Choose a template and an existing team. Download each YAML file
              separately before leaving this page.
            </p>
            <ServiceScaffold
              onDownload={recordDownload}
              defaultName="refunds-api"
              defaultTeam="team-payments"
            />
            <section
              className="dx-create-guide"
              aria-labelledby="dx-create-next"
            >
              <h2 id="dx-create-next">After download</h2>
              <ol>
                <li>
                  <strong>Commit the descriptor</strong>
                  <p>
                    Add <code>catalog-info.yaml</code> to the root of your
                    service repository. Check the owner and lifecycle in your
                    pull request.
                  </p>
                </li>
                <li>
                  <strong>Register in Backstage</strong>
                  <p>
                    Once merged, submit the file URL through your catalog
                    importer or add it to <code>catalog.locations</code> if your
                    team manages the catalog in configuration.
                  </p>
                </li>
                <li>
                  <strong>Request infrastructure</strong>
                  <p>
                    Adapt <code>infrastructure-request.yaml</code> to your
                    platform’s schema and send it to the team that reviews
                    provisioning requests.
                  </p>
                </li>
              </ol>
              <details>
                <summary>
                  How do I register a component in this local demo?
                </summary>
                <p>
                  Check that the name is unique. Append a new YAML document to{' '}
                  <code>dev/catalog/entities.yaml</code> using <code>---</code>{' '}
                  on a separate line, followed by the contents of{' '}
                  <code>catalog-info.yaml</code>. Restart the dev backend and
                  look for the component in the{' '}
                  <Link className="hub-link" to="/catalog?kind=Component">
                    catalog
                  </Link>
                  .
                </p>
              </details>
            </section>
          </>
        ) : (
          <TemplateTools section={section} tasks={tasks} />
        )}
      </div>
    </div>
  );
}
