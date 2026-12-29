import { test, expect } from '@playwright/test';

test('全局搜索与笔记列表按网络专栏顺序展示同分结果，翻篇后返回原搜索位置', async ({ page }) => {
  const hrefs = ['basics', 'monitoring', 'media', 'repair'].map(id => `?article=network-${id}`);
  const readLinks = links => links.evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
  await page.goto('/');
  await page.getByRole('searchbox', { name: '搜索题目和笔记' }).fill('网络知识');
  await expect.poll(() => readLinks(page.locator('.search-results > a'))).toEqual(hrefs);
  await page.getByRole('link', { name: '查看专题与笔记 →' }).click();
  const notes = page.locator('.resource-card h2 a');
  await expect.poll(() => readLinks(notes)).toEqual(hrefs);
  await page.getByRole('combobox', { name: '列表排序' }).selectOption('newest');
  await expect.poll(() => readLinks(notes)).toEqual(hrefs);
  const listURL = page.url();
  await notes.nth(1).click();
  await page.getByRole('navigation', { name: '上一篇和下一篇' }).getByRole('link').last().click();
  await expect(page).toHaveURL(/article=network-media$/);
  await page.getByRole('link', { name: /返回原列表/ }).click();
  await expect(page).toHaveURL(listURL);
  await expect(notes.nth(1)).toBeFocused();
});

test('网络知识正文翻篇遵循四步顺序，首尾不串入其他专题', async ({ page }) => {
  await page.goto('/?view=learning&path=home-network');
  const steps = page.getByRole('list', { name: '网络知识 学习步骤' }).getByRole('heading').getByRole('link');
  await expect(steps).toHaveCount(4);
  const hrefs = await steps.evaluateAll(links => links.map(link => link.getAttribute('href')));
  await steps.first().click();
  const neighbors = page.getByRole('navigation', { name: '上一篇和下一篇' }).getByRole('link');
  for (let i = 0; i < hrefs.length; i++) {
    const expected = [hrefs[i - 1], hrefs[i + 1]].filter(Boolean);
    await expect.poll(() => neighbors.evaluateAll(links => links.map(link => link.getAttribute('href')))).toEqual(expected);
    if (i + 1 < hrefs.length) await neighbors.last().click();
  }
  await neighbors.first().click();
  await expect(page).toHaveURL(/article=network-media$/);
  await page.getByRole('link', { name: /返回原列表/ }).click();
  await expect(steps.first()).toBeFocused();
});

test('独立访问网络笔记可从面包屑返回专栏，普通网络文章仍保留分类', async ({ page }) => {
  await page.goto('/articles/network-media/');
  const breadcrumb = page.getByRole('navigation', { name: '面包屑' });
  await breadcrumb.getByRole('link', { name: '网络知识', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: '网络知识' })).toBeVisible();
  await page.goto('/?article=http-cache');
  await expect(breadcrumb.getByRole('link', { name: '网络', exact: true })).toHaveAttribute('href', /view=notes&category=/);
});

test('网络知识独立入口保留网络题库，四篇笔记可逐篇打开并返回栏目', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('button', { name: '打开导航' });
  if (await menu.isVisible()) await menu.click();
  const categories = page.getByRole('navigation', { name: '分类导航' });
  await expect(categories.getByRole('link', { name: '网络', exact: true })).toHaveAttribute('href', /view=questions&category=/);
  const entry = page.getByRole('navigation', { name: '资料库入口' }).getByRole('link', { name: '网络知识' });
  await entry.click();
  const steps = page.getByRole('list', { name: '网络知识 学习步骤' });
  const links = steps.getByRole('heading').getByRole('link');
  await expect(links).toHaveCount(4);
  for (const [index, firstSection] of [1, 4, 10, 15].entries()) {
    await links.nth(index).click();
    await expect(page.getByRole('heading', { level: 2, name: new RegExp(`^${firstSection}\\. `) })).toBeVisible();
    await expect(page.locator('.section-nav [aria-current="page"]')).toHaveText('网络知识');
    await page.getByRole('link', { name: /返回原列表/ }).click();
    await expect(page).toHaveURL(/view=learning&path=home-network$/);
    await expect(links.nth(index)).toBeFocused();
  }
});
