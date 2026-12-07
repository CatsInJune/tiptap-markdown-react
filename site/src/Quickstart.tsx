import { useEffect, useState, type ReactNode } from 'react';
import { HeroDemo } from './demos';
import { useTx } from './lang';
import './quickstart.css';

import { quickstartSections } from './quickstart-sections';
export { quickstartSections } from './quickstart-sections';

type ExampleLanguage = 'TypeScript' | 'JavaScript';
type Manager = 'npm' | 'pnpm' | 'yarn';

const installCommands: Record<Manager, string> = {
  npm: 'npm install tiptap-markdown-react',
  pnpm: 'pnpm add tiptap-markdown-react',
  yarn: 'yarn add tiptap-markdown-react',
};

function editorCode(typed: boolean) {
  return `'use client';
import { useState } from 'react';
import {
  MarkdownWysiwygEditor, EditorToolbar,${typed ? ' type Editor,' : ''}
} from 'tiptap-markdown-react';
import 'tiptap-markdown-react/style.css';

export function Composer() {
  const [editor, setEditor] = useState${typed ? '<Editor | null>' : ''}(null);

  return (
    <>
      {editor && <EditorToolbar editor={editor} />}
      <MarkdownWysiwygEditor
        initialMarkdown="# Hello, Markdown"
        onEditorReady={setEditor}
      />
    </>
  );
}`;
}

function readerCode(typed: boolean, server: boolean) {
  const props = typed ? '{ markdown }: { markdown: string }' : '{ markdown }';
  if (server) {
    return `import { renderReportHtml, ReportContent } from 'tiptap-markdown-react/server';
import 'tiptap-markdown-react/style.css';

export function Reader(${props}) {
  const { html } = renderReportHtml(markdown);
  return <ReportContent html={html} />;
}`;
  }
  return `'use client';
import { MarkdownPreview } from 'tiptap-markdown-react';
import 'tiptap-markdown-react/style.css';

export function Reader(${props}) {
  return <MarkdownPreview markdown={markdown} />;
}`;
}

function PipelineArt() {
  const tx = useTx();
  return (
    <svg className="qs-art" viewBox="0 0 310 230" role="img"
      aria-label={tx('Markdown 文档经编辑器生成 HTML 阅读页', 'A Markdown document passes through the editor into an HTML reading page')}>
      <defs>
        <pattern id="qs-dots" width="13" height="13" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".9" fill="#b3a4ff" opacity=".34" />
        </pattern>
        <linearGradient id="qs-purple" x1="0" x2=".95" y1="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="#b7a2ff" /><stop offset=".48" stopColor="#8764ff" /><stop offset="1" stopColor="#6440e9" />
        </linearGradient>
        <linearGradient id="qs-graphite" x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="#424250" /><stop offset="1" stopColor="#272733" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="310" height="230" fill="url(#qs-dots)" />
      <g fill="none" stroke="#858398" strokeDasharray="2 4" strokeLinecap="round">
        <path d="M17 67h32l50 25M192 188l27 14h60M230 55l26-14h37" />
        <path d="M54 152v20l64 32m119-76v19l-54 30" opacity=".7" />
      </g>
      <g strokeLinejoin="round">
        <path d="m41 141 102-56 111 54v7l-102 56-111-54z" fill="#17171f" stroke="#686679" />
        <path d="m41 141 102-56 111 54-102 56z" fill="url(#qs-graphite)" stroke="#91909f" />
        <path d="m59 140 77-41 11 5-77 41zm26 13 47-25 5 2-47 25z" fill="#a0a0af" opacity=".8" />
        <path d="m60 108 101-56 112 55v7l-102 56-111-55z" fill="#48339e" stroke="#a48aff" />
        <path d="m60 108 101-56 112 55-102 56z" fill="url(#qs-purple)" stroke="#c8bbff" />
        <path d="m75 108 85-47 22 11-85 47z" fill="none" stroke="#dbcfff" opacity=".8" />
        <path d="m82 108 16-9m7-3 6-4m-14 19 22-12" stroke="#e4dcff" strokeWidth="2" />
        <path d="m79 76 100-55 112 55v6l-101 56L79 83z" fill="#21212b" stroke="#91909d" />
        <path d="m79 76 100-55 112 55-101 56z" fill="url(#qs-graphite)" stroke="#c8c6d2" />
      </g>
      <g transform="matrix(1 .49 -1 .55 179 30)">
        <rect x="0" y="0" width="99" height="84" rx="4" fill="#272730" stroke="#706e80" strokeWidth="1" />
        <path d="M1 16h97" stroke="#646275" />
        <g fill="#aaa9b7"><circle cx="8" cy="8" r="1.7" /><circle cx="15" cy="8" r="1.7" /><circle cx="22" cy="8" r="1.7" /></g>
        <path d="M10 46V27l9 10 9-10v19m12-20v20m-7-7 7 7 7-7" fill="none" stroke="#c3f53c" strokeWidth="3.7" strokeLinecap="square" strokeLinejoin="miter" />
        <g stroke="#c1bfd2" strokeWidth="3" strokeLinecap="round">
          <path d="M10 55h62m-62 8h76m-76 8h43" />
        </g>
      </g>
      <g fontFamily="monospace" fontSize="10" fontWeight="600" letterSpacing=".5">
        <text x="10" y="59" fill="#c3f53c">.md</text><text x="227" y="216" fill="#d0c2ff">HTML</text>
      </g>
      <g fill="#c3f53c"><circle cx="17" cy="67" r="2" /><circle cx="279" cy="202" r="2" /></g>
    </svg>
  );
}

