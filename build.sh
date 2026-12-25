#!/bin/sh
# Builds the page into build/site, the `race` command-line runner, and `online`, the race server.
set -e
cd "$(dirname "$0")"
export PATH="$HOME/.blood/bin:$PATH"
mkdir -p build/site
blood check
# Builds that share a database cancel each other, so each MUST have its own.
blood build race -o build/race --db build/db-native & native=$!
blood build web --emit cdylib --target wasm32-unknown-unknown -o build/race.wasm --db build/db-wasm & wasm=$!
blood build server -o build/online --db build/db-online & online=$!
wait $native
wait $wasm
wait $online
rm -rf build/site && mkdir -p build/site
cp -R page/* levels/*.json build/race.wasm build/site/
# Every file in levels/ becomes a course on the menu, shortest first, with its picture if page/art has one.
node -e '
const fs = require("fs"), long = ({ route, finish }) => route.slice(1, finish + 1).reduce((sum, p, i) => sum + Math.hypot(p.x - route[i].x, p.z - route[i].z), 0)
const all = fs.readdirSync("levels").filter(f => f.endsWith(".json")).map(f => ({ id: f.slice(0, -5), ...JSON.parse(fs.readFileSync("levels/" + f, "utf8")) })).sort((a, b) => long(a) - long(b))
fs.writeFileSync("build/site/levels.json", JSON.stringify(all.map(({ id, name, about }) => ({ id, name, about, picture: fs.existsSync(`page/art/course-${id}.jpg`) }))))'
