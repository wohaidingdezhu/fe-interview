import { test, expect } from '@playwright/test';

test('华为 OD 路径可从综合题开始，运行示例、切题、暂停并恢复', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: '查看 华为 OD 学习路径 →' }).click();
  await expect(page).toHaveURL(/view=learning&path=od-intervals$/);
  const steps = page.getByRole('list', { name: '华为 OD 学习步骤' });
  await expect(steps.getByRole('listitem')).toHaveCount(18);
  await steps.getByRole('button', { name: '从第 10 步开始学习' }).click();

  const bar = page.getByRole('region', { name: '连续学习' });
  const lab = page.getByRole('region', { name: '代码练习' });
  const editor = lab.getByLabel('JavaScript 代码编辑器');
  const runSample = async (number, expected) => {
    await expect(page.getByRole('heading', { level: 1, name: new RegExp(`Q${number}｜`) })).toBeVisible();
    await expect(lab.getByRole('status')).toContainText('草稿保存在当前浏览器');
    const code = await page.locator('.article-body pre code').filter({ hasText: 'function ' }).innerText();
    await editor.fill(code);
    await editor.press('Control+Enter');
    await expect(lab.locator('.console-log')).toHaveText('›' + expected);
  };
  await runSample(471, '5 6');
  await bar.getByRole('button', { name: '标记已读并继续' }).click();
  await runSample(472, '3');
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('fe-library-learning-v1'))?.lastRead))
    .toMatchObject({ anchor: 'q472', title: expect.stringMatching(/^Q472｜/) });
  await bar.getByRole('link', { name: '暂停', exact: true }).click();
  await expect(page.getByRole('progressbar', { name: '华为 OD 路径已读进度' })).toHaveAttribute('value', '1');
  await page.reload();
  await page.getByRole('link', { name: '继续清单 →' }).click();
  await expect(editor).toHaveValue(/function firstOverload/);
  await bar.getByRole('button', { name: '标记已读并继续' }).click();
  await runSample(473, '0 5 3 -2 5');
  await bar.getByRole('button', { name: '标记已读并继续' }).click();
  await runSample(474, '3');
  for (const [number, expected] of [[448, '4'], [475, '17 3 4 5'], [476, '15']]) {
    await bar.getByRole('button', { name: '标记已读并继续' }).click();
    await runSample(number, expected);
  }
  await lab.getByLabel('练习输入').fill('2 1\n0 2 3\n2 4 5');
  await editor.press('Control+Enter');
  await expect(lab.locator('.console-log')).toHaveText('›5');
  for (const [number, expected] of [[477, '15 1 2 4 5'], [478, '3 1 1 2 2 2 1 3']]) {
    await bar.getByRole('button', { name: '标记已读并继续' }).click();
    await runSample(number, expected);
  }
  await bar.getByRole('button', { name: '标记已读并查看结果' }).click();
  await page.getByRole('button', { name: '结束清单并返回列表' }).click();
  await expect(page).toHaveURL(/view=learning&path=od-intervals$/);
  await expect(page.getByRole('progressbar', { name: '华为 OD 路径已读进度' })).toHaveAttribute('value', '9');
});

test('区间路径扩展后，旧清单仍停在原来的末题，新清单可以从进阶题开始', async ({ page }) => {
  const key = 'fe-library-study-session-v1';
  const saved = {
    version: 1, keys: ['q:471', 'q:472'], currentKey: 'q:472',
    returnSearch: '?view=learning&path=od-intervals',
  };
  await page.goto('/');
  await page.evaluate(({ key, saved }) => localStorage.setItem(key, JSON.stringify(saved)), { key, saved });
  await page.goto('/' + saved.returnSearch);
  const paused = page.getByRole('region', { name: '暂停的学习清单' });
  await expect(paused).toContainText('第 2 / 2 项 · Q472');
  await paused.getByRole('link', { name: '继续清单 →' }).click();
  const bar = page.getByRole('region', { name: '连续学习' });
  await expect(page.getByRole('heading', { level: 1, name: /^Q472｜/ })).toBeVisible();
  await expect(bar.getByRole('button', { name: '标记已读并查看结果' })).toBeEnabled();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), key)).toEqual(saved);
  await bar.getByRole('link', { name: '暂停', exact: true }).click();
  await page.getByRole('button', { name: '从第 12 步开始学习' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /^Q473｜/ })).toBeVisible();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), key))
    .toMatchObject({ keys: ['q:473', 'q:474', 'q:448', 'q:475', 'q:476', 'q:477', 'q:478'], currentKey: 'q:473' });
});
