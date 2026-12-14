import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEventHandler, type MouseEvent } from 'react';

type EditorProps = {
  filename: string;
  language: string;
  code: string;
  fontSize: number;
  onChange: (value: string) => void;
  onKeyDown: KeyboardEventHandler<HTMLTextAreaElement>;
};

export const PlaygroundEditor = ({ filename, language, code, fontSize, onChange, onKeyDown }: EditorProps) => {
  const editorId = useId();
  const editor = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const [numbered, setNumbered] = useState(false);
  const numbers = useMemo(() => numbered ? code.split('\n').map((_, i) => i + 1).join('\n') : '', [numbered, code]);
  const syncScroll = () => {
    if (gutter.current && editor.current) gutter.current.style.transform = `translateY(${-editor.current.scrollTop}px)`;
  };
  useLayoutEffect(syncScroll, [numbered, code, fontSize]);

  const [copyLabel, setCopyLabel] = useState('复制代码');
  const request = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    setCopyLabel('复制代码');
    return () => { request.current++; clearTimeout(timer.current); };
  }, [code, language]);

  const copy = async (event: MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    button.focus({ preventScroll: true });
    const id = ++request.current;
    clearTimeout(timer.current);
    setCopyLabel('正在复制…');
    try {
      await navigator.clipboard.writeText(code);
      if (id !== request.current) return;
      setCopyLabel('已复制');
    } catch {
      if (id !== request.current) return;
      // 权限弹窗关闭后，只有用户仍停留在复制按钮时才选中代码。
      if (document.activeElement === button && editor.current) {
        editor.current.focus({ preventScroll: true });
        editor.current.select();
        setCopyLabel('已选中，请复制');
      } else setCopyLabel('请手动复制');
    }
    timer.current = window.setTimeout(() => setCopyLabel('复制代码'), 2500);
  };

  return <div className="editor-pane">
    <div className="pane-label editor-toolbar">
      <i /><label htmlFor={editorId}>{filename}</label>
      <button type="button" aria-pressed={numbered} title="显示行号时，长行可横向滚动" onClick={() => setNumbered(value => !value)}>行号</button>
      <button type="button" aria-live="polite" disabled={!code} onClick={copy}>{copyLabel}</button>
    </div>
    <div className="editor-body" style={{ fontSize, lineHeight: `${Math.round(fontSize * 1.8)}px` }}>
      {numbered && <div className="editor-gutter" aria-hidden="true"><div ref={gutter}>{numbers}</div></div>}
      <textarea id={editorId} ref={editor} wrap={numbered ? 'off' : 'soft'} value={code} onScroll={syncScroll} onChange={event => onChange(event.target.value)}
        onKeyDown={onKeyDown} spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-label={`${language} 代码编辑器`} />
    </div>
  </div>;
};
