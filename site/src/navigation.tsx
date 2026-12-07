import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { PageId } from './site-data';
import { LangToggle, useLang, useT, useTx } from './lang';
import { guides } from './guide-data';
import { BrandMark, DocIcon, type DocIconName } from './doc-icons';
import { docPages, DocSearch, openDocSearch } from './doc-search';
import './nav.css';

export { openDocSearch };
export interface HashRoute {
  page: PageId;
  anchor: string | null;
  section: string | null;
}

const archivePath = '/versions/1.20.0';
const versionStorage = 'mdkit-doc-version';

function readRoute(): HashRoute {
  const [rawPath, rawSection] = window.location.hash.slice(1).split('?');
  const path = rawPath.replace(/\/$/, '');
  const section = rawSection?.trim() || null;
  if (!path && !section) {
    try {
      if (localStorage.getItem(versionStorage) === '1.20.0') return { page: 'archive', anchor: null, section: null };
    } catch { /* use the current documentation when storage is unavailable */ }
  }
  if (path === archivePath) return { page: 'archive', anchor: section, section };
  if (!path || path === '/docs/quickstart') return { page: 'home', anchor: section, section };
  if (path === '/components' || path === '/demos' || path === '/api' || path === '/changelog') {
    return { page: path.slice(1) as PageId, anchor: section, section };
  }
  const match = /^\/docs\/([^/]+)$/.exec(path);
  if (match) return { page: 'guide', anchor: match[1], section };
  return { page: 'not-found', anchor: null, section: null };
}

export function useHashRoute(): HashRoute {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const update = () => setRoute(readRoute());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return route;
}

function ThemeToggle() {
  const tx = useTx();
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('mdkit-theme') === 'dark'; }
    catch { return false; }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try { localStorage.setItem('mdkit-theme', dark ? 'dark' : 'light'); } catch { /* storage is optional */ }
  }, [dark]);
  const label = dark ? tx('切换到浅色主题', 'Use light theme') : tx('切换到深色主题', 'Use dark theme');
  return <button className="doc-tool" type="button" aria-label={label} title={label} onClick={() => setDark(!dark)}><DocIcon name={dark ? 'sun' : 'moon'} /></button>;
}

function VersionLinks({ page }: { page: PageId }) {
  const tx = useTx();
  const value = page === 'archive' ? '1.20.0' : __LIB_VERSION__;
  useEffect(() => {
    try {
      if (page === 'archive') localStorage.setItem(versionStorage, '1.20.0');
      else if (page !== 'not-found') localStorage.removeItem(versionStorage);
    } catch { /* links still identify the selected version */ }
  }, [page]);
  const label = tx('选择文档版本', 'Documentation version');
  return <label className="doc-version" title={label}>
    <span aria-hidden="true">v{value}</span><DocIcon name="chevron" size={13} />
    <select aria-label={label} value={value} onChange={e => {
      window.location.hash = e.target.value === '1.20.0' ? archivePath : '/docs/quickstart';
    }}>
      <option value={__LIB_VERSION__}>v{__LIB_VERSION__} · {tx('当前版本', 'Current version')}</option>
      <option value="1.20.0">v1.20.0 · {tx('历史文档', 'Archived docs')}</option>
    </select>
  </label>;
}

export function TopNav({ active }: { active: PageId }) {
  const { lang } = useLang();
  const tx = useTx();
  const menu = tx('打开文档目录', 'Open documentation menu');
  const search = tx('搜索文档', 'Search docs');
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
  return <>
    <a className="doc-skip" href="#doc-content" onClick={e => {
      e.preventDefault();
      const main = document.getElementById('doc-content');
      main?.focus();
      main?.scrollIntoView();
    }}>{tx('跳至正文', 'Skip to content')}</a>
    <header className="doc-header">
      <div className="doc-bar">
        <button className="doc-tool doc-menu-trigger" type="button" aria-label={menu} aria-haspopup="dialog" aria-controls="doc-mobile-menu" onClick={() => window.dispatchEvent(new Event('mdkit:menu'))}><DocIcon name="menu" /></button>
        <div className="doc-brand-group">
          <a className="doc-brand" href="#/" aria-label={tx('MDKit 文档首页', 'MDKit documentation home')}>
            <BrandMark /><strong>MDKit</strong><span>{tx('文档', 'Docs')}</span>
          </a>
          <VersionLinks page={active} />
        </div>
        <nav className="doc-primary" aria-label={tx('主导航', 'Primary navigation')}>
          {docPages.map(item => {
            const current = active === item.page || ((active === 'guide' || active === 'archive') && item.page === 'home');
            return <a key={item.href} href={item.href} aria-current={current ? 'page' : undefined}>
              {item.page === 'home' ? tx('指南', 'Guides') : item[lang]}
            </a>;
          })}
        </nav>
        <div className="doc-tools">
          <button type="button" className="doc-search-trigger" aria-label={search} aria-haspopup="dialog" onClick={openDocSearch}>
            <DocIcon name="search" size={16} /><span>{search}</span><kbd>{shortcut}</kbd>
          </button>
          <LangToggle />
          <ThemeToggle />
          <a className="doc-tool doc-github" href="https://github.com/CatsInJune/tiptap-markdown-react" aria-label="GitHub" title="GitHub" target="_blank" rel="noreferrer"><DocIcon name="github" size={19} /></a>
        </div>
      </div>
    </header>
    <DocSearch />
  </>;
}

