import '@tiptap/markdown';
import type { Editor } from '@tiptap/react';
import * as Popover from '@radix-ui/react-popover';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  CommentPopover,
  EditorToolbar,
  FindReplaceBar,
  MarkdownPreview,
  VersionHistoryPanel,
  type DocumentVersion,
  MarkdownWysiwygEditor,
  ReportContentInteractive,
  ReportContentWithCharts,
  defaultToolbarGroups,
  type CitationEnterContext,
  type CommentRef,
  type MarkdownWysiwygEditorHandle,
  type RenderCitation,
  type ToolbarGroup,
} from 'tiptap-markdown-react';
import { ReportContent } from 'tiptap-markdown-react/reader';
import { renderReportHtml } from 'tiptap-markdown-react/server';
import {
  CODEBLOCK_MD,
  CITATION_MD,
  CITATION_SOURCES,
  CHART_MD,
  DEMO_MD,
  DEMO_SOURCES,
  INGEST_MD,
  MATH_MD,
  PREVIEW_MD,
} from './site-data';
import { useTx } from './lang';

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * 站点演示没有后端：读成 data URL 当上传。进度条用分段延迟模拟，
 * 好让「上传中」这条状态看得见（真实宿主换成自己的上传 API 即可）。
 */
async function demoImageUpload(
  file: File,
  onProgress?: (event: { progress: number }) => void,
  signal?: AbortSignal,
): Promise<string> {
  for (let progress = 0; progress <= 90; progress += 15) {
    if (signal?.aborted) throw new DOMException('Upload aborted', 'AbortError');
    await new Promise((resolve) => window.setTimeout(resolve, 100));
    onProgress?.({ progress });
  }
  const url = await fileToDataUrl(file);
  onProgress?.({ progress: 100 });
  return url;
}

/** 默认清单不含 image / search。演示要露出这两颗按钮时，插回对应位置。 */
function demoToolbarGroups(extra: { image?: boolean; search?: boolean } = {}): ToolbarGroup[] {
  return defaultToolbarGroups.map((group, index) => {
    if (extra.image && index === 3) {
      return ['link', 'image', 'import', 'blockquote', 'details'];
    }
    if (extra.search && index === defaultToolbarGroups.length - 1) {
      return ['search', ...group];
    }
    return group;
  });
}

/** 完整编辑器 + 工具栏 */
export function EditorDemo({ initial = DEMO_MD }: { initial?: string }) {
  const tx = useTx();
  const [editor, setEditor] = useState<Editor | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  const editorRef = useRef<MarkdownWysiwygEditorHandle>(null);
  return (
    <div className="editorDemo">
      {editor && (
        <EditorToolbar
          editor={editor}
          groups={demoToolbarGroups({ image: true, search: true })}
          // 工具栏只开一道门：条子归编辑器，这里接上句柄；searchActive 用它上报的开合态
          onSearch={() => editorRef.current?.toggleFind()}
          searchActive={findOpen}
        />
      )}
      <div className="editorDemoBody">
        <MarkdownWysiwygEditor
          ref={editorRef}
          initialMarkdown={initial}
          placeholder={tx('写点什么…', 'Write something…')}
          // 图片上传配置挂在编辑器上（官方 ImageUploadNode 同款交互）：工具栏图片按钮
          // → 文档里出现拖拽 / 点选占位块 → 进度就地显示 → 成功就地换图
          imageUpload={{ upload: demoImageUpload }}
          onFindOpenChange={setFindOpen}
          onEditorReady={setEditor}
        />
      </div>
    </div>
  );
}

/** 仅编辑器，无工具栏 */
export function EditorOnlyDemo() {
  const tx = useTx();
  return (
    <div className="editorDemoBody compact">
      <MarkdownWysiwygEditor
        initialMarkdown="# Minimal editor\n\nNo toolbar — just the editor surface."
        placeholder={tx('在这里输入…', 'Type here…')}
      />
    </div>
  );
}

