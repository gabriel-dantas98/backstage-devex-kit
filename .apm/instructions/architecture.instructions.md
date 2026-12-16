---
applyTo: '**'
description: Backstage package boundaries, lint policy and Qeta conventions
---

## Plugin architecture

Follow the [Backstage architecture](https://backstage.io/docs/overview/architecture-overview/) and [ADR011](https://backstage.io/docs/architecture-decisions/adrs-adr011/). Use [Qeta](https://github.com/drodil/backstage-plugin-qeta/tree/main/plugins) as the independent plugin example. Read `docs/architecture/README.md` before changing package boundaries.

- Choose the smallest package surface that has a consumer. Keep plugin instances, extension registration and dev apps in the runnable plugin. Default-export the plugin for discovery. Use blueprints and Utility APIs for integrations. Keep host-specific state, identity and persistence in the owning plugin.
- Share React components, hooks and API refs through `-react` (web-library), portable contracts through `-common` (common-library), and backend services and extension points through `-node` (node-library). Optional integrations can use modules. Keep guest auth and test stores in dev or tests.
- Import sibling packages by their public names. Never depend on another plugin implementation at runtime. Keep dev app dependencies in devDependencies. Match each folder, name, role and pluginId and update pluginPackages across the whole family.
- Add reusable UI blocks once in ui-kit-react. Keep registry imports relative and verify that each item works outside the monorepo. Register pages and Home extensions in ui-kit. The old ui-kit component exports are for existing applications only.
- Use the shared ESLint factory in every workspace. Fix boundary violations at the source. Do not silence checks with overrides, ignore patterns, inline directives or a misleading package role. Run `yarn architecture` and `yarn lint:all`. Include a changeset for affected published packages.

## Verification before handoff

Use `verify-devex-kit` for plugin, registry, architecture, CI and agent instruction changes. If skill discovery is unavailable, read `.apm/skills/verify-devex-kit/SKILL.md` directly. Start with the architecture review in its feature map and drive the affected paths. For changes to agent files, also verify the generated instructions and deployed skills. Record the changed dependency or public contract, the evidence and any unverified path in the PR. A passing lint run alone cannot establish that a component belongs in a shared library.

When recording, replacing or reviewing documentation videos, use `optimize-doc-videos` before committing or approving the change. If discovery is unavailable, read `.apm/skills/optimize-doc-videos/SKILL.md`. Check size, playback and captions, and keep raw captures out of Git.

For dependency updates and Dependabot reviews, use `validate-dependency-bumps`. If discovery is unavailable, read `.apm/skills/validate-dependency-bumps/SKILL.md`. Check security advisories, compatibility and release readiness separately.
