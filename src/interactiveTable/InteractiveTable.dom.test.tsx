// @vitest-environment happy-dom
import type { Editor } from '@tiptap/core';
import { undoDepth } from '@tiptap/pm/history';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { InteractiveTablePanel as EditorPanel, MarkdownWysiwygEditor } from '../index';
import {
  InteractiveTable,
  InteractiveTablePanel,
  type InteractiveTableProps,
  type TableViewProps,
} from '../reader';

const ROUTE = { columns: ['Route', 'Distance'], rows: [['Trail', '6 km']] };

function Walk({ columns, rows }: Pick<TableViewProps, 'columns' | 'rows'>) {
  const [speed, setSpeed] = useState(4);
  const [hours, setHours] = useState(1.5);
  const distance = Number((speed * hours).toFixed(2)) + ' km';
  return (
    <InteractiveTable
      label="Routes"
      columns={columns}
      rows={[{ label: rows[0][0], cells: [distance] }]}
      summary={{ label: 'Distance', value: distance }}
      controls={{
        title: 'Walk settings',
        description: 'Adjust pace and duration',
        reference: 'On level ground',
        resetLabel: 'Restore',
        onReset: () => { setSpeed(4); setHours(1.5); },
        fields: [
          { id: 'speed', label: 'Speed', inputLabel: 'Speed in km/h',
            value: speed, min: 1, max: 8, step: 1, unit: ' km/h', onChange: setSpeed },
          { id: 'hours', label: 'Hours', value: hours, min: 0.1, max: 2.1,
            step: 0.2, onChange: setHours },
        ],
      }}
    />
  );
}