/** 工具栏 + 编辑器，强调图片上传 */
export function ToolbarDemo() {
  const [editor, setEditor] = useState<Editor | null>(null);
  return (
    <div className="editorDemo">
      {editor && (
        <EditorToolbar editor={editor} groups={demoToolbarGroups({ image: true })} />
      )}
      <div className="editorDemoBody compact">
        <MarkdownWysiwygEditor
          initialMarkdown="# Toolbar demo\n\nClick the image button to insert an upload block — drop or pick a file; it becomes a data URL in this demo."
          imageUpload={{ upload: demoImageUpload }}
          onEditorReady={setEditor}
        />
      </div>
    </div>
  );
}

const COMMENT_SAMPLE_MD = `# 寒武纪深度研究

寒武纪成立于2016年，是中国目前少数全面掌握AI芯片全栈自研能力的独立芯片设计企业。

FY2025 营收 649,720 万元，同比 +453.2%，扭亏为盈。
`;

const COMMENT_SAMPLE_COMMENTS: CommentRef[] = [
  {
    commentId: 'c1',
    author: 'agent',
    state: 'open',
    segments: [{ exact: '寒武纪成立于2016年' }],
    body: '【无依据】请补充成立年份的来源。',
  },
  {
    commentId: 'c2',
    author: 'user',
    state: 'open',
    segments: [{ exact: '649,720 万元' }],
    body: '确认营收口径为人民币万元。',
  },
];

/**
 * 评论锚定 Demo：编辑态高亮 + gutter + sidebar 联动 + CommentPopover。
 * 只读态（MarkdownPreview）不渲染任何评论。
 */
export function CommentAnchorDemo() {
  const tx = useTx();
  const editorRef = useRef<MarkdownWysiwygEditorHandle>(null);
  const [active, setActive] = useState<string | null>(null);
  const [readonly, setReadonly] = useState(false);
  const [popover, setPopover] = useState<{
    commentId: string;
    anchorEl: HTMLElement;
  } | null>(null);

  const byId = useMemo(
    () => new Map(COMMENT_SAMPLE_COMMENTS.map((c) => [c.commentId, c])),
    [],
  );

  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 8, fontSize: 13 }}>
          <input
            type="checkbox"
            checked={readonly}
            onChange={(e) => {
              setReadonly(e.target.checked);
              setPopover(null);
            }}
          />
          {readonly ? tx('只读模式（隐藏批注）', 'Read-only (comments hidden)') : tx('只读模式', 'Read-only')}
        </label>
        <MarkdownWysiwygEditor
          ref={editorRef}
          initialMarkdown={COMMENT_SAMPLE_MD}
          editable={!readonly}
          comments={COMMENT_SAMPLE_COMMENTS}
          activeCommentId={active}
          onActiveCommentChange={setActive}
          onCommentClick={({ commentIds, anchorEl }) => {
            if (anchorEl) {
              setPopover({ commentId: commentIds[0], anchorEl });
            }
          }}
        />
      </div>

      <aside
        style={{
          width: 220,
          flexShrink: 0,
          border: '1px solid #e4e2dd',
          borderRadius: 8,
          padding: 10,
          fontSize: 13,
        }}
      >
        <div style={{ fontWeight: 600, marginBottom: 8 }}>{tx('批注', 'Comments')}</div>
        {COMMENT_SAMPLE_COMMENTS.map((c) => (
          <button
            key={c.commentId}
            type="button"
            onClick={() => editorRef.current?.focusComment(c.commentId)}
            style={{
              display: 'block',
              width: '100%',
              textAlign: 'left',
              marginBottom: 6,
              padding: '6px 8px',
              borderRadius: 6,
              border:
                active === c.commentId
                  ? '1px solid #f4b400'
                  : '1px solid #e4e2dd',
              background: active === c.commentId ? '#fff6d9' : '#fff',
              cursor: 'pointer',
            }}
          >
            {c.body}
          </button>
        ))}
        <button
          type="button"
          onClick={() => editorRef.current?.nextComment('next')}
          style={{ marginTop: 4 }}
        >
          {tx('下一条批注', 'Next comment')}
        </button>
      </aside>

      {!readonly && (
        <CommentPopover
          open={!!popover}
          onOpenChange={(open) => {
            if (!open) setPopover(null);
          }}
          anchorEl={popover?.anchorEl ?? null}
        >
          {popover && byId.get(popover.commentId) && (
            <div>
              <div style={{ fontWeight: 600, marginBottom: 8 }}>
                {byId.get(popover.commentId)!.body}
              </div>
              <button type="button" onClick={() => setPopover(null)}>
                {tx('关闭', 'Close')}
              </button>
            </div>
          )}
        </CommentPopover>
      )}
    </div>
  );
}

