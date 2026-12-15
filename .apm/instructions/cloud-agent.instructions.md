---
applyTo: '**'
description: Non-interactive commands and traps for this Backstage plugin monorepo
---

Follow AGENTS.md.

- Node must be 24.15+ (`node -v`). If it is 22, run `export PATH="/usr/local/bin:$PATH"` and `hash -r` first. Backstage create-app / this repo fails on Node 22.
- `yarn test`, `yarn test:all`, `yarn verify`, and `yarn check` are single-run. Do not use `yarn test:watch` (Jest watch hangs agents).
- `yarn dev` (theme-customizer dev app, also mounts ui-kit, :3000) and `yarn start:bots` (platform-bots, :3000) cannot run together. Backend is `yarn start-backend` on :7007. Guest auth: click Enter.
- Do not publish to npm. Releases are manual (`workflow_dispatch` on release.yml) and need an owner OK.
- Local k3d state lives in `.dev-cluster/`. Never commit kubeconfigs, tokens, or API keys.
- Agent instructions and skills are installed with APM. Edit `.apm/`, then `apm install` and `apm compile`. Do not hand-edit `AGENTS.md`, `CLAUDE.md`, or `.cursor/rules/`.
