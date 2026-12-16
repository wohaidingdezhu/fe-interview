import { useMemo } from 'react';
import { articles, useQuestions } from './content';
import { learningTargets } from './learning-view';
import { studyQueue, type StudySession } from './study-session';

// 目录只依赖公开内容。收藏、阅读进度和弹窗状态变化时，复用当前组件的目录。
export const useLearningCatalog = (includeQuestions = true) => {
  const { questions, loading, error, retry } = useQuestions(includeQuestions);
  const targets = useMemo(() => learningTargets(questions, articles), [questions]);
  return { targets, loading, error, retry };
};

export const useStudyQueue = (session?: StudySession) => {
  const keys = session?.keys;
  // 纯笔记清单不需要题库，题目目录加载失败时也能继续阅读。
  const catalog = useLearningCatalog(keys?.some(key => key.startsWith('q:')) ?? false);
  // 翻到下一题只改变 currentKey。清单顺序来自保存的 keys，链接来自最新目录。
  const queue = useMemo(() => keys ? studyQueue({ keys }, catalog.targets) : [], [keys, catalog.targets]);
  return { ...catalog, queue };
};
