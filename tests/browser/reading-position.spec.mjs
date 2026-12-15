import { test, expect } from '@playwright/test';

const learningKey = 'fe-library-learning-v1';
const readLearning = page => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? 'null'), learningKey);
const delayPositions = () => {
  const schedule = window.setTimeout;
  window.resumePositions = () => { window.setTimeout = schedule; };
  window.readingPositions = [];
  window.setTimeout = function (callback, delay, ...args) {
    if (delay === 500 && typeof callback === 'function') {
      window.readingPositions.push(() => callback(...args));
      return schedule.call(this, callback, 120_000, ...args);
    }
    return schedule.call(this, callback, delay, ...args);
  };
};
const queuedPositions = page => page.evaluate(() => window.readingPositions.length);
const runLatestPosition = page => page.evaluate(() => window.readingPositions.at(-1)());
const jumpToQuestion = async (page, number) => {
  await page.getByRole('searchbox', { name: '搜索题目和笔记' }).fill(`Q${number}`);
  await page.locator('.search-results').getByRole('link', { name: new RegExp(`Q${number}`) }).click();
  await expect(page.getByRole('heading', { name: new RegExp(`Q${number}｜`) })).toBeFocused();
  await expect(page.locator(`#toc-links a[href$="#q${number}"]`)).toHaveAttribute('aria-current', 'location');
};

test('清空记录后旧标签页的定位任务不能恢复旧位置，新的阅读仍可记录', async ({ page, context }) => {
  await page.addInitScript(() => window.addEventListener('storage', event => event.stopImmediatePropagation()));
  await page.goto('/?article=interview-html-css#q5');
  await expect(page.getByRole('heading', { name: /Q5｜/ })).toBeFocused();
  await expect.poll(async () => (await readLearning(page))?.lastRead?.anchor).toBe('q5');

  // 只截留清空前的任务，避免切回旧标签页时取到后来排队的回调。
  await page.evaluate(delayPositions);
  await jumpToQuestion(page, 6);
  await expect.poll(() => queuedPositions(page)).toBeGreaterThan(0);
  const stalePosition = await page.evaluateHandle(() => window.readingPositions.at(-1));

  const manager = await context.newPage();
  await manager.goto('/?view=learning');
  await manager.getByText('记录管理 · 备份与清理', { exact: true }).click();
  manager.once('dialog', dialog => dialog.accept());
  await manager.getByRole('button', { name: '清空全部记录' }).click();
  const cleared = await readLearning(manager);
  expect(cleared).toMatchObject({ entries: {}, resetAt: expect.any(String) });
  expect(cleared.lastRead).toBeUndefined();

  await stalePosition.evaluate(run => run());
  expect(await readLearning(page)).toEqual(cleared);
  expect(await readLearning(manager)).toEqual(cleared);

  // 新阅读走正常的防抖保存，不能在滚动过程中强制执行中间位置的任务。
  await page.evaluate(() => window.resumePositions());
  await jumpToQuestion(page, 7);
  const expected = { resetAt: cleared.resetAt, lastRead: { anchor: 'q7' } };
  await expect.poll(() => readLearning(page)).toMatchObject(expected);
  await expect.poll(() => readLearning(manager)).toMatchObject(expected);
});

test('旧标签页延迟写入时保留另一标签页较新的阅读位置', async ({ page, context }) => {
  await page.addInitScript(delayPositions);
  await page.addInitScript(now => { Date.now = () => now; }, Date.parse('2026-01-01T00:00:00Z'));
  await page.goto('/?article=interview-html-css#q5');
  await expect(page.getByRole('heading', { name: /Q5｜/ })).toBeFocused();
  await expect.poll(() => queuedPositions(page)).toBeGreaterThan(0);

  const newer = await context.newPage();
  await newer.goto('/?article=interview-html-css#q6');
  await expect.poll(async () => (await readLearning(newer))?.lastRead?.anchor).toBe('q6');
  const latest = await readLearning(newer);

  await runLatestPosition(page);
  expect(await readLearning(newer)).toEqual(latest);
});

test('不存在的单题不会生成新的阅读位置', async ({ page }) => {
  await page.addInitScript(delayPositions);
  await page.goto('/?article=interview-huawei-od&study=1&question=q999999#q999999');
  await expect(page.getByText('未找到这道题，请从清单目录重新选择。')).toBeVisible();
  // 等待一次后续交互完成，确认无效题目没有安排延迟写入。
  await page.getByRole('searchbox', { name: '搜索题目和笔记' }).fill('Q442');
  await expect(page.locator('.search-results').getByRole('link', { name: /Q442/ })).toBeVisible();
  expect(await queuedPositions(page)).toBe(0);
});
