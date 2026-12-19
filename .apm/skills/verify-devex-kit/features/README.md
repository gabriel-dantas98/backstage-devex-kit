# DevEx Kit verification map

Start at the repository root with the launch and doctor steps in [the skill](../SKILL.md). Run the first journey and every matching row. Record each entry point separately. A missing precondition leaves that path unverified.

| Journey                             | Trigger                                                       | Proof                                                                         |
| ----------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| [Package ownership](packages.md)    | Every change                                                  | Dependency check and reasoning about ownership                                |
| [Agent instructions](agents.md)     | APM, agent files, architecture rules or CI                    | Frozen install, generated output, distribution and audit                      |
| [Registry](registry.md)             | Copied sources, public components or registry                 | Built JSON, copied imports and app typecheck                                  |
| [UI Kit and themes](ui-kit.md)      | Showcase, shared blocks, theme or page registration           | Guest uses examples and verifies saved theme across pages                     |
| [Developer portal](ui-kit.md)       | Home, sidebar, catalog, entity pages or creation              | Guest finds a service, checks ownership, runs a task and downloads a draft    |
| [Connected services](ui-kit.md)     | UI Kit API, contracts, provider adapters or service selection | Authorized user sees configured data and failures stay separate from the demo |
| [Pipeline investigation](ui-kit.md) | CI/CD filters, bot route binding or investigation             | Failed run opens a draft and the guest requests a report                      |
| [Platform Bots](platform-bots.md)   | Chat, avatars, bot backend, shared types or accessibility     | Guest sends a message and inspects the result                                 |

For shared changes, check all affected consumers. Run browser suites sequentially. Each recipe keeps its HTML report and traces in a separate proof directory.
