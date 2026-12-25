export type ArticleBody = { content: string; questionRanges?: Record<string, unknown> };

// 范围使用原始 Markdown 的 UTF-16 偏移。旧资产或范围无效时交给原有 Markdown 插件筛题。
export const studyContent = ({ content, questionRanges }: ArticleBody, question: string) => {
  const range = questionRanges?.[question];
  if (!Array.isArray(range) || range.length !== 2) return content;
  const [start, end] = range;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end <= start || end > content.length
    || !content.startsWith(`## Q${question.slice(1)}｜`, start)
    || (end !== content.length && !content.startsWith('## Q', end))) return content;
  return content.slice(start, end);
};
