import { test, expect } from '@playwright/test';

const openEditor = async page => {
  await page.goto('/?article=closure');
  const lab = page.getByRole('region', { name: '代码练习' });
  await expect(lab.getByRole('status')).toHaveText('草稿保存在当前浏览器');
  return lab;
};

test('重置后各宽度下工具栏均可完整操作，切换语言后不能误清空控制台', async ({ page }) => {
  const lab = await openEditor(page);
  await lab.getByLabel('JavaScript 代码编辑器').fill('console.log(42)');
  await lab.getByRole('button', { name: '重置', exact: true }).click();
  await expect(lab.getByRole('button', { name: '撤销重置' })).toBeVisible();
  for (const width of [1152, 768, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await lab.locator('.workbench-header').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  }
  await lab.getByRole('button', { name: '撤销重置' }).click();
  await lab.getByRole('button', { name: /运行/ }).click();
  await expect(lab.locator('.console-log')).toContainText('42');
  const selector = lab.getByLabel('选择编程语言');
  await selector.selectOption('Go');
  await expect(lab.getByRole('button', { name: '清空控制台' })).toBeHidden();
  await selector.selectOption('JavaScript');
  await expect(lab.locator('.console-log')).toContainText('42');
});

test('行号跟随代码滚动和字号变化，计入空行，复制时只取当前语言的源码', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { configurable: true,
    value: { writeText: async text => { window.copied = text; } },
  }));
  const lab = await openEditor(page);
  const editor = lab.getByLabel('JavaScript 代码编辑器');
  const toggle = lab.getByRole('button', { name: '行号' });
  const gutter = lab.locator('.editor-gutter');
  const code = '// ' + 'a'.repeat(200) + '\n\n' + 'console.log(1);\n'.repeat(80);
  await editor.fill(code);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(gutter).toHaveText(Array.from({ length: 83 }, (_, i) => i + 1).join('\n'));
  await lab.getByRole('button', { name: '增大编辑器字号' }).click();
  await expect(gutter).toHaveCSS('line-height', await editor.evaluate(el => getComputedStyle(el).lineHeight));
  expect(await editor.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  await editor.evaluate(el => { el.scrollTop = 500; });
  await expect.poll(() => gutter.evaluate(el => {
    const text = el.firstElementChild;
    return Math.round(el.getBoundingClientRect().top + parseFloat(getComputedStyle(el).paddingTop) - text.getBoundingClientRect().top);
  })).toBe(500);
  await lab.getByRole('button', { name: '复制代码' }).click();
  await expect(lab.getByRole('button', { name: '已复制' })).toBeVisible();
  expect(await page.evaluate(() => window.copied)).toBe(code);
  await lab.getByLabel('选择编程语言').selectOption('Python');
  await lab.getByLabel('Python 代码编辑器').fill('print(1)\n');
  await expect(gutter).toHaveText('1\n2');
  await lab.getByRole('button', { name: '复制代码' }).click();
  expect(await page.evaluate(() => window.copied)).toBe('print(1)\n');
  await toggle.click();
  await expect(gutter).toHaveCount(0);
  await lab.getByLabel('选择编程语言').selectOption('JavaScript');
  await expect(editor).toHaveValue(code);
  expect(await editor.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('复制被拒绝时可手动复制，切换语言后迟到的失败不会选中新草稿', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { configurable: true,
    value: { writeText: () => new Promise((_, reject) => { window.denyCopy = reject; }) },
  }));
  const lab = await openEditor(page);
  const editor = lab.getByLabel('JavaScript 代码编辑器');
  const copy = lab.getByRole('button', { name: '复制代码' });
  await editor.fill('const x = 1;');
  await copy.click();
  await page.evaluate(() => window.denyCopy(new Error('Denied')));
  await expect(editor).toBeFocused();
  expect(await editor.evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd))).toBe('const x = 1;');
  await editor.fill('const y = 2;');
  await copy.click();
  await lab.getByLabel('选择编程语言').selectOption('Go');
  await page.evaluate(() => window.denyCopy(new Error('Denied')));
  await expect(copy).toBeVisible();
  await expect(lab.getByLabel('Go 代码编辑器')).not.toBeFocused();
});
