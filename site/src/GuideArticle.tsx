import { useEffect, useState, type ReactNode } from 'react';
import { guides } from './guide-data';
import { useLang, useTx } from './lang';
import './guide-article.css';

/** Guide copy is local Markdown. Render its supported inline elements as React nodes. */
function inline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(/`([^`\n]+)`|\[([^\]\n]+)\]\((#\/[^\s)]+|https:\/\/[^\s)]+)\)/g)) {
    const offset = match.index!;
    parts.push(text.slice(cursor, offset));
    parts.push(match[1] !== undefined ? <code key={offset}>{match[1]}</code>
      : <a key={offset} href={match[3]}>{match[2]}</a>);
    cursor = offset + match[0].length;
  }
  parts.push(text.slice(cursor));
  return parts;
}

function GuideCode({ language, code }: { language: string; code: string }) {
  const tx = useTx();
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  useEffect(() => {
    if (copyState === 'idle') return;
    const timer = window.setTimeout(() => setCopyState('idle'), 1800);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyState('copied');
    } catch {
      setCopyState('error');
    }
  }

  return <div className="guide-code">
    <div className="guide-code-head">
      <span>{language}</span>
      <button onClick={copy} type="button" aria-live="polite">
        {copyState === 'copied' ? tx('已复制', 'Copied') : copyState === 'error' ? tx('请手动复制', 'Select to copy') : tx('复制', 'Copy')}
      </button>
    </div>
    <pre><code>{code}</code></pre>
  </div>;
}

function Prose({ text }: { text: string }) {
  const tx = useTx();
  // Fence bodies can contain blank lines and Markdown examples. Separate them before splitting paragraphs.
  const blocks: ReactNode[] = [];
  function addParagraphs(source: string) {
    for (const paragraph of source.trim().split(/\n\s*\n/).filter(Boolean)) {
      const lines = paragraph.split('\n');
      if (lines[0] === ':::tip' && lines[lines.length - 1] === ':::') {
        blocks.push(<aside className="guide-tip" key={blocks.length}><strong>{tx('提示', 'Tip')}</strong>{inline(lines.slice(1, -1).join(' '))}</aside>);
      } else if (lines.length >= 3 && /^\|(?:\s*:?-{3,}:?\s*\|)+$/.test(lines[1])) {
        const cells = lines.map((line) => line.trim().slice(1, -1).split('|').map((cell) => cell.trim()));
        blocks.push(<div className="guide-table" key={blocks.length}><table>
          <thead><tr>{cells[0].map((cell, index) => <th key={index} scope="col">{inline(cell)}</th>)}</tr></thead>
          <tbody>{cells.slice(2).map((row, index) => <tr key={index}>{row.map((cell, column) => <td key={column}>{inline(cell)}</td>)}</tr>)}</tbody>
        </table></div>);
      } else if (lines.every((line) => /^\d+\. /.test(line))) {
        blocks.push(<ol key={blocks.length}>{lines.map((line, index) => <li key={index}>{inline(line.replace(/^\d+\. /, ''))}</li>)}</ol>);
      } else {
        blocks.push(<p key={blocks.length}>{inline(paragraph)}</p>);
      }
    }
  }
  let cursor = 0;
  for (const fence of text.matchAll(/^```([\w-]+)\n([\s\S]*?)\n```$/gm)) {
    addParagraphs(text.slice(cursor, fence.index));
    blocks.push(<GuideCode key={blocks.length} language={fence[1]} code={fence[2]} />);
    cursor = fence.index! + fence[0].length;
  }
  addParagraphs(text.slice(cursor));
  return <>{blocks}</>;
}

export function GuideArticle({ slug }: { slug: string }) {
  const { lang } = useLang();
  const guide = guides.find((entry) => entry.slug === slug);
  if (!guide) return null;
  return <article key={slug} className="guide-article">
    <header className="guide-header">
      <h1>{guide.title[lang]}</h1>
      <p>{guide.intro[lang]}</p>
    </header>
    {guide.sections.map((section) => <section key={section.id}>
      <h2 id={section.id}>{section.title[lang]}</h2>
      <Prose text={section.body[lang]} />
    </section>)}
  </article>;
}

type ReleaseKind = 'features' | 'breaking' | 'fixes';
type Filter = 'all' | ReleaseKind;
type Copy = { zh: string; en: string };

const filterLabels: Record<Filter, Copy> = {
  all: { zh: '全部', en: 'All' },
  features: { zh: '新功能', en: 'Features' },
  breaking: { zh: '兼容性变更', en: 'Breaking' },
  fixes: { zh: '修复', en: 'Fixes' },
};

interface Release {
  version: string;
  commit: string;
  kinds: ReleaseKind[];
  title: Copy;
  body: Copy;
  migration?: Copy;
}

const releases: Release[] = [
  {
    version: '1.21.0', commit: 'ad3bd7abc78deaa2a596b2fa57e038fc29e05e47', kinds: ['fixes'],
    title: { zh: '改进 Markdown 往返与引用链接处理', en: 'More reliable Markdown round-trips and citation links' },
    body: { zh: '图表单元格里的竖线和换行可以保留，含特殊字符的图片地址可通过 HTML 表示。脚注与引用链接在生成时会检查 URL 协议。', en: 'Chart cells preserve pipes and line breaks. Image URLs containing special characters can round-trip through HTML. Footnotes and citations validate URL protocols when generating links.' },
  },
  {
    version: '1.20.0', commit: '075eb99c2334ad11d70bf5886698f45fa624fd7c', kinds: ['features', 'breaking'],
    title: { zh: '统一语言入口，编辑器接管就地操作', en: 'A shared locale provider and editor-owned controls' },
    body: { zh: '编辑器本身支持表格手柄、图片工具和点击修改公式。语言提供器同时控制编辑及阅读组件的文案。', en: 'The editor hosts table handles, image tools, and click-to-edit equations. A locale provider coordinates labels across editor and reader components.' },
    migration: { zh: '将组件上的 locale 属性移至 TiptapConfigProvider。手工搭建的编辑器仍可单独挂载表格、图片和公式工具。', en: 'Move component-level locale props to TiptapConfigProvider. Custom editor pipelines can still mount the table, image, and math controls individually.' },
  },
  {
    version: '1.12.8', commit: '749b97b4ce824eb2acd82ae7634ab11da167d526', kinds: ['fixes'],
    title: { zh: '历史面板立即高亮选中的版本', en: 'History selection updates immediately' },
    body: { zh: '点击历史版本后，列表会立即标出所选行。长文档的预览仍可在后台准备。', en: 'Selecting a saved version immediately highlights its row while the long-document preview is prepared.' },
  },
  {
    version: '1.12.4', commit: '1aefb994edad490dbbe050e8309f15f8b3a61100', kinds: ['fixes'],
    title: { zh: '分块加载长文档历史预览', en: 'Chunked history previews for long documents' },
    body: { zh: '历史面板先渲染首屏，再补上后续内容。切换已打开过的版本时可以复用解析结果。', en: 'History renders the first preview chunk before the remaining document. The panel reuses parsed version data when a reader revisits a snapshot.' },
  },
  {
    version: '1.12.0', commit: 'e038dffc1cd3b2fa836ef5f854675cb337861a67', kinds: ['features', 'fixes'],
    title: { zh: '按宿主需求编排工具栏', en: 'Configurable toolbar groups' },
    body: { zh: '用 groups 指定控件顺序，或用 hidden 从默认布局移除按钮。导入进度更新也会保留已有的占位动画。', en: 'Use groups to order controls or hidden to remove buttons from the default layout. Import progress updates now preserve the existing placeholder animation.' },
  },
];

export function Changelog() {
  const { lang } = useLang();
  const tx = useTx();
  const [filter, setFilter] = useState<Filter>('all');
  const visible = releases.filter((release) => filter === 'all' || release.kinds.includes(filter));
  return <article className="release-article">
    <header className="guide-header">
      <h1>{tx('更新日志', 'Changelog')}</h1>
      <p>{tx('浏览组件库的功能、修复与升级说明。', 'Browse features, fixes, and upgrade notes for the component library.')}</p>
    </header>
    <div className="release-filters" role="group" aria-label={tx('按变更类型筛选', 'Filter by change type')}>
      {(Object.keys(filterLabels) as Filter[]).map((key) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{filterLabels[key][lang]}</button>)}
    </div>
    <div className="release-timeline">
      {visible.map((release) => <section id={'v' + release.version} key={release.version} className="release-entry">
        <span className="release-version">v{release.version}</span>
        <div className="release-card">
          <div className="release-kinds">
            {release.version === __LIB_VERSION__ && <span className="release-latest">{tx('当前版本', 'Latest')}</span>}
            {release.kinds.map((kind) => <span key={kind}>{filterLabels[kind][lang]}</span>)}
          </div>
          <h2>{release.title[lang]}</h2>
          <p>{release.body[lang]}</p>
          {release.migration && <aside><strong>{tx('升级提示', 'Migration note')}</strong>{release.migration[lang]}</aside>}
          <a href={'https://github.com/CatsInJune/tiptap-markdown-react/commit/' + release.commit}>{tx('查看发布提交 ↗', 'Release commit ↗')}</a>
        </div>
      </section>)}
    </div>
  </article>;
}
