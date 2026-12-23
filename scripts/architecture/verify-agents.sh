#!/usr/bin/env bash
# Run from the repository root after apm install --frozen and apm compile.
set -euo pipefail

skill=verify-devex-kit
source_dir=".apm/skills/$skill"

require_text() {
  if ! grep -Fq -- "$2" "$1"; then
    printf 'Missing "%s" in %s\n' "$2" "$1" >&2
    exit 1
  fi
}

require_text "$source_dir/SKILL.md" "name: $skill"
require_text "$source_dir/SKILL.md" 'features/README.md'
require_text "$source_dir/features/packages.md" 'yarn architecture'
require_text "$source_dir/features/agents.md" 'verify-agents.sh'
for feature in packages agents registry ui-kit platform-bots; do
  require_text "$source_dir/features/README.md" "($feature.md)"
  require_text "$source_dir/features/$feature.md" '## Driving it with '
done

require_text CLAUDE.md '@AGENTS.md'
require_text .cursor/rules/architecture.mdc 'alwaysApply: true'
for entry in AGENTS.md .cursor/rules/architecture.mdc; do
  require_text "$entry" "$source_dir/SKILL.md"
  require_text "$entry" 'yarn architecture'
  require_text "$entry" '## Pull request evidence'
done

for root in .agents .claude .cursor; do
  diff -qr "$source_dir" "$root/skills/$skill"
  printf 'Verified %s/skills/%s and feature map\n' "$root" "$skill"
done

media_skill=.apm/skills/optimize-doc-videos
require_text "$media_skill/SKILL.md" 'name: optimize-doc-videos'
require_text "$media_skill/SKILL.md" 'check_video.py'
test -s "$media_skill/check_video.py"
for entry in AGENTS.md .cursor/rules/architecture.mdc; do
  require_text "$entry" "$media_skill/SKILL.md"
done
for root in .agents .claude .cursor; do
  diff -qr "$media_skill" "$root/skills/optimize-doc-videos"
  printf 'Verified %s/skills/optimize-doc-videos\n' "$root"
done

bump_skill=.apm/skills/validate-dependency-bumps
require_text "$bump_skill/SKILL.md" 'name: validate-dependency-bumps'
require_text "$bump_skill/SKILL.md" 'lock-diff.mjs'
test -s "$bump_skill/lock-diff.mjs"
for entry in AGENTS.md .cursor/rules/architecture.mdc; do
  require_text "$entry" "$bump_skill/SKILL.md"
done
for root in .agents .claude .cursor; do
  diff -qr "$bump_skill" "$root/skills/validate-dependency-bumps"
  printf 'Verified %s/skills/validate-dependency-bumps\n' "$root"
done
