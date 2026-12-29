// @vitest-environment happy-dom
import { act, createContext, useContext, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Editor } from '@tiptap/core';
import { getSelectionRanges, NodeRangeSelection } from '@tiptap/extension-node-range';
import { undoDepth } from '@tiptap/pm/history';
import { Plugin } from '@tiptap/pm/state';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { MarkdownWysiwygEditor } from '../components/MarkdownWysiwygEditor';
import { MarkdownPreview } from '../components/MarkdownPreview';
import { ReportContentWithCharts } from '../reader';
import { normalizeMarkdown } from '../normalizeMarkdown';
import { renderReportHtml } from '../renderReportHtml';
import type { TableViewProps, TableViews } from './types';

const MARKER = '<!-- {"tableView":"demo","group":"same","part":"detail"} -->';
const TABLE = '| A | B |\n| --- | --- |\n| a\\|b | **90.00 / +5%** |';
const MD = [MARKER, TABLE, '正文'].join('\n\n');
const PANEL = '<!-- {"tableView":"filters","version":1,"group":"same","standalone":true} -->';
const Context = createContext('missing');

function Example({ config, columns, rows }: TableViewProps) {
  const [n, setN] = useState(0);
  return (
    <button data-demo onClick={() => setN(n + 1)}>
      {[useContext(Context), config.version, config.group, columns[0], ...rows[0], n].join(':')}
    </button>
  );
}

const VIEWS = { demo: Example };

function Filters({ config, columns, rows }: TableViewProps) {
  const label = [config.group, columns.length, rows.length].join(':');
  return <input type="number" aria-label={label} defaultValue={2} />;
}

const ALL_VIEWS = { ...VIEWS, filters: Filters };

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

