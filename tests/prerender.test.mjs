import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prerender } from '../scripts/prerender.mjs';

test('生产壳层使用子路径图标并按页面拆分非首页视图', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /href="%BASE_URL%favicon\.svg"/);
  const source = await readFile(new URL('../src/main.tsx', import.meta.url), 'utf8');
  for (const name of ['QuestionList', 'LibraryList', 'LearningPage', 'LearningPath']) {
    assert.match(source, new RegExp(`const ${name} = lazy\\(\\(\\) => import\\('\\./${name}'\\)`));
    assert.doesNotMatch(source, new RegExp(`import \\{ ${name} \\} from '\\./${name}'`));
  }
  assert.match(source, /<RouteBoundary routeKey=/);
});

test('静态预渲染保留真实正文与分享元信息，排除草稿且可重复生成', async () => {
  const output=await mkdtemp(join(tmpdir(),'fe-prerender-'));
  try {
    await writeFile(join(output,'index.html'),'<html><head><title>旧标题</title><meta name="description" content="old"><script src="./assets/app.js"></script></head><body><div id="root"></div></body></html>');
    const full={id:'visible',title:'标题 <script>',description:'描述 "内容"',category:'JS',tags:[],addedAt:'2026-10-09',status:'published',quality:'complete',sources:['https://example.com'],technologyVersion:'ES2024',content:'这是完整的公开正文，包含详细概念解释、使用方法、适用场景以及注意事项等知识。'};
    const draft={...full,id:'secret',status:'draft',content:'PRIVATE_SENTINEL'};
    const run=articles=>prerender({output,library:{articles,resources:[]},siteURL:'https://example.com/notes/',renderArticle:a=>`<p>${a.content}</p><a href="#q1">定位</a><a href="?article=visible#q1">链接</a>`});
    await run([full,{...full,id:'network-media',category:'网络'}]);
    assert.deepEqual((await readdir(join(output,'articles'))).sort(),['network-media','visible']);
    const network = await readFile(join(output,'articles/network-media/index.html'),'utf8');
    assert.match(network, /href="\?view=learning&amp;path=home-network">网络知识<\/a>/);
    await run([full,draft]);await run([full,draft]);
    const html=await readFile(join(output,'articles/visible/index.html'),'utf8');
    assert.match(html,/完整的公开正文/);assert.match(html,/<base href="\.\.\/\.\.\/">/);
    assert.match(html,/rel="canonical" href="https:\/\/example.com\/notes\/articles\/visible\/"/);
    assert.match(html,/property="og:description"/);assert.match(html,/标题 &lt;script&gt;/);
    assert.match(html,/href="articles\/visible\/#q1"/);
    assert.doesNotMatch(html,/PRIVATE_SENTINEL/);
    const sitemap=await readFile(join(output,'sitemap.xml'),'utf8');assert.match(sitemap,/articles\/visible/);assert.doesNotMatch(sitemap,/secret/);
    assert.deepEqual(await readdir(join(output,'articles')),['visible']);
    const home=await readFile(join(output,'index.html'),'utf8');assert.equal((home.match(/rel="canonical"/g)||[]).length,1);assert.match(home,/articles\/visible\//);
  } finally { await rm(output,{recursive:true,force:true}); }
});

test('预渲染拒绝把文件系统根目录作为输出目录', async () => {
  await assert.rejects(prerender({ output: '/', library:{articles:[],resources:[]}, siteURL:'https://example.com/', renderArticle:()=>'' }), /不能是文件系统根目录/);
});
