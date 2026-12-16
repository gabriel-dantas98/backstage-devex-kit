import { ServiceDirectory } from './connected';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  PlatformIcon,
  type PlatformIconName,
  StatusPill,
  CopyToken,
  ServiceGrid,
  ServiceCard,
  demoServices,
  MetricsChart,
  LogViewer,
  TraceWaterfall,
  Topology,
  serviceGraph,
  deploymentGraph,
  QualityReport,
  PullRequestPreview,
  samplePullRequest,
  TextEditor,
  ServiceScaffold,
  type Service,
  demoMetrics,
  demoLogs,
} from '@devex-kit/backstage-plugin-ui-kit-react';
import { Frame } from './common';
import { manifest, runbook } from './fixtures';

const panels = {
  overview: ['Overview', 'grid'],
  logs: ['Logs', 'logs'],
  trace: ['Trace', 'activity'],
  topology: ['Topology', 'network'],
  delivery: ['Delivery', 'pipeline'],
  changes: ['Pull request', 'pull-request'],
  quality: ['Tests', 'shield'],
  yaml: ['YAML', 'yaml'],
  runbook: ['Runbook', 'book'],
} as const satisfies Record<string, readonly [string, PlatformIconName]>;
type Panel = keyof typeof panels;
const tabs = Object.keys(panels) as Panel[];
type Page = Panel | 'catalog' | 'create';
const payment = demoServices[0];
const latest = demoMetrics[demoMetrics.length - 1];
const timeout = demoLogs.find(log => log.message.includes('504'));
const evidence = [
  `Investigate ${payment.name} ${payment.version} · ${payment.environment} · team ${payment.owner}.`,
  `p95 ${latest.latencyMs} ms at 14:30 UTC, objective 300 ms.`,
  `${timeout?.message} · trace ${timeout?.metadata?.trace_id}.`,
  'Summarize impact, identify missing evidence and suggest the next read-only check.',
].join('\n');

function Overview({ open }: { open: (panel: Panel) => void }) {
  const actions: [Panel, string, string][] = [
    ['changes', 'Review checkout retries', 'GitHub · #1842'],
    ['quality', 'Inspect test retries', 'CI · checks'],
    ['topology', 'Explore dependencies', 'Service map'],
    ['runbook', 'Read the runbook', 'Markdown'],
  ];
  return (
    <>
      <div className="hub-alert">
        <PlatformIcon name="warning" size={19} />
        <div>
          <strong>High request latency</strong>{' '}
          <span>
            p95 reached {latest.latencyMs} ms, above the 300 ms objective.
          </span>
        </div>
        <button className="hub-link" type="button" onClick={() => open('logs')}>
          Inspect logs <PlatformIcon name="chevron-right" size={15} />
        </button>
      </div>
      <div className="hub-split">
        <MetricsChart title="Request performance" />
        <section className="hub-side">
          <h2>
            <PlatformIcon name="box" />
            Workload
          </h2>
          <dl>
            <dt>Cluster</dt>
            <dd>prod-us-east-1</dd>
            <dt>Namespace</dt>
            <dd>payments</dd>
            <dt>Replicas</dt>
            <dd>
              <span className="hub-pods">
                <i />
                <i />
                <i />
              </span>{' '}
              3 / 3 ready
            </dd>
            <dt>Image</dt>
            <dd>
              <CopyToken value={payment.version} />
            </dd>
            <dt>Git revision</dt>
            <dd>
              <CopyToken value="a1b2c3d" />
            </dd>
          </dl>
          <div className="hub-footer">
            <button
              className="hub-link"
              type="button"
              onClick={() => open('delivery')}
            >
              <PlatformIcon name="deploy" size={16} />
              Argo CD
            </button>
            <button
              className="hub-link"
              type="button"
              onClick={() => open('yaml')}
            >
              <PlatformIcon name="file" size={16} />
              Manifest
            </button>
          </div>
        </section>
      </div>
      <div className="hub-actions">
        {actions.map(([key, label, hint]) => (
          <button key={key} type="button" onClick={() => open(key)}>
            <PlatformIcon name={panels[key][1]} />
            <span>
              {label}
              <small>{hint}</small>
            </span>
            <PlatformIcon name="chevron-right" size={14} />
          </button>
        ))}
      </div>
    </>
  );
}

function Catalog({ go }: { go: (page: Page) => void }) {
  const [selected, select] = useState<Service>();
  return (
    <>
      <div className="hub-heading">
        <h1>Service catalog</h1>
        <button
          type="button"
          className="hub-button primary"
          onClick={() => go('create')}
        >
          <PlatformIcon name="plus" />
          New service
        </button>
      </div>
      <p className="hub-sub">
        Demo catalog · Full operational data is available for payments-api.
      </p>
      {selected && (
        <div className="hub-focus">
          <button
            type="button"
            className="hub-link"
            onClick={() => select(undefined)}
          >
            Close details <PlatformIcon name="close" />
          </button>
          <ServiceCard service={selected} />
          <p>
            {selected.description} · Team {selected.owner}
          </p>
        </div>
      )}
      <ServiceGrid
        onSelect={service => {
          if (service.name === payment.name) go('overview');
          else select(service);
        }}
      />
    </>
  );
}

