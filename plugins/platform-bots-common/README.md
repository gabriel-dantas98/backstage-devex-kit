# @devex-kit/backstage-plugin-platform-bots-common

Shared types for Platform Bots: bots, groups, messages, activity, memory, routines, connections, and the model/tool catalog.

`A2APart` matches kagent 1.0.1 `lf.a2a.v1.Part` (`text` | `raw` | `url` | `data`, plus `metadata`, `filename`, `mediaType`). `classifyPart` picks that oneof. The declarative UI schema lives in the UI kit, not here.
