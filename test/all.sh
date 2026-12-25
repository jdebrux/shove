#!/bin/sh
# Every check. Build first.
set -e
cd "$(dirname "$0")/.."
export PATH="$HOME/.blood/bin:$PATH"
blood test & jobs=$!
node test/same.mjs & jobs="$jobs $!"
for level in levels/*.json; do node test/balance.mjs "$level" & jobs="$jobs $!"; done
node test/play.mjs demo,keys,phone,remember,calm,places,finish,courses,second,match,layout,gear,theft,gates,barrier & jobs="$jobs $!"
for job in $jobs; do wait "$job"; done