export function ServicePage({
  onExplore,
  onInvestigate,
}: {
  onExplore?: () => void;
  onInvestigate?: (text: string) => void;
}) {
  const [params, setParams] = useSearchParams();
  const [yaml, setYaml] = useState(manifest);
  const [missing, setMissing] = useState('');
  const [notes, setNotes] = useState(runbook);
  const view = params.get('view');
  const current = tabs.find(t => t === view) ?? 'overview';
  const go = (next: Page) => {
    setMissing('');
    setParams({ view: next });
  };
  const catalog = (
    <button type="button" className="hub-link" onClick={() => go('catalog')}>
      <PlatformIcon name="grid" size={15} />
      Service catalog
    </button>
  );
  const inspect = (target: Panel, label: string) => (
    <button className="hub-link" type="button" onClick={() => go(target)}>
      {label} <PlatformIcon name="chevron-right" size={15} />
    </button>
  );
  function detail() {
    switch (current) {
      case 'overview':
        return <Overview open={go} />;
      case 'logs':
        return (
          <>
            <div className="hub-context">
              Loki · checkout path · simulated stream{' '}
              {inspect('trace', 'Trace ea1d0c44')}
            </div>
            {missing && (
              <p role="status">
                Trace {missing} is outside this demo. Select the 504 request to
                inspect its trace.
              </p>
            )}
            <LogViewer
              onTrace={id => {
                if (id === 'ea1d0c44') go('trace');
                else setMissing(id);
              }}
            />
          </>
        );
      case 'trace':
        return (
          <>
            <div className="hub-context">
              OpenTelemetry · 504 from POST /v1/authorize{' '}
              {inspect('runbook', 'Open runbook')}
            </div>
            <TraceWaterfall onViewLogs={() => go('logs')} />
          </>
        );
      case 'topology':
        return <Topology graph={serviceGraph} />;
      case 'delivery':
        return (
          <>
            <div className="hub-context">
              Argo CD · candidate rollout from main{' '}
              {inspect('yaml', 'Deployment YAML')}
            </div>
            <Topology graph={deploymentGraph} />
          </>
        );
      case 'changes':
        return (
          <>
            <div className="hub-context">
              GitHub · proposed change, not deployed{' '}
              {inspect('quality', 'Review tests')}
            </div>
            <PullRequestPreview pullRequest={samplePullRequest} />
          </>
        );
      case 'quality':
        return (
          <>
            <div className="hub-context">
              CI · payments-api {inspect('changes', 'Review PR #1842')}
            </div>
            <QualityReport />
          </>
        );
      case 'yaml':
        return (
          <>
            <div className="hub-context">
              Kubernetes · local draft only{' '}
              {inspect('delivery', 'View rollout')}
            </div>
            <TextEditor
              language="yaml"
              filename="deployment.yaml"
              value={yaml}
              onChange={setYaml}
            />
          </>
        );
      default:
        return (
          <>
            <div className="hub-context">
              Local notes · copy before leaving this page{' '}
              {inspect('logs', 'Return to logs')}
            </div>
            <TextEditor
              language="markdown"
              filename="RUNBOOK.md"
              value={notes}
              onChange={setNotes}
            />
          </>
        );
    }
  }
  function content() {
    if (view === 'catalog') return <Catalog go={go} />;
    if (view === 'create')
      return (
        <>
          {catalog}
          <h1>New service</h1>
          <ServiceScaffold defaultName="refunds-api" />
        </>
      );
    return (
      <>
        <div className="hub-crumb">
          {catalog}
          <PlatformIcon name="chevron-right" size={14} />
          Payments <span>Demo data</span>
        </div>
        <div className="hub-heading">
          <div className="hub-mark">
            <PlatformIcon name={payment.icon} size={26} />
          </div>
          <div>
            <div className="hub-line">
              <h1>{payment.name}</h1>
              <StatusPill status={payment.status} />
            </div>
            <div className="hub-info">
              <PlatformIcon name="users" size={14} />
              {payment.owner}
              <span>·</span>
              <PlatformIcon name="globe" size={14} />
              {payment.environment}
              <span>·</span>
              {payment.version}
            </div>
          </div>
          {onInvestigate && (
            <button
              className="hub-button primary"
              type="button"
              onClick={() => onInvestigate(evidence)}
            >
              <PlatformIcon name="bot" size={17} />
              Draft investigation
            </button>
          )}
        </div>
        <nav aria-label="Service views" className="hub-tabs">
          {tabs.map(key => (
            <button
              type="button"
              aria-current={current === key ? 'page' : undefined}
              key={key}
              onClick={() => go(key)}
            >
              <PlatformIcon name={panels[key][1]} size={16} />
              {panels[key][0]}
            </button>
          ))}
        </nav>
        {detail()}
      </>
    );
  }
  return (
    <Frame
      title="Developer hub"
      action="UI Showcase"
      icon="grid"
      onClick={onExplore}
    >
      <ServiceDirectory>{content()}</ServiceDirectory>
    </Frame>
  );
}
