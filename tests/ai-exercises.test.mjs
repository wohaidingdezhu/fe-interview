import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { markdownNodes } from '../scripts/markdown.mjs';

// 从笔记取出学习者实际运行的代码，保证示例和手算结果一致。
const exercise = id => {
  const text = readFileSync(new URL(`../src/articles/ai/${id}.md`, import.meta.url), 'utf8');
  const blocks = markdownNodes(text, ['code']).filter(block => block.meta === 'playground');
  assert.equal(blocks.length, 1);
  return (stdin = '') => {
    const output = [];
    runInNewContext(blocks[0].value, { stdin, console: { log: value => output.push(String(value)) } });
    return output;
  };
};

test('注意力练习先掩码再归一化，可见范围覆盖一到三个位置', () => {
  const run = exercise('ai-attention');
  assert.deepEqual(run('1'), ['1.000 0.000 0.000', '8.000']);
  assert.deepEqual(run(), ['0.750 0.250 0.000', '7.000']);
  assert.deepEqual(run('3'), ['0.300 0.100 0.600', '62.800']);
  assert.throws(() => run('4'), /请输入/);
});

test('采样练习保留达到 Top-p 的候选，按剩余概率重新归一化', () => {
  const run = exercise('ai-sampling');
  assert.deepEqual(run(), ['A=0.667 B=0.333', 'B']);
  assert.deepEqual(run('0.5 0.75 0.8'), ['A=1.000', 'A']);
  assert.deepEqual(run('1 0.6 0.8'), ['A=1.000', 'A']);
  assert.deepEqual(run('1 1 0.95'), ['A=0.600 B=0.300 C=0.100', 'C']);
  for (const input of ['0 1 0', '1 0 0', '1 1 1']) assert.throws(() => run(input), /需要正温度/);
});

test('推理指标练习区分首个 Token 和后续间隔，拒绝矛盾的时间记录', () => {
  const run = exercise('ai-inference');
  assert.deepEqual(run(), ['TTFT 300 ms', 'TPOT 100.0 ms']);
  assert.deepEqual(run('780 900 7'), ['TTFT 780 ms', 'TPOT 20.0 ms']);
  assert.deepEqual(run('300 300 1'), ['TTFT 300 ms', 'TPOT 无可用间隔']);
  for (const input of ['900 300 7', '1 2 1', '0 0 0']) assert.throws(() => run(input), /请核对/);
});
