# DevEx Kit verification map

Start at the repository root with the launch and doctor steps in [the skill](../SKILL.md). Run the first journey and every matching row. Record each entry point separately. A missing precondition leaves that path unverified.

| Journey                           | Trigger                                          | Proof                                                    |
| --------------------------------- | ------------------------------------------------ | -------------------------------------------------------- |
| [Package ownership](packages.md)  | Every change                                     | Dependency check and reasoning about ownership           |
| [Agent instructions](agents.md)   | APM, agent files, architecture rules or CI       | Frozen install, generated output, distribution and audit |
| [Registry](registry.md)           | Copied sources, public components or registry    | Built JSON, copied imports and app typecheck             |
| [UI Kit](ui-kit.md)               | Pipelines, UI Kit page or registration           | Guest opens and filters the table                        |
| [Platform Bots](platform-bots.md) | Chat, bot backend, shared types or accessibility | Guest sends a message and inspects the result            |

For shared changes, check all affected consumers. Run browser suites sequentially. Each recipe keeps its HTML report and traces in a separate proof directory.