/** Markdown 摄入:粘贴 / 拖拽 .md / 工具栏导入 */
export function MarkdownIngestDemo() {
  const tx = useTx();
  const [editor, setEditor] = useState<Editor | null>(null);
  return (
    <div className="editorDemo">
      {editor && <EditorToolbar editor={editor} />}
      <div className="editorDemoBody">
        <MarkdownWysiwygEditor
          initialMarkdown={INGEST_MD}
          placeholder={tx('粘贴 Markdown，或拖入 .md 文件…', 'Paste markdown or drop a .md file…')}
          onEditorReady={setEditor}
        />
      </div>
    </div>
  );
}

/** 代码块 + 键盘导航 */
export function CodeBlockDemo() {
  return (
    <div className="editorDemo">
      <div className="editorDemoBody">
        <MarkdownWysiwygEditor initialMarkdown={CODEBLOCK_MD} />
      </div>
    </div>
  );
}

/** 公式：工具栏插入 + 点击原地编辑；金额保持文本 */
export function MathDemo() {
  const tx = useTx();
  const [editor, setEditor] = useState<Editor | null>(null);
  return (
    <div className="editorDemo">
      {editor && <EditorToolbar editor={editor} />}
      <div className="editorDemoBody">
        <MarkdownWysiwygEditor
          initialMarkdown={MATH_MD}
          placeholder={tx('从「更多」菜单插入公式…', 'Insert an equation from More…')}
          onEditorReady={setEditor}
        />
      </div>
    </div>
  );
}

/** SSR 阅读页公式（无 NodeView） */
export function MathSsrDemo() {
  const html = useMemo(() => renderReportHtml(MATH_MD).html, []);
  return (
    <div className="previewDemo">
      <ReportContent html={html} />
    </div>
  );
}

/** 图表：注释 + 表；点击编辑 JSON/表；多 config Tab */
export function ChartDemo() {
  const tx = useTx();
  const [editor, setEditor] = useState<Editor | null>(null);
  return (
    <div className="editorDemo">
      {editor && <EditorToolbar editor={editor} />}
      <div className="editorDemoBody">
        <MarkdownWysiwygEditor
          initialMarkdown={CHART_MD}
          placeholder={tx('输入图表配置注释和表格…', 'Charts from <!-- config --> + table…')}
          onEditorReady={setEditor}
        />
      </div>
    </div>
  );
}

/** SSR 占位 + 客户端 hydrate */
export function ChartSsrDemo() {
  const html = useMemo(() => renderReportHtml(CHART_MD).html, []);
  return (
    <div className="previewDemo">
      <ReportContentWithCharts html={html} />
    </div>
  );
}

/** 流式追加表格行时图表原地更新 */
export function ChartStreamingDemo() {
  const base = `<!-- {"chartType": "line", "x": "date", "y": "close", "title": "Streaming prices"} -->
| date | close |
|------|------|
| day-1 | 100 |
`;
  const extra = [
    '| day-2 | 108 |',
    '| day-3 | 112 |',
    '| day-4 | 109 |',
    '| day-5 | 120 |',
  ];
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => {
      setN((v) => (v >= extra.length ? 0 : v + 1));
    }, 1200);
    return () => window.clearInterval(id);
  }, []);
  const md = base + (n > 0 ? `${extra.slice(0, n).join('\n')}\n` : '');
  return (
    <div className="previewDemo">
      <MarkdownPreview markdown={md} />
    </div>
  );
}

/** 客户端预览 */
export function PreviewDemo({ markdown = PREVIEW_MD }: { markdown?: string }) {
  return (
    <div className="previewDemo">
      <MarkdownPreview markdown={markdown} />
    </div>
  );
}

