# @devex-kit/backstage-plugin-ui-kit-backend

Read-only Backstage backend for the [Developer hub](../ui-kit/README.md). Each service can connect to one or more providers. The backend authenticates the user, selects a configured resource and returns a [typed response](../ui-kit-common/README.md) for each panel.

## Try a public pull request

From the repository root, run `yarn install --immutable` and `yarn dev:github`. Open [the connected GitHub panel](http://localhost:3000/ui-kit/service?service=devex-kit&view=changes), choose **Enter** for guest access and select **Files changed**. The backend reads [PR #17](https://github.com/gabriel-dantas98/backstage-devex-kit/pull/17) from GitHub. This requires network access to `api.github.com` and is subject to GitHub's anonymous rate limit.

The [public sample](../../app-config.github.yaml) grants the local guest access to this public repository only. The [dev launcher](../../scripts/backstage-dev.sh) uses that file when `DEVEX_PUBLIC_GITHUB=1`. For your own settings, stop the demo, create `app-config.local.yaml` at the repository root and run `yarn dev`. Backstage replaces the entire `developerHub.services` array when loading an override, so include every service you want available.

## Register in a Backstage app

Add the backend package to your backend workspace and register it before starting the backend. The [integrated dev backend](../platform-bots-backend/dev/index.ts) already does this.

```ts
backend.add(import('@devex-kit/backstage-plugin-ui-kit-backend'));
```

The frontend plugin discovers the backend as `ui-kit`. Configure each service in the backend's Backstage configuration. Without `developerHub.services` the authenticated directory is empty. The frontend keeps its demo separate from connected URLs.

## Connect a service

Use a unique `id` per environment. IDs are 1–63 lowercase letters, digits or hyphens, starting with a letter or digit. The following example uses six providers. Remove unused sections and adapt the names and queries to your deployment. The [configuration schema](config.d.ts) lists the supported keys.

```yaml
developerHub:
  services:
    - id: orders-prod
      name: orders
      owner: Commerce
      environment: production
      allowedUsers:
        - user:default/alex
      kubernetes:
        baseUrl: https://kubernetes.example.org
        caData: ${ORDERS_K8S_CA_DATA}
        token: ${ORDERS_K8S_TOKEN}
        namespace: checkout
        deployment: orders
      argo:
        baseUrl: https://argocd.example.org
        token: ${ORDERS_ARGO_TOKEN}
        application: orders-prod
      github:
        baseUrl: https://api.github.com
        token: ${ORDERS_GITHUB_TOKEN}
        repository: example-org/orders
      prometheus:
        baseUrl: https://prometheus.example.org
        token: ${ORDERS_PROMETHEUS_TOKEN}
        latencyQuery: >-
          1000 * histogram_quantile(0.95, sum by (le)
          (rate(http_server_request_duration_seconds_bucket{job="orders",namespace="checkout"}[5m])))
        trafficQuery: >-
          sum(rate(http_server_request_duration_seconds_count{job="orders",namespace="checkout"}[5m]))
      loki:
        baseUrl: https://loki.example.org
        token: ${ORDERS_LOKI_TOKEN}
        query: '{namespace="checkout",service_name="orders"}'
        service: orders
      tempo:
        baseUrl: https://tempo.example.org
        token: ${ORDERS_TEMPO_TOKEN}
```

Sign in as an authorized user and open `/ui-kit/service?service=orders-prod`. The sample user requires an identity provider that issues `user:default/alex`. The repository's local guest identity will have no access to this example.

To associate a catalog component with the service, set the matching annotation on its entity. See [the repository component](../../dev/catalog/entities.yaml) for a working example with `devex-kit`.

```yaml
metadata:
  annotations:
    devex-kit.io/service-id: orders-prod
```

The annotation identifies the service. Only the backend configuration grants access.

## Access and data boundaries

- `allowedUsers` matches exact Backstage user entity references. It applies to every configured source on that service. Give access only to users authorized to see the repository, workload, logs and related spans. Use separate entries when access differs.
- Supply provider tokens as backend environment variables through a secret manager. Use a separate read-only identity scoped to each resource. The backend sends `token` as a bearer token. It never forwards browser cookies or the user's Backstage token to providers.
- Use trusted HTTPS endpoints. Optional `caData` supplies a base64-encoded PEM CA bundle. Plain HTTP is limited to loopback addresses without credentials or CA configuration. The transport rejects embedded credentials, URL queries, fragments and redirects. Each upstream request has a 10-second timeout and an 8 MiB response limit.
- Scope queries and credentials to the correct environment and tenant. Filter sensitive content before ingestion. Logs and patches can contain private data, and a distributed trace can include services beyond the one that emitted a log.

## Provider behavior

| Source       | Result and limits                                                                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kubernetes` | Reads one Deployment by namespace and name, returning replica counts and container images.                                                                                                                                 |
| `argo`       | Reads one Argo CD Application's health, sync state and revision.                                                                                                                                                           |
| `github`     | Reads the most recently updated open PR, or a specific PR if `number` is configured. A preview includes up to 30 files, 24,000 patch characters per file and 120,000 total. Check `partial` for omitted content.           |
| `prometheus` | Reads 24 hours in five-minute steps. Each PromQL expression must return at most one series. Latency is in milliseconds and traffic in requests per second. Only timestamps present in both series are plotted.             |
| `loki`       | Reads up to 200 recent entries from the past hour using the configured LogQL selector. `service` supplies a fallback name. Include a 32-digit hexadecimal `trace_id` in structured logs or metadata to enable trace links. |
| `tempo`      | Requires `loki` on the same service. The backend rechecks that the trace ID appears in the current Loki result before querying Tempo's HTTP trace API. Supports OpenTelemetry spans, up to 500 per trace.                  |

## HTTP API

The standard Backstage mount is `/api/ui-kit`. All routes require an authenticated Backstage user and return uncached snapshots.

| GET path relative to the mount | Successful response                                           |
| ------------------------------ | ------------------------------------------------------------- |
| `/services`                    | Authorized service summaries and available source names       |
| `/services/:id/:source`        | One configured panel, e.g. `/services/orders-prod/kubernetes` |
| `/services/:id/tempo/:traceId` | A trace linked to the service's recent logs                   |

A missing or inaccessible service, unavailable source or unlinked trace returns `404`. If a provider fails or returns an unexpected response, its panel returns `502` without exposing the upstream body. Other sources remain independently available. Use **Refresh** on the affected panel after correcting connectivity or credentials.

## Optional report planning

The experimental home uses local templates by default. To enable [OpenRouter Free](https://openrouter.ai/openrouter/free), set `OPENROUTER_API_KEY` in the backend environment and add the following to the ignored `app-config.local.yaml`. Restart the dev backend. Replace the example identity with an authorized account. The local guest identity `user:development/guest` is shared, so only use it in an isolated development environment.

```yaml
homeReports:
  openRouterApiKey: ${OPENROUTER_API_KEY}
  allowedUsers:
    - user:default/alice
```

The signed-in frontend checks `GET /api/ui-kit/reports/status`. When a user opts in, `POST /api/ui-kit/reports/plan` sends the typed request, planning instructions and a JSON schema to OpenRouter. The selected model provider sees the request. Catalog records and Backstage credentials stay out of the model request. The backend validates up to three report definitions before the frontend runs the corresponding catalog queries with the user's normal permissions. A provider limit or invalid plan returns an error. The integration never selects a paid fallback.
