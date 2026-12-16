# @devex-kit/backstage-plugin-ui-kit-common

Shared TypeScript contracts for the [Developer hub frontend](../ui-kit/README.md) and [read-only backend](../ui-kit-backend/README.md). This package contains the discovery ID and portable response types. It has no React or server runtime dependencies.

## Use the public entry point

```ts
import {
  HUB_PLUGIN_ID,
  type ConnectedService,
  type Source,
  type SourceData,
} from '@devex-kit/backstage-plugin-ui-kit-common';

export function hasSource(service: ConnectedService, source: Source) {
  return service.sources.includes(source);
}

export type GitHubPanel = SourceData['github'];

export const discoveryId = HUB_PLUGIN_ID;
```

Use `HUB_PLUGIN_ID` (`ui-kit`) with Backstage discovery. An authenticated `GET /services` returns `ConnectedService[]`. Each item contains `id`, `name`, `owner`, `environment` and `sources`. The `id` matches the catalog annotation `devex-kit.io/service-id`. The backend keeps credentials, access lists and query expressions private.

## Read a panel

`Source` is the union of `SourceData` keys. A successful response contains the corresponding value directly.

| Source       | Type                  | Interpretation                                                             |
| ------------ | --------------------- | -------------------------------------------------------------------------- |
| `kubernetes` | `Workload`            | Desired, ready and updated replicas plus images                            |
| `argo`       | `Application`         | Sync state, health and revision                                            |
| `github`     | `PullRequest \| null` | `null` means no open PR. `partial` flags incomplete file previews.         |
| `prometheus` | `MetricPoint[]`       | Unix milliseconds, latency in milliseconds and requests per second         |
| `loki`       | `LogEntry[]`          | ISO 8601 timestamps and optional `metadata.trace_id` for a trace link      |
| `tempo`      | `RequestTrace`        | Nested `TraceSpan` values with start offsets and durations in milliseconds |

Check the HTTP status before consuming a response. Empty arrays and a null GitHub result are valid data. Keep errors separate from successful responses so the UI can offer a retry without showing demo data. See [the backend guide](../ui-kit-backend/README.md#http-api) for routes and [the full declarations](src/index.ts) for field types.
