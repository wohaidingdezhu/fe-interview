import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { markdownNodes } from '../scripts/markdown.mjs';
import { inspectQuestions } from '../scripts/publication.mjs';

const content = readFileSync(new URL('../src/articles/interview-ai-fullstack.md', import.meta.url), 'utf8');
const question = inspectQuestions({ content }).find(item => item.number === 385);
const loadExample = () => {
  const code = markdownNodes(question.body, ['code']).find(block => block.lang === 'js');
  assert.ok(code, 'Q385 应包含可直接运行的 JavaScript 示例');
  const output = [];
  const run = runInNewContext(code.value + '\nrunReview', { console: { log: value => output.push(value) } });
  return { run, output };
};

test('Q385 的示例按检查结果判定完成，发现坏链也可以完成检查', () => {
  const { run, output } = loadExample();
  assert.deepEqual(output, ['completed', 'incomplete', 'no_progress', 'step_limit']);
  const result = run(({ remaining }) => remaining[0], id => id === 'closure' ? 2 : 0, 2);
  assert.equal(result.status, 'completed');
  assert.deepEqual(Array.from(result.results, pair => [...pair]), [['closure', 2], ['http-cache', 0]]);
  assert.deepEqual([...result.remaining], []);
});

test('提前结束、重复请求和预算耗尽都保留进度，不多执行工具', () => {
  const { run } = loadExample();
  for (const [next, budget, status] of [
    ['finish', 3, 'incomplete'], ['closure', 3, 'no_progress'], ['http-cache', 1, 'step_limit'],
  ]) {
    const calls = [];
    const result = run(({ results }) => results.length ? next : 'closure', id => {
      calls.push(id);
      return 0;
    }, budget);
    assert.equal(result.status, status);
    assert.deepEqual(calls, ['closure']);
    assert.deepEqual([...result.remaining], ['http-cache']);
  }
});

test('拒绝范围外的目标，工具未给出有效检查结果时不计完成', () => {
  const { run } = loadExample();
  const denied = run(() => 'other', () => assert.fail('不应调用工具'));
  assert.equal(denied.status, 'denied');
  for (const invalid of [null, -1, '0', NaN]) {
    const result = run(({ remaining }) => remaining[0], id => id === 'closure' ? 2 : invalid);
    assert.equal(result.status, 'invalid_result');
    assert.deepEqual(Array.from(result.results, pair => [...pair]), [['closure', 2]]);
    assert.deepEqual([...result.remaining], ['http-cache']);
  }
  assert.throws(() => run(() => 'closure', () => 0, Infinity), /maxSteps/);
});

test('决策函数修改快照不能伪造已完成的检查', () => {
  const { run } = loadExample();
  const result = run(({ results, remaining }) => {
    results.push(['http-cache', 0]);
    remaining.length = 0;
    return 'finish';
  }, () => assert.fail('不应调用工具'));
  assert.equal(result.status, 'incomplete');
  assert.equal(result.results.length, 0);
  assert.deepEqual([...result.remaining], ['closure', 'http-cache']);
});
