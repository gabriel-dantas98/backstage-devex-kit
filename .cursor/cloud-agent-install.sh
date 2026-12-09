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
bash .cursor/install-apm.sh
if [ -f apm.yml ]; then
  # APM refuses url.insteadOf rewrites that embed a credential. Cloud agent
  # images set those for GitHub. These packages are public, so this install
  # does not use that rewrite. Other git commands in the VM are unchanged.
  # A network failure here must not fail the environment build. CI runs the
  # same command without this guard and fails closed.
  if ! GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 apm install --frozen; then
    echo "warning: apm install --frozen failed; continuing without refreshed skills" >&2
  fi
fi
