#!/usr/bin/env bash
# Node 24 + Yarn 4 on the default Cloud Agent image (which ships Node 22).
# Idempotent. Does not touch the repo checkout.
set -euo pipefail

NODE_VERSION=24.23.0

if ! /usr/local/bin/node -v 2>/dev/null | grep -qx "v${NODE_VERSION}"; then
  curl -fsSL "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.xz" \
    -o "/tmp/node-v${NODE_VERSION}-linux-x64.tar.xz"
  sudo tar -xJf "/tmp/node-v${NODE_VERSION}-linux-x64.tar.xz" \
    -C /usr/local --strip-components=1 --no-same-owner
  rm -f "/tmp/node-v${NODE_VERSION}-linux-x64.tar.xz"
fi

sudo /usr/local/bin/corepack enable
sudo /usr/local/bin/corepack prepare yarn@4.18.1 --activate

sudo tee /etc/profile.d/node24.sh >/dev/null <<'EOF'
export PATH="/usr/local/bin:${PATH}"
EOF
sudo chmod 644 /etc/profile.d/node24.sh

# Login shells source nvm (Node 22) after /etc/profile.d, so prepend again last.
marker='# node24-before-nvm'
bashrc="${HOME}/.bashrc"
if [ -f "${bashrc}" ] && ! grep -q "${marker}" "${bashrc}"; then
  cat >>"${bashrc}" <<'EOF'

# node24-before-nvm
# Image login shells source nvm (Node 22) after /etc/profile.d. Prepend Node 24 last.
export PATH="/usr/local/bin:${PATH}"
EOF
fi
