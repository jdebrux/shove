// Waits for its turn, because browser checks from two worktrees at once slow each other down until they fail.
// It MUST be the first import, so that nothing starts while waiting.
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'

if (!process.env.SHOVE_TURN && fs.existsSync('/usr/bin/lockf')) {
  const lock = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: import.meta.dirname, encoding: 'utf8' }).trim() + '/checks.lock'
  process.exit(spawnSync('lockf', ['-k', lock, process.execPath, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, SHOVE_TURN: '1' } }).status ?? 1)
}
