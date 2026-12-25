import test from 'node:test';
import assert from 'node:assert/strict';
import { contentAssets } from '../scripts/content-assets.mjs';
import { studyContent } from '../src/article-body.ts';

const bodyFor = content => {
  const { catalog, assets } = contentAssets({
    articles: [{ id: 'topic', title: '专题', tags: [], content }], resources: [],
  });
  const [article] = catalog.articles;
  assert.equal(article.questionRanges, undefined);
  return JSON.parse(assets.find(item => item.fileName === article.bodyPath).source);
};

test('单题范围按 Markdown 标题计算，保留中文、表情、换行和代码中的伪题号', () => {
  const first = '## Q9｜题目 🧭\r\n\r\n```md\r\n## Q10｜代码\r\n```\r\n\r\n';
  const last = '## Q11｜另一题\r\n\r\n### 思路\r\n正文。';
  const content = '前言\r\n\r\n' + first + last;
  const body = bodyFor(content);
  assert.deepEqual(Object.keys(body.questionRanges), ['q9', 'q11']);
  assert.equal(studyContent(body, 'q9'), first);
  assert.equal(studyContent(body, 'q11'), last);
  assert.equal(studyContent(body, 'q10'), content);
  assert.equal(body.content, content);
});

test('跨题链接和脚注定义必须由完整 Markdown 解析，普通笔记不带范围', () => {
  for (const [ref, definition] of [
    ['[来源][a]', '[a]: https://example.com'],
    ['注释[^a]', '[^a]: 来自第二题'],
  ]) {
    const content = '## Q1｜第一题\n\n' + ref + '\n\n## Q2｜第二题\n\n' + definition;
    const body = bodyFor(content);
    assert.equal(body.questionRanges, undefined);
    assert.equal(studyContent(body, 'q1'), content);
  }
  assert.deepEqual(bodyFor('## 普通章节'), { content: '## 普通章节' });
});

test('旧版正文和无效范围回退整篇，避免截错题或截断答案', () => {
  const content = '## Q1｜第一题\n\n正文\n\n## Q2｜第二题\n\n答案';
  assert.equal(studyContent({ content }, 'q1'), content);
  for (const range of [null, {}, [], [1, 4], [-1, 3], [0, 3], [0.5, 11], [12, 10], [0, content.length + 1]]) {
    assert.equal(studyContent({ content, questionRanges: { q1: range } }, 'q1'), content);
  }
  assert.equal(studyContent({ content, questionRanges: { q1: [content.indexOf('## Q2'), content.length] } }, 'q1'), content);
});
