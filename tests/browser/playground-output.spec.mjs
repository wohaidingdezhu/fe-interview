import { test, expect } from '@playwright/test';

test('正文延迟加载时手机底栏预留位置，运行按钮仍可使用', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-webkit', '检查手机布局');
  let release;
  const ready = new Promise(resolve => { release = resolve; });
  await page.route('**/content/closure-*.json', async route => { await ready; await route.continue(); });
  await page.goto('/?article=closure', { waitUntil: 'domcontentloaded' });
  try {
    const nav = page.getByRole('navigation', { name: '手机阅读导航' });
    await expect(nav).toHaveAttribute('aria-busy', 'true');
    await page.getByLabel('JavaScript 代码编辑器').fill("console.log('延迟加载运行')");
    await page.getByRole('button', { name: /运行/ }).click();
    await expect(page.locator('.console-log')).toContainText('延迟加载运行');
  } finally { release(); }
  await expect(page.getByRole('navigation', { name: '手机阅读导航' })).not.toHaveAttribute('aria-busy', 'true');
});

test('控制台区分共享引用与循环引用', async ({ page }) => {
  await page.goto('/?article=closure');
  const editor = page.getByRole('textbox', { name: 'JavaScript 代码编辑器' });
  await editor.fill(`const shared = { value: 42 };
const circular = { name: 'root' };
circular.self = circular;
console.log({ first: shared, second: shared, circular });`);
  await page.getByRole('button', { name: /运行/ }).click();
  const output = page.locator('.console-log');
  await expect(output).toContainText('"first": {');
  await expect(output).toContainText('"second": {');
  await expect(output).toContainText('"self": "[Circular]"');
  await expect(output).toContainText('"value": 42');
});

test('控制台展示 Map 和 Set 的内容，区分重复引用与循环引用', async ({ page }) => {
  await page.goto('/?article=closure');
  const editor = page.getByRole('textbox', { name: 'JavaScript 代码编辑器' });
  await editor.fill(`const seen = new Set(['A', 'B', 'A']);
const counts = new Map([[1, 2], ['1', 3], ['seen', seen]]);
seen.add(counts);
console.log({ first: counts, second: counts });
console.log(new Set());
console.log('继续执行');`);
  await editor.press('Control+Enter');
  const output = page.locator('.console-log');
  await expect(output).toHaveCount(3);
  const expected = { 'Map(3)': [[1, 2], ['1', 3], ['seen', { 'Set(3)': ['A', 'B', '[Circular]'] }]] };
  const json = await output.first().evaluate(line => line.lastChild.textContent);
  expect(JSON.parse(json)).toEqual({ first: expected, second: expected });
  await expect(output.nth(1)).toContainText('"Set(0)": []');
  await expect(output.nth(2)).toContainText('继续执行');
});

test('控制台保留 symbol 和函数的文本输出', async ({ page }) => {
  await page.goto('/?article=closure');
  const editor = page.getByRole('textbox', { name: 'JavaScript 代码编辑器' });
  await editor.fill("console.log(Symbol('token')); console.log(function example() {});");
  await page.getByRole('button', { name: /运行/ }).click();
  const output = page.locator('.console-log');
  await expect(output).toHaveCount(2);
  await expect(output.nth(0)).toContainText('Symbol(token)');
  await expect(output.nth(1)).toContainText('function example');
});

test('控制台正确显示特殊数值', async ({ page }) => {
  await page.goto('/?article=closure');
  const editor = page.getByRole('textbox', { name: 'JavaScript 代码编辑器' });
  await editor.fill('console.log(NaN, Infinity, -Infinity, -0, 0);');
  await page.getByRole('button', { name: /运行/ }).click();
  await expect(page.locator('.console-log')).toContainText('NaN Infinity -Infinity -0 0');
});

test('数组和对象内的异常计算结果不会与零、空值混淆', async ({ page }) => {
  await page.goto('/?article=closure');
  const editor = page.getByRole('textbox', { name: 'JavaScript 代码编辑器' });
  await editor.fill(`const values = [, undefined, null, -0, 0, 0 / 0, 1 / 0];
console.log({ values, missing: undefined });
console.log(JSON.stringify(values));`);
  await editor.press('Control+Enter');
  const output = page.locator('.console-log');
  await expect(output).toHaveCount(2);
  const json = await output.first().evaluate(line => line.lastChild.textContent);
  expect(JSON.parse(json)).toEqual({
    values: ['[empty]', '[undefined]', null, '[-0]', 0, '[NaN]', '[Infinity]'],
    missing: '[undefined]',
  });
  await expect(output.last()).toContainText('[null,null,null,0,0,null,null]');
});

