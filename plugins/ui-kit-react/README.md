# @devex-kit/backstage-plugin-ui-kit-react

Reusable blocks built on `@backstage/ui`. Add this web library to your frontend plugin's dependencies and import from the package root.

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

Omitting `runs` shows demo data. Pass an array for live results. The UI Kit plugin hosts the dev app and registers the page and Home widget. Run `yarn dev` from the repository root to try them.
