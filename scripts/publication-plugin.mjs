import { readFile, readdir } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { readLibrary } from './library.mjs';
import { selectPublished, validateContent, imagePaths, localImagePath } from './publication.mjs';
import { contentAssets } from './content-assets.mjs';

// 在 Vite 模块图之外过滤源文件，草稿正文不会成为生产模块或静态资产。
export function publicationPlugin() {
  let production = false, root;
  // 开发服务为目录和所有 JSON 请求复用同一份快照，源文件变化时一起失效。
  let snapshot;
  const devAssets = () => {
    if (snapshot) return snapshot;
    const request = readLibrary(root).then(contentAssets).catch(error => {
      // 旧请求失败时，不能清除文件变更后已开始的新请求。
      if (snapshot === request) snapshot = undefined;
      throw error;
    });
    snapshot = request;
    return request;
  };
  const virtualId = '\0virtual:library';
  return {
    name: 'publication-boundary',
    config(_config, { command }) {
      production = command === 'build';
      return production ? { publicDir: false } : undefined;
    },
    configResolved(config) { root = config.root; },
    resolveId(id) { if (id === 'virtual:library') return virtualId; },
    async load(id) {
      if (id !== virtualId) return;
      if (!production) return `export default ${JSON.stringify((await devAssets()).catalog)};`;
      const library = await readLibrary(root);
      const report = await validateContent(library, resolve(root, 'public'));
      if (report.errors.length) throw new Error(report.errors.join('\n'));
      const { catalog, assets } = contentAssets(selectPublished(library));
      for (const asset of assets) this.emitFile({ type: 'asset', ...asset });
      return `export default ${JSON.stringify(catalog)};`;
    },
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const path = new URL(request.url, 'http://localhost').pathname.replace(/^\//, '');
        if (!/^(content|search)\/.+\.json$/.test(path)) return next();
        try {
          const asset = (await devAssets()).assets.find((asset) => asset.fileName === path);
          if (!asset) { response.statusCode = 404; response.end('Content not found'); return; }
          response.setHeader('Content-Type', 'application/json; charset=utf-8'); response.setHeader('Cache-Control', 'no-cache'); response.end(asset.source);
        } catch (error) { next(error); }
      });
      const articlesDirectory = resolve(root, 'src/articles');
      const resourcesFile = resolve(root, 'src/data/resources.json');
      const questionPublicationFile = resolve(root, 'src/data/question-publication.json');
      server.watcher.add([articlesDirectory, resourcesFile, questionPublicationFile]);
      const reload = (changedPath) => {
        const file = resolve(root, changedPath);
        if (file.startsWith(articlesDirectory + sep) || file === resourcesFile || file === questionPublicationFile) {
          snapshot = undefined;
          const module = server.moduleGraph.getModuleById(virtualId);
          if (module) server.moduleGraph.invalidateModule(module);
          server.ws.send({ type: 'full-reload' });
        }
      };
      server.watcher.on('add', reload).on('change', reload).on('unlink', reload);
      server.httpServer?.once('close', () => {
        server.watcher.off('add', reload).off('change', reload).off('unlink', reload);
      });
    },
    async generateBundle() {
      const directory = resolve(root, 'public');
      const library = selectPublished(await readLibrary(root));
      const images = new Set(library.articles.flatMap((article) => imagePaths(article.content).map((path) => localImagePath(path, directory))).filter(Boolean));
      const emit = async (path = '') => {
        for (const entry of await readdir(resolve(directory, path), { withFileTypes: true })) {
          const name = path ? `${path}/${entry.name}` : entry.name;
          if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue;
          if (entry.isDirectory()) { await emit(name); continue; }
          if (!entry.isFile() || (name.startsWith('images/') && !images.has(name))) continue;
          this.emitFile({ type: 'asset', fileName: name, source: await readFile(resolve(directory, name)) });
        }
      };
      await emit();
    },
  };
}
