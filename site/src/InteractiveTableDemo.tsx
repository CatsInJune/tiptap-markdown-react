import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  InteractiveTable,
  InteractiveTablePanel,
  MarkdownWysiwygEditor,
  ReportContentWithCharts,
  type MarkdownWysiwygEditorHandle,
  type TableViewProps,
  type TableViews,
} from 'tiptap-markdown-react';
import { renderReportHtml } from 'tiptap-markdown-react/server';
import { useTx } from './lang';
import { Snippet } from './ui';

const initialTrip = { speed: 4, rest: 10 };
const TripContext = createContext<{
  trip: typeof initialTrip;
  setTrip: (trip: typeof initialTrip) => void;
} | null>(null);

/** 滑块变化只更新订阅参数的两个视图，正文与编辑器保持原位。 */
function TripProvider({ children }: { children: ReactNode }) {
  const [trip, setTrip] = useState(initialTrip);
  return <TripContext.Provider value={{ trip, setTrip }}>{children}</TripContext.Provider>;
}

function TripPanel({ config, fallback }: TableViewProps) {
  const state = useContext(TripContext);
  const tx = useTx();
  if (!state || !config.standalone || config.group !== 'walk') return fallback;
  const { trip, setTrip } = state;
  return (
    <InteractiveTablePanel
      title={tx('步行计划', 'Walking plan')}
      resetLabel={tx('恢复默认', 'Reset')}
      onReset={() => setTrip(initialTrip)}
      description={tx('用时少于 60 分钟显示绿色，超过 60 分钟显示红色。', 'Trips under 60 minutes are green. Longer trips are red.')}
      fields={[
        {
          id: 'speed', label: tx('步行速度', 'Speed'), unit: ' km/h',
          value: trip.speed, min: 2, max: 8, step: 0.5,
          onChange: speed => setTrip({ ...trip, speed }),
        },
        {
          id: 'rest', label: tx('休息时间', 'Break'), unit: ' min',
          value: trip.rest, min: 0, max: 30, step: 5,
          onChange: rest => setTrip({ ...trip, rest }),
        },
      ]}
    />
  );
}

function TripTimes({ config, columns, rows, fallback }: TableViewProps) {
  const state = useContext(TripContext);
  const tx = useTx();
  if (!state || config.group !== 'walk' || columns.length !== 3 || !rows.length ||
      rows.some(([km]) => !Number.isFinite(Number(km)) || Number(km) <= 0)) return fallback;
  const { speed, rest } = state.trip;
  const cell = (minutes: number) => ({
    value: minutes + ' min',
    heat: Math.max(-1, (60 - minutes) / 60),
  });
  return (
    <InteractiveTable
      label={tx('步行用时', 'Walking times')}
      variant="heatmap"
      columns={columns}
      rows={rows.map(([km]) => {
        const minutes = Math.round(60 * Number(km) / speed);
        return { label: km, cells: [cell(minutes), cell(minutes + rest)] };
      })}
    />
  );
}

const tableViews: TableViews = { tripPanel: TripPanel, tripTimes: TripTimes };

export function InteractiveTableDemo() {
  const tx = useTx();
  const [markdown, setMarkdown] = useState(`<!-- {"tableView":"tripPanel","group":"walk","standalone":true} -->

<!-- {"tableView":"tripTimes","group":"walk"} -->

| ${tx('距离 (km) | 直达 | 含休息', 'Distance (km) | Direct | With a break')} |
| --- | --- | --- |
| 2 | 30 min | 40 min |
| 4 | 60 min | 70 min |
| 6 | 90 min | 100 min |`);
  const modes = {
    reader: tx('阅读', 'Reader'),
    editor: tx('编辑', 'Editor'),
    fallback: tx('原表', 'Original table'),
    source: 'Markdown',
  };
  const [mode, setMode] = useState<keyof typeof modes>('reader');
  const editor = useRef<MarkdownWysiwygEditorHandle>(null);
  const html = useMemo(() => renderReportHtml(markdown).html, [markdown]);

  return (
    <TripProvider>
      <div className="demoTabs">
        {(Object.keys(modes) as (keyof typeof modes)[]).map(key => (
          <button
            key={key}
            type="button"
            aria-pressed={key === mode}
            className={key === mode ? 'active' : ''}
            onClick={() => {
              if (key === mode) return;
              if (editor.current) setMarkdown(editor.current.getMarkdown());
              setMode(key);
            }}
          >
            {modes[key]}
          </button>
        ))}
      </div>
      {mode === 'source' ? (
        <Snippet code={markdown} />
      ) : mode === 'editor' ? (
        <div className="tripDemoEditor">
          <MarkdownWysiwygEditor ref={editor} documentTitle={false} initialMarkdown={markdown} tableViews={tableViews} />
        </div>
      ) : (
        <ReportContentWithCharts html={html} tableViews={mode === 'reader' ? tableViews : undefined} />
      )}
    </TripProvider>
  );
}