/** 脚注圆标：库渲 pill，消费方用 renderCitation 挂 Popover */
export function CitationDemo() {
  const tx = useTx();
  const renderCitation: RenderCitation = useCallback(({ index, defaultDom }) => {
    const source = CITATION_SOURCES.find((s) => s.index === index);
    if (!source?.excerpt) return defaultDom;
    return (
      <Popover.Root>
        <Popover.Trigger asChild>
          <span style={{ display: 'inline', cursor: 'pointer' }}>
            {defaultDom}
          </span>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            side="top"
            sideOffset={8}
            className="citationPopover"
          >
            <div className="citationPopoverTitle">{tx('原文摘录', 'Original excerpt')}</div>
            <div className="citationPopoverBody">{source.excerpt}</div>
            {source.url && (
              <>
                <div className="citationPopoverDivider" />
                <a
                  className="citationPopoverLink"
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {tx('查看来源', 'View source')}
                </a>
              </>
            )}
            <Popover.Arrow className="citationPopoverArrow" />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    );
  }, [tx]);

  return (
    <div className="previewDemo">
      <MarkdownPreview
        markdown={CITATION_MD}
        sources={CITATION_SOURCES}
        renderCitation={renderCitation}
      />
    </div>
  );
}

/** SSR HTML + CitationInteractive：仅 click，宿主管 Popover */
export function CitationSsrDemo() {
  const tx = useTx();
  const html = useMemo(
    () =>
      renderReportHtml(CITATION_MD, { sources: CITATION_SOURCES }).html,
    [],
  );

  const [active, setActive] = useState<CitationEnterContext | null>(null);

  const onCitationEnter = useCallback((ctx: CitationEnterContext) => {
    const source = CITATION_SOURCES.find((s) => s.index === ctx.index);
    if (!source?.excerpt) {
      setActive(null);
      return;
    }
    setActive(ctx);
  }, []);

  const source = active
    ? CITATION_SOURCES.find((s) => s.index === active.index)
    : undefined;
  const rect = active?.anchorEl.getBoundingClientRect();

  return (
    <div className="previewDemo">
      <ReportContentInteractive
        html={html}
        onCitationEnter={onCitationEnter}
        onCitationLeave={() => setActive(null)}
      />
      {active && source?.excerpt && rect ? (
        <div
          className="citationPopover citationPopoverFixed"
          style={{
            position: 'fixed',
            top: rect.top - 8,
            left: rect.left + rect.width / 2,
            transform: 'translate(-50%, -100%)',
            zIndex: 50,
          }}
          role="dialog"
        >
          <div className="citationPopoverTitle">{tx('原文摘录', 'Original excerpt')}</div>
          <div className="citationPopoverBody">{source.excerpt}</div>
          {source.url && (
            <>
              <div className="citationPopoverDivider" />
              <a
                className="citationPopoverLink"
                href={source.url}
                target="_blank"
                rel="noreferrer"
                onClick={() => setActive(null)}
              >
                {tx('查看来源', 'View source')}
              </a>
            </>
          )}
          <button
            type="button"
            className="citationPopoverClose"
            onClick={() => setActive(null)}
          >
            {tx('关闭', 'Close')}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** 实时 markdown 输出 */
export function MarkdownOutputDemo() {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [markdown, setMarkdown] = useState(DEMO_MD);
  useEffect(() => {
    if (!editor) return;
    const sync = () => setMarkdown(editor.getMarkdown());
    editor.on('update', sync);
    sync();
    return () => {
      editor.off('update', sync);
    };
  }, [editor]);
  return (
    <div className="markdownOutDemo">
      <div className="markdownOutEditor">
        <MarkdownWysiwygEditor
          initialMarkdown={DEMO_MD}
          onEditorReady={setEditor}
        />
      </div>
      <pre className="markdownOut">
        <code>{markdown}</code>
      </pre>
    </div>
  );
}

const TOC_MD = `# 目录

左侧短横线跟着标题走。悬停展开，点击跳到对应章节。

把这一节写长一点，滚动时当前章节的那条线会变深。

## 起步

从这里开始。再写一段，让标题之间拉开距离。

再写一段。滚动容器里，上半区最靠上的标题就是当前项。

### 安装

三级标题的线更短。

## 接口

### 参数

### 返回值

## 更新记录

### 1.0

### 1.1
`;

/** 编辑器内置左侧目录 */
export function EditorTocDemo() {
  return (
    <div className="editorTocDemoEditor">
      <MarkdownWysiwygEditor initialMarkdown={TOC_MD} toc />
    </div>
  );
}

/** ReportContent 静态 HTML 阅读器 */
const SAMPLE_HTML = `<h1 id="published-article" data-toc-id="published-article">Published article</h1>
<p>This is <strong>ReportContent</strong> — the same HTML produced by <code>renderReportHtml()</code> on the server.</p>
<h2 id="syntax-highlighting" data-toc-id="syntax-highlighting">Syntax highlighting</h2>
<pre><code class="language-javascript">const sum = (a, b) =&gt; a + b;</code></pre>
<h2 id="table-support" data-toc-id="table-support">Table support</h2>
<table><thead><tr><th>Column</th><th>Value</th></tr></thead><tbody><tr><td>Alpha</td><td>1</td></tr><tr><td>Beta</td><td>2</td></tr></tbody></table>`;

export function ReportContentDemo() {
  return (
    <div className="previewDemo">
      <ReportContent html={SAMPLE_HTML} />
    </div>
  );
}

/** CSS 变量主题切换 */
export function ThemeDemo() {
  const tx = useTx();
  const [accent, setAccent] = useState('#1677ff');
  return (
    <div
      className="themeDemo"
      style={
        {
          '--tmr-accent': accent,
        } as CSSProperties
      }
    >
      <div className="themeControls">
        <label>
          {tx('强调色', 'Accent color')}
          <input
            type="color"
            value={accent}
            onChange={(e) => setAccent(e.target.value)}
          />
        </label>
        <code>--tmr-accent: {accent}</code>
      </div>
      <MarkdownWysiwygEditor initialMarkdown="# Themed editor\n\nAccent color drives selection, links, and TOC highlights." />
    </div>
  );
}

/** 首页大 demo：编辑、客户端预览、服务端渲染、Markdown 产物。 */
export function HeroDemo() {
  const tx = useTx();
  const [editor, setEditor] = useState<Editor | null>(null);
  const [initialMarkdown] = useState(() => tx(
    '## 我的第一份文档\n\n在这里修改文字，或从工具栏选择 **加粗** 和 *斜体*。\n\n- 写下一个想法\n- 切换到预览查看排版\n- 打开 Markdown 产物查看源文本',
    '## My first document\n\nEdit this paragraph, or use the toolbar to try **bold** and *italic* text.\n\n- Write down an idea\n- Open the preview to see the layout\n- Switch to Markdown output to inspect the source',
  ));
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const [tab, setTab] = useState<'editor' | 'markdown' | 'reader' | 'ssr'>('editor');
  const [findOpen, setFindOpen] = useState(false);
  const editorRef = useRef<MarkdownWysiwygEditorHandle>(null);
  const serverHtml = useMemo(
    () => renderReportHtml(markdown, { sources: DEMO_SOURCES, includeToc: false }).html,
    [markdown],
  );

  useEffect(() => {
    if (!editor) return;
    const sync = () => setMarkdown(editor.getMarkdown());
    editor.on('update', sync);
    sync();
    return () => {
      editor.off('update', sync);
    };
  }, [editor]);

  return (
    <div className="window">
      <div className="windowBar">
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="2" y="4" width="16" height="12" rx="2" /><path d="m5 8 2 2-2 2m5 0h4" /></svg>
        <span className="windowTitle">playground.md</span>
      </div>
      <div className="demoTabs">
        <button
          type="button"
          aria-pressed={tab === 'editor'}
          className={tab === 'editor' ? 'active' : ''}
          onClick={() => setTab('editor')}
        >
          {tx('编辑', 'Editor')}
        </button>
        <button
          type="button"
          aria-pressed={tab === 'reader'}
          className={tab === 'reader' ? 'active' : ''}
          onClick={() => setTab('reader')}
        >
          {tx('预览', 'Rendered')}
        </button>
        <button
          type="button"
          aria-pressed={tab === 'ssr'}
          className={tab === 'ssr' ? 'active' : ''}
          onClick={() => setTab('ssr')}
        >
          {tx('服务端渲染', 'Server render')}
        </button>
        <button
          type="button"
          aria-pressed={tab === 'markdown'}
          className={tab === 'markdown' ? 'active' : ''}
          onClick={() => setTab('markdown')}
        >
          {tx('Markdown 产物', 'Markdown output')}
        </button>
      </div>
      <div style={{ display: tab === 'editor' ? 'block' : 'none' }}>
        {editor && (
          <EditorToolbar
            editor={editor}
            groups={demoToolbarGroups({ image: true, search: true })}
            onSearch={() => editorRef.current?.toggleFind()}
            searchActive={findOpen}
          />
        )}
        <div className="demoBody demoBodyEditor">
          <MarkdownWysiwygEditor
            ref={editorRef}
            initialMarkdown={initialMarkdown}
            documentTitle={false}
            sources={DEMO_SOURCES}
            placeholder={tx('写点什么…', 'Write something…')}
            toc
            // 图片上传挂在编辑器上（官方 ImageUploadNode 同款）：工具栏按钮 → 拖拽/点选
            // 占位块 → 进度就地显示 → 成功就地换图；占位块不进 Markdown 产物
            imageUpload={{ upload: demoImageUpload }}
            onFindOpenChange={setFindOpen}
            onEditorReady={setEditor}
          />
        </div>
      </div>
      {tab === 'reader' && (
        <div className="demoBody">
          <MarkdownPreview markdown={markdown} sources={DEMO_SOURCES} />
        </div>
      )}
      {tab === 'ssr' && (
        <div className="demoBody">
          <ReportContentWithCharts html={serverHtml} />
        </div>
      )}
      {tab === 'markdown' && (
        <pre className="markdownOut">
          <code>{markdown}</code>
        </pre>
      )}
    </div>
  );
}

/** 查找替换：文末故意留一个代码块（TrailingNode 的边界），并给按钮触发 openFind() */
const FIND_MD = `# 查找替换演示

营收 由 **营收** 与 营收 三处构成，其中一处跨粗体。

\`\`\`text
营收 也在代码块里（textblock，能搜到）
\`\`\``;

const HISTORY_VERSIONS: DocumentVersion[] = [
  {
    id: 'draft',
    title: '初稿',
    createdAt: '2026-03-01T09:00:00.000Z',
    detail: 'Ada',
    markdown: '# 季度纪要\n\n营收保持增长。\n\n- 渠道\n- 产品\n',
  },
  {
    id: 'notes',
    title: '补充结论',
    createdAt: '2026-03-02T15:30:00.000Z',
    detail: 'Bao',
    markdown: '# 季度纪要\n\n营收保持**稳健**增长。\n\n- 渠道\n- 产品\n- 海外\n',
  },
  {
    id: 'final',
    title: '定稿',
    createdAt: '2026-03-04T11:00:00.000Z',
    markdown: '# 季度纪要\n\n营收保持**稳健**增长，利润改善。\n\n- 渠道\n- 产品\n- 海外\n',
    documentTitle: '季度纪要',
  },
];

export function VersionHistoryDemo() {
  const frameRef = useRef<HTMLDivElement>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const buttonContainer = useCallback(() => frameRef.current, []);
  return (
    <div className="editorDemo">
      <div className="editorDemoBody" ref={frameRef} style={{ position: 'relative' }}>
        {editor ? (
          <VersionHistoryPanel
            editor={editor}
            versions={HISTORY_VERSIONS}
            buttonContainer={buttonContainer}
          />
        ) : null}
        <MarkdownWysiwygEditor
          initialMarkdown={HISTORY_VERSIONS[2].markdown}
          onEditorReady={setEditor}
        />
      </div>
    </div>
  );
}

export function FindReplaceDemo() {
  const tx = useTx();
  const ref = useRef<MarkdownWysiwygEditorHandle>(null);
  return (
    <div className="editorDemo">
      <div className="editorDemoBar">
        <button type="button" onClick={() => ref.current?.openFind()}>
          {tx('打开查找（或按 Cmd/Ctrl+F）', 'Open find (or press Cmd/Ctrl+F)')}
        </button>
        <span>
          搜「营收」→ 输入框内的计数与正文高亮；替换 / 全部替换；<code>Aa</code> / <code>ab</code>
          两个开关。
        </span>
      </div>
      <div className="editorDemoBody">
        <MarkdownWysiwygEditor ref={ref} initialMarkdown={FIND_MD} />
      </div>
    </div>
  );
}

/** 国际化：最外层一个 TiptapConfigProvider，整套组件统一切换 */
const I18N_MD = `# 国际化演示

语言切换靠外层 **TiptapConfigProvider**。编辑器、工具栏、目录、查找条、代码块和就地交互一起变，编辑器不用重建。

\`\`\`tsx
<TiptapConfigProvider locale="zh">
  <MarkdownWysiwygEditor />
  <EditorToolbar editor={editor} />
</TiptapConfigProvider>
\`\`\``;

export function I18nDemo() {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  const editorRef = useRef<MarkdownWysiwygEditorHandle>(null);

  return (
    <div className="editorDemo">
      <div className="editorDemoBody">
        {editor && (
          <EditorToolbar
            editor={editor}
            groups={demoToolbarGroups({ search: true })}
            onSearch={() => editorRef.current?.toggleFind()}
            searchActive={findOpen}
          />
        )}
        <MarkdownWysiwygEditor
          ref={editorRef}
          initialMarkdown={I18N_MD}
          characterCount
          onFindOpenChange={setFindOpen}
          onEditorReady={setEditor}
        />
      </div>
    </div>
  );
}

/** 宿主摆位：编辑器不出条子（findBar={false}），条子由宿主渲染在自己的布局里 */
const HOST_FIND_MD = `# 宿主摆位的查找条

这个编辑器 **findBar={false}**：扩展照旧注册（命令、storage、高亮都在），但编辑器不渲染
浮动条，定位完全归宿主。上面那个按钮切换的就是宿主自己渲染的 <FindReplaceBar />。
因为编辑器没有条子可开，Cmd/Ctrl+F 也不再被接管——宿主自己绑到自己的状态上。`;

export function HostPlacedFindDemo() {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <div className="editorDemo">
      <div className="editorDemoBar">
        <button type="button" onClick={() => setOpen((v) => !v)}>
          {open ? '收起查找面板' : '展开查找面板'}
        </button>
        <span>
          面板位置 / 层级 / 外观全归宿主：这里渲染在编辑器上方，也可以放进侧栏或弹窗。
        </span>
      </div>
      {open && editor ? (
        <div className="hostPlacedBar">
          <FindReplaceBar editor={editor} onClose={() => setOpen(false)} />
        </div>
      ) : null}
      <div className="editorDemoBody">
        <MarkdownWysiwygEditor
          initialMarkdown={HOST_FIND_MD}
          findBar={false}
          onEditorReady={setEditor}
        />
      </div>
    </div>
  );
}

/** popup container 模式：库仍管开合与 Cmd/Ctrl+F，只把条子挂进宿主指定的容器 */
const CONTAINER_FIND_MD = `# 条子挂到宿主容器

这个编辑器传了 **findBarContainer**：条子不再浮在正文右上角，而是挂进上面那个虚线框里。
快捷键照旧归库——把光标放进正文按 Cmd/Ctrl+F，条子出现在那个框里。`;

export function FindBarContainerDemo() {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  return (
    <div className="editorDemo">
      <div className="editorDemoBar">
        <span>
          宿主容器（虚线框）——按 Cmd/Ctrl+F 或点
          <button type="button" onClick={() => editor?.commands.focus()}>
            这里聚焦正文
          </button>
          再按快捷键：条子挂进框里，并按 findBarOffset（这里是左下 6px）落位。
        </span>
      </div>
      <div className="hostContainerSlot" ref={setHost} />
      <div className="editorDemoBody">
        <MarkdownWysiwygEditor
          initialMarkdown={CONTAINER_FIND_MD}
          findBarContainer={() => host}
          findBarOffset={{ bottom: 6, left: 6 }}
          onEditorReady={setEditor}
        />
      </div>
    </div>
  );
}
