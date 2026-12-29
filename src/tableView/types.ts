import type { ComponentType, ReactNode } from 'react';

/** 表格注释声明的展示方式。业务参数由宿主解释。 */
export interface TableViewConfig {
  tableView: string;
  version: number;
  group?: string;
  part?: string;
  /** 独立块只占用注释行，columns 和 rows 均为空，不绑定后面的表格。 */
  standalone?: true;
  options?: Readonly<Record<string, unknown>>;
}

/** 单元格文本只用于展示。原始格式由库保存，组件不能回写正文。 */
export interface TableViewProps {
  config: TableViewConfig;
  columns: readonly string[];
  rows: readonly (readonly string[])[];
  fallback: ReactNode;
}

/** 仅查找宿主显式注册的组件。 */
export type TableViews = Readonly<Record<string, ComponentType<TableViewProps>>>;