function edit(input: HTMLInputElement, value: string) {
  act(() => {
    input.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

describe('InteractiveTable', () => {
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

  function fields(type: 'number' | 'range') {
    return Array.from(host.querySelectorAll<HTMLInputElement>(`input[type="${type}"]`));
  }

  it('renders arbitrary text and paired cells with row, column and footer semantics without controls', () => {
    const rows = [
      { label: 'Mon', cells: ['2', '3'] },
      { label: 'Tue', cells: [{ value: '4', secondary: '+2', tone: 'positive' }, '<b>5</b>'] },
    ] satisfies InteractiveTableProps['rows'];
    act(() => root.render(
      <InteractiveTable
        label="Trips"
        columns={['Day', 'Walk', 'Ride']}
        rows={rows}
        current={{ row: 1, column: 0 }}
        footerRows={[{ label: 'Total', cells: ['6', '8'] }]}
      />,
    ));
    expect(host.querySelector('[role="region"][aria-label="Trips"] table[aria-label="Trips"]')).toBeTruthy();
    expect(Array.from(host.querySelectorAll('thead th[scope=col]'), el => el.textContent))
      .toEqual(['Day', 'Walk', 'Ride']);
    expect(Array.from(host.querySelectorAll('th[scope=row]'), el => el.textContent))
      .toEqual(['Mon', 'Tue', 'Total']);
    expect(host.querySelectorAll('[aria-current=true]')).toHaveLength(1);
    const selected = host.querySelector('tbody tr:nth-child(2) td[aria-current=true]');
    expect(selected?.textContent).toBe('4 +2');
    expect(selected?.querySelector('[data-tone=positive]')?.textContent).toBe('+2');
    expect(host.querySelector('tbody tr:last-child td:last-child')?.textContent).toBe('<b>5</b>');
    expect(host.querySelector('b, input, button, [role="status"]')).toBeNull();
    expect(host.querySelectorAll('tfoot td')).toHaveLength(2);
  });

  it('applies bounded signed heat only to body cells in heatmap mode', () => {
    const show = (heat: number, variant?: 'heatmap') => act(() => root.render(
      <InteractiveTable
        label="Changes" variant={variant} columns={['Day', 'A', 'B', 'C', 'D']}
        rows={[{ label: 'Mon', cells: [
          { value: '10', heat }, { value: '2', heat: -2 }, '—', { value: '0', heat: 0 },
        ] }]}
        current={{ row: 0, column: 0 }}
        footerRows={[{ label: 'Summary', cells: [{ value: '12', heat: 1 }] }]}
      />,
    ));
    const heatOf = (selector: string) =>
      host.querySelector<HTMLElement>(selector)?.style.getPropertyValue('--it-heat');
    show(0.5);
    expect(host.querySelector('[data-variant]')).toBeNull();
    expect(heatOf('td')).toBe('');
    show(0.5, 'heatmap');
    expect(host.querySelector('[data-variant="heatmap"] td[aria-current]')?.textContent).toBe('10');
    expect(heatOf('td')).toContain('var(--it-heat-positive) 8.5%');
    expect(heatOf('td:nth-of-type(2)')).toContain('var(--it-heat-negative) 17%');
    expect(heatOf('td:nth-of-type(3)')).toBe('');
    expect(heatOf('td:nth-of-type(4)')).toBe('');
    expect(heatOf('tfoot td')).toBe('');
    for (const value of [NaN, Infinity, -Infinity, 0]) {
      show(value, 'heatmap');
      expect(heatOf('td')).toBe('');
    }
  });

  it('exports a standalone panel without a table and preserves controlled changes and reset', () => {
    expect(InteractiveTablePanel).toBe(EditorPanel);
    const onChange = vi.fn();
    const onReset = vi.fn();
    const show = (value: number) => act(() => root.render(
      <InteractiveTablePanel
        title="Route settings"
        resetLabel="Restore"
        onReset={onReset}
        fields={[{ id: 'speed', label: 'Speed', min: 1, max: 8, step: 0.5, value, onChange }]}
      />,
    ));
    show(4);
    const panel = host.querySelector('[data-interactive-table-panel]');
    expect(panel?.getAttribute('contenteditable')).toBe('false');
    expect(panel?.querySelector('[role=group]')?.getAttribute('aria-label')).toBe('Route settings');
    expect(host.querySelector('table, [data-interactive-table]')).toBeNull();
    edit(fields('range')[0], '5.5');
    expect(onChange).toHaveBeenCalledWith(5.5);
    show(5.5);
    const input = fields('number')[0];
    expect(input.value).toBe('5.5');
    edit(input, '');
    act(() => panel?.querySelector('button')?.click());
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(input.value).toBe('5.5');
    show(4);
    expect(input.value).toBe('4');
    expect(fields('range')[0].value).toBe('4');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('updates independent fields, displays the host result, and resets values and drafts', () => {
    act(() => root.render(<Walk {...ROUTE} />));
    expect(host.querySelector('[role=group]')?.getAttribute('aria-label')).toBe('Walk settings');
    expect(host.textContent).toContain('Adjust pace and duration');
    expect(host.textContent).toContain('On level ground');
    const [speed, hours] = fields('range');
    const [speedInput, hoursInput] = fields('number');
    expect(speed.getAttribute('aria-label')).toBe('Speed');
    expect(speedInput.getAttribute('aria-label')).toBe('Speed in km/h');
    expect(hoursInput.getAttribute('aria-label')).toBe('Hours');
    expect([hours.min, hours.max, hours.step]).toEqual(['0.1', '2.1', '0.2']);
    edit(speed, '6');
    expect(speed.getAttribute('aria-valuetext')).toBe('6 km/h');
    expect(speedInput.value).toBe('6');
    expect(hoursInput.value).toBe('1.5');
    expect(host.querySelector('tbody td')?.textContent).toBe('9 km');
    edit(hoursInput, '1.1');
    expect(hours.value).toBe('1.1');
    expect(host.querySelector('[role=status]')?.textContent).toContain('6.6 km');
    edit(hoursInput, '');
    const reset = host.querySelector('button');
    expect(reset?.textContent).toBe('Restore');
    act(() => reset?.click());
    expect(fields('range').map(input => input.value)).toEqual(['4', '1.5']);
    expect(fields('number').map(input => input.value)).toEqual(['4', '1.5']);
    expect(host.querySelector('tbody td')?.textContent).toBe('6 km');
  });

  it('keeps intermediate input local and snaps to steps relative to the minimum on commit', () => {
    act(() => root.render(<Walk {...ROUTE} />));
    const hours = fields('number')[1];
    edit(hours, '');
    expect(host.querySelector('tbody td')?.textContent).toBe('6 km');
    act(() => hours.blur());
    expect(hours.value).toBe('1.5');
    edit(hours, '1.22');
    expect(fields('range')[1].value).toBe('1.5');
    act(() => {
      hours.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(hours.value).toBe('1.3');
    expect(host.querySelector('tbody td')?.textContent).toBe('5.2 km');
    edit(hours, '7');
    act(() => hours.blur());
    expect(hours.value).toBe('2.1');
    edit(hours, '-1');
    act(() => hours.blur());
    expect(hours.value).toBe('0.1');
  });

  function showDuration(value: number, onChange: (duration: number) => void) {
    act(() => root.render(
      <InteractiveTable
        label="Distance"
        columns={['Route', value + ' hours']}
        rows={[{ label: 'Trail', cells: [4 * value + ' km'] }]}
        controls={{
          title: 'Duration', resetLabel: 'Reset', onReset: vi.fn(),
          fields: [{ id: 'hours', label: 'Hours', value, min: 1, max: 4, step: 1, onChange }],
        }}
      />,
    ));
  }

  it('accepts new values, column labels and cells from the host without echoing a change', () => {
    const onChange = vi.fn();
    showDuration(1, onChange);
    showDuration(3, onChange);
    expect(fields('number')[0].value).toBe('3');
    expect(fields('range')[0].value).toBe('3');
    expect(host.querySelector('thead th:last-child')?.textContent).toBe('3 hours');
    expect(host.querySelector('tbody td')?.textContent).toBe('12 km');
    expect(host.querySelector('tfoot, td[aria-current]')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('avoids emitting unchanged values on blur, including after the host accepts an edit', () => {
    const onChange = vi.fn();
    showDuration(1, onChange);
    const input = fields('number')[0];
    act(() => { input.focus(); input.blur(); });
    expect(onChange).not.toHaveBeenCalled();
    edit(input, '3');
    expect(onChange).toHaveBeenCalledWith(3);
    showDuration(3, onChange);
    expect(document.activeElement).toBe(input);
    act(() => input.blur());
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('discards an unfinished entry when the host changes the value and then changes it back', () => {
    const onChange = vi.fn();
    showDuration(1, onChange);
    edit(fields('number')[0], '');
    expect(fields('number')[0].value).toBe('');
    showDuration(3, onChange);
    expect(fields('number')[0].value).toBe('3');
    showDuration(1, onChange);
    expect(fields('number')[0].value).toBe('1');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps slider and number edits out of the editor history and Markdown round trip', async () => {
    let editor!: Editor;
    const source = '<!-- {"tableView":"walk"} -->\n\n| Route | Distance |\n| --- | --- |\n| Trail | **6 km** |\n\nNotes';
    const open = async (markdown: string, key: number) => {
      await act(async () => root.render(
        <MarkdownWysiwygEditor
          key={key}
          initialMarkdown={markdown}
          documentTitle={false}
          tableViews={{ walk: Walk }}
          onEditorReady={instance => { if (instance) editor = instance; }}
        />,
      ));
    };
    await open(source, 1);
    const doc = editor.state.doc;
    const undo = undoDepth(editor.state);
    const changed = vi.fn();
    editor.on('update', changed);
    edit(fields('range')[0], '6');
    edit(fields('number')[1], '0.5');
    expect(host.querySelector('[data-interactive-table] tbody td')?.textContent).toBe('3 km');
    expect(editor.state.doc).toBe(doc);
    expect(undoDepth(editor.state)).toBe(undo);
    expect(changed).not.toHaveBeenCalled();
    const saved = editor.getMarkdown();
    expect(saved).toBe(source);
    await open(saved, 2);
    expect(editor.getMarkdown()).toBe(source);
    expect(host.querySelector('[data-interactive-table] tbody td')?.textContent).toBe('6 km');
  });
});
