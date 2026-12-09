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
