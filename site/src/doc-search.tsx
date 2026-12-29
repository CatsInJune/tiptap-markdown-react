import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { guides } from './guide-data';
import { archiveSections } from './archive-data';
import { quickstartSections } from './quickstart-sections';
import { COMPONENT_NAV, DEMO_NAV } from './site-data';
import { ZH_STRINGS } from './strings';
import { useLang, useTx } from './lang';
import { DocIcon } from './doc-icons';

export const docPages = [
  { page: 'home', href: '#/docs/quickstart', zh: '快速开始', en: 'Quickstart' },
  { page: 'components', href: '#/components', zh: '组件', en: 'Components' },
  { page: 'demos', href: '#/demos', zh: '交互演示', en: 'Demos' },
  { page: 'api', href: '#/api', zh: 'API 参考', en: 'API reference' },
  { page: 'changelog', href: '#/changelog', zh: '更新日志', en: 'Changelog' },
] as const;

type Bilingual = { zh: string; en: string };
interface SearchItem extends Bilingual { href: string; parent: Bilingual }

function createIndex(): SearchItem[] {
  const docs = { zh: '文档', en: 'Documentation' };
  const entries: SearchItem[] = docPages.map(page => ({ ...page, parent: docs }));
  entries.push(...quickstartSections.map(s => ({ href: '#/docs/quickstart?' + s.id, zh: s.label, en: s.en, parent: docPages[0] })));
  const archive = { href: '#/versions/1.20.0', zh: '历史文档 v1.20.0', en: 'Archived docs v1.20.0' };
  entries.push({ ...archive, parent: docs }, ...archiveSections.map(s => ({
    href: archive.href + '?' + s.id, zh: s.label, en: s.en, parent: archive,
  })));
  for (const guide of guides) {
    const href = '#/docs/' + guide.slug;
    entries.push({ href, ...guide.title, parent: guide.group });
    for (const s of guide.sections) entries.push({ href: href + '?' + s.id, ...s.title, parent: guide.title });
  }
  for (const [page, nav] of [[docPages[1], COMPONENT_NAV], [docPages[2], DEMO_NAV]] as const) {
    for (const group of nav) {
      for (const item of group.items) {
        entries.push({ href: item.href, zh: ZH_STRINGS[item.label] || item.label, en: item.label, parent: page });
      }
    }
  }
  for (const [id, zh, en] of [
    ['api-client', '客户端导出', 'Client exports'],
    ['api-wysiwyg-editor', 'MarkdownWysiwygEditor', 'MarkdownWysiwygEditor'],
    ['api-ref-methods', 'Ref 方法', 'Ref methods'],
    ['api-editor-toolbar', 'EditorToolbar', 'EditorToolbar'],
    ['api-equations', '公式', 'Equations'],
    ['api-interactive-tables', '交互表格 InteractiveTable / InteractiveTablePanel', 'InteractiveTable / InteractiveTablePanel'],
    ['api-table-views', '表格视图 tableViews / readTableViewConfig', 'Table views / readTableViewConfig'],
    ['api-markdown-preview', 'MarkdownPreview', 'MarkdownPreview'],
    ['api-citations', '引用', 'Citations'],
    ['api-citation-interactive', 'CitationInteractive', 'CitationInteractive'],
    ['api-report-content', 'ReportContent', 'ReportContent'],
    ['api-color-palette', 'ColorPalette', 'ColorPalette'],
    ['api-utilities', '工具函数', 'Utilities'],
    ['api-scroll-to-heading', 'scrollToTocHeading', 'scrollToTocHeading'],
    ['api-insert-markdown', 'insertMarkdown', 'insertMarkdown'],
    ['api-markdown-helpers', '目录与 Markdown 工具', 'TOC / Markdown helpers'],
    ['api-render-report-html', 'renderReportHtml(markdown, lockedTitlesOrOptions?)', 'renderReportHtml(markdown, lockedTitlesOrOptions?)'],
    ['api-playground', '试用 renderReportHtml', 'Try renderReportHtml'],
    ['api-server', '服务端导出', 'Server exports'],
    ['api-theme', 'CSS 变量', 'CSS variables'],
  ]) entries.push({ href: '#/api?' + id, zh, en, parent: docPages[3] });
  return entries;
}

