# Developer jobs across the service lifecycle

A developer sees a checkout timeout. Who owns `payments-api`? Did a release change its retry policy? Which request failed? A useful portal keeps the service, environment and revision in view while the developer answers those questions.

Run `yarn dev`, then choose **Enter** for guest access. Start with [the service page](http://localhost:3000/ui-kit/service) for the workflow or [the showcase](http://localhost:3000/ui-kit/showcase) to try individual components.

**These are examples.** The local Backstage catalog loads [sample entities](https://github.com/gabriel-dantas98/backstage-devex-kit/blob/main/dev/catalog/entities.yaml). The showcase and the payments investigation use fixtures. [Connected services](https://github.com/gabriel-dantas98/backstage-devex-kit/blob/main/plugins/ui-kit-backend/README.md) read configured sources in separate panels. They can represent different snapshots. An open pull request and a failing request in separate examples do not establish a cause. Editing YAML or previewing a scaffold changes no infrastructure. Bot messages use a shared in-memory backend, so use sample data only.

## Find an owner before debugging

Open [payments-api](http://localhost:3000/catalog/default/component/payments-api). Follow **Owner** to the team or **System** to the other components in the storefront. The **Relations** panel separates the APIs the service provides from those it consumes. **Used by** identifies callers to check before changing a contract. Return to the service and select **Inspect logs** to start the demo investigation.

The flow draws on Gabriel Dantas’s [catalog walkthrough at 22:58](https://gdantas.com.br/talks/idp-backstage) and [finding a team and its logs at 35:09](https://gdantas.com.br/talks/qa-idp). The portal uses catalog relations and a log viewer. The talk also covers CLI access.

## What developers need to get done

| Stage            | Developer outcome                                           | Evidence in the demo                                                  | Next component or integration                                                               |
| ---------------- | ----------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Join a team      | Find my services and someone who can help                   | Home favorites, catalog search and team links                         | Team view with Catalog membership, access requests and a first-run checklist                |
| Plan a change    | Identify callers and affected consumers                     | Topology connects the gateway, payments, ledger and events            | API contract comparison with impacted consumers and owner links                             |
| Create a service | Start from a supported template                             | Scaffold example                                                      | Backstage Scaffolder task progress, retry and links to the new repository and catalog entry |
| Configure        | Check what will change before submitting                    | YAML editor and text preview                                          | Manifest validation against the target schema and a proposed infrastructure diff            |
| Review           | Explain the change and decide what blocks approval          | Pull request preview, file diffs, checks and quality signals          | Provider-backed review threads and required checks tied to the exact commit                 |
| Test             | Decide whether to fix the code or investigate a flaky test  | Failed pipeline filter and editable investigation draft               | Test history across retries, with links to the failing assertion and trace                  |
| Release          | Identify the stage holding up production                    | Deployment graph shows parallel checks, a canary and pending approval | Compare desired and running revisions with Argo CD and show rollout criteria                |
| Operate          | Determine which requests are slow or failing                | Latency chart, searchable logs and trace example                      | Shared time range across Prometheus metrics, Loki logs and Tempo traces                     |
| Respond          | Hand the next person a reproducible incident                | Runbook, bot draft and sample Markdown report                         | Incident timeline with cited evidence, owner and follow-up tasks                            |
| Maintain         | Decide which reliability work to prioritize                 | Status, quality and latency snapshots                                 | Error budget history and dependency upgrade queue grouped by owner                          |
| Retire           | Verify that callers have migrated before removing a service | Catalog relationships and dependency graph. No retirement flow yet.   | Consumer traffic history, migration acknowledgments and a retirement checklist              |

## Try two decisions

1. **Would you expand the rollout?** In the [sample PR](https://github.com/gabriel-dantas98/backstage-devex-kit/blob/main/plugins/ui-kit-react/src/blocks/changes/sample.ts), compare the retry code with `config/production.yaml`. The flag covers 10% of traffic. Check the [deployment graph](https://github.com/gabriel-dantas98/backstage-devex-kit/blob/main/plugins/ui-kit-react/src/blocks/topology/examples.ts) for the pending step. Before promoting, a developer still needs proof that the canary runs the reviewed revision and that its error rate is acceptable.
2. **What should the bot investigate?** Open [Pipelines](http://localhost:3000/ui-kit/pipelines), choose **Failed** then **Investigate**. Review the branch and commit in the Deploy draft before choosing **Enviar**. Open `investigacao.md` and check the commit against the original run. The reply is simulated. A production adapter would need to identify the artifacts used and respect the caller's access.

## Building the next component

Start with a decision a developer cannot make yet. For example, a rollout comparison needs the service reference, environment, desired and running revisions, source URL and observation time. Show when a revision is unknown or stale so the developer can tell whether a comparison is possible.

Keep the comparison logic independent of the provider. Put the reusable view in [UI Kit React](https://github.com/gabriel-dantas98/backstage-devex-kit/blob/main/plugins/ui-kit-react), provide a fixture in [UI Kit](https://github.com/gabriel-dantas98/backstage-devex-kit/blob/main/plugins/ui-kit), and let the host integration handle authentication and fetching. Test matching, mismatched, missing and inaccessible revisions. See [package boundaries](architecture/README.md) and [registry distribution](registry.md).

## Field references

These public talk descriptions informed the questions above. The proposed components are ideas for this kit.

- [Como desenvolvemos o developer portal usando o Backstage.io](https://gdantas.com.br/talks/idp-backstage) describes stale ownership records, self-service forms and plugin usage tracking.
- [Discover QuintoAndar's IDP](https://gdantas.com.br/talks/qa-idp) connects a service error to its owner, logs and CLI investigation. It also discusses deciding when to retire a rarely used plugin.
- [From Flaky to Confident Releases](https://gdantas.com.br/talks/flaky-to-confident) asks how to distinguish product failures from flaky tests and which pipeline files to include in a Markdown investigation.
- [Transformando seu Developer Portal em um HUB de MCP's](https://gdantas.com.br/talks/idp-hub-mcps) discusses Backstage's Actions Registry, OAuth and limits of AI-assisted portal actions.
