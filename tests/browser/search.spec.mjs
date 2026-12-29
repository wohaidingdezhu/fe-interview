import { test, expect } from '@playwright/test';

test('全局搜索等待索引或加载失败时回车留在原页，方向键可以选择重试', async ({ page }) => {
  const pending = Promise.withResolvers();
  await page.route('**/search/index-*.json', async route => {
    await pending.promise;
    await route.fulfill({ status: 503, body: 'Unavailable' });
  }, { times: 1 });
  await page.goto('/?view=learning&path=home-network');
  const input = page.getByRole('searchbox', { name: '搜索题目和笔记' });
  const results = page.locator('.search-results');
  await input.fill('词法作用域');
  await expect(results.getByRole('status')).toContainText('正在搜索');
  try {
    await input.press('Enter');
    await expect(input).toBeFocused();
    await expect(page).toHaveURL(/path=home-network$/);
  } finally {
    pending.resolve();
  }
  await expect(results.getByRole('alert')).toContainText('503');
  await input.press('Enter');
  await expect(input).toHaveValue('词法作用域');
  await input.press('ArrowDown');
  await expect(results.getByRole('button', { name: '重试搜索' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(results.locator(':scope > a').first()).toHaveAttribute('href', '?article=closure');
  await expect(input).toBeFocused();
  await input.press('Enter');
  await expect(page).toHaveURL(/article=closure$/);
});

test('题号无匹配时回车保留输入，仍可主动选择列表入口', async ({ page }) => {
  await page.goto('/');
  const input = page.getByRole('searchbox', { name: '搜索题目和笔记' });
  await input.fill('Q999999');
  await expect(page.locator('.search-results')).toContainText('没有找到相关内容');
  await input.press('Enter');
  await expect(input).toHaveValue('Q999999');
  await expect(input).toBeFocused();
  await input.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('link', { name: '查看全部题目结果 →' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/view=questions&q=Q999999$/);
});

test('精确题号目录加载失败可重试，保留关键词并恢复键盘选择', async ({ page }, testInfo) => {
  let requests = 0;
  await page.route('**/content/questions-*.json', route => {
    requests++;
    return requests <= 2 ? route.fulfill({ status: requests === 1 ? 503 : 502, body: 'Unavailable' }) : route.continue();
  });
  await page.goto('/');
  const input = page.getByRole('searchbox', { name: '搜索题目和笔记' });
  await input.fill('Q206');
  const results = page.locator('.search-results');
  await expect(results.getByRole('alert')).toContainText('503');
  const retry = results.getByRole('button', { name: '重试搜索' });
  if (testInfo.project.use.isMobile) await retry.tap(); else await retry.click();
  await expect.poll(() => requests).toBe(2);
  await expect(results.getByRole('alert')).toContainText('502');
  await expect(input).toBeFocused();
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(results.getByRole('link', { name: /Q206/ })).toBeVisible();
  await expect(input).toHaveValue('Q206');
  await expect(input).toBeFocused();
  await input.press('ArrowDown');
  await expect(results.getByRole('link', { name: /Q206/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/article=interview-react#q206$/);
  expect(requests).toBe(3);
});

test('全文索引失败后仍可用精确题号直达，切回关键词可重试', async ({ page }) => {
  let indexRequests = 0;
  await page.route('**/search/index-*.json', route => {
    indexRequests++;
    return indexRequests === 1 ? route.fulfill({ status: 503, body: 'Unavailable' }) : route.continue();
  });
  await page.goto('/');
  const input = page.getByRole('searchbox', { name: '搜索题目和笔记' });
  const results = page.locator('.search-results');
  await input.fill(' q206 ');
  await expect(results.locator(':scope > a')).toHaveCount(1);
  await expect(results.getByRole('link', { name: /Q206/ })).toHaveAttribute('href', '?article=interview-react#q206');
  expect(indexRequests).toBe(0);
  await input.fill('Ｑ：１');
  await expect(results.locator(':scope > a')).toHaveAttribute('href', /#q1$/);
  expect(indexRequests).toBe(0);
  await input.fill('词法作用域');
  await expect(results.getByRole('alert')).toContainText('503');
  await input.fill('Q1');
  await expect(results.locator(':scope > a')).toHaveCount(1);
  await expect(results.locator(':scope > a').first()).toHaveAttribute('href', /#q1$/);
  await expect(results.getByRole('alert')).toHaveCount(0);
  expect(indexRequests).toBe(1);
  await input.fill('词法作用域');
  await expect(results.locator(':scope > a').first()).toHaveAttribute('href', '?article=closure');
  expect(indexRequests).toBe(2);
});

test('搜索结果点击或触摸可跳转，键盘选择与移出焦点仍正常', async ({ page }, testInfo) => {
  await page.goto('/');
  const input = page.getByRole('searchbox', { name: '搜索题目和笔记' });
  await input.fill('Q206');
  const result = page.locator('.search-results').getByRole('link', { name: /Q206/ });
  await expect(result).toBeVisible();
  if (testInfo.project.use.isMobile) await result.tap(); else await result.click();
  await expect(page).toHaveURL(/article=interview-react#q206$/);
  await expect(page.getByRole('heading', { level: 2, name: /Q206/ })).toBeVisible();
  await input.fill('词法作用域');
  const closure = page.locator('.search-results > a').first();
  await expect(closure).toHaveAttribute('href', '?article=closure');
  await input.press('ArrowDown');
  await expect(closure).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/article=closure$/);
  await input.fill('Q5');
  await expect(page.locator('.search-results')).toBeVisible();
  await page.getByRole('link', { name: '跳到正文' }).focus();
  await expect(page.locator('.search-results')).toHaveCount(0);
});

test('全局搜索优先笔记标题与别名，并保留精确题号', async ({ page }) => {
  await page.goto('/');
  const input = page.getByRole('searchbox', { name: '搜索题目和笔记' });
  const hits = page.locator('.search-results > a');
  for (const query of ['理解作用域与闭包', '词法作用域']) {
    await input.fill(query);
    await expect(hits.first()).toHaveAttribute('href', '?article=closure');
  }
  await input.fill('Q1');
  await expect(hits).toHaveCount(1);
  await expect(hits.first()).toHaveAttribute('href', /#q1$/);
});

test('跳转后立即继续搜索不会被导航抢走焦点', async ({ page }) => {
  await page.goto('/');
  const input = page.getByRole('searchbox', { name: '搜索题目和笔记' });
  await input.fill('词法作用域');
  const result = page.locator('.search-results > a').first();
  await expect(result).toHaveAttribute('href', '?article=closure');
  await result.evaluate(link => {
    link.focus(); link.click();
    document.querySelector('.search-wrap input').focus();
  });
  // 等导航的下一任务完成，验证后续焦点选择仍然保留。
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 0)));
  await expect(page).toHaveURL(/article=closure$/);
  await expect(input).toBeFocused();
  await input.fill('Q5');
  await expect(page.locator('.search-results').getByRole('link', { name: /Q5/ })).toBeVisible();
});

test('切换同篇题号后，延迟锚点定位保留用户新聚焦的搜索框', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?article=interview-react#q206');
  await expect(page.getByRole('heading', { name: /Q206｜/ })).toBeFocused();
  const input = page.getByRole('searchbox', { name: '搜索题目和笔记' });
  await input.fill('Q207');
  const result = page.locator('.search-results').getByRole('link', { name: /Q207/ });
  await expect(result).toBeVisible();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
  await result.evaluate(link => { link.focus(); link.click(); });
  await expect(page).toHaveURL(/article=interview-react#q207$/);
  await input.fill('Q208');
  await page.clock.runFor(100);
  await expect(input).toBeFocused();
  await expect(page.locator('.search-results').getByRole('link', { name: /Q208/ })).toBeVisible();
});

test('笔记列表默认相关性，手动排序及刷新保持选择', async ({ page }) => {
  await page.goto('/?view=notes&q=词法作用域');
  const sort = page.getByRole('combobox', { name: '列表排序' });
  await expect(sort).toHaveValue('relevance');
  await expect(page.locator('.resource-card h2 a').first()).toHaveAttribute('href', '?article=closure');
  await sort.selectOption('title');
  await page.reload();
  await expect(sort).toHaveValue('title');
  await expect(page.locator('.resource-card').first()).toBeVisible();
  const titles = await page.locator('.resource-card h2').allTextContents();
  expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, 'zh-CN')));
  await sort.selectOption('relevance');
  await expect(page.locator('.resource-card h2 a').first()).toHaveAttribute('href', '?article=closure');
  await page.getByRole('searchbox', { name: '检索当前列表' }).fill('');
  await expect(sort).toHaveValue('newest');
});

test('题库按标题相关性展示并从首个结果开始学习', async ({ page }) => {
  await page.goto('/?view=questions&q=闭包');
  await expect(page.getByRole('button', { name: '开始学习 →', exact: true })).toBeEnabled();
  const first = page.locator('.question-row').first();
  await expect(first.getByRole('heading')).toContainText('闭包');
  const number = await first.locator('.question-number').innerText();
  await page.getByRole('button', { name: '开始学习 →', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(`${number}｜`);
  await expect(page.getByRole('button', { name: /标记已读并/ })).toBeEnabled();
});

test('全局搜索只展示前六条有效结果，总数仍包含其余命中', async ({ page }) => {
  const documents = Array.from({ length: 8 }, (_, index) => ({
    id: 'interview-react', text: `React 搜索示例 ${index + 1}`, questionNumber: index + 1,
    questionTitle: `Q${index + 1}｜React`, anchor: `q${index + 1}`,
  }));
  await page.route('**/search/index-*.json', route => route.fulfill({
    json: [{ id: 'missing-article', title: 'React', text: 'React' }, ...documents],
  }));
  await page.goto('/');
  const input = page.getByRole('searchbox', { name: '搜索题目和笔记' });
  await input.fill('React');
  const results = page.locator('.search-results');
  await expect(results.getByRole('status')).toHaveText('8 个知识结果');
  const links = results.locator(':scope > a');
  await expect(links).toHaveCount(6);
  await expect(results.locator('.search-all a')).toHaveCount(3);
  await expect(links.last()).toContainText('React 搜索示例 6');
  await input.fill('示例 8');
  await expect(results.getByRole('status')).toHaveText('1 个知识结果');
  await expect(links).toHaveAttribute('href', '?article=interview-react#q8');
});
