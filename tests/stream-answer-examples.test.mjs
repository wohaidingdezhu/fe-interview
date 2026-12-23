import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { consumeSSE } from '../examples/interview-streams.mjs';
import { markdownNodes } from '../scripts/markdown.mjs';
import { inspectQuestions } from '../scripts/publication.mjs';

const content = await readFile(new URL('../src/articles/interview-ai-fullstack.md', import.meta.url), 'utf8');
const question = inspectQuestions({ content }).find(item => item.number === 376);
const [parser, client] = markdownNodes(question.body, ['code']).filter(block => block.lang === 'js');
const startWith = fetcher => new Function('consumeSSE', 'fetch', `${client.value}\nreturn start;`)(consumeSSE, fetcher);
const encoder = new TextEncoder();
function streamOf(chunks, cancel = () => {}) {
  return new ReadableStream({ start(controller) { for (const chunk of chunks) controller.enqueue(chunk); controller.close(); }, cancel });
}
test('SSE 消费在任意字节分块下保持事件、字符和 ID', async () => {
  const bytes = encoder.encode('\uFEFF: comment\r\nid: 7\r\nevent: delta\r\ndata: 你🙂\r\ndata: world\r\n\r\ndata:\n\nid: bad\0id\n\ndata: last\r\rdata: incomplete');
  const expected = [{ id: '7', event: 'delta', data: '你🙂\nworld' }, { id: '7', event: 'message', data: '' }, { id: '7', event: 'message', data: 'last' }];
  for (let split = 0; split <= bytes.length; split++) {
    const events = [];
    await consumeSSE(streamOf([bytes.slice(0, split), bytes.slice(split)]), event => events.push(event));
    assert.deepEqual(events, expected, `split=${split}`);
  }
  const events = [];
  await consumeSSE(streamOf([...bytes].map(byte => Uint8Array.of(byte))), event => events.push(event));
  assert.deepEqual(events, expected);
});
test('SSE 缺少终止空行不补发，非法上限拒绝', async () => {
  const events = [];
  await consumeSSE(streamOf([encoder.encode('data: pending\n')]), event => events.push(event));
  assert.deepEqual(events, []);
  await assert.rejects(consumeSSE(streamOf([]), () => {}, { maxEventChars: 0 }), RangeError);
});
test('SSE 超限和回调失败会取消流并释放读取锁', async t => {
  for (const [name, chunk, callback, options, message] of [
    ['超限', 'data: too long', () => {}, { maxEventChars: 5 }, /too large/],
    ['回调抛错', 'data: x\n\n', () => { throw new Error('consumer failed'); }, {}, /consumer failed/],
  ]) await t.test(name, async () => {
    let cancelled = false;
    const stream = new ReadableStream({ start(c) { c.enqueue(encoder.encode(chunk)); }, cancel() { cancelled = true; } });
    await assert.rejects(consumeSSE(stream, callback, options), message);
    assert.equal(cancelled, true); assert.equal(stream.locked, false);
  });
});
test('SSE 网络中断保留错误且释放锁', async () => {
  const stream = new ReadableStream({ start(c) { c.error(new Error('disconnected')); } });
  await assert.rejects(consumeSSE(stream, () => {}), /disconnected/);
  assert.equal(stream.locked, false);
});
test('流式题解与实际运行代码一致', () => {
  assert.equal(parser.value, consumeSSE.toString());
});

test('Q376 只将带完整结束事件的 SSE 响应标为成功', async () => {
  const delta = 'data: {"delta":"部分回答"}\n\n';
  for (const { body, type = 'text/event-stream', error } of [
    { body: delta + 'data: [DONE]\n\n', type: 'text/event-stream; charset=utf-8' },
    { body: 'event: delta\n' + delta + 'event: message\ndata: [DONE]\n\n' },
    { body: delta, error: /ended before/ },
    { body: delta + 'data: [DONE]\n', error: /ended before/ },
    { body: delta + 'data: [DONE]\n\n' + delta, error: /after \[DONE\]/ },
    { body: delta, type: 'text/html', error: /Expected SSE/ },
  ]) {
    const response = new Response(body, { headers: { 'Content-Type': type } });
    const start = startWith(async () => response);
    const received = [];
    const reading = start('问题', value => received.push(value));
    if (error) await assert.rejects(reading, error);
    else await reading;
    assert.deepEqual(received, type === 'text/html' ? [] : ['部分回答']);
  }
});

test('Q376 错误事件不能追加文字或冒充完成标记', async () => {
  for (const event of ['event: error\ndata: [DONE]', 'event: error\ndata: {"delta":"错误"}', 'event: delta\ndata: [DONE]']) {
    const response = new Response('data: {"delta":"已收到"}\n\n' + event + '\n\n', {
      headers: { 'Content-Type': 'text/event-stream' },
    });
    const received = [];
    const start = startWith(async () => response);
    await assert.rejects(start('问题', value => received.push(value)), /Unexpected SSE event/);
    assert.deepEqual(received, ['已收到']);
    assert.equal(response.body.locked, false);
  }
});

test('Q376 同一字节块中途取消后丢弃剩余事件，保留取消原因并释放读取锁', async () => {
  const controller = new AbortController();
  const reason = new Error('停止生成');
  // 模拟已经读入内存的完整响应，底层传输不再产生新的错误。
  const response = new Response('data: {"delta":"A"}\n\ndata: {"delta":"B"}\n\ndata: [DONE]\n\n', {
    headers: { 'Content-Type': 'text/event-stream' },
  });
  const start = startWith(async (_, options) => {
    assert.equal(options.signal, controller.signal);
    return response;
  });
  const received = [];
  await assert.rejects(start('问题', value => {
    received.push(value);
    controller.abort(reason);
  }, { signal: controller.signal }), error => error === reason);
  assert.deepEqual(received, ['A']);
  assert.equal(response.body.locked, false);
});
