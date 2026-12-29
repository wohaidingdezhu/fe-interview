import { useCallback, useEffect, useRef, useState } from 'react';
import { articleIdFromLocation } from './library-utils';
import { navigationListReturn, readListReturn } from './list-return';

export const useNavigation = () => {
  const [route, setRoute] = useState(() => new URL(window.location.href));
  const listFocus = useRef<{ href: string; entry: string; previousFocus: Element | null } | undefined>(undefined);
  const onListReady = useCallback(() => {
    const pending = listFocus.current;
    if (!pending) return;
    listFocus.current = undefined;
    if (window.location.href !== pending.href || (document.activeElement !== pending.previousFocus && document.activeElement !== document.body)) return;
    const main = document.getElementById('main');
    const entry = Array.from(main?.querySelectorAll<HTMLAnchorElement>('a[data-list-entry]') ?? []).find(link => link.getAttribute('href') === pending.entry);
    // 加载失败时条目可能只是暂时缺失。重试后仍恢复原链接，用户主动移开焦点则放弃恢复。
    const target = entry ?? main?.querySelector<HTMLButtonElement>('button[data-list-retry]');
    if (!entry && target) listFocus.current = { ...pending, previousFocus: target };
    (target ?? main)?.focus({ preventScroll: true });
    if (target) target.scrollIntoView({ block: 'center', behavior: 'instant' });
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  const navigate = useCallback((href: string, replace = false, source?: HTMLAnchorElement) => {
    const previousFocus = document.activeElement;
    const target = new URL(href, document.baseURI);
    const previous = new URL(window.location.href);
    // 翻页按钮写入页码，修改筛选或排序时删除页码。
    const paginatesList = target.searchParams.has('page')
      && (previous.searchParams.get('page') || '1') !== target.searchParams.get('page');
    const changesPage = articleIdFromLocation(previous.pathname, previous.search) !== articleIdFromLocation(target.pathname, target.search)
      || (previous.searchParams.get('view') || 'home') !== (target.searchParams.get('view') || 'home')
      || paginatesList
      || previous.searchParams.get('path') !== target.searchParams.get('path');
    const returning = source?.hasAttribute('data-list-return') ? readListReturn(window.history.state) : undefined;
    const restore = !replace && returning?.entry && returning.href === target.search ? { href: target.href, entry: returning.entry, previousFocus } : undefined;
    listFocus.current = restore;
    const listReturn = navigationListReturn(previous, target, window.history.state, source?.hasAttribute('data-list-entry') ? href : undefined);
    window.history[replace ? 'replaceState' : 'pushState'](listReturn ? { listReturn: listReturn.href, listEntry: listReturn.entry } : {}, '', target);
    setRoute(new URL(window.location.href));
    if (!replace && !window.location.hash) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (changesPage && !restore) setTimeout(() => {
        if (window.location.href !== target.href) return;
        // 用户已主动聚焦其他控件时，导航不能再抢走焦点。
        if (document.activeElement !== previousFocus && document.activeElement !== document.body) return;
        const main = document.getElementById('main');
        const first = paginatesList ? main?.querySelector<HTMLElement>('.question-list h2 a, .resource-list h2 a') : undefined;
        (first ?? main)?.focus({ preventScroll: true });
        first?.scrollIntoView({ block: 'start', behavior: 'instant' });
      }, 0);
    }
    if (window.location.hash) {
      try { document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView(); } catch { /* invalid anchor */ }
      if (window.location.hash === '#main') document.getElementById('main')?.focus({ preventScroll: true });
    }
  }, []);
  useEffect(() => {
    const onPopState = () => { listFocus.current = undefined; setRoute(new URL(window.location.href)); };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);
  return { route, navigate, onListReady };
};
