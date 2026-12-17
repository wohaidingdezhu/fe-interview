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

test('单个语言读取失败不影响其他草稿，空草稿不会被模板替换', async ({ page }) => {
  await page.addInitScript(() => {
    const prefix = 'fe-playground:v1:closure:article:';
    localStorage.setItem(prefix + 'JavaScript', 'console.log(123)');
    localStorage.setItem(prefix + 'Go', '// 已保存');
    localStorage.setItem(prefix + 'C', '');
    const read = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      if (key === prefix + 'Go') throw new Error('读取失败');
      return read.call(this, key);
    };
  });
  await page.goto('/?article=closure');
  const lab = page.getByRole('region', { name: '代码练习' });
  const selector = lab.getByLabel('选择编程语言');
  const editor = lab.getByLabel('JavaScript 代码编辑器');
  await expect(editor).toHaveValue('console.log(123)');
  await editor.fill('console.log(456)');
  await selector.selectOption('Go');
  await expect(lab.getByRole('status')).toContainText('草稿读取失败');
  await lab.getByLabel('Go 代码编辑器').fill('// 仅本页');
  await selector.selectOption('C');
  await expect(lab.getByLabel('C 代码编辑器')).toHaveValue('');
  await expect(lab.getByRole('status')).toHaveText('草稿保存在当前浏览器');
  await selector.selectOption('Go');
  await expect(lab.getByLabel('Go 代码编辑器')).toHaveValue('// 仅本页');
  expect(await page.evaluate(() => {
    const prefix = 'fe-playground:v1:closure:article:';
    return [localStorage[prefix + 'JavaScript'], localStorage[prefix + 'Go']];
  })).toEqual(['console.log(456)', '// 已保存']);
});

test('撤销重置清除模板输出，恢复的代码要等用户主动运行', async ({ page }) => {
  await page.goto('/?article=closure');
  const lab = page.getByRole('region', { name: '代码练习' });
  const editor = lab.getByLabel('JavaScript 代码编辑器');
  const preview = lab.frameLocator('iframe').locator('body');
  await editor.fill("console.log('已执行草稿')");
  await lab.getByRole('button', { name: '重置', exact: true }).click();
  await expect(preview).toContainText('通过分数');
  await lab.getByRole('button', { name: '撤销重置' }).click();
  await expect(editor).toHaveValue("console.log('已执行草稿')");
  await expect(preview).toHaveText('运行代码后在此查看预览');
  await expect(lab.locator('.console-empty')).toBeVisible();
  await editor.press('Control+Enter');
  await expect(lab.locator('.console-log')).toContainText('已执行草稿');
});

test('外部草稿更新在编辑前提示，保留当前代码且不影响其他语言', async ({ page, context }) => {
  await page.goto('/?article=closure');
  const lab = page.getByRole('region', { name: '代码练习' });
  const editor = lab.getByLabel('JavaScript 代码编辑器');
  await editor.fill('console.log(1)');
  const other = await context.newPage();
  await other.goto('/?article=closure');
  const otherEditor = other.getByLabel('JavaScript 代码编辑器');
  await expect(otherEditor).toHaveValue('console.log(1)');
  await otherEditor.fill('console.log(2)');
  await expect(lab.getByRole('status')).toContainText('其他页面已更新此草稿');
  await expect(editor).toHaveValue('console.log(1)');
  await lab.getByLabel('选择编程语言').selectOption('Go');
  await expect(lab.getByRole('status')).toHaveText('草稿保存在当前浏览器');
  await otherEditor.fill('console.log(1)');
  await lab.getByLabel('选择编程语言').selectOption('JavaScript');
  await expect(lab.getByRole('status')).toHaveText('草稿保存在当前浏览器');
  await expect(editor).toHaveValue('console.log(1)');
});
