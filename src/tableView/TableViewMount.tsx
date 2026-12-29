'use client';

import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { TableViewRenderer, watchTableView } from './TableViewRenderer';
import { readTableViewConfig } from './config';
import type { TableViews } from './types';

interface Slot {
  host: HTMLElement;
  marker: string;
  cells: string[][];
}

function readCell(node: Node): string {
  if (node.nodeName === 'BR') return '\n';
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  return Array.from(node.childNodes, readCell).join('');
}

function findSlots(container: HTMLElement): Slot[] {
  const slots: Slot[] = [];
  container.querySelectorAll<HTMLElement>('[data-type="tableView"]').forEach((block) => {
    const host = block.querySelector<HTMLElement>('[data-table-view-host]');
    const original = block.querySelector<HTMLElement>('[data-table-view-fallback]');
    const table = original?.querySelector('table');
    const marker = block.dataset.tableView;
    if (!host || !original || !marker || (!table && !readTableViewConfig(marker)?.standalone)) return;
    const cells = table ? Array.from(table.rows, (row) => Array.from(row.cells, readCell)) : [];
    slots.push({ host, marker, cells });
  });
  return slots;
}

function ReaderTable({ slot, tableViews }: { slot: Slot; tableViews: TableViews }) {
  const { host, marker, cells } = slot;
  useLayoutEffect(() => watchTableView(host, cells.length > 0), [host, cells, tableViews]);
  return createPortal(
    <TableViewRenderer marker={marker} cells={cells} tableViews={tableViews} fallback={null} />,
    host,
  );
}

interface TableViewMountProps {
  containerRef: RefObject<HTMLElement | null>;
  html: string;
  tableViews: TableViews;
}

/** 独立阅读器入口仅依赖 React 和已渲染的 HTML，不加载编辑器或选区模块。 */
export function TableViewMount({ containerRef, html, tableViews }: TableViewMountProps) {
  const [report, setReport] = useState<{ html: string; slots: Slot[] }>();
  useEffect(() => {
    if (containerRef.current) {
      setReport({ html, slots: findSlots(containerRef.current) });
    }
  }, [containerRef, html]);

  if (report?.html !== html) return null;
  return report.slots.map((slot, index) => (
    <ReaderTable key={index} slot={slot} tableViews={tableViews} />
  ));
}
