import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { createRunnerDocument, nextRunner } from '../src/playground-utils.ts';

test('练习控制台保留嵌套特殊值，区分数组空位、undefined 和 null', () => {
  const document = createRunnerDocument(`
    console.log({ loss: NaN, min: -Infinity, max: Infinity, missing: undefined,
      values: [, undefined, null, -0, 0, false, 'NaN'], '': undefined,
      lookup: new Map([['error', new TypeError('参数错误')], ['empty', undefined]]),
      seen: new Set([NaN, null]), token: Symbol('id'), callback() {} });
    console.log(undefined, NaN, -0, 0, Symbol('id'));
  `, 'nested');
  const lines = [];
  runInNewContext(document.match(/<script>([\s\S]+?)<\/script>/)[1], {
    window: { addEventListener() {} },
    parent: { postMessage({ level, values }) { if (level === 'log') lines.push([...values]); } },
  });
  assert.deepEqual(JSON.parse(lines[0][0]), {
    loss: '[NaN]', min: '[-Infinity]', max: '[Infinity]', missing: '[undefined]',
    values: ['[empty]', '[undefined]', null, '[-0]', 0, false, 'NaN'], '': '[undefined]',
    lookup: { 'Map(2)': [['error', '[TypeError: 参数错误]'], ['empty', '[undefined]']] },
    seen: { 'Set(2)': ['[NaN]', null] }, token: '[Symbol(id)]', callback: '[Function]',
  });
  assert.deepEqual(lines[1], ['undefined', 'NaN', '-0', '0', 'Symbol(id)']);
});

test('运行文档绑定消息通道并转义用户代码中的 script 结束标签', () => {
  const code = 'console.log("ok"); </script><script>window.parent.hacked = true</script>';
  const document = createRunnerDocument(code, 'channel-123');
  assert.match(document, /channel-123/);
  assert.match(document, /sandbox-ready/);
  assert.doesNotMatch(document, /<script>window\.parent\.hacked/);
  assert.match(document, /\\u003c\/script/);
});

test('运行文档代理 console、同步错误和未处理的 Promise 错误', () => {
  const document = createRunnerDocument('throw new Error("boom")', 'errors');
  assert.match(document, /console\[level\]/);
  assert.match(document, /unhandledrejection/);
  assert.match(document, /new Function/);
});

test('再次运行使用最新编辑代码并递增 iframe key', () => {
  const first=nextRunner(0,'console.log("first")','channel');
  const second=nextRunner(first.key,'console.log("edited")','channel');
  assert.equal(first.key,1);assert.equal(second.key,2);
  assert.match(second.document,/edited/);assert.doesNotMatch(second.document,/first/);
  assert.throws(()=>nextRunner(-1,'','channel'),RangeError);
});

test('练习输入传给运行环境并转义脚本结束标签', () => {
  const document = createRunnerDocument('console.log(stdin)', 'channel', '</script><script>bad()</script>');
  assert.match(document, /window\.stdin/);
  assert.doesNotMatch(document, /<script>bad\(\)/);
  assert.match(document, /\\u003c\/script/);
});