const groupIcons: Record<string, DocIconName> = {
  'Getting started': 'book', Authoring: 'layers', 'Reading & publishing': 'file',
  Review: 'review', Customization: 'sliders',
};

function LinkGroup({ label, icon, links, current, close }: {
  label: string;
  icon: DocIconName;
  links: { label: string; href: string }[];
  current: string;
  close?: () => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const id = useId();
  const isGroupCurrent = links.some(item => item.href === current);
  useEffect(() => { if (isGroupCurrent) setExpanded(true); }, [current, isGroupCurrent]);
  return <section className="doc-link-group">
    <button className="doc-group-toggle" type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>
      <DocIcon name={icon} size={16} /><span>{label}</span><DocIcon name="chevron" size={14} />
    </button>
    <ul id={id} hidden={!expanded}>
      {links.map(item => <li key={item.href}>
        <a href={item.href} aria-current={current === item.href ? 'page' : undefined} onClick={() => {
          close?.();
          if (item.href === window.location.hash) window.scrollTo(0, 0);
        }}>{item.label}</a>
      </li>)}
    </ul>
  </section>;
}

function Contents({ close }: { close?: () => void }) {
  const { lang } = useLang();
  const tx = useTx();
  const route = useHashRoute();
  const list = useRef<HTMLElement>(null);
  const current = route.page === 'archive' ? '#' + archivePath
    : route.page === 'guide' ? '#/docs/' + route.anchor : docPages.find(p => p.page === route.page)?.href || '';
  useEffect(() => {
    const rail = list.current?.closest('.doc-left-rail, .doc-drawer');
    const active = list.current?.querySelector('[aria-current="page"]');
    if (!rail || !active) return;
    const bounds = rail.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    if (item.top < bounds.top || item.bottom > bounds.bottom) rail.scrollTop += item.top - bounds.top - 20;
  }, [current]);
  const groups = new Map<string, { label: string; links: { href: string; label: string }[] }>();
  for (const guide of guides) {
    let group = groups.get(guide.group.en);
    if (!group) {
      group = { label: guide.group[lang], links: [] };
      groups.set(guide.group.en, group);
    }
    group.links.push({ href: '#/docs/' + guide.slug, label: guide.title[lang] });
  }
  const firstGroup = groups.values().next().value;
  firstGroup?.links.unshift({ href: docPages[0].href, label: docPages[0][lang] });
  if (route.page === 'archive') firstGroup?.links.unshift({ href: '#' + archivePath, label: tx('历史文档 v1.20.0', 'Archived docs v1.20.0') });
  return <nav ref={list} className="doc-contents" aria-label={tx('文档目录', 'Documentation index')}>
    <p className="doc-rail-heading">{tx('开发文档', 'Documentation')}</p>
    {[...groups.entries()].map(([key, group]) =>
      <LinkGroup key={key} label={group.label} icon={groupIcons[key] || 'book'} links={group.links} current={current} close={close} />)}
    <LinkGroup label={tx('参考资料', 'Reference')} icon="terminal" current={current} close={close}
      links={docPages.slice(1).map(item => ({ href: item.href, label: item[lang] }))} />
  </nav>;
}

function Breadcrumbs() {
  const { lang } = useLang();
  const tx = useTx();
  const route = useHashRoute();
  const guide = route.page === 'guide' ? guides.find(g => g.slug === route.anchor) : undefined;
  const section = docPages.find(p => p.page === route.page);
  const title = guide?.title[lang] || section?.[lang] || (route.page === 'archive'
    ? tx('历史文档 v1.20.0', 'Archived docs v1.20.0') : tx('找不到文档', 'Page not found'));
  return <nav className="doc-breadcrumbs" aria-label={tx('当前位置', 'Breadcrumb')}>
    <a href="#/docs/quickstart"><DocIcon name="book" size={14} />{tx('指南', 'Guides')}</a>
    {guide && <><span aria-hidden="true">/</span><span>{guide.group[lang]}</span></>}
    <span aria-hidden="true">/</span><span aria-current="page">{title}</span>
  </nav>;
}

export function DocsShell({ children, toc }: { toc?: ReactNode; children: ReactNode }) {
  const tx = useTx();
  const drawer = useRef<HTMLDialogElement>(null);
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 899px)').matches);
  useEffect(() => {
    const media = matchMedia('(max-width: 899px)');
    const update = () => {
      if (!media.matches) drawer.current?.close();
      setNarrow(media.matches);
    };
    const open = () => { if (media.matches && !drawer.current?.open) drawer.current?.showModal(); };
    const close = () => drawer.current?.close();
    media.addEventListener('change', update);
    window.addEventListener('mdkit:menu', open);
    window.addEventListener('mdkit:search', close);
    window.addEventListener('hashchange', close);
    return () => {
      media.removeEventListener('change', update);
      window.removeEventListener('mdkit:menu', open);
      window.removeEventListener('mdkit:search', close);
      window.removeEventListener('hashchange', close);
    };
  }, []);
  const close = () => drawer.current?.close();
  return <div className="doc-layout">
    {narrow ?
      <dialog ref={drawer} id="doc-mobile-menu" className="doc-drawer" aria-label={tx('文档目录', 'Documentation index')} onClick={e => { if (e.target === e.currentTarget) close(); }}>
        <div className="doc-drawer-inner">
          <div className="doc-drawer-head"><a className="doc-brand" href="#/" onClick={close}><BrandMark /><strong>MDKit</strong><span>{tx('文档', 'Docs')}</span></a>
            <button type="button" className="doc-tool" onClick={close} aria-label={tx('关闭目录', 'Close menu')}><DocIcon name="close" /></button></div>
          <Contents close={close} />
        </div>
      </dialog>
      : <aside className="doc-left-rail"><Contents /></aside>}
    <main tabIndex={-1} id="doc-content" className="doc-reading docsMain"><Breadcrumbs />{children}</main>
    {toc && <aside className="doc-right-rail">{toc}</aside>}
  </div>;
}

