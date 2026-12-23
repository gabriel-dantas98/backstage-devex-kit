import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  PlatformIcon,
  type PlatformIconName,
  IconGallery,
  PlatformElements,
  ServiceGrid,
  MetricsChart,
  LogViewer,
  TraceWaterfall,
  Topology,
  serviceGraph,
  deploymentGraph,
  QualityReport,
  PullRequestPreview,
  DiffViewer,
  samplePullRequest,
  TextEditor,
  YamlViewer,
  ServiceScaffold,
  MarkdownView,
  ThemeShowcase,
  GenerativeUi,
  CicdTable,
  PipelinesSummary,
  mockPipelineRuns,
  BOT_AVATAR_PRESETS,
  BotAvatarArt,
  Chart,
  type ChartKind,
  iconNames,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import { Frame } from './common';
import { manifest, runbook } from './fixtures';
import { showcaseSpec } from './example';

const costs = {
  title: 'Compute cost',
  summary: 'Daily compute spend in US dollars.',
  series: [{ key: 'usd', label: 'USD' }],
  points: [120, 135, 105, 182, 142, 72, 68].map((usd, i) => ({
    label: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
    values: { usd },
  })),
};
function Charts() {
  const [kind, setKind] = useState<ChartKind>('bar');
  return (
    <div className="hub-side">
      <div className="hub-switch">
        {(['bar', 'line', 'area', 'pie'] as const).map(k => (
          <button
            type="button"
            key={k}
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
          >
            {k}
          </button>
        ))}
      </div>
      <Chart {...costs} kind={kind} />
    </div>
  );
}

