import { test, expect } from '@playwright/test';

test('华为 OD 路径可从综合题开始，运行示例、切题、暂停并恢复', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: '查看 华为 OD 学习路径 →' }).click();
  await expect(page).toHaveURL(/view=learning&path=od-intervals$/);
  const steps = page.getByRole('list', { name: '华为 OD 学习步骤' });
  await expect(steps.getByRole('listitem')).toHaveCount(11);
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
  await bar.getByRole('button', { name: '标记已读并查看结果' }).click();
  await page.getByRole('button', { name: '结束清单并返回列表' }).click();
  await expect(page).toHaveURL(/view=learning&path=od-intervals$/);
  await expect(page.getByRole('progressbar', { name: '华为 OD 路径已读进度' })).toHaveAttribute('value', '2');
});
