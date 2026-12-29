'use client';

import { Component, Suspense, type ComponentType, type ReactNode } from 'react';
import { readTableViewConfig } from './config';
import type { TableViewProps, TableViews } from './types';

/** 两端都保留原表。组件返回空内容、等待或报错时，恢复原表或隐藏无表的整块。 */
export function watchTableView(host: HTMLElement, hasTable: boolean) {
  const block = host.parentElement;
  const original = host.nextElementSibling;
  if (!block || !(original instanceof HTMLElement)) return;
  const sync = () => {
    const active = host.hasChildNodes();
    block.hidden = !hasTable && !active;
    original.hidden = active;
  };
  sync();
  const observer = new MutationObserver(sync);
  observer.observe(host, { childList: true });
  return () => {
    observer.disconnect();
    block.hidden = !hasTable;
    original.hidden = false;
  };
}

interface BoundaryProps {
  children: ReactNode;
  fallback: ReactNode;
  view: ComponentType<TableViewProps>;
}

/** 单个宿主组件出错时保留原文，不影响文档其他部分。 */
class ViewBoundary extends Component<BoundaryProps> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(prev: BoundaryProps) {
    if (this.state.failed && prev.view !== this.props.view) {
      this.setState({ failed: false });
    }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

interface TableViewRendererProps {
  marker: string;
  cells: readonly (readonly string[])[];
  tableViews?: TableViews;
  fallback: ReactNode;
}

/** 编辑与阅读共用的白名单、协议校验和异常回退。 */
export function TableViewRenderer({
  marker, cells, tableViews, fallback,
}: TableViewRendererProps) {
  const config = readTableViewConfig(marker);
  if (!config || !tableViews || (config.standalone ? cells.length > 0 : !cells.length) ||
    !Object.prototype.hasOwnProperty.call(tableViews, config.tableView)) {
    return fallback;
  }
  const View = tableViews[config.tableView];
  if (!View) return fallback;
  return (
    <ViewBoundary key={marker} view={View} fallback={fallback}>
      <Suspense fallback={fallback}>
        <View config={config} columns={cells[0] ?? []} rows={cells.slice(1)} fallback={fallback} />
      </Suspense>
    </ViewBoundary>
  );
}
