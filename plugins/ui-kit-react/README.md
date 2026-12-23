# @devex-kit/backstage-plugin-ui-kit-react

Reusable blocks for Backstage. The pipelines table, its summary and the status filters use the kit's own `--devex-*` tokens. Other blocks still use `@backstage/ui`. Add this web library to your frontend plugin's dependencies and import from the package root.

```tsx
import {
  CicdTable,
  PipelinesSummary,
  type PipelineRun,
} from '@devex-kit/backstage-plugin-ui-kit-react';

export function Runs({ runs }: { runs: PipelineRun[] }) {
  return (
    <>
      <PipelinesSummary runs={runs} />
      <CicdTable runs={runs} />
    </>
  );
}
```

The host always supplies `runs`. Pass `demo` to label sample data, and `state` with `onRetry` while a request is pending or failed. In plugins that render the UI Kit pages, replace `pipelinesApiRef` once instead of passing runs to each screen. The UI Kit plugin registers the pages and Home widget. Run `yarn dev` from the repository root, sign in as a guest and open [UI Showcase](http://localhost:3000/ui-kit/showcase). Choose **Code** to copy a working component import and example.

## Compose a service view

```tsx
import {
  LogViewer,
  MetricsChart,
  TraceWaterfall,
  type LogEntry,
  type MetricPoint,
  type RequestTrace,
} from '@devex-kit/backstage-plugin-ui-kit-react';

export function Telemetry(props: {
  entries: LogEntry[];
  points: MetricPoint[];
  trace?: RequestTrace;
  selectTrace: (id: string) => void;
}) {
  return (
    <>
      <MetricsChart points={props.points} />
      <LogViewer entries={props.entries} onTrace={props.selectTrace} />
      {props.trace && <TraceWaterfall trace={props.trace} />}
    </>
  );
}
```

Use epoch milliseconds for metrics and ISO 8601 timestamps for logs. The trace action reads `metadata.trace_id`. Supply empty arrays while there is no data. Omitting props on demo-enabled blocks selects local fixtures. Scope queries to the service and environment in your own data adapter, enforce authorization on the backend and redact sensitive log fields before rendering.

| Area        | Exports                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------ |
| Catalog     | `ServiceCard`, `ServiceGrid`, `ServiceScaffold`                                                  |
| Foundations | `PlatformIcon`, `iconNames`, `IconGallery`, `Tooltip`, `StatusPill`, `BadgeToken`, `CopyToken`   |
| Delivery    | `PullRequestPreview`, `DiffViewer`, `QualityReport`, `Topology`, `CicdTable`, `PipelinesSummary` |
| Operations  | `LogViewer`, `MetricsChart`, `TraceWaterfall`                                                    |
| Documents   | `TextEditor`, `YamlViewer`, `MarkdownView`, `MediaView`                                          |
| Dashboards  | `GenerativeUi`, `Stat`, `Chart`, `DataTable`                                                     |

`Topology` accepts a directed acyclic graph. `TextEditor` supports controlled values and plain text, YAML or Markdown. YAML analysis stops above 100,000 characters. Syntax validation does not check Kubernetes resource schemas. `ServiceScaffold` creates local downloads using an example infrastructure schema.

`BotAvatarArt` is the 16x16 robot. Regenerate the catalog from the pixel matrices with `yarn avatars:generate` at the repo root (`bot-avatars/*.py`). That command does not write preview gif or mp4.
