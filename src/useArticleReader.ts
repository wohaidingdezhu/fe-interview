import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadArticle } from './content';
import { studyContent, type ArticleBody } from './article-body';
import type { ArticleMetadata } from './data-utils';
import type { Heading } from './ArticleContent';
import type { Learning } from './useLearning';

export const useArticleReader = (article: ArticleMetadata | undefined, question: string, inStudy: boolean, prepareReadingPosition: Learning['prepareReadingPosition']) => {
  const [activeHeading, setActiveHeading] = useState<Heading>();
  const [toc, setToc] = useState<Heading[]>([]);
  const readerRef = useRef<HTMLDivElement>(null);
  const retryBodyRef = useRef<HTMLButtonElement>(null);
  const [source, setSource] = useState<{ id: string; data?: ArticleBody; error?: string; retrying?: boolean }>({ id: '' });
  const body = useMemo(() => ({
    ...source,
    content: inStudy && question && source.data ? studyContent(source.data, question) : source.data?.content,
  }), [source, inStudy, question]);
  const [rendered, setRendered] = useState<{ body: typeof body; question: string; studyMode: boolean }>();
  const [loadAttempt, setLoadAttempt] = useState(0);
  const focusedHeading = question ? toc.find(heading => heading.id === question) : undefined;
  const onReaderReady = useCallback((ready: boolean) => {
    setRendered(ready ? { body, question, studyMode: inStudy } : undefined);
  }, [body, question, inStudy]);
  const onReaderError = useCallback(() => setRendered(undefined), []);
  const renderedCurrent = body.id === article?.id && body.content !== undefined && rendered?.body === body
    && rendered.question === question && rendered.studyMode === inStudy;
  const readingReady = renderedCurrent && (question ? Boolean(focusedHeading) : !(inStudy && article?.questionCount));
  useEffect(() => {
    setToc([]); setActiveHeading(undefined);
    if (!article) return;
    let current = true;
    setSource(previous => previous.id === article.id && previous.retrying ? previous : { id: article.id });
    loadArticle(article).then((data) => {
      if (!current) return;
      const retryButton = retryBodyRef.current;
      if (retryButton && document.activeElement === retryButton) readerRef.current?.focus({ preventScroll: true });
      setSource({ id: article.id, data });
    }, (error: Error) => { if (current) setSource({ id: article.id, error: error.message }); });
    return () => { current = false; };
  }, [article, loadAttempt]);

  // 正文和当前题目均已渲染后再记录，避免用专题标题覆盖单题或写入无效题号。
  const position = question ? focusedHeading : activeHeading;
  useEffect(() => {
    if (!article || !readingReady) return;
    const remember = prepareReadingPosition({
      articleId: article.id, anchor: position?.id ?? '', title: position?.title ?? article.title,
    });
    const timer = setTimeout(remember, 500);
    return () => clearTimeout(timer);
  }, [article, readingReady, position?.id, position?.title, prepareReadingPosition]);

  const retry = () => {
    if (body.retrying) return;
    retryBodyRef.current?.focus({ preventScroll: true });
    setSource({ ...source, retrying: true });
    setLoadAttempt(value => value + 1);
  };
  return {
    body: body.id === article?.id ? body : undefined, readerRef, retryBodyRef, retry,
    toc, setToc, setActiveHeading, readingReady, loading: !renderedCurrent && !(body.id === article?.id && body.error), onReaderReady, onReaderError,
    headingTitle: readingReady ? focusedHeading?.title : undefined,
  };
};
