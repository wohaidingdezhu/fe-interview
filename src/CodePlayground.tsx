import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { PlaygroundEditor } from './PlaygroundEditor';
import { nextRunner } from './playground-utils';

type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'system';
type LogEntry = { id: number; level: LogLevel; text: string };

const starterCode = `const scores = [72, 91, 66, 88, 95];
const passed = scores.filter((score) => score >= 80);

console.log('通过人数：', passed.length);
console.log({ passed, average: scores.reduce((a, b) => a + b, 0) / scores.length });

document.querySelector('#app').innerHTML = \`
  <h2>运行结果</h2>
  <p>通过分数：\${passed.join('、')}</p>
\`;`;

const templates = {
  JavaScript: starterCode,
  Go: 'package main\n\nimport "fmt"\n\nfunc main() {\n    // 在这里编写解题代码\n    fmt.Println("Hello, Go!")\n}',
  Java: 'public class Main {\n    public static void main(String[] args) {\n        // 在这里编写解题代码\n        System.out.println("Hello, Java!");\n    }\n}',
  Python: '# 在这里编写解题代码\nprint("Hello, Python!")',
  C: '#include <stdio.h>\n\nint main(void) {\n    // 在这里编写解题代码\n    puts("Hello, C!");\n    return 0;\n}',
  'C++': '#include <iostream>\n\nint main() {\n    // 在这里编写解题代码\n    std::cout << "Hello, C++!\\n";\n    return 0;\n}',
} as const;
type Language = keyof typeof templates;
const filenames: Record<Language, string> = { JavaScript: 'main.js', Go: 'main.go', Java: 'Main.java', Python: 'main.py', C: 'main.c', 'C++': 'main.cpp' };

