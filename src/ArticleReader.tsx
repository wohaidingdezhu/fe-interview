import { lazy, Suspense } from 'react';
import { articles } from './content';
import { articleSection, groupArticles } from './article-navigation';
import { ArticleHeader } from './ArticleHeader';
import { ReaderBoundary } from './ReaderBoundary';
import { LearningControls } from './LearningControls';
import { NavigationLink as Link, type Navigate } from './NavigationLink';
import { articleHref } from './library-utils';
import { readListReturn } from './list-return';
import type { ArticleMetadata } from './data-utils';
import type { useArticleReader } from './useArticleReader';
import type { Learning } from './useLearning';

const ArticleContent = lazy(() => import('./ArticleContent'));
const CodePlayground = lazy(() => import('./CodePlayground').then((module) => ({ default: module.CodePlayground })));

const playgroundCategories = new Set(['JavaScript', '华为 OD 机试', '算法与手写']);
type Props = {
  article: ArticleMetadata;
  reader: ReturnType<typeof useArticleReader>;
  navigate: Navigate;
  learning: Learning;
  hash: string;
  question: string;
  returnHref?: string;
};

export const ArticleReader = ({ article, reader, navigate, learning, hash, question, returnHref }: Props) => {
  const { body, readerRef, retryBodyRef, retry, setToc, onReaderReady, onReaderError } = reader;
  const inStudy = returnHref !== undefined;
  const draftScope = article.id + ':' + (question || /^#(q\d+)$/i.exec(hash)?.[1] || 'article');
  // 只把作者标记的完整示例放入练习区，普通代码片段继续用于阅读。
  const example = article.category === 'AI 与 Agent'
    ? body?.content?.match(/^```javascript playground\r?\n([\s\S]*?)\r?\n```[ \t]*\r?$/m)?.[1]
    : undefined;
  const playground = <ReaderBoundary key={draftScope}>
    <Suspense fallback={<p role="status">正在加载代码运行工具…</p>}>
      <CodePlayground draftScope={draftScope} example={example} />
    </Suspense>
  </ReaderBoundary>;
  return <>
    <ArticleHeader article={article} navigate={navigate} listReturn={readListReturn(window.history.state)} study={inStudy ? { question, returnHref } : undefined} />
    {!inStudy && !article.questionCount && article.section !== 'resources' && <LearningControls itemKey={`a:${article.id}`} learning={learning} />}
    {learning.error && <p role="status">{learning.error}</p>}
    {article.quality === 'incomplete' && <p className="quality-notice" role="note">{article.questionCount > 0 ? '这篇专题尚未完成逐题审核；已审核题目可以单独上线，其余内容继续保留为草稿。' : '这篇知识文章仍待补充和审核，暂不公开发布。'}</p>}
    {playgroundCategories.has(article.category) && playground}
    <div id="article-reader" ref={readerRef} role="region" aria-label="文章正文" tabIndex={-1}>
      {body?.error ? <p>
        <span role="status">{body.retrying ? '正在重新加载正文…' : ''}</span>
        {!body.retrying && <span role="alert">{body.error}</span>}
        <button type="button" ref={retryBodyRef} className="text-button" aria-disabled={body.retrying} onClick={retry}>重新加载正文</button>
      </p> : body?.content !== undefined ? <ReaderBoundary key={article.id} onError={onReaderError}>
        <Suspense fallback={<p role="status">正在加载阅读界面…</p>}>
          <ArticleContent articleId={article.id} hash={hash} content={body.content} navigate={navigate}
            onHeadings={setToc} onReady={onReaderReady} studyMode={inStudy}
            question={question || (inStudy && article.questionCount ? 'missing' : undefined)} />
        </Suspense>
      </ReaderBoundary> : <p role="status">正在加载正文…</p>}
    </div>
    {example && playground}
    {!inStudy && <ArticleNavigation article={article} navigate={navigate} />}
  </>;
};

const articleGroups = groupArticles(articles);
const ArticleNavigation = ({ article, navigate }: Pick<Props, 'article' | 'navigate'>) => {
  const siblings = articleGroups[articleSection(article)];
  const index = siblings.findIndex(item => item.id === article.id);
  const previous = siblings[index - 1], next = siblings[index + 1];
  const related = article.related.map(id => articles.find(item => item.id === id)).filter(item => item !== undefined);
  return <>
    {related.length > 0 && <section className="related-articles" aria-labelledby="related-title">
      <div className="related-heading"><span>KEEP EXPLORING</span><h2 id="related-title">继续阅读</h2></div>
      <div className="related-grid">{related.map(item =>
        <Link key={item.id} href={articleHref(item.id)} navigate={navigate}>
          <small>{item.category}</small><strong>{item.title}</strong><p>{item.description}</p><span aria-hidden="true">→</span>
        </Link>)}
      </div>
    </section>}
    <div className="article-end"><span />把读过的内容，变成自己的理解。<span /></div>
    <nav className="pagination" aria-label="上一篇和下一篇">
      <div>{previous && <><small>← 上一篇</small><Link href={articleHref(previous.id)} navigate={navigate}>{previous.title}</Link></>}</div>
      <div>{next && <><small>下一篇 →</small><Link href={articleHref(next.id)} navigate={navigate}>{next.title}</Link></>}</div>
    </nav>
  </>;
};
