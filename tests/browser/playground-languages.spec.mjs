import { test, expect } from '@playwright/test';

test('机试练习支持切换语言并恢复各自草稿', async ({ page }) => {
  await page.goto('/?article=interview-huawei-od#q441');
  const selector = page.getByLabel('选择编程语言');
  await page.getByLabel('JavaScript 代码编辑器').fill("console.log('JS 草稿', stdin)");
  await page.getByLabel('练习输入').fill('42');
  await selector.selectOption('Go');
  await page.getByLabel('Go 代码编辑器').fill('// Go 草稿');
  await expect(page.getByRole('button', { name: /运行/ })).toBeDisabled();
  await expect(page.getByRole('note')).toContainText('暂不支持运行或提交');
  await selector.selectOption('JavaScript');
  await expect(page.getByLabel('JavaScript 代码编辑器')).toHaveValue("console.log('JS 草稿', stdin)");
  await page.getByRole('button', { name: /运行/ }).click();
  await expect(page.locator('.console-log')).toContainText('JS 草稿 42');
  await selector.selectOption('Python');
  await selector.selectOption('JavaScript');
  await expect(page.locator('.console-log')).toContainText('JS 草稿 42');
  await page.reload();
  await expect(page.getByLabel('JavaScript 代码编辑器')).toHaveValue("console.log('JS 草稿', stdin)");
  await selector.selectOption('Go');
  await expect(page.getByLabel('Go 代码编辑器')).toHaveValue('// Go 草稿');
  await page.goto('/?article=interview-huawei-od#q442');
  await selector.selectOption('Go');
  await expect(page.getByLabel('Go 代码编辑器')).not.toHaveValue('// Go 草稿');
});

test('恢复草稿时不会自动展示无关的默认代码运行结果', async ({ page }) => {
  await page.goto('/?article=closure');
  await page.getByLabel('JavaScript 代码编辑器').fill("console.log('我的草稿')");
  await page.reload();
  await expect(page.getByLabel('JavaScript 代码编辑器')).toHaveValue("console.log('我的草稿')");
  await expect(page.frameLocator('iframe[title="JavaScript 运行结果"]').locator('body')).toHaveText('运行代码后在此查看预览');
  await expect(page.locator('.console-empty')).toBeVisible();
  await page.getByRole('button', { name: /运行/ }).click();
  await expect(page.locator('.console-log')).toContainText('我的草稿');
});

test('浏览器拒绝保存时保留当前页面代码并提示', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new Error('storage unavailable'); };
  });
  await page.goto('/?article=closure');
  await page.getByLabel('JavaScript 代码编辑器').fill('console.log(123)');
  await expect(page.getByRole('status').filter({ hasText: '草稿保存失败' })).toBeVisible();
  await expect(page.getByLabel('JavaScript 代码编辑器')).toHaveValue('console.log(123)');
});

test('重置后可撤销并恢复当前语言草稿', async ({ page }) => {
  await page.goto('/?article=interview-huawei-od#q440');
  const editor = page.getByLabel('JavaScript 代码编辑器');
  await editor.fill('console.log(42)');
  await page.getByRole('button', { name: '重置', exact: true }).click();
  await expect(editor).not.toHaveValue('console.log(42)');
  await page.getByRole('button', { name: '重置', exact: true }).click();
  await page.getByLabel('选择编程语言').selectOption('Go');
  await page.getByLabel('Go 代码编辑器').fill('// 另一种语言的修改');
  await page.getByLabel('选择编程语言').selectOption('JavaScript');
  await page.getByRole('button', { name: '撤销重置' }).click();
  await expect(editor).toHaveValue('console.log(42)');
  await page.reload();
  await expect(editor).toHaveValue('console.log(42)');
});

test('调整字号并切换语言时保留当前字号', async ({ page }) => {
  await page.goto('/?article=closure');
  const editor = page.getByLabel('JavaScript 代码编辑器');
  await expect(editor).toHaveCSS('font-size', '12px');
  await page.getByRole('button', { name: '增大编辑器字号' }).click();
  await expect(editor).toHaveCSS('font-size', '13px');
  await page.getByLabel('选择编程语言').selectOption('Go');
  await expect(page.getByLabel('Go 代码编辑器')).toHaveCSS('font-size', '13px');
  await page.getByRole('button', { name: '减小编辑器字号' }).click();
  await expect(page.getByRole('button', { name: '减小编辑器字号' })).toBeDisabled();
});

test('草稿读取失败时不会覆盖无法读取的已有草稿', async ({ page }) => {
  await page.addInitScript(() => {
    const getItem = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      if (key.startsWith('fe-playground:')) throw new Error('storage read unavailable');
      return getItem.call(this, key);
    };
  });
  await page.goto('/?article=closure');
  const key = 'fe-playground:v1:closure:article:JavaScript';
  await page.evaluate(key => localStorage.setItem(key, '之前的草稿'), key);
  await page.getByLabel('JavaScript 代码编辑器').fill('新的会话草稿');
  await expect(page.getByRole('status').filter({ hasText: '避免覆盖已有草稿' })).toBeVisible();
  await expect(page.getByLabel('JavaScript 代码编辑器')).toHaveValue('新的会话草稿');
  const stored = await page.evaluate(key => localStorage[key], key);
  expect(stored).toBe('之前的草稿');
});

test('其他页面更新草稿后旧页面不会覆盖新内容', async ({ page, context }) => {
  await page.goto('/?article=closure');
  const other = await context.newPage();
  await other.goto('/?article=closure');
  await expect(other.getByLabel('JavaScript 代码编辑器')).toBeVisible();
  await expect(other.getByRole('status').filter({ hasText: '草稿保存在当前浏览器' })).toBeVisible();
  await page.getByLabel('JavaScript 代码编辑器').fill('较新的草稿');
  await expect(page.getByRole('status').filter({ hasText: '草稿保存在当前浏览器' })).toBeVisible();
  await other.getByLabel('JavaScript 代码编辑器').fill('当前页面修改');
  await expect(other.getByRole('status').filter({ hasText: '其他页面已更新此草稿' })).toBeVisible();
  await expect(other.getByLabel('JavaScript 代码编辑器')).toHaveValue('当前页面修改');
  await other.getByLabel('选择编程语言').selectOption('Go');
  await other.getByLabel('Go 代码编辑器').fill('// Go 草稿');
  await expect(other.getByRole('status').filter({ hasText: '草稿保存在当前浏览器' })).toBeVisible();
  await other.getByLabel('选择编程语言').selectOption('JavaScript');
  await expect(other.getByRole('status').filter({ hasText: '其他页面已更新此草稿' })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('JavaScript 代码编辑器')).toHaveValue('较新的草稿');
  await other.close();
});