function CodeFrame({ code, tabs, selected, select, filename, terminal }: {
  code: string;
  tabs: readonly string[];
  selected: string;
  select: (name: string) => void;
  filename: string;
  terminal?: boolean;
}) {
  const tx = useTx();
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  useEffect(() => { setStatus('idle'); }, [code]);
  useEffect(() => {
    if (status === 'idle') return;
    const timer = window.setTimeout(() => setStatus('idle'), 2200);
    return () => window.clearTimeout(timer);
  }, [status]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus('copied');
    } catch {
      setStatus('error');
    }
  }
  const copyLabel = status === 'copied' ? tx('已复制', 'Copied')
    : status === 'error' ? tx('请手动复制', 'Select to copy') : tx('复制', 'Copy');
  return (
    <div className="qs-code">
      <div className="qs-codebar">
        <div className="qs-tabs" role="group" aria-label={tx('选择示例格式', 'Example format')}>
          {tabs.map(tab => <button type="button" key={tab} aria-pressed={tab === selected}
            onClick={() => select(tab)}>{tab}</button>)}
        </div>
        <span className="qs-file">{filename}</span>
        <button className="qs-copy" type="button" onClick={copy}>
          <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M5.5 3.5V2.6c0-.6.5-1.1 1.1-1.1h6.1c.6 0 1 .5 1 1.1v7c0 .6-.4 1.1-1 1.1H12" />
            <rect x="2.2" y="5" width="8" height="9" rx="1.2" />
          </svg><span aria-live="polite">{copyLabel}</span>
        </button>
      </div>
      <pre tabIndex={0} aria-label={filename}><code>{terminal && <span className="qs-prompt" aria-hidden="true">$ </span>}
        {code.split(/('(?:[^'\\]|\\.)*'|"[^"]*"|\b(?:return|import|export|function|const|from|type|null)\b)/g).map((part, i) =>
          <span key={i} className={/^['"]/.test(part) ? 'qs-string' : i % 2 ? 'qs-keyword' : undefined}>{part}</span>
        )}</code></pre>
    </div>
  );
}

