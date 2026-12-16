---
name: validate-dependency-bumps
description: Use when reviewing, fixing or preparing to merge Dependabot PRs, npm dependency bumps, Yarn lockfile changes or vulnerability remediations in the Backstage DevEx Kit.
---

# Validate dependency bumps

Keep security, compatibility and release readiness separate. A review grants no permission to push, merge, publish, dismiss alerts or change repository settings.

## Identify the candidate

Use trusted tools from the repository root. For a PR targeting `main`, set `pr` to its number.

```sh
gh pr view "$pr" --json baseRefName,headRefOid,author,files,statusCheckRollup
git fetch origin main
git fetch origin "refs/pull/$pr/head"
head=$(git rev-parse FETCH_HEAD)
base=$(git merge-base origin/main "$head")
git diff --stat "$base" "$head"
node .apm/skills/validate-dependency-bumps/lock-diff.mjs "$base" "$head"
```

Match `head` to the reported SHA. The helper compares unique direct and transitive npm locators in committed Yarn 4 files. Inspect the actual manifest and lock diff too. Check peer ranges, root `resolutions`, checksums, patches, non-registry sources, scripts and changes in paths to existing versions. A requested major may still resolve to the old version.

## Check security

- In isolated checkouts compare `yarn npm audit --all --recursive --json` on base and candidate. Repeat with `--environment production`. Compare advisory ID, package and affected version. Exclude deprecation notices from vulnerability counts. Check command failures before treating output as complete.
- Check each added public package and exact version against OSV and the GitHub Advisory Database, including malware reports. Read vendor security notices, release notes and recent incident updates. Record dates and links. Keep private package names and credentials local.
- Use `yarn why` to trace affected versions to consumers. Distinguish shipped code, host peers, development tools and test fixtures. Verify remediation ranges and remaining copies. Check repository Dependabot alerts when accessible.

| Evidence                          | Interpretation                                                               |
| --------------------------------- | ---------------------------------------------------------------------------- |
| Equal totals                      | New findings can replace resolved ones. Compare identities and reachability. |
| Explicit alerts-disabled response | Report disabled. A generic 403 means access is unverified.                   |
| No known matches                  | State the sources, date and coverage gaps. Avoid a safety guarantee.         |

## Reproduce and decide

Follow `verify-devex-kit`. Inspect untrusted code before running it. Test each candidate against current `origin/main` in an isolated worktree. For a batch also test the combined result. Run `yarn install --immutable`, `CI=true yarn verify` and relevant browser journeys. Keep the repository's version age gate intact.

Inspect failed job logs and run `yarn changeset status --since=origin/main` with the changeset staged in the isolated checkout. For published changes include the appropriate release entry. Use an empty changeset only for a justified no-release change when required.

Report each PR's SHA, security delta, remaining exposure, CI failures, local evidence and verdict. Before an authorized merge, recheck the exact head, current base, required reviews and completed checks. Revalidate changes. Merge only the approved PR using `--match-head-commit` with the validated SHA, then refresh the base for the next PR.
