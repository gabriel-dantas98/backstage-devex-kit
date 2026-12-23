---
'@devex-kit/backstage-plugin-ui-kit-react': minor
'@devex-kit/backstage-plugin-ui-kit': minor
---

Add `--devex-*` design tokens and move the pipelines table, its summary and the status filters off `@backstage/ui`. Hosts connect their CI provider by replacing `pipelinesApiRef`.

`CicdTable` and `PipelinesSummary` now require `runs`. Sample data is labelled with `demo`, and a failed request shows an error instead of samples.
