import { useId, useState } from 'react';
import { TextField } from '@backstage/ui';
import { YamlViewer } from '../code-editor/code-editor';
import {
  buildManifests,
  environments,
  identifierError,
  templates,
  type ServiceDefinition,
} from './manifests';
import './scaffold.css';

export interface ServiceScaffoldProps {
  onDownload?: (filename: string, service: string) => void;
  defaultName?: string;
  defaultTeam?: string;
  defaultTemplate?: ServiceDefinition['template'];
  defaultEnvironment?: ServiceDefinition['environment'];
}

const fileLabels = {
  'catalog-info.yaml': 'Catalog',
  'infrastructure-request.yaml': 'Infrastructure',
};

const paths = {
  'http-api': 'm8 6-6 6 6 6M16 6l6 6-6 6M14 3l-4 18',
  'queue-worker': 'M3 4h18v6H3zM3 14h18v6H3zM6 7h1m-1 10h1',
  'scheduled-job': 'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 6v6l4 2',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
};

const Icon = ({ name }: { name: keyof typeof paths }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={paths[name]} />
  </svg>
);

const templateKeys = Object.keys(templates) as Array<keyof typeof templates>;
const files = Object.keys(fileLabels) as Array<keyof typeof fileLabels>;

export const ServiceScaffold = ({
  onDownload,
  defaultName = 'payments-api',
  defaultTeam = 'team-payments',
  defaultTemplate = 'http-api',
  defaultEnvironment = 'development',
}: ServiceScaffoldProps) => {
  const id = useId();
  const [name, setName] = useState(defaultName);
  const [team, setTeam] = useState(defaultTeam);
  const [template, setTemplate] = useState(defaultTemplate);
  const [environment, setEnvironment] = useState(defaultEnvironment);
  const [filename, setFilename] =
    useState<keyof typeof fileLabels>('catalog-info.yaml');
  const drafts = buildManifests({ name, team, template, environment });
  const inputs = [
    { label: 'Service name', value: name, change: setName },
    { label: 'Owning team', value: team, change: setTeam },
  ];

  return (
    <section aria-label="Service scaffold" className="dk-scaffold">
      <div className="dk-scaffold-fields">
        <fieldset>
          <legend>Service template</legend>
          <div className="dk-scaffold-templates">
            {templateKeys.map(key => (
              <label key={key}>
                <input
                  type="radio"
                  name={`${id}-template`}
                  checked={template === key}
                  onChange={() => setTemplate(key)}
                />
                <Icon name={key} />
                <span>
                  {templates[key].title}
                  <small>{templates[key].description}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {inputs.map(({ label, value, change }) => {
          const error = identifierError(value);
          return (
            <TextField
              key={label}
              label={label}
              value={value}
              onChange={change}
              autoComplete="off"
              isInvalid={Boolean(error)}
              description={error}
            />
          );
        })}
        <fieldset>
          <legend>Environment</legend>
          <div className="dk-scaffold-environments">
            {environments.map(env => (
              <label key={env}>
                <input
                  type="radio"
                  name={`${id}-environment`}
                  checked={environment === env}
                  onChange={() => setEnvironment(env)}
                />
                {env}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="dk-scaffold-output">
        <div className="dk-scaffold-toolbar">
          <div role="group" aria-label="Generated files">
            {files.map(file => (
              <button
                type="button"
                key={file}
                aria-pressed={filename === file}
                onClick={() => setFilename(file)}
              >
                {fileLabels[file]}
              </button>
            ))}
          </div>
          {drafts && (
            <a
              href={`data:application/yaml;charset=utf-8,${encodeURIComponent(
                drafts[filename],
              )}`}
              onClick={() => onDownload?.(filename, name)}
              download={filename}
            >
              <Icon name="download" /> Download YAML
            </a>
          )}
        </div>
        {drafts ? (
          <YamlViewer
            key={filename}
            filename={filename}
            value={drafts[filename]}
          />
        ) : (
          <div role="status" className="dk-scaffold-empty">
            Check the service details to preview and download these files.
          </div>
        )}
        <div className="dk-scaffold-note">
          Local drafts only. Downloading these files does not register a service
          or run Terraform.
        </div>
      </div>
    </section>
  );
};
