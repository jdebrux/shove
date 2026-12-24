#!/bin/sh
# Every check. Build first.
set -e
cd "$(dirname "$0")/.."
export PATH="$HOME/.blood/bin:$PATH"
blood test & rules=$!
node test/same.mjs & same=$!
node test/balance.mjs & balance=$!
wait $rules
wait $same
wait $balance
node test/play.mjs demo,keys,phone,remember,calm,places,finish
