import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import { EventEmitter } from 'node:events';
import { publicationPlugin } from '../scripts/publication-plugin.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readLibrary } from '../scripts/library.mjs';

function article(id, title = id) {
  return `---
id: ${id}
title: ${title}
category: 测试
description: 测试文章
kind: 知识文章
tags: [测试]
addedAt: "2026-10-09"
status: draft
quality: incomplete
---

## 正文

测试内容。
`;
}

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'fe-library-recursive-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'src/articles/browser'), { recursive: true });
  await mkdir(join(root, 'src/articles/react/hooks'), { recursive: true });
  await mkdir(join(root, 'src/articles/.hidden'), { recursive: true });
  await mkdir(join(root, 'src/data'), { recursive: true });
  await writeFile(join(root, 'src/data/resources.json'), '[]');
  await writeFile(join(root, 'src/data/question-publication.json'), '{}');
  return root;
}

test('递归读取分类子目录，并忽略隐藏目录和符号链接', async (t) => {
  const root = await fixture(t);
  await writeFile(join(root, 'src/articles/browser/chrome.md'), article('chrome', 'Chrome 调试'));
  await writeFile(join(root, 'src/articles/react/hooks/persist.md'), article('persist', '持久函数'));
  await writeFile(join(root, 'src/articles/.hidden/private.md'), article('private'));
  await symlink(join(root, 'src/articles/browser/chrome.md'), join(root, 'src/articles/browser/linked.md'));
  const library = await readLibrary(root);
  assert.deepEqual(library.articles.map((item) => item.id), ['chrome', 'persist']);
});

test('嵌套目录中的重复文章 ID 仍会阻断加载', async (t) => {
  const root = await fixture(t);
  await writeFile(join(root, 'src/articles/browser/one.md'), article('duplicate'));
  await writeFile(join(root, 'src/articles/react/hooks/two.md'), article('duplicate'));
  await assert.rejects(() => readLibrary(root), /重复 ID/);
});

test('开发目录和正文共享同一版内容，变更后失效，加载失败可重试', async t => {
  const root = await fixture(t);
  const path = join(root, 'src/articles/browser/example.md');
  await writeFile(path, article('example'));
  const plugin = publicationPlugin();
  plugin.configResolved({ root });
  const id = plugin.resolveId('virtual:library');
  const watcher = new EventEmitter();
  watcher.add = () => {};
  let middleware;
  plugin.configureServer({
    watcher, middlewares: { use(handler) { middleware = handler; } },
    moduleGraph: { getModuleById() {} }, ws: { send() {} },
  });
  const catalog = async () => JSON.parse((await plugin.load(id)).slice('export default '.length, -1));
  const request = async fileName => {
    const response = { statusCode: 200, setHeader() {}, end(body) { this.body = body; } };
    await middleware({ url: '/' + fileName }, response, error => { throw error; });
    return response;
  };
  const first = await catalog();
  const oldPath = first.articles[0].bodyPath;
  await writeFile(path, article('example').replace('测试内容', '修改正文'));
  // 文件变更通知抵达前，已经下发的目录和正文应来自同一份快照。
  assert.match((await request(oldPath)).body, /测试内容/);
  watcher.emit('change', path);
  const updated = await catalog();
  assert.notEqual(first.searchPath, updated.searchPath);
  assert.equal((await request(oldPath)).statusCode, 404);
  assert.match((await request(updated.articles[0].bodyPath)).body, /修改正文/);

  const extra = join(root, 'src/articles/react/hooks/extra.md');
  await writeFile(extra, article('extra'));
  watcher.emit('add', extra);
  assert.equal((await catalog()).articles.length, 2);
  await rm(extra);
  watcher.emit('unlink', extra);
  assert.deepEqual(await catalog(), updated);

  const resources = join(root, 'src/data/resources.json');
  await writeFile(resources, '{');
  watcher.emit('change', resources);
  await assert.rejects(catalog(), SyntaxError);
  await writeFile(resources, '[]');
  assert.deepEqual(await catalog(), updated);
});
