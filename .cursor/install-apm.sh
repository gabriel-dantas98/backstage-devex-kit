#!/usr/bin/env bash
# Pinned Agent Package Manager CLI. Idempotent. The binary is a PyInstaller
# tree, so it lives in /opt/apm and is linked onto PATH.
set -euo pipefail

APM_VERSION=0.40.0
APM_SHA256=9472ebbb9a813c7ff365969574d5440d1813c5fe107e25bb41829f60bdf064d6

if /usr/local/bin/apm --version 2>/dev/null | grep -q "version ${APM_VERSION} "; then
  exit 0
fi

tmp="$(mktemp)"
curl -fsSL -o "${tmp}" \
  "https://github.com/microsoft/apm/releases/download/v${APM_VERSION}/apm-linux-x86_64.tar.gz"
echo "${APM_SHA256}  ${tmp}" | sha256sum -c -
sudo rm -rf /opt/apm
sudo mkdir -p /opt/apm
sudo tar -xzf "${tmp}" -C /opt/apm --strip-components=1
sudo ln -sfn /opt/apm/apm /usr/local/bin/apm
rm -f "${tmp}"
/usr/local/bin/apm --version | grep -q "version ${APM_VERSION} "
