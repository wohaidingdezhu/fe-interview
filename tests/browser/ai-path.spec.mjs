import { test, expect } from '@playwright/test';

const pathURL = '/?view=learning&path=ai-basics';
const ids = ['ai-fundamentals', 'ai-attention', 'ai-sampling', 'ai-inference', 'rag-basics', 'ai-agent-basics', 'ai-evaluation'];
const session = page => page.evaluate(() => JSON.parse(localStorage.getItem('fe-library-study-session-v1')));

test('扩充 AI 路径后，旧清单仍按原来四篇继续', async ({ page }) => {
  const saved = {
    version: 1, keys: ['a:ai-fundamentals', 'a:rag-basics', 'a:ai-agent-basics', 'a:ai-evaluation'],
    currentKey: 'a:rag-basics', returnSearch: pathURL.slice(1),
  };
  await page.goto('/');
  await page.evaluate(value => localStorage.setItem('fe-library-study-session-v1', JSON.stringify(value)), saved);
  await page.goto(pathURL);
  await page.getByRole('link', { name: '继续清单 →', exact: true }).click();
  await expect(page).toHaveURL(/article=rag-basics&study=1$/);
  await expect(page.getByRole('region', { name: '连续学习' })).toContainText('学习清单 2 / 4');
  expect((await session(page)).keys).toEqual(saved.keys);
});

test('AI 路径七步按序学习、刷新恢复和完成返回，无需加载题库目录', async ({ page }, testInfo) => {
  const questionRequests = [];
  await page.route('**/content/questions-*.json', route => {
    questionRequests.push(route.request().url());
    return route.fulfill({ status: 503, body: 'Unavailable' });
  });
  await page.goto('/');
  await page.getByRole('link', { name: '查看 AI 学习路径 →', exact: true }).click();
  await expect(page).toHaveTitle('AI 应用学习路径 · 前端资料库');
  const steps = page.getByRole('list', { name: 'AI 学习步骤' }).getByRole('link');
  await expect(steps).toHaveCount(ids.length);
  expect(await steps.evaluateAll(links => links.map(link => link.getAttribute('href')))).toEqual(ids.map(id => `?article=${id}`));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (testInfo.project.name === 'mobile-webkit') await page.screenshot({ path: testInfo.outputPath('ai-path-mobile.png'), fullPage: true });

  const rag = steps.nth(ids.indexOf('rag-basics'));
  await rag.click();
  await page.getByRole('link', { name: '← 返回原列表', exact: true }).click();
  await expect(rag).toBeFocused();
  expect(await session(page)).toBeNull();

  await page.getByRole('button', { name: '按顺序开始学习 →', exact: true }).click();
  expect(await session(page)).toMatchObject({ keys: ids.map(id => `a:${id}`), returnSearch: pathURL.slice(1) });
  const progress = page.getByRole('progressbar', { name: 'AI 路径已读进度' });
  for (const id of ids) {
    await expect(page).toHaveURL(new RegExp(`article=${id}&study=1$`));
    await expect(page.locator('.article-body')).toBeVisible();
    const lab = page.getByRole('region', { name: '代码练习' });
    if (id === 'rag-basics' || id === 'ai-agent-basics') {
      await expect(lab).toHaveCount(0);
    } else {
      const code = await page.locator('.article-body pre code.language-javascript').textContent();
      await expect(lab.getByLabel('JavaScript 代码编辑器')).toHaveValue(code.trimEnd());
    }
    if (id === 'rag-basics') {
      await page.getByRole('link', { name: '暂停', exact: true }).click();
      await expect(progress).toHaveAttribute('value', String(ids.indexOf('rag-basics')));
      await page.reload();
      await page.getByRole('link', { name: '继续清单 →', exact: true }).click();
      await expect(page).toHaveURL(/article=rag-basics&study=1$/);
    }
    await page.getByRole('button', { name: /标记已读并/ }).click();
  }
  await page.getByRole('button', { name: '结束清单并返回列表', exact: true }).click();
  await expect(page).toHaveURL(new URL(pathURL, page.url()).href);
  await expect(progress).toHaveAttribute('value', String(ids.length));
  await expect(page.getByRole('button', { name: '只学未读（0 步）', exact: true })).toBeDisabled();
  expect(await session(page)).toBeNull();
  expect(questionRequests).toEqual([]);
});

test('我的学习可进入 AI 路径，未读和待复习使用已有笔记标记', async ({ page }) => {
  await page.goto('/?view=learning');
  await page.getByRole('link', { name: '查看 AI 学习路径 →', exact: true }).click();
  const steps = page.getByRole('list', { name: 'AI 学习步骤' }).getByRole('listitem');
  await steps.nth(0).getByRole('button', { name: '○ 已读', exact: true }).click();
  await steps.nth(ids.indexOf('rag-basics')).getByRole('button', { name: '↻ 复习', exact: true }).click();
  await page.getByRole('button', { name: '只学未读（5 步）', exact: true }).click();
  await expect(page).toHaveURL(/article=ai-attention&study=1$/);
  expect((await session(page)).keys).toEqual(['a:ai-attention', 'a:ai-sampling', 'a:ai-inference', 'a:ai-agent-basics', 'a:ai-evaluation']);
  await page.getByRole('link', { name: '暂停', exact: true }).click();
  await page.getByRole('button', { name: '复习待复习（1 步）', exact: true }).click();
  await expect(page).toHaveURL(/article=rag-basics&study=1$/);
  expect((await session(page)).keys).toEqual(['a:rag-basics']);
  await expect(page.getByRole('button', { name: '标记已读并查看结果', exact: true })).toBeEnabled();
});
