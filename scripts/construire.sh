#!/usr/bin/env bash
# Assemble le site dans _site/ : les démos sans build sont copiées, l'onboarding est construit.
set -euo pipefail
cd "$(dirname "$0")/.."
node --test tests/*.test.mjs
rm -rf _site && mkdir -p _site/onboarding
cp -r index.html moteur cerveau logistique _site/
(cd onboarding && npm ci --no-audit --no-fund && npm run build)
cp -r onboarding/dist/. _site/onboarding/
