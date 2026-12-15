import { StrictMode, Suspense, lazy, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { articles } from './content';
import { articleIdFromLocation, publicView } from './library-utils';
import { NavigationLink as Link } from './NavigationLink';
import { SiteNavigation } from './SiteNavigation';
import { ArticleReader } from './ArticleReader';
import { useArticleReader } from './useArticleReader';
import { useNavigation } from './useNavigation';
import { usePageMetadata } from './usePageMetadata';
import { StudySaveRecovery } from './StudySaveRecovery';
import { TableOfContents } from './TableOfContents';
import { RouteBoundary } from './RouteBoundary';
import { LoadRecovery } from './LoadRecovery';
import { HomePage } from './HomePage';
import { findLearningPath } from './learning-paths';
import { LearningBackupButton } from './LearningBackupButton';
import { useLearning } from './useLearning';
import { useStudySession } from './useStudySession';
import { createStudySession, studyHref, shuffleStudyTargets, studyQuestion, skipToContentHref } from './study-session';
import { StudySessionBar } from './StudySessionBar';
import type { LearningTarget } from './learning-view';
import './style.css';
import './discovery.css';

const QuestionList = lazy(() => import('./QuestionList').then((module) => ({ default: module.QuestionList })));
const LibraryList = lazy(() => import('./LibraryList').then((module) => ({ default: module.LibraryList })));
const LearningPage = lazy(() => import('./LearningPage').then((module) => ({ default: module.LearningPage })));
const LearningPath = lazy(() => import('./LearningPath').then((module) => ({ default: module.LearningPath })));

// 固定站点根目录，避免静态子路径或 history 导航改变资源相对地址。
const baseElement = document.querySelector<HTMLBaseElement>('base') ?? document.createElement('base');
baseElement.href = new URL(window.location.pathname.replace(/articles\/[a-z0-9-]+\/(?:index\.html)?$/, ''), window.location.origin).href;
if (!baseElement.parentNode) document.head.prepend(baseElement);
const App = () => {
  const { route, navigate, onListReady } = useNavigation();
  const learning = useLearning();
  const study = useStudySession();
  const studyDirectoryRef = useRef<HTMLDialogElement>(null);
  const params = route.searchParams;
  const id = articleIdFromLocation(route.pathname, route.search);
  const inStudy = Boolean(id && params.get('study') === '1');
  const question = inStudy ? studyQuestion(route) : '';
  const view = id ? 'article' : publicView(params.get('view'));
  const path = view === 'learning' ? findLearningPath(params.get('path')) : undefined;
  const article = articles.find((item) => item.id === id);
  const reader = useArticleReader(article, question, inStudy, learning.prepareReadingPosition);
  usePageMetadata(view, article, path, reader.headingTitle);

  const startStudy = (targets: LearningTarget[], filters: URLSearchParams, random = false) => {
    if (!targets.length) throw new Error('当前筛选没有可学习的内容');
    const queue = random ? shuffleStudyTargets(targets) : targets;
    const target = queue[0];
    const session = createStudySession(queue, filters);
    study.start(session);
    navigate(studyHref(target));
  };

  const listProps = { navigate, onListReady, params };
  const studyProps = { learning, study, startStudy };
  const renderList = () => {
    if (view === 'questions') return <QuestionList {...listProps} {...studyProps} />;
    if (view === 'learning') return path
      ? <LearningPath key={path.id} path={path} navigate={navigate} onListReady={onListReady} {...studyProps} />
      : <LearningPage {...listProps} {...studyProps} />;
    if (view === 'notes' || view === 'resources') return <LibraryList key={view} {...listProps} />;
    return <HomePage navigate={navigate} learning={learning} study={study} />;
  };

  return <>
    <Link className="skip-link" href={skipToContentHref(route)} navigate={navigate}>跳到正文</Link>
    <SiteNavigation route={route} navigate={navigate} view={view} article={article} />
    {inStudy && <StudySessionBar key={id + ':' + question} study={study} learning={learning} route={route} navigate={navigate}
      openDirectory={() => studyDirectoryRef.current?.showModal()} directoryReady={reader.toc.length > 0} readingReady={reader.readingReady} />}
    <div className={`workspace ${!id ? 'list-workspace' : ''} ${inStudy ? 'study-workspace' : ''}`}>
      <main id="main" className="main" tabIndex={-1}>
        <LoadRecovery learning={learning} study={study} />
        {!inStudy && <StudySaveRecovery study={study} learning={learning} />}
        {!id ? <RouteBoundary routeKey={`${view}:${path?.id ?? ''}`}
          unsavedBackup={learning.error || study.error ? <LearningBackupButton learning={learning} study={study} /> : undefined}>
          <Suspense fallback={<div className="route-loading" role="status"><strong>正在准备{view === 'questions' ? '题库' : view === 'learning' ? '学习记录' : view === 'resources' ? '相关资料' : '知识笔记'}…</strong></div>}>
            {renderList()}
          </Suspense>
        </RouteBoundary> : article ? <ArticleReader article={article} reader={reader} navigate={navigate} learning={learning}
          hash={route.hash} question={question} returnHref={inStudy ? study.session?.returnSearch ?? '?view=learning' : undefined} />
          : <div className="not-found"><span className="pill">404</span><h1>这篇内容还不存在</h1>
            <p>链接可能有误，或内容已经移动。</p><Link href="?view=notes" navigate={navigate}>返回专题与笔记 →</Link>
          </div>}
        <footer className="page-footer">前端资料库 <span>整理知识 · 沉淀理解</span></footer>
      </main>
      {id && article && <TableOfContents key={id} articleId={id} hash={route.hash} headings={reader.toc} navigate={navigate}
        onActive={reader.setActiveHeading} learning={learning} studyMode={inStudy} question={question} dialogRef={studyDirectoryRef}
        loading={reader.loading} />}
    </div>
  </>;
};
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
