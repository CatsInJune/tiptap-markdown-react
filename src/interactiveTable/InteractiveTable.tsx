'use client';

import type { CSSProperties } from 'react';
import { TableControls } from './TableControls';
import type { InteractiveTableProps } from './types';
import styles from './interactiveTable.module.css';

/** 单元格只提供强度，颜色由主题控制。 */
function heatStyle(heat?: number): CSSProperties | undefined {
  if (!heat || !Number.isFinite(heat)) return undefined;
  const color = heat > 0 ? 'var(--it-heat-positive)' : 'var(--it-heat-negative)';
  const strength = Math.min(Math.abs(heat), 1) * 17;
  return { '--it-heat': `color-mix(in srgb, ${color} ${strength}%, transparent)` } as CSSProperties;
}

function TableRows({ rows, current, variant }: Pick<InteractiveTableProps, 'rows' | 'current' | 'variant'>) {
  return rows.map(({ label, cells }, i) => (
    <tr key={i}>
      <th scope="row">{label}</th>
      {cells.map((cell, j) => {
        const active = current?.row === i && current.column === j;
        return (
          <td
            key={j}
            aria-current={active || undefined}
            style={variant === 'heatmap' && typeof cell !== 'string' ? heatStyle(cell.heat) : undefined}
          >
            {typeof cell === 'string' ? cell : (
              <>
                <span>{cell.value}</span>
                {cell.secondary && (
                  <>
                    {' '}
                    <span className={styles.secondary} data-tone={cell.tone}>
                      {cell.secondary}
                    </span>
                  </>
                )}
              </>
            )}
          </td>
        );
      })}
    </tr>
  ));
}

/** 受控交互表格。宿主提供显示文案、结果和输入回调，组件不写入编辑器。 */
export function InteractiveTable({
  label, columns, rows, footerRows, controls, summary, current, variant,
}: InteractiveTableProps) {
  return (
    <div className={styles.root} data-interactive-table="" data-variant={variant} contentEditable={false}>
      {controls && <TableControls {...controls} />}
      <div className={styles.results}>
        {summary && (
          <div className={styles.summary} role="status" aria-atomic="true">
            <span>{summary.label}</span>
            <span className={styles.result}>{summary.value}</span>
          </div>
        )}
        <div className={styles.scroll} tabIndex={0} role="region" aria-label={label}>
          <table aria-label={label}>
            <thead>
              <tr>
                {columns.map((title, index) => (
                  <th key={index} scope="col">{title}</th>
                ))}
              </tr>
            </thead>
            <tbody><TableRows rows={rows} current={current} variant={variant} /></tbody>
            {!!footerRows?.length && (
              <tfoot><TableRows rows={footerRows} /></tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
