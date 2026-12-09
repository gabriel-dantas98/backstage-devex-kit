#!/usr/bin/env bash
# Dependency install for Cloud Agent builds. Idempotent. Must exit.
set -euo pipefail

[ ! -d '/agent/repos/backstage-devex-kit' ] || cd '/agent/repos/backstage-devex-kit' || exit $?

export PATH="/usr/local/bin:${PATH}"
export DEBIAN_FRONTEND=noninteractive
hash -r

node -v | grep -q '^v24\.'
yarn install --immutable
yarn playwright install --with-deps chromium
# A binary download failure must not fail the environment build. CI runs
# install-apm.sh and apm install --frozen without this guard and fails closed.
if ! bash .cursor/install-apm.sh; then
  echo "warning: apm CLI install failed; continuing without skills" >&2
fi
hash -r
if [ -f apm.yml ] && command -v apm >/dev/null 2>&1; then
  # APM refuses url.insteadOf rewrites that embed a credential. Cloud agent
  # images set those for GitHub. These packages are public, so this install
  # does not use that rewrite. Other git commands in the VM are unchanged.
  if ! GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 apm install --frozen; then
    echo "warning: apm install --frozen failed; continuing without refreshed skills" >&2
  fi
fi
