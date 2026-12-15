# Agent instructions

Contributors should receive the same architecture review and runnable verification recipes through Cursor, Codex and Claude Code.

## Sub-features

- `routing` checks the instruction that selects this skill.
- `distribution` checks the frozen deployment and generated files.

## How to get to it (user POV)

Read AGENTS.md in Codex, follow the AGENTS.md import in CLAUDE.md, or inspect the always-on Cursor architecture rule. Open `verify-devex-kit` and its feature index from each deployment.

## Driving it with APM and Git

Preconditions: APM 0.40.0, network access for pinned dependencies and a clean candidate commit. Run the evidence helper from the skill in the same Bash session.

- **Restore.** Run `record install env GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 apm install --frozen` then `record compile apm compile`. Expect successful exits. Inspect warnings for missing local references.
- **Inspect.** Run `record agents ./scripts/architecture/verify-agents.sh`. Expect all three entry points to resolve the same map and the architecture instructions to route to this skill. Read the generated rule and check it still requires a dependency review and evidence for the changed behavior.
- **Prove reproducibility.** Run `record audit env GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 apm audit --ci`, `record drift git diff --exit-code HEAD` and `record status git status --porcelain`. Require a passing audit, no tracked diff and no untracked output in the status transcript.

## Gotchas

- Author in `.apm/`. Run `apm install` and `apm compile` after edits. If compilation absorbs a Claude rule, run both again to reconcile the lock before testing a frozen checkout.
- APM installation can fetch dependencies and write deployment files. Use a clean candidate checkout. File checks verify distribution. They do not prove that a particular model invoked the skill.
