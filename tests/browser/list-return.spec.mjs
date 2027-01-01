import { test, expect } from '@playwright/test';

test('界面使用系统字体，渲染和正文阅读不请求外部字体服务', async ({ page }) => {
  const requests = [];
  page.on('request', request => { if (/fonts\.(googleapis|gstatic)\.com/.test(request.url())) requests.push(request.url()); });
  await page.goto('/?view=notes', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { level: 1, name: '专题与笔记' })).toBeVisible();
  await page.locator('.resource-card h2 a').first().click();
  await expect(page.locator('.article-body')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(requests).toEqual([]);
});

test('各列表打开正文后可恢复筛选、排序和分页，刷新与浏览器历史均保留入口', async ({ page }, testInfo) => {
  const sources = ['/?view=questions&category=HTML+%2B+CSS&size=12&page=2', '/?view=notes&collection=notes&q=React&sort=title&size=12', '/?view=resources&category=工程实践&sort=title', '/?view=learning&filter=unread&kind=questions&sort=title&page=2&size=12'];
  for (const source of sources) {
    await page.goto(source, { waitUntil: 'domcontentloaded' });
    const expected = new URL(page.url()).search;
    const item = page.locator('.question-list h2 a, .resource-list h2 a').last();
    await expect(item).toBeVisible();
    const targetHref = await item.getAttribute('href');
    await item.click();
    const back = page.getByRole('link', { name: '← 返回原列表', exact: true });
    await expect(back).toHaveAttribute('href', expected);
    const reader = page.url();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(back).toHaveAttribute('href', expected);
    if (source.includes('resources') && testInfo.project.name === 'mobile-webkit') await page.screenshot({ path: testInfo.outputPath('list-return-mobile.png') });
    await back.click();
    expect(new URL(page.url()).search).toBe(expected);
    await expect(item).toHaveAttribute('href', targetHref);
    await expect(item).toBeFocused();
    await expect(item).toBeInViewport({ ratio: 0.98 });
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(reader);
    await expect(back).toHaveAttribute('href', expected);
    await back.click();
    await expect(item).toBeFocused();
  }
});

for (const source of ['learning&path=home-network', 'questions&size=12&page=2']) {
  test(`浏览器后退回到原条目，前进后再次后退仍可键盘继续（${source}）`, async ({ page }) => {
    await page.goto('/?view=' + source);
    const listURL = page.url();
    const links = page.locator('main h2 a[data-list-entry]');
    const item = links.last();
    await item.focus();
    await page.keyboard.press('Enter');
    const back = page.getByRole('link', { name: '← 返回原列表', exact: true });
    await expect(back).toBeVisible();
    const articleURL = page.url();
    await page.goBack();
    await expect(page).toHaveURL(listURL);
    await expect(item).toBeFocused();
    await expect(item).toBeInViewport();
    await page.goForward();
    await expect(page).toHaveURL(articleURL);
    await expect(back).toBeVisible();
    await page.goBack();
    await expect(item).toBeFocused();
    await expect(item).toBeInViewport();
    // 同一列表从另一条进入正文时，后退应回到刚刚选中的链接。
    await links.first().click();
    await expect(back).toBeVisible();
    await page.goBack();
    await expect(links.first()).toBeFocused();
  });
}

