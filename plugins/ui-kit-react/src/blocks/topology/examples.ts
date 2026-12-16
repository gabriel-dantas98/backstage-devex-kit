import type { TopologyGraph } from './layout';

export const serviceGraph: TopologyGraph = {
  title: 'Service dependencies',
  initialId: 'payments-api',
  nodes: [
    {
      id: 'gateway',
      name: 'Edge gateway',
      kind: 'gateway',
      status: 'healthy',
      metric: '1.2k req/s',
      description:
        'Routes checkout traffic to the payments and fraud services.',
    },
    {
      id: 'payments-api',
      name: 'payments-api',
      kind: 'service',
      status: 'degraded',
      metric: '428 ms p95',
      description:
        'Handles payment authorization and publishes settlement events.',
    },
    {
      id: 'fraud-api',
      name: 'fraud-api',
      kind: 'service',
      status: 'healthy',
      metric: '31 ms p95',
      description: 'Scores transaction risk before settlement.',
    },
    {
      id: 'ledger',
      name: 'ledger-db',
      kind: 'database',
      status: 'healthy',
      metric: '6 ms p95',
      description: 'Stores the authoritative transaction ledger in PostgreSQL.',
    },
    {
      id: 'events',
      name: 'payment-events',
      kind: 'queue',
      status: 'degraded',
      metric: '42s lag',
      description:
        'Consumer lag exceeded the 30 second objective on partition 2.',
    },
    {
      id: 'worker',
      name: 'settlement',
      kind: 'service',
      status: 'healthy',
      metric: '310 jobs/s',
      description: 'Reconciles authorized payments against the ledger.',
    },
  ],
  edges: [
    { from: 'gateway', to: 'payments-api' },
    { from: 'gateway', to: 'fraud-api' },
    { from: 'payments-api', to: 'ledger' },
    { from: 'payments-api', to: 'events' },
    { from: 'fraud-api', to: 'events' },
    { from: 'events', to: 'worker' },
  ],
};

export const deploymentGraph: TopologyGraph = {
  title: 'Deployment pipeline',
  initialId: 'canary',
  nodes: [
    {
      id: 'source',
      name: 'payments-api',
      kind: 'source',
      status: 'passed',
      metric: 'a1b2c3d',
      description: 'Build 1842 started from main after a merge by Ana.',
    },
    {
      id: 'unit',
      name: 'Unit tests',
      kind: 'test',
      status: 'passed',
      metric: '48s',
      description: 'All 248 unit tests passed.',
    },
    {
      id: 'image',
      name: 'Build image',
      kind: 'build',
      status: 'passed',
      metric: '1m 13s',
      description: 'Published payments-api:1842 to the internal registry.',
    },
    {
      id: 'canary',
      name: 'Canary',
      kind: 'deploy',
      status: 'running',
      metric: '10% traffic',
      description: 'Watching error rates for five minutes before promotion.',
    },
    {
      id: 'prod',
      name: 'Production',
      kind: 'deploy',
      status: 'pending',
      metric: 'Approval',
      description:
        'Waiting for a successful canary and release owner approval.',
    },
  ],
  edges: [
    { from: 'source', to: 'unit' },
    { from: 'source', to: 'image' },
    { from: 'unit', to: 'canary' },
    { from: 'image', to: 'canary' },
    { from: 'canary', to: 'prod' },
  ],
};
