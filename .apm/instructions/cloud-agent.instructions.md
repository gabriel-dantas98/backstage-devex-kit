---
applyTo: '**'
description: Non-interactive commands and traps for this Backstage plugin monorepo
---

Follow AGENTS.md.

- Node must be 24.15+ (`node -v`). If it is 22, run `export PATH="/usr/local/bin:$PATH"` and `hash -r` first. Backstage create-app / this repo fails on Node 22.
- `yarn test`, `yarn test:all`, `yarn verify`, and `yarn check` are single-run. Do not use `yarn test:watch` (Jest watch hangs agents).
- `yarn dev` starts the backend on port 7007 and the integrated portal on port 3000. Choose **Enter** at `/` for Developer home. Visit `/catalog` for software ownership, `/create` for Scaffolder, `/draft` to download manifests and `/ui-kit/showcase` for component examples. For separate processes run `yarn start-backend` with either `yarn start` (integrated) or `yarn start:bots` (standalone).
- Do not publish to npm. Releases are manual (`workflow_dispatch` on release.yml) and need an owner OK.
- Local k3d state lives in `.dev-cluster/`. Never commit kubeconfigs, tokens, or API keys.
- Agent instructions and skills are installed with APM. Edit `.apm/`, then `apm install` and `apm compile`. Do not hand-edit `AGENTS.md`, `CLAUDE.md`, or `.cursor/rules/`.