test('正文锚点和继续阅读保留原列表，独立分享与直接访问不带筛选记录', async ({ page, context }) => {
  await page.goto('/?view=notes&q=闭包&sort=title', { waitUntil: 'domcontentloaded' });
  const expected = new URL(page.url()).search;
  const item = page.locator('.resource-card h2 a').first();
  await item.click();
  const back = page.getByRole('link', { name: '← 返回原列表', exact: true });
  await expect(back).toHaveAttribute('href', expected);
  const next = page.getByRole('navigation', { name: '上一篇和下一篇' }).getByRole('link').first();
  await next.click();
  await expect(back).toHaveAttribute('href', expected);
  await expect(page.locator('.article-body h2').first()).toBeVisible();
  if (await page.getByRole('button', { name: /^☰ 目录/ }).isVisible()) {
    await page.getByRole('button', { name: /^☰ 目录/ }).click();
    await page.getByRole('dialog', { name: /^本页目录/ }).getByRole('link').first().click();
  } else await page.getByRole('complementary', { name: '本篇目录' }).getByRole('link').first().click();
  await expect(back).toHaveAttribute('href', expected);
  const independent = page.getByRole('link', { name: '独立文章链接 →' });
  const href = await independent.getAttribute('href');
  expect(href).not.toContain('view=');
  const direct = await context.newPage();
  await direct.goto(new URL(href, new URL('/', page.url())).href, { waitUntil: 'domcontentloaded' });
  await expect(direct.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(direct.getByRole('link', { name: '← 返回原列表', exact: true })).toHaveCount(0);
  await direct.close();
  await back.click();
  await expect(item).toBeFocused();
});

test('React 路径阅读可回到路径，学习模式沿用清单暂停入口', async ({ page }) => {
  await page.goto('/?view=learning&path=react-basics', { waitUntil: 'domcontentloaded' });
  const step = page.locator('.learning-path-steps h2 a').last();
  await step.click();
  const back = page.getByRole('link', { name: '← 返回原列表', exact: true });
  await expect(back).toHaveAttribute('href', '?view=learning&path=react-basics');
  await back.click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('React 基础学习路径');
  await expect(step).toBeFocused();
  await page.goto('/?view=questions&q=Q5', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: '开始学习 →', exact: true }).click();
  await expect(page.getByRole('region', { name: '连续学习' })).toBeVisible();
  await expect(back).toHaveCount(0);
  await page.getByRole('link', { name: '暂停', exact: true }).click();
  expect(new URL(page.url()).search).toBe('?view=questions&q=Q5');
});

test('原条目移出筛选范围时，返回列表顶部且保留筛选', async ({ page }) => {
  await page.goto('/?view=learning&filter=unread&kind=notes&q=理解作用域');
  const item = page.locator('.resource-card h2 a[href="?article=closure"]');
  const expected = new URL(page.url()).search;
  await item.click();
  await page.getByRole('button', { name: '标为已读', exact: true }).click();
  await page.getByRole('link', { name: '← 返回原列表', exact: true }).click();
  await expect(page.getByRole('heading', { name: '没有匹配的学习内容' })).toBeVisible();
  await expect(page.getByRole('main')).toBeFocused();
  expect(new URL(page.url()).search).toBe(expected);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

const retryCases = [
  { name: '题库', source: 'questions&q=Q5', retry: '重试' },
  { name: '笔记搜索', source: 'notes&collection=notes&q=网络知识&sort=title', retry: '重试搜索', index: true },
  { name: '我的学习', source: 'learning&filter=unread&kind=questions&q=Q5', retry: '重试题目目录' },
  { name: '学习路径', source: 'learning&path=react-basics', retry: '重试路径内容', anchor: '#q206' },
];

for (const entry of retryCases) test(`返回${entry.name}加载失败可直接键盘重试并恢复原条目`, async ({ page }) => {
  await page.goto('/?view=' + entry.source);
  const listURL = page.url();
  const item = page.locator('main a[data-list-entry]' + (entry.anchor ? `[href$="${entry.anchor}"]` : '')).first();
  await expect(item).toBeVisible();
  const href = await item.getAttribute('href');
  await item.click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  const asset = entry.index ? '**/search/index-*.json' : '**/content/questions-*.json';
  await page.route(asset, route => route.fulfill({ status: 503, body: 'Unavailable' }), { times: 1 });
  await page.getByRole('link', { name: '← 返回原列表', exact: true }).click();
  const retry = page.getByRole('button', { name: entry.retry, exact: true });
  await expect(retry).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(item).toHaveAttribute('href', href);
  await expect(item).toBeFocused();
  await expect(item).toBeInViewport();
  await expect(page).toHaveURL(listURL);
});

test('返回时目录尚未加载，完成后不抢用户已移到搜索框的焦点', async ({ page }) => {
  await page.goto('/?view=questions&q=Q5');
  const item = page.locator('.question-list h2 a');
  await item.click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  let release;
  const loading = new Promise(resolve => { release = resolve; });
  await page.route('**/content/questions-*.json', async route => { await loading; await route.continue(); });
  try {
    await page.getByRole('link', { name: '← 返回原列表', exact: true }).click();
    const search = page.getByRole('searchbox', { name: '搜索题目', exact: true });
    await expect(item).toHaveCount(0);
    await search.focus();
    release();
    await expect(item).toBeVisible();
    await expect(search).toBeFocused();
  } finally { release(); }
});
