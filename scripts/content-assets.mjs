import { createHash } from 'node:crypto';
import { orderNetworkEntries } from '../src/article-navigation.ts';
import { parseMarkdown } from './markdown.mjs';
import { inspectQuestions, questionPublicationFor } from './publication.mjs';
function assetPath(prefix, value) { return `${prefix}-${createHash('sha256').update(value).digest('hex').slice(0, 16)}.json`; }
function hasDefinitions(node) {
  return node.type === 'definition' || node.type === 'footnoteDefinition' || node.children?.some(hasDefinitions);
}

export function contentAssets(library) {
  const assets = [];
  // 目录、搜索正文和题目索引共享本次解析，避免对同一篇 Markdown 重建三次语法树。
  const inspected = library.articles.map(article => {
    const tree = parseMarkdown(article.content);
    const questions = inspectQuestions(article, tree);
    // 只在正文文件内记录单题范围。引用定义和脚注可能在其他题里，保留整篇解析。
    const questionRanges = questions.length > 1 && !hasDefinitions(tree)
      ? Object.fromEntries(questions.map(({ number, start, end }) => [`q${number}`, [start, end]]))
      : undefined;
    return { article, questions, questionRanges };
  });
  const articles = inspected.map(({ article: { content, ...metadata }, questions, questionRanges }) => {
    const publishedQuestionCount = library.questionPublication === undefined
      ? (metadata.status === 'published' ? questions.length : 0)
      : questions.filter((question) => questionPublicationFor(library, question.number).status === 'published').length;
    const source = JSON.stringify({ content, questionRanges });
    const bodyPath = assetPath(`content/${metadata.id}`, source);
    assets.push({ fileName: bodyPath, source });
    const questionCount = metadata.questionCount ?? questions.length;
    const completeTopic = questionCount > 0 && publishedQuestionCount === questionCount;
    const dates = library.questionPublication === undefined ? [] : questions
      .filter(question => questionPublicationFor(library, question.number).status === 'published')
      .map(question => questionPublicationFor(library, question.number).reviewedAt).filter(Boolean).sort();
    return { ...metadata, ...(completeTopic ? { status: 'published', quality: 'complete' } : {}),
      ...(dates.length ? { reviewedAt: dates[0] } : {}), contentLength: content.length, bodyPath,
      questionCount, publishedQuestionCount };
  });
  const plainText = content => content
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/```[^\n]*\n|```/g, '').replace(/^#{1,6}\s*/gm, '').replace(/\s+/g, ' ').trim();
  const documents = inspected.flatMap(({ article, questions }) => {
    const prefix = `${article.title} ${article.category} ${article.tags.join(' ')} ${(article.aliases ?? []).join(' ')} ${article.description}`;
    return questions.length ? questions.map(question => ({ id: article.id,
      title: question.title, questionNumber: question.number, questionTitle: `Q${question.number}｜${question.title}`,
      anchor: `q${question.number}`, text: plainText(`${prefix}\n${question.raw}`),
    })) : [{ id: article.id, title: article.title, aliases: article.aliases ?? [], text: plainText(`${prefix}\n${article.content}`) }];
  });
  // 搜索按相关性稳定排序，同分时沿用索引顺序。
  orderNetworkEntries(documents);
  const source = JSON.stringify(documents), searchPath = assetPath('search/index', source);
  assets.push({ fileName: searchPath, source });
  const questions = inspected.flatMap(({ article, questions: entries }) => entries.map(question => ({
    number: question.number, title: question.title, articleId: article.id, category: article.category, tags: article.tags,
    status: library.questionPublication === undefined ? article.status : questionPublicationFor(library, question.number).status,
  })));
  const questionSource = JSON.stringify(questions), questionsPath = assetPath('content/questions', questionSource);
  assets.push({ fileName: questionsPath, source: questionSource });
  // 外部资料的源数据继续由维护脚本管理，但不进入公开客户端目录。
  return { catalog: { articles, searchPath, questionsPath }, assets };
}
