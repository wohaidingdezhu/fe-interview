import { useEffect, useRef, useState } from 'react';
import { nextRunner } from './playground-utils';

type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'system';
type LogEntry = { id: number; level: LogLevel; text: string };

const idleDocument = '<!doctype html><html lang="zh-CN"><body>运行代码后在此查看预览</body></html>';
const maxLogs = 80;

export const usePlaygroundRunner = () => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [channel] = useState(() => `playground-${Math.random().toString(36).slice(2)}`);
  const sequence = useRef(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [runner, setRunner] = useState({ key: 0, document: idleDocument });

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      // 每次运行都会更换 iframe，上一轮异步任务迟到的输出不能混进本轮。
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as { source?: string; channel?: string; level?: LogLevel | 'clear'; values?: unknown[] };
      if (data?.source !== 'fe-js-playground' || data.channel !== channel || !data.level || !Array.isArray(data.values)) return;
      if (data.level === 'clear') { setLogs([]); return; }
      const text = data.values.map(String).join(' ');
      if (data.level === 'system' && text === 'sandbox-ready') return;
      const entry = { id: ++sequence.current, level: data.level, text };
      setLogs(current => [...current.slice(1 - maxLogs), entry]);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [channel]);

  const run = (code: string, input: string) => {
    setLogs([]);
    setRunner(current => nextRunner(current.key, code, channel, input));
  };
  const clearOutput = () => {
    // 撤销时移除模板预览，恢复的用户代码只在主动点击运行时执行。
    setLogs([]);
    setRunner(current => ({ key: current.key + 1, document: idleDocument }));
  };
  return { iframeRef, runner, logs, run, clearOutput, clearLogs: () => setLogs([]) };
};
