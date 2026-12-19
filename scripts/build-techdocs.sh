#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
for component in backstage-devex-kit payments-api edge-gateway; do
  config="dev/catalog/$component/mkdocs.yml"
  if [[ "$component" == backstage-devex-kit ]]; then config=mkdocs.yml; fi
  mkdocs build --strict --config-file "$config" --site-dir "$PWD/.tools/techdocs/default/component/$component"
done
