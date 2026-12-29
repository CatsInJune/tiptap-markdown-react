/** 主值和可选副值。tone 只影响副值。 */
export interface InteractiveTableCell {
  value: string;
  secondary?: string;
  tone?: 'positive' | 'negative' | 'neutral';
  /** 热力矩阵的带符号强度，宿主统一归一化到 [-1, 1]，零或缺失时不着色。 */
  heat?: number;
}

/** 行标题与数据格分开传入，纯文本单元格可直接用字符串。 */
export interface InteractiveTableRow {
  label: string;
  cells: readonly (string | InteractiveTableCell)[];
}

/** 数字框和滑块共用显示单位，换算及结果计算由宿主完成。 */
export interface InteractiveTableField {
  id: string;
  label: string;
  inputLabel?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (value: number) => void;
}

/** 同一组受控输入和重置操作。 */
export interface InteractiveTableControls {
  title: string;
  resetLabel: string;
  onReset: () => void;
  reference?: string;
  description?: string;
  fields: readonly InteractiveTableField[];
}

/** columns 包括左上角标题。current 从零开始，只计算正文数据格。 */
export interface InteractiveTableProps {
  label: string;
  /** 选择带外框和连续色阶的只读矩阵，不影响其他表格。 */
  variant?: 'heatmap';
  columns: readonly string[];
  rows: readonly InteractiveTableRow[];
  footerRows?: readonly InteractiveTableRow[];
  controls?: InteractiveTableControls;
  summary?: { label: string; value: string };
  current?: { row: number; column: number };
}
