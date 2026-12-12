import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

const article = await readFile(new URL('../src/articles/interview-huawei-od.md', import.meta.url), 'utf8');
const load = (number, name) => {
  const section = article.split(`## Q${number}｜`)[1]?.split(/\n## Q\d+｜/)[0];
  const code = section?.match(/```js\n([\s\S]*?)\n```/)?.[1];
  assert.ok(code, `缺少 Q${number} 代码`);
  return runInNewContext(`${code}\n${name}`);
};

test('区间和计数与暴力枚举一致，包括负数和重复前缀', () => {
  const count = load(451, 'countTargetRanges');
  for (let mask = 0; mask < 81; mask++) {
    let x = mask; const nums = Array.from({ length: 4 }, () => { const v = x % 3 - 1; x = Math.floor(x / 3); return v; });
    for (let target = -2; target <= 2; target++) {
      let expected = 0;
      for (let i = 0; i < nums.length; i++) for (let j = i, sum = 0; j < nums.length; j++) { sum += nums[j]; if (sum === target) expected++; }
      assert.equal(count(nums, target), expected, `${nums} target=${target}`);
    }
  }
});

test('最小装运容量与穷举容量一致', () => {
  const solve = load(464, 'minimumCapacity');
  for (let mask = 0; mask < 81; mask++) {
    let x = mask; const weights = Array.from({ length: 4 }, () => { const v = x % 3 + 1; x = Math.floor(x / 3); return v; });
    for (let days = 1; days <= 5; days++) {
      let expected = Math.max(...weights);
      for (;; expected++) {
        let used = 1, current = 0;
        for (const weight of weights) { if (current + weight > expected) { used++; current = 0; } current += weight; }
        if (used <= days) break;
      }
      assert.equal(solve(weights, days), expected, `${weights} days=${days}`);
    }
  }
});