function Callout({ tone, children }: { tone: 'note' | 'tip' | 'warning' | 'danger'; children: ReactNode }) {
  const tx = useTx();
  const titles = { note: tx('说明', 'Note'), tip: tx('提示', 'Tip'), warning: tx('版本兼容', 'Compatibility'), danger: tx('入口隔离', 'Entry boundary') };
  const shapes = {
    note: <><circle cx="10" cy="10" r="7" /><path d="M10 9v5m0-8v.5" /></>,
    tip: <><path d="M7.5 13a5 5 0 1 1 5 0l-.5 2H8zM8.5 17h3" /></>,
    warning: <><path d="m9.2 3.6-7 12.1c-.4.8.1 1.4 1 1.4h13.6c.9 0 1.4-.6 1-1.4l-7-12.1c-.4-.7-1.2-.7-1.6 0Z" /><path d="M10 7.5v4m0 2v.4" /></>,
    danger: <><path d="m7 2.7-4.3 4.4V13L7 17.3h6l4.3-4.3V7L13 2.7z" /><path d="M10 6v5m0 2v.4" /></>,
  };
  return <aside className={'qs-callout qs-' + tone}>
    <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{shapes[tone]}</svg>
    <div><strong>{titles[tone]}</strong><p>{children}</p></div>
  </aside>;
}

function StepHeading({ number, id }: { number: number; id: string }) {
  const tx = useTx();
  const section = quickstartSections.find(item => item.id === id)!;
  return <h2 className="qs-heading"><span className="qs-index" aria-hidden="true">{number}</span>{tx(section.label, section.en)}</h2>;
}

