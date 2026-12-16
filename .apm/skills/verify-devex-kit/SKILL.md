---
name: verify-devex-kit
description: Verify Backstage DevEx Kit changes before review. Check Backstage and Qeta package boundaries, agent instructions, copied registry blocks, the integrated theme and UI Kit showcase, and Platform Bots.
---

# Verify Backstage DevEx Kit

## Launch

Work from the repository root. Read [the feature map](features/README.md). Start with the package review for every change. Select additional journeys from the diff, including staged, unstaged and new files.

- Use Node 24.15+ in the 24.x line and Yarn 4.18.1. The manifest check runs directly with Node. For the full architecture, registry or app journeys, run `yarn install --immutable`. For agent files use APM 0.40.0 and a clean checkout with the candidate commit.
- For headless browser journeys run `yarn playwright install chromium --only-shell --no-remove` once. Use the mapped `CI=true` commands in sequence. Each starts its own dev app and in-memory backend. Both frontends use port 3000 and both suites need 7007. If occupied, report the conflict and leave those processes alone.
- CLI checks are one-shot. A usable browser run must reach the target page after guest sign-in. The backend health endpoint alone cannot prove that the page works.

## Doctor

Run this read-only check first and repeat it on unexpected results.

```sh
git rev-parse --show-toplevel HEAD
git status --short
node -v
yarn --version
test -f scripts/architecture/packages.mjs
```

Confirm the intended checkout, revision and versions. For APM, check `apm --version`. For browser work check `lsof -nP -iTCP:3000 -iTCP:7007 -sTCP:LISTEN` where available. Playwright in CI mode also refuses to reuse a server.

## Drive

1. Review [package ownership](features/packages.md) against `docs/architecture/README.md` and the actual consumers. Run `node scripts/architecture/packages.mjs` even if only agent files changed. Run `yarn architecture` for plugin, registry or policy changes.
2. Follow every applicable recipe in [the map](features/README.md). For instructions, skills or delivery changes run [agent verification](features/agents.md) including `./scripts/architecture/verify-agents.sh`.
3. Report each finding with file, observed dependency or behavior, user impact and correction. Distinguish demonstrated failures from design concerns. If blocked, record the command and missing precondition. Never weaken a check to get a pass.

## Evidence

Create a per-run directory with `mkdir -p .tools && proof=$(mktemp -d .tools/verify-devex-kit.XXXXXXXX)`. Record revision, feature, action, output and exit status. For example, in Bash:

```bash
record() {
  local log="$proof/$1.log" code=0
  shift
  git rev-parse HEAD > "$log"
  printf '%s ' "$@" >> "$log"
  printf '\n' >> "$log"
  "$@" >> "$log" 2>&1 || code=$?
  printf 'exit=%s\n' "$code" >> "$log"
  cat "$log"
  return "$code"
}
record packages node scripts/architecture/packages.mjs
```

Retain evidence for both the action and resulting state. Check generated files after commands. For UI changes save traces and screenshots, including desktop and mobile when relevant. Label in-memory replies and synthetic rejection cases. Put sanitized evidence and links in the PR's Evidências section. Check reviewer access and avoid publishing credentials, private logs or raw traces with sensitive data.

## Cleanup

One-shot commands exit on their own. Playwright owns its servers. On failure stop only processes started by this run. Remove disposable test copies after each attempt. Keep the proof directory, verify `test -s "$proof/packages.log"` and compare `git status --short` with the baseline. Leave unrelated changes untouched.

## Helpers

`./scripts/architecture/verify-agents.sh` checks the installed skill, map and instruction entry points without changing files. Run it after the frozen install and compilation. After `yarn registry:build`, run `yarn registry:verify` to exercise the isolated consumer helper in `scripts/architecture/verify-registry-consumer.mjs`. Use `/maintain-verification-skill` when commands, routes, selectors or architectural contracts change. Edit the source under `.apm/skills/verify-devex-kit` and regenerate with APM.
