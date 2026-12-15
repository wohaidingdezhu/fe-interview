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

test('字符串和前缀统计覆盖嵌套、重复、负数和零', () => {
  assert.equal(call(449, "validParens('a(b(c)d)')"), true);
  assert.equal(call(449, "validParens(')(')"), false);
  assert.equal(call(449, "validParens('((')"), false);
  assert.equal(call(450, "longestUnique('abba')"), 2);
  assert.equal(call(450, "longestUnique('😀a😀')"), 2);
  assert.equal(call(450, "longestUnique('')"), 0);
  assert.equal(call(451, 'countTargetRanges([1,-1,1],1)'), 3);
  assert.equal(call(451, 'countTargetRanges([0,0],0)'), 3);
});

test('区域搜索、多源传播和回溯处理不同边界', () => {
  assert.equal(call(452, 'countRegions([[1,0],[0,1]])'), 2);
  assert.equal(call(452, 'countRegions([])'), 0);
  assert.equal(call(453, 'spreadMinutes([[2,0,0]])'), 2);
  assert.equal(call(453, 'spreadMinutes([[2,1,0]])'), -1);
  assert.equal(call(453, 'spreadMinutes([[0,2,0]])'), 1);
  assert.equal(call(453, 'spreadMinutes([[1]])'), 0);
  assert.deepEqual(call(454, 'pairs([1,2,3])'), [[1,2],[1,3],[2,3]]);
  assert.deepEqual(call(454, 'pairs([1])'), []);
});

test('并查集、拓扑排序和带权最短路处理重复、循环及不可达', () => {
  assert.equal(call(455, 'countGroups(4,[[0,1],[1,2],[0,2]])'), 2);
  assert.equal(call(455, 'countGroups(0,[])'), 0);
  assert.deepEqual(call(456, 'taskOrder(3,[[0,1],[0,1],[1,2]])'), [0,1,2]);
  assert.equal(call(456, 'taskOrder(2,[[0,1],[1,0]])'), null);
  assert.deepEqual(call(457, 'shortestCosts(4,[[0,1,4],[0,2,1],[2,1,1]],0)'), [0,2,1,-1]);
  assert.deepEqual(call(457, 'shortestCosts(2,[[0,1,0]],0)'), [0,0]);
});

test('数据流第 K 大与排序结果一致，背包不会重复选择物品', () => {
  assert.deepEqual(call(458, 'kthLargestStream([4,2,5,3],2)'), [null,2,4,4]);
  for (let k = 1; k <= 5; k++) {
    const data = [3, 1, 3, -1, 5, 0];
    const expected = data.map((_, i) => i + 1 < k ? null : [...data.slice(0, i + 1)].sort((a, b) => b - a)[k - 1]);
    assert.deepEqual(call(458, `kthLargestStream(${JSON.stringify(data)},${k})`), expected);
  }
  assert.equal(call(459, 'canReachOnce([2,3],4)'), false);
  assert.equal(call(459, 'canReachOnce([2,3],5)'), true);
  assert.equal(call(459, 'canReachOnce([],0)'), true);
});

test('对撞指针、定长窗口和单调栈覆盖重复与无解', () => {
  assert.deepEqual(call(461, 'findSortedPair([-4,1,4,7],5)'), [1,2]);
  assert.equal(call(461, 'findSortedPair([1],2)'), null);
  assert.deepEqual(call(462, "findAnagramWindows('abab','ab')"), [0,1,2]);
  assert.deepEqual(call(462, "findAnagramWindows('a','ab')"), []);
  assert.deepEqual(call(463, 'nextGreater([2,1,2,4,3])'), [4,2,4,null,null]);
  assert.deepEqual(call(463, 'nextGreater([1,1])'), [null,null]);
});

test('二分答案和最大连续和处理边界情况', () => {
  assert.equal(call(464, 'minimumCapacity([3,2,2,4],2)'), 6);
  assert.equal(call(464, 'minimumCapacity([3,2,2,4],1)'), 11);
  assert.equal(call(464, 'minimumCapacity([3,2,2,4],8)'), 4);
  assert.equal(call(465, 'maxSubarraySum([-3,-1,-4])'), -1);
  assert.equal(call(465, 'maxSubarraySum([2,-1,3])'), 4);
});

test('区间专题在练习区可直接运行默认样例，也可替换为多行输入', () => {
  const run = (number, stdin) => {
    const output = [];
    runInNewContext(codeFor(number), { stdin, console: { log: value => output.push(String(value)) } });
    assert.equal(output.length, 1, `Q${number} 应只输出一行`);
    return output[0];
  };
  assert.equal(run(442, ''), '3');
  assert.equal(run(443, ''), '5');
  assert.equal(run(451, ''), '3');
  for (const [number, sample, input, expected] of [
    [466, '2', '3 -2\n1 2 3', '0'],
    [467, '1', '3 5\n1 1 5', '1'],
    [468, '4 4 5 5', '4 2\r\n-4 -3 -2 -5\r\n', '-3 -2 -2'],
    [469, '2 1 6 4 4', '3 2\n1 3 2\n3 3 -2', '2 2 0'],
    [470, '5 2', '2\n10 1000000000 4\n2 10 4', '4 2'],
    [471, '5 6', '2\n0 100 2\n100 101 3', '3 1'],
    [472, '3', '2 2\n2 2\n1 2 2\n2 2 1', '2'],
  ]) {
    assert.equal(run(number, ''), sample, `Q${number} 默认样例`);
    assert.equal(run(number, input), expected, `Q${number} 多行输入`);
  }
  assert.equal(run(469, '3 0'), '0 0 0');
  assert.equal(run(470, '0'), '0 -1');
  assert.equal(run(471, '0'), '0 0');
  assert.equal(run(472, '1 0 0'), '0');
});