export function Quickstart() {
  const tx = useTx();
  const [manager, setManager] = useState<Manager>('npm');
  const [language, setLanguage] = useState<ExampleLanguage>(() => {
    try { return localStorage.getItem('mdkit-example-language') === 'JavaScript' ? 'JavaScript' : 'TypeScript'; }
    catch { return 'TypeScript'; }
  });
  const [server, setServer] = useState(false);
  function changeLanguage(name: string) {
    const value = name === 'JavaScript' ? 'JavaScript' : 'TypeScript';
    setLanguage(value);
    try { localStorage.setItem('mdkit-example-language', value); } catch { /* Storage may be disabled. */ }
  }
  const typed = language === 'TypeScript';
  const languages = ['TypeScript', 'JavaScript'];
  const options = [
    ['initialMarkdown', 'string', tx('首次挂载时载入的 Markdown。', 'Markdown loaded when the editor first mounts.')],
    ['editable', 'boolean', tx('控制内容能否编辑，默认开启。', 'Enable editing. Defaults to true.')],
    ['toc', 'boolean', tx('根据标题生成页内目录。', 'Build an outline from document headings.')],
    ['onEditorReady', 'callback', tx('接收编辑器实例，用于连接工具栏。', 'Receive the editor instance to connect the toolbar.')],
  ];
  return (
    <article className="quickstart">
      <header className="qs-hero">
        <div className="qs-hero-text">
          <div className="qs-package"><span aria-hidden="true" />tiptap-markdown-react <b>v{__LIB_VERSION__}</b></div>
          <h1>{tx('快速开始', 'Quickstart')}</h1>
          <p>{tx('在 React 中编辑、预览和渲染 Markdown。', 'Edit, preview, and render Markdown in React.')}</p>
          <a className="qs-try" href="#/docs/quickstart?playground">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 3 7 5-7 5z" fill="currentColor" /></svg>
            {tx('试用编辑器', 'Try the editor')}
          </a>
        </div>
        <PipelineArt />
      </header>
      <section id="install" className="qs-section">
        <StepHeading number={1} id="install" />
        <p>{tx('在已有的 React 项目中安装编辑器。', 'Install the editor in an existing React project.')}</p>
        <CodeFrame terminal code={installCommands[manager]} tabs={Object.keys(installCommands)}
          selected={manager} select={name => setManager(name as Manager)} filename="Terminal" />
      </section>
      <section id="playground" className="qs-section">
        <h2>{tx('在线试用', 'Playground')}</h2>
        <p>{tx('编辑下方文档，切换到预览、服务端渲染或 Markdown 产物，查看同一次修改的结果。', 'Edit the document, then switch to the preview, server render, or Markdown output to inspect your changes.')}</p>
        <HeroDemo />
        <Callout tone="note">{tx('需要 React 和 React DOM 18 或更高版本。软件包已包含 Tiptap 扩展。', 'Use React and React DOM 18 or newer. The package includes the Tiptap extensions.')}</Callout>
      </section>
      <section id="compose" className="qs-section">
        <StepHeading number={2} id="compose" />
        <p>{tx('引入样式，用初始 Markdown 挂载编辑器，再把编辑器实例传给工具栏。', 'Import the stylesheet, initialize the editor with Markdown, and pass its instance to the toolbar.')}</p>
        <CodeFrame code={editorCode(typed)} tabs={languages} selected={language} select={changeLanguage} filename={typed ? 'Composer.tsx' : 'Composer.jsx'} />
        <Callout tone="tip">{tx('保存时调用 ', 'When saving, call ')}<code>editor.getMarkdown()</code>{tx('，即可取回当前文档的 Markdown。', ' to read the current document as Markdown.')}</Callout>
      </section>
      <section id="render" className="qs-section">
        <StepHeading number={3} id="render" />
        <p>{tx('同一份 Markdown 可以在浏览器里预览，也可以在服务端生成 HTML。', 'Preview the same Markdown in the browser or render it to HTML on the server.')}</p>
        <div className="qs-render-mode" role="group" aria-label={tx('渲染位置', 'Render target')}>
          <button type="button" aria-pressed={!server} onClick={() => setServer(false)}>{tx('客户端预览', 'Client preview')}</button>
          <button type="button" aria-pressed={server} onClick={() => setServer(true)}>{tx('服务端渲染', 'Server rendering')}</button>
        </div>
        <CodeFrame code={readerCode(typed, server)} tabs={languages} selected={language} select={changeLanguage} filename={typed ? 'Reader.tsx' : 'Reader.jsx'} />
        <Callout tone="danger">{tx('请在服务端引入 ', 'Import ')}<code>/server</code>{tx('。在客户端给已渲染的 HTML 增加交互时，使用 ', ' on the server. For client interactions on the resulting HTML, use ')}<code>/reader</code>{tx('，避免重复注册表格扩展。', ' to avoid registering table extensions twice.')}</Callout>
      </section>
      <section id="options" className="qs-section">
        <h2>{tx('常用配置', 'Common options')}</h2>
        <div className="qs-table" tabIndex={0} role="region" aria-label={tx('编辑器参数', 'Editor parameters')}>
          <table><thead><tr>
            <th scope="col">{tx('属性', 'Prop')}</th><th scope="col">{tx('类型', 'Type')}</th><th scope="col">{tx('说明', 'Description')}</th>
          </tr></thead><tbody>
            {options.map(([name, type, description]) => <tr key={name}><th scope="row"><code>{name}</code></th><td><code>{type}</code></td><td>{description}</td></tr>)}
          </tbody></table>
        </div>
        <Callout tone="warning">{tx('项目已单独安装 Tiptap 时，请将各 ', 'If your app also installs Tiptap, pin its ')}<code>@tiptap/*</code>{tx(' 依赖锁定为本包使用的相同精确版本。', ' packages to the same exact version as this package.')}</Callout>
        <div className="qs-resources">
          <a href="#/components?editor">{tx('编辑器组件', 'Editor component')}</a>
          <a href="#/demos">{tx('更多交互演示', 'More demos')}</a>
          <a href="#/api">{tx('完整 API 参考', 'Full API reference')}</a>
        </div>
      </section>
    </article>
  );
}
