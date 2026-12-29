'use client';

import { TableControls } from './TableControls';
import type { InteractiveTableControls } from './types';
import styles from './interactiveTable.module.css';

/** 独立的受控参数面板，宿主可将它与共享同一组参数的表格分开排版。 */
export function InteractiveTablePanel(controls: InteractiveTableControls) {
  return (
    <div className={styles.root} data-interactive-table-panel="" contentEditable={false}>
      <TableControls {...controls} />
    </div>
  );
}
