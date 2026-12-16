import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

const article = await readFile(new URL('../src/articles/interview-huawei-od.md', import.meta.url), 'utf8');
// 始终运行文章本身的代码。Q440 先展示 Node.js 模板，第二段才是浏览器版。
export const codeFor = (number, index = 0) => {
  const section = article.split(`## Q${number}｜`)[1]?.split(/\n## Q\d+｜/)[0];
  const blocks = (section ?? '').matchAll(/```js\n([\s\S]*?)\n```/g);
  const code = [...blocks][index]?.[1];
  assert.ok(code, `Q${number} 缺少 JavaScript 示例`);
  return code;
};

export const load = (number, name) => runInNewContext(`${codeFor(number)}\n${name}`, { stdin: '' });
