#!/bin/sh
# Builds the page into build/site, and the `race` command-line runner.
set -e
cd "$(dirname "$0")"
export PATH="$HOME/.blood/bin:$PATH"
mkdir -p build/site
blood check
# Builds that share a database cancel each other, so each MUST have its own.
blood build race -o build/race --db build/db-native & native=$!
blood build web --emit cdylib --target wasm32-unknown-unknown -o build/race.wasm --db build/db-wasm & wasm=$!
wait $native
wait $wasm
cp page/* levels/*.json build/race.wasm build/site/
