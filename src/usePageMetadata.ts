import { useEffect } from 'react';
import siteConfig from '../site.config.json';
import type { ArticleMetadata } from './data-utils';
import type { LibraryView } from './library-utils';
import type { LearningPathDefinition } from './learning-paths';

const titles = { home: '首页', questions: '全部题目', learning: '我的学习', notes: '专题与笔记', resources: '相关资料', article: '笔记未找到' };

export const usePageMetadata = (view: LibraryView | 'article', article?: ArticleMetadata, path?: LearningPathDefinition, heading?: string) => {
  useEffect(() => {
    const title = heading || article?.title || path?.title || titles[view];
    document.title = `${title} · 前端资料库`;
    const description = heading && article ? `${heading}，来自《${article.title}》。` : article?.description || path?.description || '按题查找、按主题学习，收藏值得反复阅读的前端知识。';
    for (const selector of ['meta[name=description]', 'meta[property="og:description"]']) document.querySelector(selector)?.setAttribute('content', description);
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', document.title);
    const canonical = new URL(article ? `articles/${article.id}/` : './', siteConfig.url).href;
    document.querySelector('link[rel=canonical]')?.setAttribute('href', canonical);
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', canonical);
    document.querySelector('meta[property="og:type"]')?.setAttribute('content', article ? 'article' : 'website');
    const structured = document.querySelector<HTMLScriptElement>('script[type="application/ld+json"]');
    if (article) {
      const node = structured ?? document.createElement('script'); node.type = 'application/ld+json';
      node.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: article.title, description: article.description, url: canonical,
        datePublished: article.addedAt, dateModified: article.updatedAt ?? article.reviewedAt ?? article.addedAt, inLanguage: 'zh-CN' });
      if (!node.parentNode) document.head.append(node);
    } else structured?.remove();
  }, [article, view, path, heading]);
};