export function openDocSearch() {
  window.dispatchEvent(new Event('mdkit:search'));
}

export function DocSearch() {
  const { lang } = useLang();
  const tx = useTx();
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const resultId = useId();
  const [entries] = useState(createIndex);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = terms.length ? entries.map(item => {
    const title = (item.zh + ' ' + item.en).toLowerCase();
    const value = (title + ' ' + item.href + ' ' + item.parent.zh + ' ' + item.parent.en).toLowerCase();
    const score = terms.reduce((n, term) => n + (title.includes(term) ? 1 : 0), 0);
    return { item, score, matches: terms.every(term => value.includes(term)) };
  }).filter(r => r.matches).sort((a, b) => b.score - a.score).map(r => r.item) : entries.slice(0, docPages.length);

  useEffect(() => {
    const open = () => {
      const dialog = ref.current;
      if (!dialog || dialog.open) return;
      setQuery('');
      setActive(0);
      dialog.showModal();
      input.current?.focus();
    };
    const shortcut = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (ref.current?.open) ref.current.close();
        else open();
      }
    };
    const close = () => ref.current?.close();
    window.addEventListener('mdkit:search', open);
    window.addEventListener('keydown', shortcut);
    window.addEventListener('hashchange', close);
    return () => {
      window.removeEventListener('mdkit:search', open);
      window.removeEventListener('keydown', shortcut);
      window.removeEventListener('hashchange', close);
    };
  }, []);

  function keys(event: KeyboardEvent<HTMLInputElement>) {
    if (!results.length || event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      document.getElementById(resultId + '-' + active)?.click();
      return;
    }
    const dir = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!dir) return;
    event.preventDefault();
    const next = (active + dir + results.length) % results.length;
    setActive(next);
    document.getElementById(resultId + '-' + next)?.scrollIntoView({ block: 'nearest' });
  }
  const label = tx('搜索文档', 'Search documentation');
  return (
    <dialog className="doc-search-dialog" ref={ref} aria-label={label}
      onClick={e => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <div className="doc-search-body">
        <div className="doc-search-field"><DocIcon name="search" size={22} />
          <input ref={input} type="text" role="combobox" aria-label={label} placeholder={tx('搜索指南、组件或 API…', 'Search guides, components or APIs…')}
            aria-controls={resultId} aria-autocomplete="list" autoComplete="off" aria-expanded="true"
            aria-activedescendant={results.length ? resultId + '-' + active : undefined}
            value={query} onChange={e => { setQuery(e.target.value); setActive(0); }} onKeyDown={keys} />
          <button type="button" className="doc-key" aria-label={tx('关闭搜索', 'Close search')} onClick={() => ref.current?.close()}>Esc</button>
        </div>
        <div className="doc-results" id={resultId} role="listbox" aria-label={tx('搜索结果', 'Search results')}>
          {results.map((item, i) => (
            <a href={item.href} key={item.href} id={resultId + '-' + i} role="option" aria-selected={active === i} tabIndex={-1}
              onMouseMove={() => setActive(i)} onClick={() => {
                ref.current?.close();
                if (item.href === window.location.hash) {
                  const id = item.href.split('?')[1];
                  if (id) document.getElementById(id)?.scrollIntoView();
                  else window.scrollTo(0, 0);
                }
              }}>
              <DocIcon name={item.href.startsWith('#/api') ? 'code' : 'file'} />
              <span><strong>{item[lang]}</strong><small>{item.parent[lang]}</small></span>
              <DocIcon name="arrow" size={15} />
            </a>
          ))}
        </div>
        {!results.length && <p className="doc-empty" role="status">{tx('没有匹配的文档。试试“编辑器”或 API 名称。', 'No matching documents. Try “editor” or an API name.')}</p>}
        <div className="doc-search-help"><kbd>↑↓</kbd> {tx('选择', 'Navigate')} <kbd>Enter</kbd> {tx('打开', 'Open')}</div>
      </div>
    </dialog>
  );
}
