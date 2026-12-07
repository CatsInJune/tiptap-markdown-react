import { archiveSections } from './archive-data';
import { useLang, useTx } from './lang';
import { CopyRow, Snippet } from './ui';

export { archiveSections } from './archive-data';

const repository = 'https://github.com/CatsInJune/tiptap-markdown-react';
const releaseCommit = '075eb99c2334ad11d70bf5886698f45fa624fd7c';
const nextReleaseCommit = 'ad3bd7abc78deaa2a596b2fa57e038fc29e05e47';

const readerExample = `import { renderReportHtml, ReportContent } from 'tiptap-markdown-react/server';
import 'tiptap-markdown-react/style.css';

export function Article({ markdown }: { markdown: string }) {
  const { html } = renderReportHtml(markdown);
  return <ReportContent html={html} />;
}`;

export function VersionArchive() {
  const tx = useTx();
  const { lang } = useLang();
  const heading = (index: number) => tx(archiveSections[index].label, archiveSections[index].en);
  const editorExample = `'use client';
import { useState } from 'react';
import {
  TiptapConfigProvider, MarkdownWysiwygEditor, EditorToolbar,
  type Editor,
} from 'tiptap-markdown-react';
import 'tiptap-markdown-react/style.css';

export function DocumentEditor() {
  const [editor, setEditor] = useState<Editor | null>(null);

  return (
    <TiptapConfigProvider locale="${lang}">
      {editor && <EditorToolbar editor={editor} />}
      <MarkdownWysiwygEditor
        initialMarkdown="# ${tx('项目笔记', 'Project notes')}"
        onEditorReady={setEditor}
      />
    </TiptapConfigProvider>
  );
}`;
  return (
    <article className="quickstart">
      <header className="docsPageHead">
        <h1>{tx('1.20.0 版指南', 'Version 1.20.0 guide')}</h1>
        <p>{tx(
          '此版本引入了统一的界面语言配置，并将表格、图片和公式的就地交互集成到编辑器中。',
          'This release introduced a shared locale provider and integrated table, image, and equation controls into the editor.',
        )}</p>
      </header>
      <section className="qs-section" id={archiveSections[0].id}>
        <h2>{heading(0)}</h2>
        <p>{tx('在 React 18 及以上版本的项目中，安装并锁定这一版。', 'In a project using React 18 or later, install and pin this release.')}</p>
        <CopyRow text="npm install --save-exact tiptap-markdown-react@1.20.0" />
      </section>
      <section className="qs-section" id={archiveSections[1].id}>
        <h2>{heading(1)}</h2>
        <p>{tx(
          '在组件树外层配置语言，把工具栏连到编辑器实例。表格手柄、图片对齐和公式编辑由编辑器提供，工具栏可以独立放置。',
          'Set the locale around your component tree and connect the toolbar to the editor instance. The editor owns table handles, image alignment, and equation editing, so the toolbar can live elsewhere.',
        )}</p>
        <Snippet code={editorExample} />
      </section>
      <section className="qs-section" id={archiveSections[2].id}>
        <h2>{heading(2)}</h2>
        <p>{tx(
          '在浏览器中把 Markdown 传给 MarkdownPreview。在服务端使用 renderReportHtml 生成 HTML，然后交给 ReportContent 排版。',
          'For a client preview, pass your Markdown to MarkdownPreview. On the server, render HTML with renderReportHtml and display it with ReportContent.',
        )}</p>
        <Snippet code={readerExample} />
      </section>
      <section className="qs-section" id={archiveSections[3].id}>
        <h2>{heading(3)}</h2>
        <p>{tx(
          '1.21.0 新增了服务端工具导出，包括 normalizeMarkdown、splitIntoChapters 和 extractFootnoteSources。升级也修复了图表单元格中竖线与换行的 Markdown 往返问题。',
          'Version 1.21.0 adds server exports for normalizeMarkdown, splitIntoChapters, and extractFootnoteSources. It also preserves pipe characters and newlines when chart cells round-trip through Markdown.',
        )}</p>
        <div className="qs-resources">
          <a href="#/docs/quickstart">{tx('切换到当前版指南', 'Open the current guide')}</a>
          <a href={repository + '/blob/' + releaseCommit + '/README.md'}>{tx('1.20.0 完整文档', 'Complete 1.20.0 documentation')}</a>
          <a href={repository + '/compare/' + releaseCommit + '...' + nextReleaseCommit}>{tx('对比两个发布提交', 'Compare release commits')}</a>
        </div>
      </section>
    </article>
  );
}
