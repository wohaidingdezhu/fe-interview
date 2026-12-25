import { useEffect, useState } from 'react';
import { languages, templates, type Language } from './playground-languages';

const messages = {
  saved: '草稿保存在当前浏览器',
  unreadable: '草稿读取失败，为避免覆盖已有草稿，本次编辑仅保留在页面中',
  unsaved: '草稿保存失败，代码暂时只保留在页面中',
  conflict: '其他页面已更新此草稿，当前页面保留原有编辑，请先复制需要的代码再刷新',
};

type Draft = {
  code: string;
  // null 表示没有存过草稿，空字符串表示主动清空，undefined 表示读取失败。
  saved: string | null | undefined;
  status: keyof typeof messages;
  undo?: string;
};

const draftKey = (scope: string, language: Language) => `fe-playground:v1:${scope}:${language}`;

const readDraft = (key: string) => {
  try { return localStorage.getItem(key); }
  catch { return undefined; }
};

const loadDrafts = (scope: string, javascript: string) => {
  const result = {} as Record<Language, Draft>;
  for (const language of languages) {
    const saved = readDraft(draftKey(scope, language));
    result[language] = {
      code: saved ?? (language === 'JavaScript' ? javascript : templates[language]), saved,
      status: saved === undefined ? 'unreadable' : 'saved',
    };
  }
  return result;
};

const saveDraft = (key: string, draft: Draft, code: string): Draft => {
  const saved = draft.saved;
  if (saved === undefined) return { code, saved, status: 'unreadable' };
  try {
    // storage 通知可能还在排队。写入前再核对一次，避免旧页面直接覆盖别处的编辑。
    const latest = localStorage.getItem(key);
    if (latest !== saved && latest !== code) return { code, saved, status: 'conflict' };
    if (latest !== code) localStorage.setItem(key, code);
    return { code, saved: code, status: 'saved' };
  } catch {
    return { code, saved, status: 'unsaved' };
  }
};

// ArticleReader 用题目或文章的 scope 作 key，切题时同时重建草稿和撤销记录。
export const usePlaygroundDrafts = (scope: string, language: Language, javascript: string = templates.JavaScript) => {
  const [drafts, setDrafts] = useState(() => loadDrafts(scope, javascript));
  const template = language === 'JavaScript' ? javascript : templates[language];
  const draft = drafts[language];
  const key = draftKey(scope, language);

  useEffect(() => {
    const refresh = () => {
      const latest = readDraft(key);
      setDrafts(current => {
        const local = current[language];
        if (local.saved === undefined || latest === undefined) return current;
        // 只提示差异，保留编辑区内容、光标和撤销记录。两边内容再次相同时解除冲突。
        if (latest === local.code && latest !== local.saved) {
          return { ...current, [language]: { ...local, saved: latest, status: 'saved' } };
        }
        const status = latest !== local.saved ? 'conflict'
          : local.code === (local.saved ?? template) ? 'saved' : 'unsaved';
        return local.status === status ? current : { ...current, [language]: { ...local, status } };
      });
    };
    const sync = (event: StorageEvent) => {
      if (event.key === key || event.key === null) refresh();
    };
    window.addEventListener('storage', sync);
    window.addEventListener('focus', refresh);
    refresh(); // 切回其他语言时补查停留期间的变化。
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', refresh);
    };
  }, [key, language, template]);

  const updateCode = (code: string, undo?: string) => {
    const next = saveDraft(key, draft, code);
    setDrafts(current => ({ ...current, [language]: { ...next, undo } }));
  };
  const reset = () => {
    // 连续重置也只保留第一次重置前的内容。
    updateCode(template, draft.code === template ? draft.undo ?? draft.code : draft.code);
    return template;
  };
  const undoReset = () => {
    if (draft.undo !== undefined) updateCode(draft.undo);
  };
  return {
    code: draft.code, message: messages[draft.status], canUndo: draft.undo !== undefined,
    updateCode, reset, undoReset,
  };
};
