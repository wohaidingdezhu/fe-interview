const serialized = (value: string) => {
  return JSON.stringify(value).replace(/</g, '\\u003c');
};

export const createRunnerDocument = (code: string, channel: string, input = '') => {
  const safeCode = serialized(code);
  const safeChannel = serialized(channel);
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    :root { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: #243b31; background: #fbfcf8; }
    body { margin: 0; min-height: 100vh; padding: 18px; background-image: linear-gradient(#dfe7df55 1px, transparent 1px), linear-gradient(90deg, #dfe7df55 1px, transparent 1px); background-size: 24px 24px; }
    #app { min-height: 100px; }
  </style>
</head>
<body>
  <div id="app"></div>
  <script>
    const CHANNEL = ${safeChannel};
    window.stdin = ${serialized(input)};
    const post = (level, values) => parent.postMessage({ source: 'fe-js-playground', channel: CHANNEL, level, values }, '*');
    const format = (value) => {
      if (typeof value === 'string') return value;
      if (typeof value === 'bigint') return value + 'n';
      if (typeof value === 'number') return Object.is(value, -0) ? '-0' : String(value);
      try {
        if (value === undefined || typeof value === 'symbol' || typeof value === 'function') return String(value);
        if (value instanceof Error) return String(value.stack || value.message);
        const ancestors = [];
        const collections = new WeakMap();
        return JSON.stringify(value, function (key, item) {
          // JSON 默认会丢字段、把非有限数写成 null、把 -0 写成 0。仅在控制台视图中标注这些值。
          if (item === undefined) return Array.isArray(this) && !Object.hasOwn(this, key) ? '[empty]' : '[undefined]';
          if (typeof item === 'number') {
            if (Object.is(item, -0)) return '[-0]';
            return Number.isFinite(item) ? item : '[' + item + ']';
          }
          if (typeof item === 'symbol') return '[' + String(item) + ']';
          if (typeof item === 'function') return '[Function]';
          if (typeof item === 'bigint') return item + 'n';
          if (item && typeof item === 'object') {
            if (item instanceof Error) return '[' + String(item) + ']';
            // 复用集合的展示对象，让下面的祖先检查也能识别集合中的循环引用。
            if (collections.has(item)) item = collections.get(item);
            else if (item instanceof Map || item instanceof Set) {
              const label = (item instanceof Map ? 'Map' : 'Set') + '(' + item.size + ')';
              const view = { [label]: Array.from(item) };
              collections.set(item, view);
              item = view;
            }
            while (ancestors.length && ancestors[ancestors.length - 1] !== this) ancestors.pop();
            if (ancestors.includes(item)) return '[Circular]';
            ancestors.push(item);
          }
          return item;
        }, 2) ?? String(value);
      } catch {
        try { return String(value); }
        catch { return '[无法格式化的值]'; }
      }
    };
    for (const level of ['log', 'debug', 'info', 'warn', 'error']) {
      const original = console[level].bind(console);
      console[level] = (...values) => {
        original(...values);
        post(level === 'debug' ? 'log' : level, values.map(format));
      };
    }
    const assertConsole = console.assert.bind(console);
    console.assert = (condition, ...values) => {
      assertConsole(condition, ...values);
      if (!condition) post('error', ['Assertion failed:', ...values.map(format)]);
    };
    const clearConsole = console.clear.bind(console);
    console.clear = () => { clearConsole(); post('clear', []); };
    window.addEventListener('error', (event) => post('error', [event.error ? format(event.error) : event.message]));
    window.addEventListener('unhandledrejection', (event) => post('error', [format(event.reason)]));
    post('system', ['sandbox-ready']);
    try {
      const execute = new Function('return (async () => {\\n' + ${safeCode} + '\\n})()');
      Promise.resolve(execute()).then(() => post('system', ['运行完成'])).catch((error) => console.error(error));
    } catch (error) { console.error(error); }
  <\/script>
</body>
</html>`;
};

export const nextRunner = (currentKey: number, code: string, channel: string, input = '') => {
  if (!Number.isSafeInteger(currentKey) || currentKey < 0) throw new RangeError('运行序号必须是非负安全整数');
  return { key: currentKey + 1, document: createRunnerDocument(code, channel, input) };
};
