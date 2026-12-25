import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { publicationPlugin } from '../scripts/publication-plugin.mjs';
import { readLibrary } from '../scripts/library.mjs';
import { inspectQuestions } from '../scripts/publication.mjs';
const learning={data:{version:1,entries:{}},update(){},prepareReadingPosition(){return () => {};},restore(){},error:''};
test('首页提供题目、专题、笔记入口，手机目录保留原生 dialog', async () => {
 const server=await createServer({configFile:false,cacheDir:'.reports/vite-discovery-test-cache',optimizeDeps:{noDiscovery:true,include:[]},plugins:[react(),publicationPlugin()],server:{middlewareMode:true,hmr:false},appType:'custom'});
 try{
  const {HomePage}=await server.ssrLoadModule('/src/HomePage.tsx');
  const home=renderToStaticMarkup(createElement(HomePage,{navigate(){},learning}));
  const library=await readLibrary();const total=library.articles.reduce((sum,a)=>sum+inspectQuestions(a).length,0);
  assert.match(home,new RegExp(`<strong>${total}</strong>`));
  for(const path of ['?view=questions','?view=notes&amp;collection=topics','?view=notes&amp;collection=notes','?view=learning'])assert.ok(home.includes(path));
  assert.match(home,/\?view=resources/);
  const {LibraryList}=await server.ssrLoadModule('/src/LibraryList.tsx');
  const resources=renderToStaticMarkup(createElement(LibraryList,{navigate(){},params:new URLSearchParams('view=resources')}));
  assert.match(resources,/<h1>相关资料<\/h1>/);
  assert.match(resources,/article=zsh-custom-config/);
  assert.doesNotMatch(resources,/article=react-state|笔记类型/);
  const notes=renderToStaticMarkup(createElement(LibraryList,{navigate(){},params:new URLSearchParams('view=notes&size=24')}));
  assert.doesNotMatch(notes,/article=zsh-custom-config/);
  const {LearningPage}=await server.ssrLoadModule('/src/LearningPage.tsx');
  const shelf=renderToStaticMarkup(createElement(LearningPage,{navigate(){},params:new URLSearchParams(),learning:{...learning,data:{version:1,entries:{'q:1':{bookmarked:true,status:'read',updatedAt:'2026-10-09T10:00:00.000Z'}}}}}));
  assert.match(shelf,/<button disabled="">清理失效记录<\/button>/);
  assert.match(shelf,/正在加载题目目录/);
  assert.doesNotMatch(shelf,/整体已读进度/);
  const {LearningOverview}=await server.ssrLoadModule('/src/LearningOverview.tsx');
  const { learningOverview } = await server.ssrLoadModule('/src/learning-view.ts');
  const counts = learningOverview(
    [{ key: 'q:1', title: '第一题', category: 'React', href: '?article=react#q1' }],
    { version: 1, entries: { 'q:1': { bookmarked: true, status: 'review', updatedAt: '2026-10-11T00:00:00.000Z' } } },
  );
  const overview = renderToStaticMarkup(createElement(LearningOverview, { navigate() {}, counts }));
  assert.match(overview,/aria-label="整体已读进度"/);
  assert.match(overview,/value="0" max="1"/);
  assert.match(overview,/\?view=learning&amp;filter=review&amp;category=React/);
  assert.match(overview,/复习 1 条/);
  assert.doesNotMatch(overview,/学习未读 0/);
  const {StudySummary}=await server.ssrLoadModule('/src/StudySummary.tsx');
  const summary=renderToStaticMarkup(createElement(StudySummary,{queue:[{key:'q:1'},{key:'q:2'},{key:'q:3'}],learning:{...learning,data:{version:1,entries:{'q:1':{status:'read'},'q:2':{status:'review'}}}},study:{session:{returnSearch:'?view=questions'}},navigate(){},onClose(){}}));
  assert.match(summary,/继续剩余 1 项未读/);assert.match(summary,/复习 1 项/);assert.match(summary,/结束清单并返回列表/);assert.match(summary,/跳过的内容不会自动标记已读/);
  const {ArticleHeader}=await server.ssrLoadModule('/src/ArticleHeader.tsx');
  const headerArticle={id:'interview-html-css',title:'HTML + CSS 面试题',category:'HTML + CSS',description:'收录 Q1–Q39 的参考答案、原理说明与配图。',kind:'知识文章',tags:['HTML','CSS','面试'],status:'published',questionCount:39,publishedQuestionCount:39,contentLength:9000,addedAt:'2026-10-08',updatedAt:'2026-10-09',reviewedAt:'2026-10-09'};
  const focusedHeader=renderToStaticMarkup(createElement(ArticleHeader,{article:headerArticle,navigate(){},study:{question:'q5',returnHref:'?view=questions&page=2'}}));
  assert.match(focusedHeader,/study-article-header/);assert.match(focusedHeader,/单题学习/);assert.match(focusedHeader,/Q5/);assert.match(focusedHeader,/来源专题/);assert.match(focusedHeader,/HTML \+ CSS 面试题/);assert.match(focusedHeader,/articles\/interview-html-css\/#q5/);assert.match(focusedHeader,/复制题目链接/);
  assert.doesNotMatch(focusedHeader,/共 39 题|分钟阅读|收录 Q1–Q39/);
  const normalHeader=renderToStaticMarkup(createElement(ArticleHeader,{article:headerArticle,navigate(){}}));
  assert.match(normalHeader,/共 39 题/);assert.match(normalHeader,/20 分钟阅读/);assert.match(normalHeader,/收录 Q1–Q39/);assert.match(normalHeader,/复制文章链接/);
  const resourceHeader=renderToStaticMarkup(createElement(ArticleHeader,{article:{...headerArticle,section:'resources'},navigate(){}}));
  assert.match(resourceHeader,/href="\?view=resources"/);assert.match(resourceHeader,/\?view=resources&amp;category=/);assert.doesNotMatch(resourceHeader,/\?view=notes/);
  const {TableOfContents,visibleDesktopHeadings,filterHeadings}=await server.ssrLoadModule('/src/TableOfContents.tsx');
  const articleHeadings=[{id:'overview',title:'概览',level:2},{id:'prepare',title:'准备工作',level:3},{id:'network',title:'网络调试',level:2},{id:'headers',title:'请求头',level:3}];
  assert.deepEqual(filterHeadings(articleHeadings,' 调试 网络 ').map(heading=>heading.id),['network']);
  assert.deepEqual(filterHeadings(articleHeadings,'请求头').map(heading=>heading.id),['headers']);
  assert.deepEqual(filterHeadings(articleHeadings,'无匹配'),[]);
  assert.deepEqual(filterHeadings(articleHeadings,'  '),articleHeadings);
  assert.deepEqual(filterHeadings([{id:'q1',title:'Q1｜HTML',level:2},{id:'q10',title:'Q10｜HTML',level:2}],' Q1 html ').map(heading=>heading.id),['q1']);
  assert.deepEqual(visibleDesktopHeadings(articleHeadings,'headers').map(heading=>heading.id),['overview','network','headers']);
  assert.deepEqual(visibleDesktopHeadings(articleHeadings,'').map(heading=>heading.id),['overview','prepare','network']);
  assert.deepEqual(visibleDesktopHeadings([{id:'q1',title:'Q1｜第一题',level:2},{id:'detail',title:'补充',level:3},{id:'q2',title:'Q2｜第二题',level:2}],'q2').map(heading=>heading.id),['q1','q2']);
  const toc=renderToStaticMarkup(createElement(TableOfContents,{headings:[{id:'q1',title:'Q1｜第一题',level:2},{id:'q2',title:'Q2｜第二题',level:2}],articleId:'test',hash:'#q2',navigate(){},onActive(){},learning}));
  assert.match(toc,/<dialog/);assert.match(toc,/aria-haspopup="dialog"/);assert.match(toc,/手机阅读导航/);assert.match(toc,/上一题/);assert.match(toc,/下一题/);assert.match(toc,/\?article=test#q2/);assert.match(toc,/toc-question-number">Q2/);assert.match(toc,/toc-question-title">第二题/);
  const studyToc=renderToStaticMarkup(createElement(TableOfContents,{headings:[{id:'q1',title:'Q1｜第一题',level:2}],articleId:'test',hash:'#q1',navigate(){},onActive(){},learning,studyMode:true}));
  assert.match(studyToc,/\?article=test&amp;study=1&amp;question=q1#q1/);assert.match(studyToc,/<dialog/);assert.doesNotMatch(studyToc,/手机阅读导航/);
  const noteToc=renderToStaticMarkup(createElement(TableOfContents,{headings:articleHeadings,articleId:'note',hash:'',navigate(){},onActive(){},learning}));
  assert.match(noteToc,/上一节/);assert.match(noteToc,/下一节/);assert.doesNotMatch(noteToc,/上一题|下一题/);
  const {QuestionList}=await server.ssrLoadModule('/src/QuestionList.tsx');
  const questionList=renderToStaticMarkup(createElement(QuestionList,{params:new URLSearchParams(),navigate(){},study:{session:undefined,error:''},startStudy(){},learning:{...learning,error:'浏览器无法保存，当前记录仅在本次访问有效，请导出备份。'}}));
  assert.match(questionList,/role="alert">浏览器无法保存/);
  assert.doesNotMatch(questionList,/aria-label="题库连续学习"|学习清单范围/);
 }finally{await server.close();}
});

test('长文滚动按位置定位最后一个越过定位线的标题，避免逐个读取布局', async () => {
  const server = await createServer({ configFile: false, cacheDir: '.reports/vite-discovery-test-cache', optimizeDeps: { noDiscovery: true, include: [] }, plugins: [react()], server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  try {
    const { activeHeadingId } = await server.ssrLoadModule('/src/TableOfContents.tsx');
    assert.equal(activeHeadingId([]), '');
    for (const boundary of [-1, 0, 1, 20, 38, 39]) {
      let reads = 0;
      const nodes = Array.from({ length: 40 }, (_, i) => ({
        id: 'q' + i,
        getBoundingClientRect() { reads++; return { top: 145 + (i - boundary) * 100 }; },
      }));
      assert.equal(activeHeadingId(nodes), 'q' + Math.max(0, boundary));
      assert.ok(reads <= 6);
    }
    const tied = [140, 145, 145, 146].map((top, id) => ({ id: String(id), getBoundingClientRect: () => ({ top }) }));
    assert.equal(activeHeadingId(tied), '2');
  } finally { await server.close(); }
});