describe('tableView rendering', () => {
  let host: HTMLDivElement;
  let root: Root;
  beforeEach(() => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  async function click() {
    const button = host.querySelector<HTMLButtonElement>('[data-demo]');
    expect(button?.textContent).toBe('host:1:same:A:a|b:90.00 / +5%:0');
    await act(async () => button?.click());
    expect(button?.textContent).toBe('host:1:same:A:a|b:90.00 / +5%:1');
  }

  it('keeps just one visible representation when a custom view renders immediately', async () => {
    await act(async () => root.render(
      <MarkdownPreview markdown={MD} tableViews={VIEWS} />,
    ));
    expect(host.querySelector('[data-demo]')).toBeTruthy();
    const table = host.querySelector('table');
    expect(table && !table.closest('[hidden]')).toBeFalsy();
  });

  async function openEditor(source: string) {
    let editor!: Editor;
    await act(async () => root.render(
      <MarkdownWysiwygEditor
        initialMarkdown={source}
        documentTitle={false}
        tableViews={ALL_VIEWS}
        onEditorReady={instance => { if (instance) editor = instance; }}
      />,
    ));
    return editor;
  }

  it('selects only the panel when dragging its outer DOM block next to a result table', async () => {
    const editor = await openEditor(['Start', PANEL, MD].join('\n\n'));
    const { doc } = editor.state;
    const panel = doc.child(1);
    const result = doc.child(2);
    const block = editor.view.dom.querySelector('.node-tableViewPanel')!;
    expect(block?.parentElement).toBe(editor.view.dom);
    const pos = editor.view.posAtDOM(block, 0);
    expect(pos).toBe(doc.child(0).nodeSize);
    expect(panel.isLeaf).toBe(true);
    expect(panel.nodeSize).toBe(1);
    expect(result.type.name).toBe('tableView');
    expect(result.child(0).type.name).toBe('table');
    // 与拖动柄一致，从外层 DOM 起点加 atom 的 nodeSize 计算选区。
    const ranges = getSelectionRanges(doc.resolve(pos), doc.resolve(pos + panel.nodeSize), 0, {
      extendOnBoundaryOverlap: false,
    });
    expect(ranges).toHaveLength(1);
    const selection = NodeRangeSelection.create(doc, ranges[0].$from.pos, ranges[0].$to.pos);
    expect(selection.content().content.childCount).toBe(1);
    expect(selection.content().content.firstChild).toBe(panel);
    expect(doc.nodeAt(selection.to)).toBe(result);
    await act(async () => {
      editor.view.dispatch(editor.state.tr.setSelection(selection).deleteSelection());
    });
    expect(editor.getMarkdown()).toBe('Start\n\n' + MD);
  });

  it('copies and pastes a standalone panel without moving the following view', async () => {
    const source = ['Start', PANEL, MD].join('\n\n');
    const editor = await openEditor(source);
    const pos = editor.state.doc.child(0).nodeSize;
    await act(async () => { editor.commands.setNodeSelection(pos); });
    const { dom } = editor.view.serializeForClipboard(editor.state.selection.content());
    expect(dom.querySelector('table')).toBeNull();
    await act(async () => { editor.commands.deleteSelection(); });
    expect(editor.getMarkdown()).toBe('Start\n\n' + MD);
    expect(host.querySelector('[data-demo]')).toBeTruthy();
    await act(async () => {
      editor.commands.setTextSelection(pos - 1);
      editor.view.pasteHTML(dom.innerHTML);
    });
    expect(editor.getMarkdown()).toBe(source);
    expect(editor.state.doc.nodeAt(pos)?.type.name).toBe('tableViewPanel');
    expect(editor.state.doc.nodeAt(pos + 1)?.type.name).toBe('tableView');
    expect(host.querySelectorAll('input[aria-label="same:0:0"]')).toHaveLength(1);
  });

  it('mounts a standalone view before an editable table, forwarding hover but isolating input', async () => {
    const editor = await openEditor(PANEL + '\n' + TABLE + '\n\n正文');
    const { doc } = editor.state;
    const panel = doc.child(0);
    expect(panel.type.name).toBe('tableViewPanel');
    expect(panel.type.spec.draggable).toBeFalsy();
    expect(panel.childCount).toBe(0);
    expect(doc.child(1).type.name).toBe('table');
    const input = host.querySelector<HTMLInputElement>('input[aria-label="same:0:0"]')!;
    expect(input).toBeTruthy();
    expect(input.closest('[hidden]')).toBeNull();
    // 浏览器会把 range 的按住移动交给最近的原生拖动祖先，导致滑块只能移动一步。
    expect(input.closest('[draggable="true"]')).toBeNull();
    const hover = vi.fn(() => false);
    const key = vi.fn(() => false);
    const change = vi.fn(() => false);
    editor.registerPlugin(new Plugin({
      props: { handleDOMEvents: { mousemove: hover, keydown: key, input: change } },
    }));
    await act(async () => {
      input.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
      input.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, buttons: 1 }));
      input.focus();
      input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowUp' }));
      input.value = '3';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(hover).toHaveBeenCalledTimes(1);
    expect(key).not.toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
    expect(editor.state.doc).toBe(doc);
    const source = editor.getMarkdown();
    expect(source).toBe(normalizeMarkdown(PANEL + '\n' + TABLE + '\n\n正文'));
    await act(async () => {
      const move = editor.state.tr.delete(0, panel.nodeSize);
      editor.view.dispatch(move.insert(move.doc.child(0).nodeSize, panel));
    });
    expect(editor.getMarkdown()).toBe(normalizeMarkdown([TABLE, PANEL, '正文'].join('\n\n')));
    await act(async () => { editor.commands.undo(); });
    expect(editor.getMarkdown()).toBe(source);
  });

  it.each(['preview', 'reader'])(
    'displays standalone views in %s only while a registered view supplies content', async surface => {
      const source = [PANEL, MD].join('\n\n');
      const html = renderReportHtml(source).html;
      const show = (tableViews?: TableViews) => act(async () => root.render(
        surface === 'preview'
          ? <MarkdownPreview markdown={source} tableViews={tableViews} />
          : <ReportContentWithCharts html={html} tableViews={tableViews} />,
      ));
      const block = () => host.querySelector<HTMLElement>(surface === 'preview'
        ? '.node-tableViewPanel > [data-node-view-wrapper]'
        : '[data-type="tableView"]');
      await show();
      expect(block()?.hidden).toBe(true);
      await show(ALL_VIEWS);
      expect(block()?.hidden).toBe(false);
      expect(block()?.querySelector('input[aria-label="same:0:0"]')).toBeTruthy();
      expect(host.querySelector('[data-demo]')).toBeTruthy();
      await show({ filters: ({ fallback }) => fallback });
      expect(block()?.hidden).toBe(true);
      expect(host.querySelector('table strong')?.closest('[hidden]')).toBeNull();
      await show(ALL_VIEWS);
      await show();
      expect(block()?.hidden).toBe(true);
      expect(host.querySelector('input[aria-label="same:0:0"]')).toBeNull();
    },
  );

  it('hides invalid, failed and missing-table views even when the host has a matching registration', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const invalid = PANEL.replace('true', '"true"');
      const missing = PANEL.replace(',"standalone":true', '');
      const source = [invalid, missing, PANEL, 'Notes'].join('\n\n');
      const render = vi.fn();
      function Broken({ config }: TableViewProps): never {
        render(config.standalone);
        throw new Error('Failed to show panel');
      }
      await act(async () => root.render(
        <ReportContentWithCharts html={renderReportHtml(source).html} tableViews={{ filters: Broken }} />,
      ));
      const slots = host.querySelectorAll<HTMLElement>('[data-type="tableView"]');
      expect(Array.from(slots, el => el.hidden)).toEqual([true, true, true]);
      expect(render).toHaveBeenCalledWith(true);
      expect(render).not.toHaveBeenCalledWith(undefined);
      expect(log).toHaveBeenCalled();
      expect(host.textContent).toContain('Notes');
    } finally {
      log.mockRestore();
    }
  });

  it('isolates interactions from the actual editor and keeps the source through edits and undo', async () => {
    let editor!: Editor;
    await act(async () => root.render(
      <Context.Provider value="host">
        <MarkdownWysiwygEditor
          initialMarkdown={MD}
          documentTitle={false}
          tableViews={VIEWS}
          onEditorReady={(e) => { if (e) editor = e; }}
        />
      </Context.Provider>,
    ));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
    const changes = vi.fn();
    editor.on('update', changes);
    const doc = editor.state.doc;
    const undo = undoDepth(editor.state);
    expect(doc.firstChild?.type.name).toBe('tableView');
    expect(doc.firstChild?.isAtom).toBe(true);
    expect(editor.getMarkdown()).toBe(MD);
    await click();
    expect(editor.state.doc).toBe(doc);
    expect(editor.getMarkdown()).toBe(MD);
    expect(changes).not.toHaveBeenCalled();
    expect(undoDepth(editor.state)).toBe(undo);
    await act(async () => {
      editor.commands.insertContentAt(editor.state.doc.content.size - 1, 'OK');
    });
    expect(editor.getMarkdown()).toBe(MD + 'OK');
    await act(async () => { editor.commands.undo(); });
    expect(editor.getMarkdown()).toBe(MD);
  });

  it('keeps the atom through rich copy, deletion and paste', async () => {
    let editor!: Editor;
    await act(async () => root.render(
      <MarkdownWysiwygEditor
        initialMarkdown={MD}
        documentTitle={false}
        tableViews={VIEWS}
        onEditorReady={(e) => { if (e) editor = e; }}
      />,
    ));
    await act(async () => { editor.commands.setNodeSelection(0); });
    const { dom } = editor.view.serializeForClipboard(editor.state.selection.content());
    await act(async () => { editor.commands.deleteSelection(); });
    expect(editor.getMarkdown()).toBe('正文');
    await act(async () => { editor.view.pasteHTML(dom.innerHTML); });
    expect(editor.getMarkdown()).toContain(MARKER + '\n\n' + TABLE);
    expect(host.querySelectorAll('[data-demo]')).toHaveLength(1);
  });

  it('uses the same view in preview and restores the rich table on registry removal', async () => {
    const show = (tableViews?: TableViews) => act(async () => root.render(
      <Context.Provider value="host">
        <MarkdownPreview markdown={MD} tableViews={tableViews} />
      </Context.Provider>,
    ));
    await show(VIEWS);
    await click();
    await show();
    expect(host.querySelector('table strong')?.textContent).toBe('90.00 / +5%');
    expect(host.textContent).not.toContain('tableView');
  });

  it('preserves mounted controls and table state when the host rerenders the same HTML', async () => {
    const html = renderReportHtml([PANEL, MD].join('\n\n')).html;
    const show = (value: string) => act(async () => root.render(
      <Context.Provider value={value}>
        <ReportContentWithCharts html={html} tableViews={ALL_VIEWS} aria-label={value} />
      </Context.Provider>,
    ));
    await show('host');
    await click();
    const input = host.querySelector<HTMLInputElement>('input[aria-label="same:0:0"]')!;
    input.focus();
    await show('updated');
    expect(host.querySelector('input[aria-label="same:0:0"]')).toBe(input);
    expect(document.activeElement).toBe(input);
    expect(host.querySelector('[aria-label="updated"]')).toBeTruthy();
    expect(host.querySelector('[data-demo]')?.textContent).toBe('updated:1:same:A:a|b:90.00 / +5%:1');
    expect(host.querySelector('table')?.closest('[hidden]')).toBeTruthy();
  });

  it('hydrates reader with context and restores SSR when removed, missing, or changed', async () => {
    const show = (tableViews?: TableViews, md = MD) => act(async () => root.render(
      <Context.Provider value="host">
        <ReportContentWithCharts html={renderReportHtml(md).html} tableViews={tableViews} />
      </Context.Provider>,
    ));
    const original = () => host.querySelector<HTMLElement>('[data-table-view-fallback]');
    await show(VIEWS);
    await click();
    expect(original()?.hidden).toBe(true);
    await show();
    expect(original()?.hidden).toBe(false);
    expect(host.querySelector('[data-demo]')).toBeNull();
    await show(VIEWS, MD.replace('demo', 'constructor'));
    expect(original()?.hidden).toBe(false);
    await show({ demo: ({ fallback }) => fallback });
    expect(original()?.hidden).toBe(false);
    await show(VIEWS, '下一篇');
    expect(host.querySelector('[data-demo]')).toBeNull();
    expect(host.textContent).toContain('下一篇');
  });

  it('keeps the original table when the host renderer throws', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const views = { demo: () => { throw new Error('render failed'); } };
      await act(async () => root.render(
        <ReportContentWithCharts html={renderReportHtml(MD).html} tableViews={views} />,
      ));
      expect(log).toHaveBeenCalled();
      expect(host.querySelector('table strong')?.textContent).toBe('90.00 / +5%');
      expect(host.querySelector<HTMLElement>('[data-table-view-fallback]')?.hidden).toBe(false);
    } finally {
      log.mockRestore();
    }
  });
});
