import type { Article, ListItem } from './data-utils.ts';
import { learningPathHref, networkPath } from './learning-paths.ts';

type NavigationArticle = Pick<Article, 'id' | 'section' | 'category'>;

// 只有专栏目录里的文章跟随学习步骤，普通「网络」分类仍使用笔记导航。
const networkKeys = networkPath.steps.map(step => step.key);
const networkIndex = (article: { id: string }) => networkKeys.indexOf(`a:${article.id}`);

export const articleSection = (article: NavigationArticle) =>
  networkIndex(article) >= 0 ? 'network' : article.section ?? 'notes';

// 仅交换同组中专栏条目的位置，保留其他文章的原始顺序。调用方传入新建的数组。
export const orderNetworkEntries = <T extends { id: string }>(items: T[], groupBy: (item: T) => string = () => '') => {
  const positions = new Map<string, number[]>();
  items.forEach((item, index) => {
    if (networkIndex(item) < 0) return;
    const key = groupBy(item);
    const group = positions.get(key) ?? [];
    group.push(index);
    positions.set(key, group);
  });
  for (const group of positions.values()) {
    const ordered = group.map(index => items[index]).sort((a, b) => networkIndex(a) - networkIndex(b));
    group.forEach((index, i) => { items[index] = ordered[i]; });
  }
};

export const orderSameDayArticles = (items: ListItem[]) => orderNetworkEntries(items, item => item.addedAt);

export const groupArticles = <T extends NavigationArticle>(articles: readonly T[]) => {
  const groups: Record<ReturnType<typeof articleSection>, T[]> = { network: [], notes: [], resources: [] };
  for (const article of articles) groups[articleSection(article)].push(article);
  orderNetworkEntries(groups.network);
  return groups;
};

export const articleBreadcrumbs = (article: NavigationArticle) => {
  const section = articleSection(article);
  if (section === 'network') return [
    { href: '?view=home', title: '首页' },
    { href: learningPathHref(networkPath), title: networkPath.title },
  ];
  return [
    { href: `?view=${section}`, title: section === 'resources' ? '相关资料' : '专题与笔记' },
    { href: `?view=${section}&category=${encodeURIComponent(article.category)}`, title: article.category },
  ];
};