export const CodePlayground = ({ draftScope = 'default' }: { draftScope?: string }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const channelRef = useRef(`playground-${Math.random().toString(36).slice(2)}`);
  const sequenceRef = useRef(0);
  const draftReadFailedRef = useRef(true);
  const savedDraftsRef = useRef<Partial<Record<Language, string | null>>>({});
  const [language, setLanguage] = useState<Language>('JavaScript');
  const [drafts, setDrafts] = useState<Partial<Record<Language, string>>>({});
  const [saveMessage, setSaveMessage] = useState('');
  const [draftMessages, setDraftMessages] = useState<Partial<Record<Language, string>>>({});
  const [input, setInput] = useState('');
  const [fontSize, setFontSize] = useState(12);
  const [resetUndo, setResetUndo] = useState<Partial<Record<Language, string>>>({});
  const code = drafts[language] ?? templates[language];
  const [logs, setLogs] = useState<LogEntry[]>([]);
  // 草稿可能与默认代码不同，首次加载只显示提示，等待用户主动运行当前编辑内容。
  const [runner, setRunner] = useState(() => ({ key: 0, document: '<!doctype html><html lang="zh-CN"><body>运行代码后在此查看预览</body></html>' }));

  useEffect(() => {
    try {
      const next: Partial<Record<Language, string>> = {};
      const savedDrafts: Partial<Record<Language, string | null>> = {};
      for (const name of Object.keys(templates) as Language[]) {
        const saved = localStorage.getItem(`fe-playground:v1:${draftScope}:${name}`);
        savedDrafts[name] = saved;
        if (saved !== null) next[name] = saved;
      }
      savedDraftsRef.current = savedDrafts;
      draftReadFailedRef.current = false;
      setDrafts(next);
      setSaveMessage('草稿保存在当前浏览器');
    } catch {
      draftReadFailedRef.current = true;
      setDrafts({});
      setSaveMessage('草稿读取失败，为避免覆盖已有草稿，本次编辑仅保留在页面中');
    }
  }, [draftScope]);

  const updateCode = (value: string) => {
    setDrafts(current => ({ ...current, [language]: value }));
    const updateMessage = (message: string) => setDraftMessages(current => ({ ...current, [language]: message }));
    if (draftReadFailedRef.current) {
      updateMessage('草稿读取失败，为避免覆盖已有草稿，本次编辑仅保留在页面中');
      return;
    }
    try {
      const key = `fe-playground:v1:${draftScope}:${language}`;
      const latest = localStorage.getItem(key);
      if (latest !== savedDraftsRef.current[language] && latest !== value) {
        updateMessage('其他页面已更新此草稿，为避免覆盖，本次编辑仅保留在当前页面；请先复制后刷新');
        return;
      }
      localStorage.setItem(key, value);
      savedDraftsRef.current[language] = value;
      updateMessage('草稿保存在当前浏览器');
    } catch {
      updateMessage('草稿保存失败，代码暂时只保留在页面中');
    }
  };

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as { source?: string; channel?: string; level?: LogLevel | 'clear'; values?: unknown[] };
      if (data?.source !== 'fe-js-playground' || data.channel !== channelRef.current || !data.level || !Array.isArray(data.values)) return;
      const level = data.level;
      if (level === 'clear') { setLogs([]); return; }
      const text = data.values.map(String).join(' ');
      if (level === 'system' && text === 'sandbox-ready') return;
      setLogs((current) => [...current.slice(-79), { id: ++sequenceRef.current, level, text }]);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const run = (nextCode = code) => {
    if (language !== 'JavaScript') return;
    setLogs([]);
    setRunner((current) => nextRunner(current.key, nextCode, channelRef.current, input));
  };

  const reset = () => {
    setResetUndo(current => current[language] !== undefined && code === templates[language] ? current : { ...current, [language]: code });
    updateCode(templates[language]);
    if (language === 'JavaScript') run(templates.JavaScript);
  };

  const clearResetUndo = () => {
    if (resetUndo[language] === undefined) return;
    setResetUndo(current => {
      const next = { ...current };
      delete next[language];
      return next;
    });
  };

  const undoReset = () => {
    if (resetUndo[language] === undefined) return;
    updateCode(resetUndo[language]);
    clearResetUndo();
  };

  const onEditorKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing) return;
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      run();
    }
  };

  return <section className="js-workbench" aria-labelledby="js-workbench-title">
    <header className="workbench-header">
      <div><span className="workbench-kicker">CODE LAB · BROWSER SANDBOX</span><h2 id="js-workbench-title">代码练习</h2><p>JavaScript 在浏览器中运行；其他语言可编辑，需复制到对应环境运行。</p><p role="status">{draftMessages[language] ?? saveMessage}</p></div>
      <div className="workbench-actions">
        <label className="workbench-language">语言 <select aria-label="选择编程语言" value={language} onChange={event => setLanguage(event.target.value as Language)}>{(Object.keys(templates) as Language[]).map(name => <option key={name} value={name}>{name}</option>)}</select></label>
        <div className="workbench-zoom">
          <button type="button" className="workbench-secondary" aria-label="减小编辑器字号" disabled={fontSize <= 12} onClick={() => setFontSize(size => Math.max(12, size - 1))}>A−</button>
          <span className="workbench-font-size" aria-live="polite">{fontSize}px</span>
          <button type="button" className="workbench-secondary" aria-label="增大编辑器字号" disabled={fontSize >= 20} onClick={() => setFontSize(size => Math.min(20, size + 1))}>A+</button>
        </div>
        {language === 'JavaScript' && <button type="button" className="workbench-secondary" onClick={() => setLogs([])}>清空控制台</button>}
        <button type="button" className="workbench-secondary" onClick={reset}>重置</button>
        {resetUndo[language] !== undefined && <button type="button" className="workbench-secondary" onClick={undoReset}>撤销重置</button>}
        <button type="button" className="workbench-run" disabled={language !== 'JavaScript'} onClick={() => run()}>运行 <span>⌘↵</span></button>
      </div>
    </header>
    <div className={language === 'JavaScript' ? 'workbench-grid' : 'workbench-single'}>
      <PlaygroundEditor filename={filenames[language]} language={language} fontSize={fontSize} code={code}
        onChange={value => { clearResetUndo(); updateCode(value); }} onKeyDown={onEditorKeyDown} />
      <div className="output-stack" hidden={language !== 'JavaScript'}>
        <div className="preview-pane"><span className="pane-label"><i /> Preview</span><iframe key={runner.key} ref={iframeRef} srcDoc={runner.document} sandbox="allow-scripts" title="JavaScript 运行结果" /></div>
        <div className="console-pane" aria-live="polite"><span className="pane-label"><i /> Console</span><div className="console-lines">{logs.length ? logs.map((entry) => <p key={entry.id} className={`console-${entry.level}`}><span>{entry.level === 'error' ? '×' : entry.level === 'warn' ? '!' : entry.level === 'system' ? '✓' : '›'}</span>{entry.text}</p>) : <p className="console-empty">运行代码后在这里查看 console 输出</p>}</div></div>
      </div>
      {language !== 'JavaScript' && <div className="workbench-unavailable" role="note">{language} 草稿可以在这里编辑和保存。当前网站暂不支持运行或提交该语言，请复制到对应编译器或在线判题平台。</div>}
    </div>
    {language === 'JavaScript' && <label className="workbench-input">练习输入（代码中使用 stdin 读取）<textarea value={input} onChange={event => setInput(event.target.value)} aria-label="练习输入" placeholder="例如：3 1 2 3" /></label>}
    {language === 'JavaScript' && <footer className="workbench-footer"><span>快捷键：⌘/Ctrl + Enter</span><span>支持 DOM 操作、异步函数和 console 输出</span></footer>}
  </section>;
};
