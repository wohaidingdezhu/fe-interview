import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { articles, searchArticles, useQuestions, useSearchIndex } from './content';
import { articleHref, exactQuestionNumber } from './library-utils';
import { NavigationLink as Link, type Navigate } from './NavigationLink';

export const HeaderSearch = memo(({ route, navigate }: { route: URL; navigate: Navigate }) => {
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const searchedNumber = exactQuestionNumber(query);
  const questionSearch = useQuestions(searchedNumber !== undefined);
  const fullTextSearch = useSearchIndex(searchedNumber === undefined ? query : '');
  const search = searchedNumber === undefined ? fullTextSearch : questionSearch;
  const matchingQuestion = questionSearch.questions.find(item => item.number === searchedNumber);
  const matchingTopic = matchingQuestion && articles.find(item => item.id === matchingQuestion.articleId);
  const exactResult = matchingQuestion && matchingTopic ? [{
    category: matchingTopic.category, section: matchingTopic.section, questionNumber: matchingQuestion.number,
    title: `Q${matchingQuestion.number}｜${matchingQuestion.title}`,
    href: articleHref(matchingTopic.id, `q${matchingQuestion.number}`), snippet: matchingTopic.title,
  }] : [];
  const results = useMemo(() => searchedNumber === undefined && query.trim() && fullTextSearch.documents
    ? searchArticles(query, fullTextSearch.documents, 6)
    : undefined, [searchedNumber, query, fullTextSearch.documents]);
  const searchResults = results?.items ?? exactResult;

  useLayoutEffect(() => { setQuery(''); setSearchOpen(false); }, [route]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); searchRef.current?.focus(); setSearchOpen(true); }
      if (event.key === 'Escape' && searchWrapRef.current?.contains(document.activeElement)) {
        event.preventDefault(); searchRef.current?.focus();
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const link = (href: string, title: string) => <Link href={href} navigate={navigate}>{title}</Link>;
  return <div className="search-wrap" ref={searchWrapRef} onFocus={() => setSearchOpen(true)} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false);
  }} onKeyDown={(event) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter' && event.target === searchRef.current && searchOpen && query.trim()) {
      event.preventDefault();
      // 输入框回车只打开首条命中，重试和底部列表入口需要先主动选中。
      event.currentTarget.querySelector<HTMLAnchorElement>('[data-search-hit]')?.click();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    if (event.key === 'ArrowDown' && !searchOpen && query.trim()) { event.preventDefault(); setSearchOpen(true); return; }
    const actions = [...event.currentTarget.querySelectorAll<HTMLElement>('.search-results a, .search-results button')];
    if (!actions.length) return;
    event.preventDefault();
    const index = actions.findIndex(action => action === event.target);
    if (event.key === 'ArrowDown') actions[Math.min(index + 1, actions.length - 1)]?.focus();
    else (index <= 0 ? searchRef.current : actions[index - 1])?.focus();
  }}><span className="search-icon" aria-hidden="true">⌕</span><input ref={searchRef} type="search" onClick={() => setSearchOpen(true)} aria-label="搜索题目和笔记" aria-describedby="search-help" placeholder="搜索题号（如 Q134）、知识点、笔记…" value={query} onChange={(event) => { setQuery(event.target.value); setSearchOpen(true); }} /><span id="search-help" className="sr-only">输入关键词后，用上下方向键选择结果，回车打开，Escape 关闭。</span><kbd>⌘ K</kbd>
    {searchOpen && query.trim() && <div className="search-results" aria-label="搜索结果" onMouseDown={event => {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('a, button') : null;
      // Safari 点击链接或按钮不一定转移焦点，避免输入框先失焦并卸载结果。
      if (event.button === 0 && target) { event.preventDefault(); target.focus({ preventScroll: true }); }
    }}><div className="result-count" role="status">{search.loading ? '正在搜索题目和笔记…' : search.error ? '搜索暂时不可用' : `${results?.total ?? searchResults.length} 个知识结果`}</div>
      {searchResults.map((item) => <Link key={item.href} data-search-hit="" href={item.href} navigate={navigate}><small>{item.questionNumber ? '题目' : item.section === 'resources' ? '资料' : '笔记'} · {item.category}</small><strong>{item.title}</strong><span>{item.snippet}</span></Link>)}
      {search.error && <p role="alert">{search.error}<button onClick={() => { searchRef.current?.focus({ preventScroll: true }); search.retry(); }}>重试搜索</button></p>}
      {!search.loading && !search.error && !searchResults.length && <p>没有找到相关内容，试试“React”或“性能”。</p>}
      <div className="search-all">{link(`?view=notes&q=${encodeURIComponent(query)}`, '查看专题与笔记 →')}{link(`?view=questions&q=${encodeURIComponent(query)}`, '查看全部题目结果 →')}{link(`?view=resources&q=${encodeURIComponent(query)}`, '查看相关资料 →')}</div>
    </div>}
  </div>;
});
