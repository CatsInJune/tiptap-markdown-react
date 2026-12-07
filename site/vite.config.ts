import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// 站点上展示的是库的版本号，从根 package.json 读，避免每次发版都要手改。
const libVersion = (
  JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }
).version;

// 编辑链接指向 GitHub main，只采纳远端跟踪分支中已经存在的路径。
const publishedTree = spawnSync('git', ['ls-tree', '-r', '--name-only', 'refs/remotes/origin/main:site/src'], {
  cwd: new URL('../', import.meta.url),
  encoding: 'utf8',
});
const publishedSources = publishedTree.status === 0 ? publishedTree.stdout.trimEnd().split('\n') : [];

export default defineConfig({
  // GitHub Pages 在子路径下托管（/tiptap-markdown-react/），Vercel 等在根路径；
  // 构建时用 SITE_BASE 覆盖，缺省保持 '/' 不影响既有部署。
  base: process.env.SITE_BASE ?? '/',
  plugins: [react()],
  server: {
    proxy: { '^/api/doc-feedback$': 'http://127.0.0.1:8765' },
  },
  define: {
    __LIB_VERSION__: JSON.stringify(libVersion),
    __PUBLISHED_DOC_SOURCES__: JSON.stringify(publishedSources),
  },
  // 包通过 file:.. 以符号链接安装，realpath 会指向仓库根；dedupe 保证 site 只有一份
  // react / react-dom（否则符号链接下双 React 会触发 invalid hook call）。
  // prosemirror-* 同理：根目录和站点锁的版本可能不同，两份 view 混用时
  // DecorationSet 会对不上（localsInner）。
  resolve: {
    dedupe: [
      'react',
      'react-dom',
      'prosemirror-model',
      'prosemirror-state',
      'prosemirror-transform',
      'prosemirror-view',
    ],
  },
});