test('难以格式化的对象不会中断后续代码', async ({ page }) => {
  await page.goto('/?article=closure');
  const editor = page.getByRole('textbox', { name: 'JavaScript 代码编辑器' });
  await editor.fill(`const value = Object.create(null);
value.toJSON = () => { throw new Error('无法序列化'); };
console.log(value);
console.log('继续执行');`);
  await page.getByRole('button', { name: /运行/ }).click();
  const output = page.locator('.console-log');
  await expect(output).toHaveCount(2);
  await expect(output.nth(0)).toContainText('[无法格式化的值]');
  await expect(output.nth(1)).toContainText('继续执行');
});

test('异常代理对象不会中断控制台和后续执行', async ({ page }) => {
  await page.goto('/?article=closure');
  const editor = page.getByRole('textbox', { name: 'JavaScript 代码编辑器' });
  await editor.fill(`const value = new Proxy({}, {
  getPrototypeOf() { throw new Error('禁止读取原型'); },
  get() { throw new Error('禁止读取属性'); }
});
console.log(value);
console.log('继续执行');`);
  await page.getByRole('button', { name: /运行/ }).click();
  const output = page.locator('.console-log');
  await expect(output).toHaveCount(2);
  await expect(output.nth(0)).toContainText('[无法格式化的值]');
  await expect(output.nth(1)).toContainText('继续执行');
});

test('异常对象的自定义堆栈不会中断控制台和后续执行', async ({ page }) => {
  await page.goto('/?article=closure');
  const editor = page.getByRole('textbox', { name: 'JavaScript 代码编辑器' });
  await editor.fill(`const error = new Error('示例');
Object.defineProperty(error, 'stack', { value: () => 'custom stack' });
console.log(error);
console.log('继续执行');`);
  await page.getByRole('button', { name: /运行/ }).click();
  const output = page.locator('.console-log');
  await expect(output).toHaveCount(2);
  await expect(output.nth(0)).toContainText('custom stack');
  await expect(output.nth(1)).toContainText('继续执行');
});

test('异步抛出的异常可在控制台显示', async ({ page }, testInfo) => {
  await page.goto('/?article=closure');
  const editor = page.getByRole('textbox', { name: 'JavaScript 代码编辑器' });
  await editor.fill(`const error = new Error('异步示例');
Object.defineProperty(error, 'stack', { value: () => 'async custom stack' });
setTimeout(() => { throw error; }, 0);`);
  await page.getByRole('button', { name: /运行/ }).click();
  // 部分 WebKit 环境仅暴露通用的跨来源脚本错误信息。
  const expected = testInfo.project.name.includes('webkit') ? /async custom stack|Script error\.?/ : 'async custom stack';
  await expect(page.locator('.console-error')).toContainText(expected);
});

test('运行代码中的 console.clear 只清除之前的输出', async ({ page }) => {
  await page.goto('/?article=closure');
  const editor = page.getByRole('textbox', { name: 'JavaScript 代码编辑器' });
  await editor.fill(`console.log('清除前');
console.warn('旧警告');
console.clear();
console.log('清除后');`);
  await page.getByRole('button', { name: /运行/ }).click();
  const consolePane = page.locator('.console-lines');
  await expect(consolePane.locator('.console-log')).toHaveCount(1);
  await expect(consolePane.locator('.console-log')).toContainText('清除后');
  await expect(consolePane.locator('.console-warn')).toHaveCount(0);
  await expect(consolePane).not.toContainText('清除前');
});

test('调试输出显示在控制台并可被清空', async ({ page }) => {
  await page.goto('/?article=closure');
  const editor = page.getByRole('textbox', { name: 'JavaScript 代码编辑器' });
  await editor.fill(`console.debug('旧调试信息');
console.clear();
console.debug('新的调试信息', { count: 2 });`);
  await page.getByRole('button', { name: /运行/ }).click();
  const output = page.locator('.console-log');
  await expect(output).toHaveCount(1);
  await expect(output).toContainText('新的调试信息');
  await expect(output).toContainText('"count": 2');
  await expect(page.locator('.console-lines')).not.toContainText('旧调试信息');
});

test('断言失败显示在页面控制台，断言成功不产生错误', async ({ page }) => {
  await page.goto('/?article=closure');
  const editor = page.getByRole('textbox', { name: 'JavaScript 代码编辑器' });
  await editor.fill(`console.assert(true, '不应出现');
console.assert(false, '数量不符', { actual: 2 });
console.log('继续执行');`);
  await page.getByRole('button', { name: /运行/ }).click();
  const errors = page.locator('.console-error');
  await expect(errors).toHaveCount(1);
  await expect(errors).toContainText('数量不符');
  await expect(errors).toContainText('"actual": 2');
  await expect(page.locator('.console-log')).toContainText('继续执行');
  await expect(page.locator('.console-lines')).not.toContainText('不应出现');
});
