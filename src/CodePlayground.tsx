import { useState, type KeyboardEvent } from 'react';
import { PlaygroundEditor } from './PlaygroundEditor';
import { filenames, languages, type Language } from './playground-languages';
import { usePlaygroundDrafts } from './usePlaygroundDrafts';
import { usePlaygroundRunner } from './usePlaygroundRunner';

export const CodePlayground = ({ draftScope = 'default', example }: { draftScope?: string; example?: string }) => {
  const [language, setLanguage] = useState<Language>('JavaScript');
  const [input, setInput] = useState('');
  const [fontSize, setFontSize] = useState(12);
  const draft = usePlaygroundDrafts(draftScope, language, example);
  const { iframeRef, runner, logs, run, clearOutput, clearLogs } = usePlaygroundRunner();

  const runCode = () => {
    if (language === 'JavaScript') run(draft.code, input);
  };
  const reset = () => {
    const template = draft.reset();
    if (language === 'JavaScript') run(template, input);
  };
  const undoReset = () => {
    draft.undoReset();
    if (language === 'JavaScript') clearOutput();
  };

  const onEditorKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing) return;
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      runCode();
    }
  };

  return <section className="js-workbench" aria-labelledby="js-workbench-title">
    <header className="workbench-header">
      <div><span className="workbench-kicker">CODE LAB · BROWSER SANDBOX</span><h2 id="js-workbench-title">代码练习</h2><p>JavaScript 在浏览器中运行；其他语言可编辑，需复制到对应环境运行。</p><p role="status">{draft.message}</p></div>
      <div className="workbench-actions">
        <label className="workbench-language">语言 <select aria-label="选择编程语言" value={language} onChange={event => setLanguage(event.target.value as Language)}>{languages.map(name => <option key={name} value={name}>{name}</option>)}</select></label>
        <div className="workbench-zoom">
          <button type="button" className="workbench-secondary" aria-label="减小编辑器字号" disabled={fontSize <= 12} onClick={() => setFontSize(size => Math.max(12, size - 1))}>A−</button>
          <span className="workbench-font-size" aria-live="polite">{fontSize}px</span>
          <button type="button" className="workbench-secondary" aria-label="增大编辑器字号" disabled={fontSize >= 20} onClick={() => setFontSize(size => Math.min(20, size + 1))}>A+</button>
        </div>
        {language === 'JavaScript' && <button type="button" className="workbench-secondary" onClick={clearLogs}>清空控制台</button>}
        <button type="button" className="workbench-secondary" onClick={reset}>重置</button>
        {draft.canUndo && <button type="button" className="workbench-secondary" onClick={undoReset}>撤销重置</button>}
        <button type="button" className="workbench-run" disabled={language !== 'JavaScript'} onClick={runCode}>运行 <span>⌘↵</span></button>
      </div>
    </header>
    <div className={language === 'JavaScript' ? 'workbench-grid' : 'workbench-single'}>
      <PlaygroundEditor filename={filenames[language]} language={language} fontSize={fontSize} code={draft.code}
        onChange={draft.updateCode} onKeyDown={onEditorKeyDown} />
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
