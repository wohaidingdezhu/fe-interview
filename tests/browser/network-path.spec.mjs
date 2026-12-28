import { test, expect } from '@playwright/test';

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
