'use client';

import { createContext, useContext, useLayoutEffect, useMemo, useRef } from 'react';
import {
  NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps,
} from '@tiptap/react';
import type { AnyExtension } from '@tiptap/core';
import { tableView, tableViewPanel } from './TableViewExtension';
import { TableViewRenderer, watchTableView } from './TableViewRenderer';
import type { TableViews } from './types';

// 由 EditorContent 的 Portal 向下传递，更新注册表无需重建编辑器或改动文档。
export const TableViewsContext = createContext<TableViews | undefined>(undefined);

function isControl(target: EventTarget | null): boolean {
  return target instanceof Element && !!target.closest('input, textarea, button, select, [role="slider"]');
}

function TableViewNode({ node }: NodeViewProps) {
  const tableViews = useContext(TableViewsContext);
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (host.current) return watchTableView(host.current, node.childCount > 0);
  }, [node.childCount, tableViews]);
  const cells = useMemo(() => {
    const result: string[][] = [];
    node.firstChild?.forEach((row) => {
      const values: string[] = [];
      row.forEach((cell) => {
        values.push(cell.textBetween(0, cell.content.size, '\n', (leaf) =>
          leaf.type.name === 'hardBreak' ? '\n' : String(leaf.attrs.index ?? ''),
        ));
      });
      result.push(values);
    });
    return result;
  }, [node]);

  return (
    <NodeViewWrapper contentEditable={false}>
      {/* PM 对 input 和 mousemove 直接注册插件监听，不经过 NodeView 的 stopEvent。 */}
      <div
        ref={host}
        data-table-view-host=""
        onInput={(event) => { if (isControl(event.target)) event.stopPropagation(); }}
        onMouseMove={(event) => {
          if (event.buttons && isControl(event.target)) event.stopPropagation();
        }}
      >
        <TableViewRenderer marker={node.attrs.marker} cells={cells} tableViews={tableViews} fallback={null} />
      </div>
      {/* 始终接住 Tiptap 的 contentDOM，否则首帧就有组件时原表会挂在外层并重复显示。 */}
      <NodeViewContent data-table-view-fallback="" />
    </NodeViewWrapper>
  );
}

function addNodeView() {
  return ReactNodeViewRenderer(TableViewNode, {
    stopEvent: ({ event }) => isControl(event.target),
  });
}

const interactivePanel = tableViewPanel.extend({ addNodeView });
const interactiveTableView = tableView.extend({
  // 仅编辑器的富文本剪贴板携带原始 GFM，服务端 HTML 中不复制表格。
  addAttributes() {
    return {
      ...this.parent?.(),
      source: {
        default: '',
        renderHTML: (attrs) => ({ 'data-table-view-source': attrs.source }),
        parseHTML: (el) => el.getAttribute('data-table-view-source') ?? '',
      },
    };
  },
  addNodeView,
});

/** 客户端才安装 NodeView，纯 schema 仍可用于服务端渲染。 */
export function withTableView(ext: AnyExtension): AnyExtension {
  if (ext.name === tableViewPanel.name) return interactivePanel;
  return ext.name === tableView.name ? interactiveTableView : ext;
}
