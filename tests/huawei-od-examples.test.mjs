import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import test from 'node:test';

const article = await readFile(new URL('../src/articles/interview-huawei-od.md', import.meta.url), 'utf8');
const codeFor = number => {
  const section = article.split(`## Q${number}｜`)[1]?.split(/\n## Q\d+｜/)[0];
  const code = section?.match(/```js\n([\s\S]*?)\n```/)?.[1];
  assert.ok(code, `Q${number} 缺少 JavaScript 示例`);
  return code;
};
const call = (number, expression) => JSON.parse(JSON.stringify(runInNewContext(`${codeFor(number)}\n${expression}`)));

test('机试输入模板处理负数和空输入', () => {
  const run = input => spawnSync(process.execPath, ['-e', codeFor(440)], { input, encoding: 'utf8' });
  assert.equal(run('3\n2 -1 4\n').stdout.trim(), '5');
  assert.equal(run('').stdout, '');
});

test('浏览器输入示例使用练习区输入并输出正确结果', () => {
  const section = article.split('## Q440｜')[1].split(/\n## Q\d+｜/)[0];
  const snippets = [...section.matchAll(/```js\n([\s\S]*?)\n```/g)];
  assert.ok(snippets[1], '缺少浏览器输入示例');
  const output = [];
  runInNewContext(snippets[1][1], { stdin: '3\n2 -1 4\n', console: { log: value => output.push(value) } });
  assert.deepEqual(output, [5]);
});

test('排序与窗口覆盖同分、空结果和零元素', () => {
  assert.deepEqual(call(441, 'topTasks([{id:3,score:8},{id:1,score:8},{id:2,score:9}],2)'), [2, 1]);
  assert.deepEqual(call(441, 'topTasks([{id:1,score:2}],0)'), []);
  assert.equal(call(442, 'longestWithinLimit([2,1,0,3],3)'), 3);
  assert.equal(call(442, 'longestWithinLimit([4,5],3)'), 0);
  assert.equal(call(442, 'longestWithinLimit([0,0],0)'), 2);
});

test('区间求和、网格搜索与硬币问题处理边界', () => {
  assert.equal(call(443, 'makeRangeSum([3,-1,4,2])(1,3)'), 5);
  assert.equal(call(443, 'makeRangeSum([3,-1,4,2])(0,0)'), 3);
  assert.equal(call(444, 'shortestGridPath([[0,0,1],[1,0,0]])'), 3);
  assert.equal(call(444, 'shortestGridPath([[0]])'), 0);
  assert.equal(call(444, 'shortestGridPath([[0,1],[1,0]])'), -1);
  assert.equal(call(445, 'minCoins([1,3,4],6)'), 2);
  assert.equal(call(445, 'minCoins([0,2],3)'), -1);
  assert.equal(call(445, 'minCoins([],0)'), 0);
});

test('哈希统计、二分边界与区间贪心覆盖并列和空输入', () => {
  assert.equal(call(446, "mostFrequent(['go','js','go','js'])"), 'go');
  assert.equal(call(446, "mostFrequent(['b','a','b'])"), 'b');
  assert.equal(call(447, 'lowerBound([1,2,2,5],2)'), 1);
  assert.equal(call(447, 'lowerBound([],2)'), 0);
  assert.equal(call(447, 'lowerBound([1,2],3)'), 2);
  assert.equal(call(448, 'maxNonOverlapping([[1,4],[2,3],[3,5]])'), 2);
  assert.equal(call(448, 'maxNonOverlapping([])'), 0);
});