export function PageToc({ page, items }: { page: PageId; items: { id: string; label: string }[] }) {
  const t = useT();
  const route = useHashRoute();
  const [current, setCurrent] = useState('');
  const ids = items.map(item => item.id).join('|');
  useEffect(() => {
    const targets = ids.split('|').map(id => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    const track = () => {
      let currentId = targets[0]?.id || '';
      let nearest = -Infinity;
      for (const el of targets) {
        if (!el.getClientRects().length) continue;
        const top = el.getBoundingClientRect().top;
        if (top <= 125 && top >= nearest) {
          nearest = top;
          currentId = el.id;
        }
      }
      setCurrent(currentId);
    };
    track();
    window.addEventListener('scroll', track, { passive: true });
    window.addEventListener('resize', track);
    return () => { window.removeEventListener('scroll', track); window.removeEventListener('resize', track); };
  }, [ids, page, route.anchor]);
  const href = page === 'guide' ? '#/docs/' + route.anchor : page === 'archive' ? '#' + archivePath : '#/' + (page === 'home' ? '' : page);
  return <nav className="doc-toc" aria-label={t('On this page')}>
    <p><DocIcon name="list" size={16} />{t('On this page')}</p>
    <ul>{items.map(item => <li key={item.id}>
      <a href={href + '?' + item.id} aria-current={item.id === current ? 'location' : undefined}
        onClick={() => { if (window.location.hash === href + '?' + item.id) document.getElementById(item.id)?.scrollIntoView(); }}>
        {t(item.label)}
      </a>
    </li>)}</ul>
  </nav>;
}
