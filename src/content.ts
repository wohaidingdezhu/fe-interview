import { useEffect, useState } from 'react';
import library from 'virtual:library';
import type { ArticleMetadata } from './data-utils';
import type { ArticleBody } from './article-body';
import { searchHits, searchSnippet, type SearchDocument } from './search-utils';
import type { QuestionEntry } from './library-utils';
export const articles = library.articles.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'zh-CN'));
const articlesById = new Map(articles.map(article => [article.id, article]));
const noQuestions: QuestionEntry[] = [];
const bodies = new Map<string, Promise<ArticleBody>>();
let searchRequest: Promise<SearchDocument[]> | undefined;
let questionRequest: Promise<QuestionEntry[]> | undefined;
export const useQuestions = (enabled = true) => {
  const [questions, setQuestions] = useState<QuestionEntry[]>([]), [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setError('');
    questionRequest ??= readJSON(library.questionsPath).then(data => {
      if (!Array.isArray(data) || data.some(item => !item || !Number.isSafeInteger(item.number) || item.number < 1 || typeof item.title !== 'string'
        || !articlesById.has(item.articleId) || !Array.isArray(item.tags))) throw new Error('题目目录格式错误');
      return data as QuestionEntry[];
    }).catch(error => { questionRequest = undefined; throw error; });
    questionRequest.then(data => { if (active) { setQuestions(data); setLoaded(true); } }, error => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [attempt, enabled]);
  return { questions: enabled ? questions : noQuestions, error: enabled ? error : '', loading: enabled && !loaded && !error, retry: () => setAttempt(n => n + 1) };
};
const readJSON = async (path: string): Promise<unknown> => {
  const response = await fetch(new URL(`${import.meta.env.BASE_URL}${path}`, document.baseURI));
  if (response.status === 404 || response.status === 410) window.dispatchEvent(new Event('library:asset-unavailable'));
  if (!response.ok) throw new Error(`加载失败（${response.status}），请重试。`);
  return response.json();
};
export const loadArticle = (article: ArticleMetadata) => {
  let request = bodies.get(article.bodyPath);
  if (!request) {
    request = readJSON(article.bodyPath).then((data) => {
      if (!data || typeof data !== 'object' || !('content' in data) || typeof data.content !== 'string') throw new Error('正文数据格式错误。');
      return data as ArticleBody;
    }).catch((error) => { bodies.delete(article.bodyPath); throw error; });
    bodies.set(article.bodyPath, request);
  }
  return request;
};
export const loadSearchIndex = () => {
  return searchRequest ??= readJSON(library.searchPath).then((data) => {
    if (!Array.isArray(data) || data.some((item) => !item || typeof item.id !== 'string' || typeof item.text !== 'string'
      || item.title !== undefined && typeof item.title !== 'string'
      || item.aliases !== undefined && (!Array.isArray(item.aliases) || item.aliases.some((alias: unknown) => typeof alias !== 'string'))
      || item.questionNumber !== undefined && (!Number.isSafeInteger(item.questionNumber) || item.questionNumber < 1
        || typeof item.questionTitle !== 'string' || item.anchor !== `q${item.questionNumber}`))) throw new Error('搜索索引格式错误。');
    return data as SearchDocument[];
  }).catch((error) => { searchRequest = undefined; throw error; });
};
export const useSearchIndex = (query: string) => {
  const [documents, setDocuments] = useState<SearchDocument[]>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const active = Boolean(query.trim());
  useEffect(() => {
    if (!active || documents) return;
    let current = true; setError('');
    loadSearchIndex().then((data) => { if (current) setDocuments(data); }, (error: Error) => { if (current) setError(error.message); });
    return () => { current = false; };
  }, [active, documents, attempt]);
  return { documents, error: active ? error : '', loading: active && !documents && !error, retry: () => setAttempt((value) => value + 1) };
};
export const searchArticles = (query: string, documents: SearchDocument[], limit: number) => {
  const hits = searchHits(documents, query).filter(hit => articlesById.has(hit.id));
  const items = hits.slice(0, limit).map(hit => {
    const article = articlesById.get(hit.id)!;
    return {
      category: article.category, section: article.section, title: hit.questionTitle ?? article.title,
      questionNumber: hit.questionNumber, snippet: searchSnippet(hit, query),
      href: `?article=${encodeURIComponent(article.id)}${hit.anchor ? `#${hit.anchor}` : ''}`,
    };
  });
  return { total: hits.length, items };
};
