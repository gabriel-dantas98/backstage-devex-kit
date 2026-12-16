import { stringify } from 'yaml';

export const templates = {
  'http-api': {
    title: 'HTTP API',
    description: 'Container service · port 8080',
    module: 'container-service',
    inputs: { port: 8080, healthCheck: '/health' },
  },
  'queue-worker': {
    title: 'Queue worker',
    description: 'Background service · message queue',
    module: 'queue-worker',
    inputs: { queue: true, deadLetterQueue: true },
  },
  'scheduled-job': {
    title: 'Scheduled job',
    description: 'Daily task · 00:00 UTC',
    module: 'scheduled-job',
    inputs: { schedule: '0 0 * * *', timeZone: 'UTC' },
  },
};

export const environments = ['development', 'staging', 'production'] as const;

export interface ServiceDefinition {
  name: string;
  team: string;
  template: keyof typeof templates;
  environment: (typeof environments)[number];
}

export function identifierError(value: string) {
  if (!value) return 'Enter a value.';
  if (value.length > 63) return 'Use 63 characters or fewer.';
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value)) {
    return 'Use lowercase letters, digits and single hyphens. Start with a letter and end with a letter or digit.';
  }
  return undefined;
}

/** Generate local drafts only. The request is an example schema for review. */
export function buildManifests({
  name,
  team,
  template,
  environment,
}: ServiceDefinition) {
  if (
    identifierError(name) ||
    identifierError(team) ||
    !Object.hasOwn(templates, template) ||
    !environments.includes(environment)
  ) {
    return undefined;
  }
  const owner = `group:default/${team}`;
  const workload = templates[template];
  const catalog = stringify({
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: { name, tags: [template] },
    spec: {
      type: 'service',
      lifecycle: environment === 'production' ? 'production' : 'experimental',
      owner,
    },
  });
  const infrastructure = stringify({
    apiVersion: 'platform.example.com/v1alpha1',
    kind: 'InfrastructureRequest',
    metadata: { name },
    spec: {
      owner,
      component: `component:default/${name}`,
      environment,
      terraform: { module: workload.module, inputs: workload.inputs },
    },
  });
  return {
    'catalog-info.yaml': catalog,
    'infrastructure-request.yaml': infrastructure,
  };
}