interface Example {
  id: string;
  name: string;
  icon: PlatformIconName;
  description: string;
  imports: string;
  jsx: string;
  preview: ReactNode;
}
function example(
  id: string,
  name: string,
  icon: PlatformIconName,
  description: string,
  imports: string,
  preview: ReactNode,
  jsx = `<${imports} />`,
): Example {
  return { id, name, icon, description, imports, preview, jsx };
}
const sections = [
  {
    name: 'Catalog',
    items: [
      example(
        'services',
        'Service grid',
        'grid',
        'Search by service, owner or version. Filter by health and expand a card.',
        'ServiceGrid',
        <ServiceGrid />,
      ),
      example(
        'scaffold',
        'New service',
        'plus',
        'Generate a Backstage catalog entry and an infrastructure request.',
        'ServiceScaffold',
        <ServiceScaffold />,
      ),
      example(
        'topology',
        'Service map',
        'network',
        'Select a dependency to inspect its health, traffic and consumers.',
        'Topology, serviceGraph',
        <Topology graph={serviceGraph} />,
        '<Topology graph={serviceGraph} />',
      ),
    ],
  },
  {
    name: 'Observability',
    items: [
      example(
        'metrics',
        'Metrics chart',
        'activity',
        'Explore request latency and traffic over a shared time range.',
        'MetricsChart',
        <MetricsChart />,
      ),
      example(
        'logs',
        'Log viewer',
        'logs',
        'Filter a simulated stream by level, search for 504 and inspect the request metadata.',
        'LogViewer',
        <LogViewer />,
      ),
      example(
        'trace',
        'Trace waterfall',
        'layers',
        'Locate the slowest span and inspect OpenTelemetry attributes.',
        'TraceWaterfall',
        <TraceWaterfall />,
      ),
      example(
        'charts',
        'Chart variants',
        'chart',
        'Compare compute costs as a bar, line, area or pie chart.',
        'Chart',
        <Charts />,
        `<Chart kind="bar" {...${JSON.stringify(costs, null, 2)}} />`,
      ),
    ],
  },
  {
    name: 'Delivery',
    items: [
      example(
        'review',
        'Pull request',
        'pull-request',
        'Review the proposal, checks and file changes before approving.',
        'PullRequestPreview, samplePullRequest',
        <PullRequestPreview pullRequest={samplePullRequest} />,
        '<PullRequestPreview pullRequest={samplePullRequest} />',
      ),
      example(
        'diff',
        'File diff',
        'diff',
        'Compare a patch side by side or in a unified view.',
        'DiffViewer, samplePullRequest',
        <DiffViewer files={samplePullRequest.files} defaultMode="split" />,
        '<DiffViewer files={samplePullRequest.files} defaultMode="split" />',
      ),
      example(
        'quality',
        'Test results',
        'shield',
        'Inspect flaky tests, retries and readiness checks.',
        'QualityReport',
        <QualityReport />,
      ),
      example(
        'rollout',
        'Deployment graph',
        'deploy',
        'Follow a rollout through parallel CI checks, canary and approval.',
        'Topology, deploymentGraph',
        <Topology graph={deploymentGraph} />,
        '<Topology graph={deploymentGraph} />',
      ),
      example(
        'cicd',
        'Pipeline runs',
        'pipeline',
        'Find a failed run by branch, status or commit.',
        'CicdTable',
        <CicdTable runs={mockPipelineRuns} demo />,
        '<CicdTable runs={runs} />',
      ),
      example(
        'widget',
        'Pipeline summary',
        'clock',
        'Embed recent runs in a team homepage.',
        'PipelinesSummary',
        <PipelinesSummary runs={mockPipelineRuns} />,
        '<PipelinesSummary runs={runs} />',
      ),
    ],
  },
  {
    name: 'Documents',
    items: [
      example(
        'yaml',
        'YAML viewer',
        'yaml',
        'Read a Kubernetes deployment and inspect its JSON representation.',
        'YamlViewer',
        <YamlViewer value={manifest} />,
        `<YamlViewer value={${JSON.stringify(manifest)}} />`,
      ),
      example(
        'editor',
        'Text editor',
        'code',
        'Edit the YAML draft locally and check the syntax before copying.',
        'TextEditor',
        <TextEditor language="yaml" defaultValue={manifest} />,
        `<TextEditor language="yaml" defaultValue={${JSON.stringify(
          manifest,
        )}} />`,
      ),
      example(
        'notes',
        'Runbook editor',
        'book',
        'Draft Markdown and switch to its rendered preview.',
        'TextEditor',
        <TextEditor language="markdown" defaultValue={runbook} />,
        `<TextEditor language="markdown" defaultValue={${JSON.stringify(
          runbook,
        )}} />`,
      ),
      example(
        'markdown',
        'Markdown',
        'file',
        'Render a runbook with safe links and formatted steps.',
        'MarkdownView',
        <MarkdownView markdown={runbook} />,
        `<MarkdownView markdown={${JSON.stringify(runbook)}} />`,
      ),
    ],
  },
  {
    name: 'Foundations',
    items: [
      example(
        'icons',
        'Icon pack',
        'box',
        `Search ${iconNames.length} SVG icons, try four sizes and copy the JSX.`,
        'IconGallery',
        <IconGallery />,
      ),
      example(
        'elements',
        'Elements',
        'layers',
        'Try tooltips, status pills, badges, copy tokens and segmented buttons.',
        'PlatformElements',
        <PlatformElements />,
      ),
      example(
        'avatars',
        'Bot avatars',
        'bot',
        'Compare pixel avatars in their thinking state.',
        'BOT_AVATAR_PRESETS, BotAvatarArt',
        <div className="hub-avatars">
          {BOT_AVATAR_PRESETS.map(p => (
            <div key={p.id}>
              <BotAvatarArt preset={p.id} size={52} state="thinking" />
              {p.id}
            </div>
          ))}
        </div>,
        '<>{BOT_AVATAR_PRESETS.map(p => <BotAvatarArt key={p.id} preset={p.id} size={52} state="thinking" />)}</>',
      ),
      example(
        'generative',
        'Generative UI',
        'sparkles',
        'Render a dashboard of cards, charts, stats and tables from a validated spec.',
        'GenerativeUi',
        <GenerativeUi spec={showcaseSpec} />,
        `<GenerativeUi spec={${JSON.stringify(showcaseSpec, null, 2)}} />`,
      ),
      example(
        'theme',
        'Theme controls',
        'palette',
        'Test colors, fonts, density and contrast.',
        'ThemeShowcase',
        <ThemeShowcase />,
      ),
    ],
  },
];
const all = sections.flatMap(group => group.items);
function ExamplePane({ item }: { item: Example }) {
  const [code, show] = useState(false);
  const [message, setMessage] = useState('');
  const snippet = `import { ${item.imports} } from '@devex-kit/backstage-plugin-ui-kit-react';\n\nexport const Example = () => (\n  ${item.jsx}\n);\n`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setMessage('Copied');
    } catch {
      show(true);
      setMessage('Select code to copy');
    }
  }
  return (
    <div className="hub-example">
      <div className="hub-heading">
        <h1>{item.name}</h1>
        <div className="hub-switch">
          {['Preview', 'Code'].map((tab, index) => (
            <button
              key={tab}
              type="button"
              aria-pressed={code === Boolean(index)}
              onClick={() => show(Boolean(index))}
            >
              <PlatformIcon name={index ? 'code' : 'eye'} size={15} />
              {tab}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="hub-button"
          onClick={() => void copy()}
        >
          <PlatformIcon name="copy" size={15} />
          <span aria-live="polite">{message || 'Copy JSX'}</span>
        </button>
      </div>
      <p className="hub-sub">{item.description}</p>
      {code && (
        <pre className="hub-code">
          <code>{snippet}</code>
        </pre>
      )}
      <div hidden={code}>{item.preview}</div>
    </div>
  );
}
export function Gallery({ onOpen }: { onOpen?: () => void }) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useSearchParams();
  const active = all.find(item => item.id === query.get('example')) ?? all[0];
  const groups = sections
    .map(section => ({
      ...section,
      items: section.items.filter(item =>
        [section.name, item.name, item.imports, item.description]
          .join(' ')
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
      ),
    }))
    .filter(section => section.items.length > 0);
  return (
    <Frame
      title="UI Showcase"
      action="Developer hub"
      icon="layers"
      onClick={onOpen}
    >
      <div className="hub-gallery">
        <nav className="hub-nav" aria-label="Examples">
          <label className="hub-search">
            <PlatformIcon name="search" size={16} />
            <input
              type="search"
              aria-label="Find example"
              placeholder={`Search ${all.length} examples`}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </label>
          <div>
            {groups.map(group => (
              <div key={group.name}>
                <h2>{group.name}</h2>
                {group.items.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active === item ? 'page' : undefined}
                    onClick={() => setQuery({ example: item.id })}
                  >
                    <PlatformIcon name={item.icon} size={16} />
                    {item.name}
                  </button>
                ))}
              </div>
            ))}
            {!groups.length && <p role="status">No matching examples</p>}
          </div>
        </nav>
        <ExamplePane key={active.id} item={active} />
      </div>
    </Frame>
  );
}
