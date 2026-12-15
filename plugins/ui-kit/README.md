# @devex-kit/backstage-plugin-ui-kit

UI kit for Backstage built on `@backstage/ui` (React Aria + `--bui-*` tokens, no Tailwind).

Blocks live in `src/blocks/*`. They are plain relative-import files so they can be shipped both as an npm package and as a shadcn-style registry (`/registry.json` at the repo root).

Dev app: `yarn start` at the repo root (frontend :3000; `yarn start-backend` provides guest auth on :7007).

## Build another status view

The status engine is pure TypeScript. Define the domain once, then use its
summary in a dashboard, widget or filter bar. For example, a service check view
can share the same controls as the pipeline table.

```tsx
import { useState } from 'react';
import {
  createStatusEngine,
  StatusFilters,
} from '@devex-kit/backstage-plugin-ui-kit';

type Check = { name: string; ok: boolean };
type State = 'healthy' | 'down';

const checks = createStatusEngine<Check, State>({
  statuses: {
    down: { label: 'Unavailable', tone: 'danger' },
    healthy: { label: 'Healthy', tone: 'success' },
  },
  statusOf: check => (check.ok ? 'healthy' : 'down'),
  searchText: check => check.name,
});

export function Services({ items, query }: { items: Check[]; query: string }) {
  const [selected, select] = useState<State | null>(null);
  const matches = checks.search(items, query);
  return (
    <>
      <StatusFilters
        summary={checks.summarize(matches)}
        value={selected}
        onChange={select}
      />
      <ul>
        {checks.filter(matches, selected).map(item => (
          <li key={item.name}>{item.name}</li>
        ))}
      </ul>
    </>
  );
}
```

Count the search matches before filtering by status and paginating. A null
selection shows all matches. The pipeline widget prioritizes failures, running,
queued and canceled runs in that order. Only a nonempty set of successes is green.

## Connect a failure to a bot

Use `<CicdTable runs={runs} onInvestigate={openInvestigation} />` to receive the
selected failed run. Omit the callback to hide the action. Pass `[]` for an
empty data source. Omitting `runs` loads demo data.

The bundled page uses the optional `bots` route. Register both plugins in the
host app and call `bind(uiKit.externalRoutes, { bots: platformBots.routes.root })`
in `createApp`'s `bindRoutes` callback, as shown in [the dev app](dev/index.tsx).
The page targets `deploy-bot` and sends a `BotDraft` through navigation state.
Review and edit the draft before sending. Never include secrets or raw logs
in `evidence`. Browser history state is not a secret store.
