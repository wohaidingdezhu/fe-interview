import { useCallback, useEffect, useRef, useState } from 'react';
import { articleIdFromLocation } from './library-utils';
import { navigationListReturn, readListReturn, type ListReturn } from './list-return';

const listFocusFor = (target: URL, returning?: ListReturn, fromHistory = false) =>
  returning?.entry && returning.href === target.search
    ? { href: target.href, entry: returning.entry, previousFocus: document.activeElement, fromHistory }
    : undefined;

export const useNavigation = () => {
  const [route, setRoute] = useState(() => new URL(window.location.href));
  const listFocus = useRef<ReturnType<typeof listFocusFor>>(undefined);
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
    const focus = target ?? main;
    focus?.focus({ preventScroll: true });
    const scroll = () => {
      if (window.location.href !== pending.href || document.activeElement !== focus) return;
      if (target) target.scrollIntoView({ block: 'center', behavior: 'instant' });
      else window.scrollTo({ top: 0, behavior: 'instant' });
    };
    // 历史导航的原生滚动恢复可能持续到首帧，等列表绘制过一次再对齐焦点。
    if (pending.fromHistory) requestAnimationFrame(() => requestAnimationFrame(scroll));
    else scroll();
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
    const restore = replace ? undefined : listFocusFor(target, returning);
    listFocus.current = restore;
    const entry = source?.hasAttribute('data-list-entry') ? href : undefined;
    const context = restore ? returning : navigationListReturn(previous, target, window.history.state, entry);
    const state = context ? { listReturn: context.href, listEntry: context.entry } : {};
    // 浏览器后退只能读到目标历史记录，离开列表前在该条记录上保存入口。
    if (!replace && entry && context?.entry) {
      window.history.replaceState({ ...window.history.state, ...state }, '');
    }
    window.history[replace ? 'replaceState' : 'pushState'](state, '', target);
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
    const onPopState = (event: PopStateEvent) => {
      const target = new URL(window.location.href);
      listFocus.current = listFocusFor(target, readListReturn(event.state), true);
      setRoute(target);
    };
    // 从题号锚点后退会紧接着触发 hashchange，不能清掉仍在等列表加载的焦点。
    const onHashChange = () => {
      const target = new URL(window.location.href);
      if (listFocus.current?.href !== target.href) listFocus.current = undefined;
      setRoute(current => current.href === target.href ? current : target);
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);
  return { route, navigate, onListReady };
};
