import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { articles } from './content';
import { learningPathHref, networkPath } from './learning-paths';
import { HeaderSearch } from './HeaderSearch';
import { normalizeCategory } from './categories';
import { libraryCounts, type LibraryView } from './library-utils';
import { NavigationLink as Link, type Navigate } from './NavigationLink';
import type { ArticleMetadata } from './data-utils';

const sections = [
  ['home', '首页'], ['questions', '全部题目'], ['notes', '专题与笔记'],
  ['network', '网络知识'], ['resources', '相关资料'], ['learning', '我的学习'],
] as const;
const counts = libraryCounts(articles, []);
type Props = { route: URL; navigate: Navigate; article?: ArticleMetadata; view: LibraryView | 'article' };

export const SiteNavigation = memo(({ route, navigate, article, view }: Props) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const inNetwork = article
    ? networkPath.steps.some(step => step.key === `a:${article.id}`)
    : view === 'learning' && route.searchParams.get('path') === networkPath.id;
  const articleSection = article?.section === 'resources' ? 'resources' : 'notes';
  const section = inNetwork ? 'network' : view === 'article' ? articleSection : view;
  const categoryView = section === 'resources' ? 'resources' : section === 'questions' || section === 'home' ? 'questions' : 'notes';
  const categories = new Map<string, { count: number; questions: number }>();
  for (const item of articles) {
    if ((section === 'resources') !== (item.section === 'resources')) continue;
    if (section === 'questions' && !item.questionCount) continue;
    const totals = categories.get(item.category) ?? { count: 0, questions: 0 };
    totals.count++;
    totals.questions += item.publishedQuestionCount;
    categories.set(item.category, totals);
  }
  const category = article?.category || (inNetwork ? '网络' : normalizeCategory(route.searchParams.get('category') || ''));

  useLayoutEffect(() => setMenuOpen(false), [route]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.isComposing || event.key !== 'Escape') return;
      if (document.getElementById('sidebar')?.contains(document.activeElement)) menuButtonRef.current?.focus();
      setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);
  const link = (href: string, title: string, className?: string) => <Link href={href} className={className} navigate={navigate}>{title}</Link>;
  return <>
    <header className="header">
      <Link className="brand" href="?view=home" navigate={navigate}><span className="brand-icon" aria-hidden="true">&lt;/&gt;</span><span>前端资料库<small>FE LIBRARY</small></span></Link>
      <HeaderSearch route={route} navigate={navigate} />
      <span className="header-note"><i />整理知识，沉淀理解</span><button ref={menuButtonRef} className="menu-button" aria-label={menuOpen ? '关闭导航' : '打开导航'} aria-expanded={menuOpen} aria-controls="sidebar" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? '关闭' : '导航'}</button>
    </header>
    {menuOpen && <button className="menu-overlay" aria-label="关闭导航遮罩" onClick={() => setMenuOpen(false)} />}
    <aside id="sidebar" className={`sidebar ${menuOpen ? 'is-open' : ''}`} aria-label="资料库导航">
      <div className="sidebar-label">LIBRARY <span>{counts.questions} 题 · {counts.notes} 笔记</span></div>
      <nav className="section-nav" aria-label="资料库入口">
        {sections.map(([key, title]) => <Link key={key} href={key === 'network' ? learningPathHref(networkPath) : `?view=${key}`} navigate={navigate}
          aria-current={section === key ? 'page' : undefined}
          className={section === key ? 'section-link active' : 'section-link'}>{title}</Link>)}
      </nav>
      <div className="sidebar-label category-label">按分类浏览</div>
      <nav aria-label="分类导航">
        {link(`?view=${categoryView}`, '全部分类', !category ? 'nav-link active' : 'nav-link')}
        {[...categories].map(([value, { count, questions }]) => {
          const target = view === 'home' && questions === 0 ? 'notes' : categoryView;
          return <div className="category-row" key={value}>
            {link(`?view=${target}&category=${encodeURIComponent(value)}`, value, category === value ? 'nav-link active' : 'nav-link')}
            <span>{target === 'questions' ? questions : `${count} 篇`}</span>
          </div>;
        })}
      </nav>
    </aside>
  </>;
});
