export type SearchDocument = { id: string; text: string; title?: string; aliases?: string[]; questionNumber?: number; questionTitle?: string; anchor?: string };

// 搜索索引按版本整体替换。只缓存访问过的文档，不保留用户的查询历史。
const normalizedText = new WeakMap<SearchDocument, string>();
const textFor = (document: SearchDocument) => {
  let text = normalizedText.get(document);
  if (text === undefined) {
    text = document.text.toLocaleLowerCase();
    normalizedText.set(document, text);
  }
  return text;
};

const normalizedLabels = new WeakMap<SearchDocument, { title: string; aliases: string[] }>();
const normalizeLabel = (label: string) => label.toLocaleLowerCase().trim().replace(/\s+/g, ' ');
const labelsFor = (document: SearchDocument) => {
  let labels = normalizedLabels.get(document);
  if (!labels) {
    labels = {
      title: normalizeLabel(document.title ?? document.questionTitle?.replace(/^Q[1-9]\d*\s*[｜|]\s*/i, '') ?? ''),
      aliases: (document.aliases ?? []).map(normalizeLabel),
    };
    normalizedLabels.set(document, labels);
  }
  return labels;
};

// 只转换形如 Ｑ：１２ 的完整题号，保留普通关键词里的全角符号和代码原文。
export const questionDigits = (term: string) => {
  const match = /^[qQｑＱ][:：]?([1-9１-９][0-9０-９]*)$/.exec(term);
  return match?.[1].normalize('NFKC');
};

export const parseSearchQuery = (query: string) => {
  const questions = new Set<string>(), words = new Set<string>();
  for (const term of query.trim().split(/\s+/)) {
    if (!term) continue;
    const digits = questionDigits(term);
    if (digits) questions.add(digits);
    else words.add(term.toLocaleLowerCase());
  }
  return { questions: [...questions], words: [...words] };
};

export const searchHits = (documents: SearchDocument[], query: string): SearchDocument[] => {
  const { questions, words } = parseSearchQuery(query);
  const result: { hit: SearchDocument; score: number }[] = [];
  if ((!questions.length && !words.length) || questions.length > 1) return [];
  const phrase = words.join(' ');
  for (const document of documents) {
    if (questions.length && questions[0] !== String(document.questionNumber)) continue;
    const text = textFor(document);
    if (!words.every(term => text.includes(term))) continue;
    const { title, aliases } = labelsFor(document);
    const titleMatches = words.filter(term => title.includes(term)).length;
    // 完整标题 > 完整别名 > 标题全词 > 别名全词 > 部分标题/别名 > 正文。
    const score = !words.length ? 0 : title === phrase ? 5 : aliases.includes(phrase) ? 4
      : titleMatches === words.length ? 3 : aliases.some(alias => words.every(term => alias.includes(term))) ? 2
        : titleMatches / words.length + words.filter(term => aliases.some(alias => alias.includes(term))).length / words.length / 2;
    result.push({ hit: document, score });
  }
  return result.sort((a, b) => b.score - a.score).map(item => item.hit);
};

// 题库只用排序，列表和搜索框只为可见项截取摘要。
export const searchSnippet = (document: SearchDocument, query: string) => {
  const { questions, words } = parseSearchQuery(query);
  const firstTerm = words[0] ?? 'q' + questions[0];
  const text = textFor(document);
  const start = Math.max(0, text.indexOf(firstTerm) - 40), end = start + 160;
  return `${start ? '…' : ''}${document.text.slice(start, end)}${end < document.text.length ? '…' : ''}`;
};

type ArticleMatch = { hit: SearchDocument; rank: number; question?: SearchDocument };
export const searchDocuments = (documents: SearchDocument[], query: string) => {
  const result = new Map<string, ArticleMatch>();
  for (const hit of searchHits(documents, query)) {
    let match = result.get(hit.id);
    if (!match) {
      match = { hit, rank: result.size };
      result.set(hit.id, match);
    }
    // 最相关的摘要可能来自文章本身，跳转仍指向该文章排名最高的题目。
    if (hit.anchor && !match.question) match.question = hit;
  }
  return result;
};
