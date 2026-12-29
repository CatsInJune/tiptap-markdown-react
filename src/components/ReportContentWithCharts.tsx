'use client';

import type { TableViews } from '../tableView/types';
import { TableViewMount } from '../tableView/TableViewMount';
import { useRef, type ComponentProps } from 'react';
import type { ChartTheme } from '../chart/types';
import type { OnCitationEnter, OnCitationLeave } from '../citationTypes';
import { ReportContent } from '../ReportContent';
import { ChartMount } from './ChartMount';
import { CitationInteractive } from './CitationInteractive';
import { ReaderReportContent } from './ReaderReportContent';

export interface ReportContentWithChartsProps
  extends Omit<ComponentProps<typeof ReportContent>, 'ref'> {
  onCitationEnter?: OnCitationEnter;
  onCitationLeave?: OnCitationLeave;
  tableViews?: TableViews;
  chartTheme?: ChartTheme | null;
  /** 内置左缘目录，默认关闭。 */
  toc?: boolean;
}

/**
 * SSR HTML reading surface with Chart.js hydration (+ optional citation clicks).
 */
export function ReportContentWithCharts({
  onCitationEnter,
  onCitationLeave,
  chartTheme,
  tableViews,
  className,
  html,
  toc = false,
  ...rest
}: ReportContentWithChartsProps) {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div ref={ref} className={className}>
      <ReaderReportContent html={html} toc={toc} {...rest} />
      {tableViews ? (
        <TableViewMount containerRef={ref} html={html} tableViews={tableViews} />
      ) : null}
      <ChartMount
        containerRef={ref}
        chartTheme={chartTheme}
        html={html}
      />
      {onCitationEnter && onCitationLeave ? (
        <CitationInteractive
          containerRef={ref}
          onCitationEnter={onCitationEnter}
          onCitationLeave={onCitationLeave}
        />
      ) : null}
    </div>
  );
}
