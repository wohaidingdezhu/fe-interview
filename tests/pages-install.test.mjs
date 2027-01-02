import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'yaml';

const workflow = parse(readFileSync('.github/workflows/pages.yml', 'utf8'));
const steps = workflow.jobs.browser.steps;
const deps = steps.find(step => step.id === 'install_deps');
const browser = steps.find(step => step.id === 'install');

test('系统依赖单独安装，浏览器下载重试不会再次启动 apt', () => {
  assert.match(deps.run, /^npx playwright install-deps "\$BROWSER"$/);
  assert.ok(steps.indexOf(deps) < steps.indexOf(browser));
  assert.doesNotMatch(browser.run, /install-deps|--with-deps/);
  assert.match(steps.find(step => step.name === 'Browser failure report').if, /steps\.install_deps\.outcome == 'success'/);
});

for (const [statuses, expected] of [['0', 0], ['124,0', 0], ['1,42', 42], ['124,124', 124]]) {
  test(`浏览器下载 ${statuses} 返回 ${expected}`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'pages-install-'));
    try {
      writeFileSync(join(dir, 'npx'), '#!/bin/sh\ncount=$(cat "$COUNT" 2>/dev/null || echo 0)\ncount=$((count+1))\necho "$count" > "$COUNT"\n[ "$1 $2 $3" = "playwright install webkit" ] || exit 90\nresult=$(printf "%s" "$STATUSES" | cut -d, -f"$count")\nexit "$result"\n', { mode: 0o755 });
      writeFileSync(join(dir, 'timeout'), '#!/bin/sh\nshift 2\nexec "$@"\n', { mode: 0o755 });
      writeFileSync(join(dir, 'sleep'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
      let status = 0;
      try {
        execFileSync('bash', ['-c', browser.run], { env: { ...process.env, BROWSER: 'webkit', COUNT: join(dir, 'count'), STATUSES: statuses, PATH: `${dir}:${process.env.PATH}` }, stdio: 'pipe' });
      } catch (error) { status = error.status; }
      assert.equal(status, expected);
      assert.equal(Number(readFileSync(join(dir, 'count'), 'utf8')), statuses.split(',').length);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
}
