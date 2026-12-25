#!/bin/sh
# Every check. Build first.
set -e
cd "$(dirname "$0")/.."
export PATH="$HOME/.blood/bin:$PATH"
# Two full runs at once would slow each other down until checks fail, so every worktree waits its turn.
if [ -z "$SHOVE_TURN" ] && command -v lockf >/dev/null; then
  exec env SHOVE_TURN=1 lockf -k "$(git rev-parse --path-format=absolute --git-common-dir)/checks.lock" "$0"
fi
blood test & rules=$!
node test/play.mjs & page=$!
# Every file in extra/ is a check that needs no browser.
{ echo same.mjs; for level in levels/*.json; do echo "balance.mjs $level"; done; for level in station toys; do echo "worth.mjs levels/$level.json 16"; done; ls test/extra 2>/dev/null | sed 's|^|extra/|'; } | xargs -P 4 -I {} sh -c 'node test/{}'
wait $rules
wait $page
