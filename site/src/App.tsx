import 'tiptap-markdown-react/style.css';
import {
  CommentAnchorDemo,
  CodeBlockDemo,
  CitationDemo,
  CitationSsrDemo,
  EditorDemo,
  EditorTocDemo,
  FindReplaceDemo,
  FindBarContainerDemo,
  VersionHistoryDemo,
  HostPlacedFindDemo,
  I18nDemo,
  MarkdownIngestDemo,
  MarkdownOutputDemo,
  MathDemo,
  MathSsrDemo,
  ChartDemo,
  ChartSsrDemo,
  ChartStreamingDemo,
  PreviewDemo,
  ReportContentDemo,
  ThemeDemo,
  ToolbarDemo,
} from './demos';
import {
  CITATION_API,
  CITATION_INTERACTIVE_API,
  COMPONENT_NAV,
  DEMO_NAV,
  EDITOR_API,
  EDITOR_REF_API,
  FIND_API,
  HISTORY_API,
  LINK_API,
  I18N_API,
  INTERACTIVE_TABLE_API,
  TABLE_VIEW_API,
  INSERT_MARKDOWN_API,
  MATH_API,
  MATH_LABELS_API,
  PREVIEW_API,
  RENDER_HTML_API,
  REPORT_CONTENT_API,
  SCROLL_TO_TOC_HEADING_API,
  THEME_VARS,
  TOC_UTIL_API,
  TOOLBAR_API,
} from './site-data';
import {
  ApiTable,
  ComponentSection,
  DemoBlock,
  DocsShell,
  PageToc,
  Snippet,
  TopNav,
  openDocSearch,
  useHashRoute,
} from './ui';
import { Quickstart, quickstartSections } from './Quickstart';
import { VersionArchive, archiveSections } from './VersionArchive';
import { GuideArticle, Changelog } from './GuideArticle';
import { guides } from './guide-data';
import { InteractiveTableDemo } from './InteractiveTableDemo';
import { RenderPlayground } from './RenderPlayground';
import { ArticleFooter } from './ArticleFooter';
import publicSecurityFilingIcon from './assets/public-security-filing.png';
import { LangProvider, useLang, useT, useTx } from './lang';
import { useEffect, type ReactNode } from 'react';
import { TiptapConfigProvider } from 'tiptap-markdown-react';

const COLOR_PALETTE_API = [
  { name: 'value', desc: 'Currently applied color (shows checkmark)', type: 'string', defaultVal: '—' },
  { name: 'onPick', desc: 'Called when a swatch is clicked; null clears', type: '(color: string | null) => void' },
];

const COMMENT_ANCHOR_API = [
  { name: 'comments', desc: 'Decoded comment anchors (segments). Mapped onto text ranges as edit-session marks', type: 'CommentRef[]', defaultVal: '—' },
  { name: 'activeCommentId', desc: 'Controlled active comment id (mark/block emphasis)', type: 'string | null', defaultVal: 'null' },
  { name: 'onCommentClick', desc: 'Clicked a mark or gutter — commentIds + anchorEl (anchorEl null for gutter)', type: '(payload: CommentClickPayload) => void', defaultVal: '—' },
  { name: 'onActiveCommentChange', desc: 'Active id changed from inside the editor', type: '(id: string | null) => void', defaultVal: '—' },
  { name: 'showCommentGutter', desc: 'Render block-left gutter bubbles', type: 'boolean', defaultVal: 'true' },
  { name: 'commentInteractive', desc: 'Editor-side mark clicks are inert (one-way sidebar-driven hosts pass false)', type: 'boolean', defaultVal: 'true' },
];

const COMMENT_REF_API = [
  { name: 'focusComment', desc: 'Set active, scroll to first mark, place cursor at range start', type: '(id: string) => boolean', defaultVal: '—' },
  { name: 'nextComment', desc: 'Jump to next/prev comment in document order', type: "(dir?: 'next' | 'prev') => string | null", defaultVal: '—' },
  { name: 'getCommentIds', desc: 'Deduplicated comment ids in document order', type: '() => string[]', defaultVal: '—' },
];

function TripDemo({ anchor }: { anchor?: string }) {
  const tx = useTx();
  return (
    <DemoBlock
      anchor={anchor}
      title="Interactive tables"
      description={tx('试着改变步速或休息时间，再切换到原表查看初始数据。桌面端还可以在编辑模式中分别拖动面板和表格，查看导出的 Markdown。', 'Change your speed or break duration, then compare the original table. On desktop, drag either block in the editor and inspect the exported Markdown.')}
    >
      <InteractiveTableDemo />
    </DemoBlock>
  );
}

function ComponentsPage() {
  const t = useT();
  const tx = useTx();
  const tocItems = COMPONENT_NAV.flatMap((g) =>
    g.items.map((i) => ({ id: i.id, label: i.label })),
  );
  return (
    <DocsShell
      toc={<PageToc page="components" items={tocItems} />}
    >
      <div className="docsPageHead">
        <h1>{tx('组件', 'Components')}</h1>
        <p>
          {tx(
            '用于编辑、阅读与导航 Markdown 内容的全家桶 React 组件。每个组件都带自成体系的样式与基于 Radix 的 UI——不依赖任何 UI 框架。',
            'Batteries-included React components for editing, reading, and navigating Markdown content. Each ships with opinionated styles and Radix-based UI — no UI framework.',
          )}
        </p>
      </div>

      <ComponentSection
        id="editor"
        title="MarkdownWysiwygEditor"
        description="The core WYSIWYG editor. Markdown in, markdown out via ref methods. The left-edge outline stays off until toc is set."
        importName="MarkdownWysiwygEditor"
        features={[
          'Full rich-text editing with Markdown serialization',
          'Document title at the top of the body. Optional to fill in, and kept out of the markdown',
          'Ref API: getMarkdown(), getHTML(), getJSON(), getEditor()',
          'Built-in left outline: hover the ticks to expand, click to jump',
          'extraExtensions hook for custom Tiptap nodes',
          'Image resize, alignment & captions — round-trip as HTML in Markdown',
          'Paragraph alignment, indent & line height — round-trip as <p style> in Markdown',
          'Live character and word count for the whole document',
          'Smart punctuation via official Typography (MIT): quotes, -- and ... become curly quotes, an em dash and an ellipsis as you type. Code stays literal; --- is still a divider',
          'Emoji via the official extension (MIT): type : for a suggestion list. Markdown stores :shortcode:. Skin tones are not supported',
        ]}
        demo={
          <DemoBlock title="Basic editor" description="Toolbar optional — wire EditorToolbar separately.">
            <EditorDemo />
          </DemoBlock>
        }
        api={EDITOR_API}
        refApi={EDITOR_REF_API}
      />

      <ComponentSection
        id="find"
        title="Find & replace"
        description="Cmd/Ctrl+F while the editor has focus opens a floating bar: the match counter sits inside the search field, navigation wraps around, match-case / whole-word toggles, replace and replace-all. Regex (RE2) stays available through the extension's command, without a button. Matching, highlighting and replacement come from the official @tiptap/extension-find-and-replace — the bar is the library's own UI. Search scope is textblocks: paragraphs, headings, list items, table cells and code blocks; text inside node attributes (equations, chart data, image alt, citation titles) is not searched. Matches may span marks inside one block but never cross blocks. Esc closes the bar, clears highlights and returns focus."
        importName="MarkdownWysiwygEditor, FindReplaceBar"
        features={[
          'Cmd/Ctrl+F opens; Esc closes and restores focus',
          'Esc also closes with focus in the document, and is consumed (a host drawer wrapping the bar stays open)',
          'Toolbar magnifier toggles the bar; openFind() keeps the refocus-and-select feel',
          'Counter with wrap-around next / previous',
          'Match case and whole word toggles; counter sits inside the search field',
          'Enter that commits an IME candidate never jumps or replaces',
          'Regex (RE2, no lookarounds) stays available via setUseRegex, no button',
          'Replace and replace-all — replace-all is a single undo step',
          'Find-only on read-only editors; bar text follows TiptapConfigProvider',
          'Toolbar magnifier is off the default list; put search in groups and wire onSearch to toggleFind()',
          'Stable data-find-* selectors for host CSS (bar internals are hashed CSS-module classes)',
          'Headless: drive it with editor.commands.setSearchTerm / replaceAll',
        ]}
        demo={
          <>
            <DemoBlock title="Floating find bar" description="Doc ends with a code block on purpose — that is the TrailingNode edge case runFindCommand absorbs.">
              <FindReplaceDemo />
            </DemoBlock>
            <DemoBlock title="Bar in a host container" description="findBarContainer: the library keeps the shortcut and open state, the bar mounts into a container you own (the popup-container pattern) — positioning is your CSS.">
              <FindBarContainerDemo />
            </DemoBlock>
            <DemoBlock title="Host-placed bar" description="findBar={false}: the editor keeps the extension but renders no bar — placement, stacking and looks belong to the host.">
              <HostPlacedFindDemo />
            </DemoBlock>
          </>
        }
        api={FIND_API}
      />

      <ComponentSection
        id="history"
        title="Version history"
        description="A floating button opens a fixed dialog: the selected version on the left, the list on the right, grouped by week. The button matches the keyboard shortcut and sits just above it; buttonOffset moves it, and buttonContainer hands placement to you. Pass badge to mark a row, such as Published or Draft. The preview is the selected record: green is text only in it, strikethrough is text only in the record chosen after “with”. An empty snapshot shows an empty state instead of a blank page. Restore closes the dialog, then writes that version back as one undo step. The document title is not part of that write — put version.documentTitle back in onRestore."
        importName="VersionHistoryPanel"
        features={[
          'Floating button, fixed dialog: preview on the left, versions on the right',
          'The button matches the keyboard shortcut and sits just above it; buttonOffset or buttonContainer moves it',
          'Compare with the current document or a second version',
          'Added and removed text are marked; formatting-only changes are not',
          'Table-alignment spaces are not treated as changes',
          'Restore is one undo step back to the document from just before',
          'Toolbar clock appears only when history is in groups',
          'Stable data-version-* and data-diff selectors',
        ]}
        demo={
          <DemoBlock
            title="Three saved versions"
            description="The clock button sits above the keyboard shortcut. Open it to read an older snapshot, compare it with the current document, or restore the draft."
          >
            <VersionHistoryDemo />
          </DemoBlock>
        }
        api={HISTORY_API}
      />

      <ComponentSection
        id="i18n"
        title="Internationalization"
        description={'Wrap the app once in <TiptapConfigProvider locale="zh">. Every component — editor, toolbar, TOC, palette, find bar, link popover, preview, reader and hover tools — follows it. There is no per-component locale and no labels prop. Switching the provider updates everything live without remounting the editor. Comment popover content is still your children.'}
        importName="TiptapConfigProvider"
        features={[
          'Built-in en and zh bundles',
          'One TiptapConfigProvider at the app root',
          'Toolbar, TOC, find bar, code blocks, charts and hover tools switch live',
          'No per-component locale or label objects',
          'Comment popover body stays host-owned',
        ]}
        demo={
          <DemoBlock title="Chinese editor interface" description="Open a toolbar menu or the find bar to see the labels supplied by the Chinese locale.">
            <I18nDemo />
          </DemoBlock>
        }
        api={I18N_API}
      />

      <ComponentSection
        id="toolbar"
        title="EditorToolbar"
        description="Styled formatting toolbar. Button visibility comes from groups and hidden. The default list has no image, search, or history button."
        importName="EditorToolbar"
        features={[
          'Headings, lists, tables, links, colors, alignment',
          'Toggle block beside blockquote (official Details; markdown is HTML details)',
          'Image button is off the default list; put image in groups to insert an upload block',
          'groups replaces the bar; hidden subtracts built-in ids from the default list',
          'More menu: code block, equations, table, fullscreen',
          'Radix Popover / DropdownMenu — no native selects',
          'extraToolbarItems append to the default More menu; with groups, list the key',
          'TiptapConfigProvider switches the built-in toolbar copy',
        ]}
        demo={
          <DemoBlock title="Toolbar with image upload">
            <ToolbarDemo />
          </DemoBlock>
        }
        api={TOOLBAR_API}
      />

      <ComponentSection
        id="link-popover"
        title="LinkPopover"
        description="The toolbar's link button opens a small popover: type an address, apply it, open it in a new window, or remove the link. Opening it with the caret inside a link prefills that link's href — editing a URL no longer means deleting and re-adding it. The logic follows the official link-popover component (MIT); the chrome is this library's own, themed with --tmr-*. It replaces window.prompt, which could not be edited, could tell you nothing about a rejected address, and is unavailable in Electron and some WebViews."
        importName="LinkPopover, applyLink, removeLink, sanitizeLinkUrl"
        features={[
          'Prefills the current href when the caret is inside a link',
          'Changes apply to the whole link (extendMarkRange), not just the caret segment',
          'Empty selection with no link: the address is inserted as its own text',
          'A rejected address (javascript:, …) keeps the popover open and marks the field instead of failing silently',
          'Bare domains and host:port take the configured protocol, so markdown exports an absolute link',
          'Open in a new window goes through a protocol allowlist plus noopener,noreferrer',
          'IME-safe Enter; stable data-link-* selectors for host CSS',
          'Headless: applyLink / removeLink / normalizeLinkHref / sanitizeLinkUrl are exported',
        ]}
        demo={
          <DemoBlock title="Link button in the toolbar" description="Put the caret inside a link and click the link icon — the address is prefilled and the whole link is retargeted.">
            <ToolbarDemo />
          </DemoBlock>
        }
        api={LINK_API}
      />

      <ComponentSection
        id="equations"
        title="Equations"
        description="KaTeX inline and block math. Insert from the toolbar More menu; click a formula to edit LaTeX in place (the document formula updates live; the popover is input-only). Typing $ / $$ never converts — dollar amounts stay text. Markdown round-trip uses $$."
        importName="EditorToolbar"
        serverImports="renderReportHtml"
        features={[
          'More → Inline equation / Block equation (no keyboard shortcut)',
          'Click formula → in-place KaTeX + LaTeX input below (Notion-style)',
          'Inline $$x$$ vs block newline-wrapped $$; single $ is never math',
          'SSR renderReportHtml emits .katex HTML (no NodeView required)',
        ]}
        demo={
          <DemoBlock
            title="Insert and edit"
            description="Use More → Inline / Block equation. Click a rendered formula: it stays in the page and updates as you type."
          >
            <MathDemo />
          </DemoBlock>
        }
        api={MATH_API}
        extra={
          <>
            <h4>{tx('公式控件的默认英文文案', 'English equation strings')}</h4>
            <ApiTable rows={MATH_LABELS_API} />
            <Snippet
              code={`editor.commands.insertInlineMath({ latex: 'E = mc^2' })
editor.commands.insertBlockMath({ latex: '\\\\sum x' })

// markdown on disk
// inline: $$E = mc^2$$
// block:
// $$
// \\\\frac{a}{b}
// $$`}
            />
          </>
        }
      />

      <ComponentSection
        id="charts"
        title="Charts"
        description="Data charts: HTML comment JSON + GFM table. Chart.js renders in the editor, preview, and reading page (SSR placeholder → client hydrate). Click a chart to edit config JSON and table source."
        importName="MarkdownWysiwygEditor, ReportContentWithCharts"
        serverImports="renderReportHtml"
        features={[
          'Author form: <!-- {"chartType":"line","x":"...","y":"..."} --> + table',
          'MVP types: line / bar / column / pie / donut / area; multi-config → tabs',
          'SSR emits data-type=chart placeholder; hydrate via ReportContentWithCharts',
          'Loose x/y column matching (e.g. 客单价 vs 客单价(元))',
        ]}
        demo={
          <>
            <DemoBlock
              title="Editor"
              description="Click a chart to edit JSON + Markdown table."
            >
              <ChartDemo />
            </DemoBlock>
            <DemoBlock
              title="SSR + hydrate"
              description="renderReportHtml placeholder, then Chart.js on the client."
            >
              <ChartSsrDemo />
            </DemoBlock>
            <DemoBlock
              title="Streaming rows"
              description="Table rows append; chart updates in place."
            >
              <ChartStreamingDemo />
            </DemoBlock>
          </>
        }
        api={[
          {
            name: 'chartType',
            desc: 'line | bar | column | pie | donut | area',
            type: 'string',
          },
          {
            name: 'x / y',
            desc: 'Column names (loose match against headers)',
            type: 'string',
          },
          {
            name: 'title / dataTime / height',
            desc: 'Chrome around the canvas',
            type: 'string | number',
            defaultVal: '—',
          },
        ]}
        extra={
          <Snippet
            code={`<!-- {"chartType": "line", "x": "date", "y": "close", "title": "Price"} -->
| date | close |
|------|------|
| 2024-01-01 | 100 |

// Reading page
import { renderReportHtml } from 'tiptap-markdown-react/server';
import { ReportContentWithCharts } from 'tiptap-markdown-react/reader';

const { html } = renderReportHtml(markdown);
<ReportContentWithCharts html={html} />`}
          />
        }
      />

      <ComponentSection
        id="interactive-tables"
        title="Interactive tables"
        description={tx('用 InteractiveTable 显示计算结果。通过 tableViews 注册视图后，读者和作者都能在正文中调整参数。', 'Show calculated results with InteractiveTable. Register tableViews to let readers and authors adjust inputs in the document.')}
        importName="InteractiveTable, InteractiveTablePanel"
        features={[
          tx('Markdown 保存原始表头和数据。计算规则与临时参数由应用管理。', 'Markdown keeps the original headings and data. The app manages calculations and temporary inputs.'),
          tx('独立面板和表格各有拖动手柄。拖动后导出 Markdown 可保留新位置。', 'Drag the panel and table separately and export Markdown to keep the new positions.'),
          tx('未注册视图时显示原表，独立面板自动隐藏。', 'Unregistered views keep the original table and hide standalone panels.'),
        ]}
        demo={<TripDemo />}
        api={INTERACTIVE_TABLE_API}
        extra={<p className="componentDesc">
          <a href="#/docs/interactive-tables">{tx('接入指南', 'Integration guide')}</a>
          {' · '}
          <a href="#/api?api-table-views">{tx('视图注册与回退', 'Registry and fallback')}</a>
        </p>}
      />

      <ComponentSection
        id="comment-anchors"
        title="Comment Anchors"
        description="Edit-session review annotations: map decoded comment segments onto text ranges as marks, render a block-left gutter, and report clicks. Read-only preview never renders comments; getMarkdown() strips all marks."
        importName="MarkdownWysiwygEditor, CommentPopover"
        features={[
          'Segments → text-range marks (commentMapper + overlap merge)',
          'Overlapping comments merge into data-comment-ids',
          'Gutter bubbles + active mark/block emphasis (--tmr-* variables)',
          'focusComment / nextComment ref methods; paste/drop strips marks',
        ]}
        demo={
          <DemoBlock
            title="Edit-session review"
            description="Click a highlighted span (or gutter) to open CommentPopover; sidebar buttons focus via ref methods. MarkdownPreview ignores comments."
          >
            <CommentAnchorDemo />
          </DemoBlock>
        }
        api={COMMENT_ANCHOR_API}
        refApi={COMMENT_REF_API}
      />

      <ComponentSection
        id="preview"
        title="MarkdownPreview"
        description="Read-only client-side preview using the same extensions and styles as the editor."
        importName="MarkdownPreview"
        features={[
          'Same rendering pipeline as the editor',
          'Built-in left outline: hover the ticks to expand, click to jump',
          'Syntax highlighting via lowlight',
          'Stable heading anchors for deep links',
          'Citation pills via [^n] + optional sources',
        ]}
        demo={
          <DemoBlock title="Client preview">
            <PreviewDemo />
          </DemoBlock>
        }
        api={PREVIEW_API}
      />

      <ComponentSection
        id="citations"
        title="Citations [^n]"
        description="Inline circular citation pills aligned with body text (not super/subscript). Library renders the marker; hosts mount Popover via renderCitation NodeView slot."
        importName="createCitationRef, type RenderCitation"
        features={[
          'Parses [^n] via CitationRef markdownTokenizer',
          'Mid-line accent-wash circular pills (CSS .citation-ref)',
          'renderCitation slot: wrap defaultDom with host Popover',
          'Data source lookup is 100% host-owned',
        ]}
        demo={
          <DemoBlock
            title="Citation pills + host Popover"
            description="Click a pill — the popover here is built on Radix; swap in your own implementation the same way."
          >
            <CitationDemo />
          </DemoBlock>
        }
        api={CITATION_API}
        extra={
          <Snippet
            code={`// Editor / Preview (NodeView)
<MarkdownPreview renderCitation={({ index, defaultDom }) => (
  <Popover trigger="click" content={lookup(index)}>{defaultDom}</Popover>
)} />

// SSR reader — import from /reader (no TableKit); host owns open state
import { ReportContentInteractive } from 'tiptap-markdown-react/reader';
const [active, setActive] = useState(null);
<ReportContentInteractive
  html={html}
  onCitationEnter={setActive}
  onCitationLeave={() => setActive(null)}
/>
{active && <Popover anchorEl={active.anchorEl}>{lookup(active.index)}</Popover>}`}
          />
        }
      />

      <ComponentSection
        id="report-content"
        title="ReportContent"
        description="Pass html from renderReportHtml(). The ./reader export draws the left outline; the ./server export is the static HTML shell."
        serverImports="ReportContent"
        features={[
          'Pure HTML injection with editorContent styles',
          './reader adds the same left outline as the editor',
          './server stays a static shell with no client code',
        ]}
        demo={
          <DemoBlock title="Static reader" description="Pre-rendered HTML sample — same output as renderReportHtml().">
            <ReportContentDemo />
          </DemoBlock>
        }
        api={REPORT_CONTENT_API}
      />

      <ComponentSection
        id="color-palette"
        title="ColorPalette"
        description="10×6 color matrix used inside EditorToolbar. Can be used standalone for custom color pickers."
        importName="ColorPalette"
        features={[
          'None row to clear color',
          'THEME brand swatches',
          'Accessible grid with checkmark on active color',
        ]}
        api={COLOR_PALETTE_API}
      />

      <ComponentSection
        id="render-html"
        title="renderReportHtml"
        description="Server-only function. Renders markdown to HTML + TOC without a browser or Tiptap Editor instance."
        serverImports="renderReportHtml"
        features={[
          'Pure function — runs in Server Components / ISR',
          'Stable slug anchors via makeTocGetId',
          'Returns { html, toc } — toc is the extracted outline',
        ]}
        extra={
          <Snippet
            code={`import { renderReportHtml } from 'tiptap-markdown-react/server';

const { html, toc } = renderReportHtml(markdown, {
  lockedTitles: ['Advanced Usage'],
  sources: [{ index: '1', url: 'https://…' }],
});`}
          />
        }
        api={RENDER_HTML_API}
      />
      <ArticleFooter page="components" />
    </DocsShell>
  );
}

function DemosPage() {
  const t = useT();
  const tx = useTx();
  const tocItems = DEMO_NAV.flatMap((g) =>
    g.items.map((i) => ({ id: i.id, label: i.label })),
  );
  return (
    <DocsShell
      toc={<PageToc page="demos" items={tocItems} />}
    >
      <div className="docsPageHead">
        <h1>{tx('演示', 'Demo')}</h1>
        <p>
          {tx(
            '按场景分组的交互示例。每个块都是可编辑、可检查的实时预览。',
            'Interactive examples grouped by scenario. Each block is a live preview you can edit and inspect.',
          )}
        </p>
      </div>

      <h2 className="demoGroupTitle">{t('Editing')}</h2>

      <DemoBlock
        anchor="demo-editor"
        title="WYSIWYG Editor"
        description="Full editor with toolbar. Content exports as Markdown."
      >
        <EditorDemo />
      </DemoBlock>
      <div className="propsNote">
        <h4>{t('Props 说明')}</h4>
        <p>
          <code>initialMarkdown</code>
          {tx('注入初始内容；', ' seeds content; ')}<code>onEditorReady</code>{' '}
          {tx('提供 Tiptap Editor 实例，供工具栏接线。', 'provides the Tiptap Editor for toolbar wiring.')}
        </p>
      </div>

      <DemoBlock
        anchor="demo-markdown-in"
        title="Paste / Drop / Import Markdown"
        description="Three built-in ways to get markdown into the editor — paste detection, .md file drop, and a toolbar file picker."
      >
        <MarkdownIngestDemo />
      </DemoBlock>
      <div className="propsNote">
        <h4>{t('Props 说明')}</h4>
        <p>
          {tx('粘贴检测与文件拖放默认开启——用 ', 'On by default — opt out with ')}
          <code>markdownPaste={'{false}'}</code> /{' '}
          <code>markdownFileDrop={'{false}'}</code>
          {tx(' 关闭。检测只看纯文本内容，所以从任何应用（Xcode、VS Code、备忘录）复制的 markdown 源码都会转换，而真正的富文本（Word / 网页）照常粘贴。导入按钮的文案随 ',
            '. Detection looks only at the plain-text content, so copying markdown source from any app (Xcode, VS Code, notes) converts, while real rich text (Word / web pages) pastes normally. The Import button follows ')}
          <code>TiptapConfigProvider</code>
          {tx('。', '.')}
        </p>
      </div>

      <DemoBlock
        anchor="demo-toolbar"
        title="Toolbar + Image Upload"
        description="The image button inserts an upload block — drop a file on it or click to pick; this demo reads files as data URLs and fakes progress (no backend)."
      >
        <ToolbarDemo />
      </DemoBlock>
      <div className="propsNote">
        <h4>{t('Props 说明')}</h4>
        <p>
          {tx('图片上传配置挂在编辑器上（', 'Image upload is configured on the editor (')}
          <code>imageUpload={'{ upload }'}</code>
          {tx(
            '，对齐官方 ImageUploadNode）：工具栏图片按钮 → 文档里出现拖拽 / 点选占位块 → 进度就地显示 → 全部成功后就地换图。旧的 ',
            ', official ImageUploadNode style): toolbar button → a drop/click block appears in the document → progress in place → replaced by the image when done. The legacy ',
          )}
          <code>onImageUpload</code>
          {tx('（工具栏直传）在编辑器未注册该扩展时仍可用。', ' toolbar path still works while the extension is not registered.')}
        </p>
      </div>

      <DemoBlock
        anchor="demo-codeblock"
        title="Code Block"
        description="Radix language dropdown — arrow keys work around the block. Backspace twice to delete."
      >
        <CodeBlockDemo />
      </DemoBlock>

      <DemoBlock
        anchor="demo-shortcuts"
        title="Shortcut panel"
        description="Keyboard FAB bottom-right opens the Yuque-style drawer: Format / Shortcut / Markdown trigger, three columns. Every row is a real binding — verified against the installed Tiptap extensions."
      >
        <EditorDemo />
      </DemoBlock>

      <div className="propsNote">
        <h4>{t('Props 说明')}</h4>
        <p>
          {tx('代码块文案随 ', 'Code block text follows ')}<code>TiptapConfigProvider</code>
          {tx('，切换时不用重建编辑器。', ' on MarkdownWysiwygEditor, including after a switch.')}
        </p>
      </div>

      <DemoBlock
        anchor="demo-equations"
        title="Equations"
        description="More menu inserts inline / block math. Click a formula to edit in place (input below, live KaTeX in the document). $24.4B stays text."
      >
        <MathDemo />
      </DemoBlock>
      <div className="propsNote">
        <h4>{t('Props 说明')}</h4>
        <p>
          {tx('无需额外 props。按钮文案随 ', 'No extra editor props. Button text follows ')}
          <code>TiptapConfigProvider</code>
          {tx('。命令：', '. Commands: ')}
          <code>insertInlineMath</code> / <code>insertBlockMath</code>.
        </p>
      </div>

      <TripDemo anchor="demo-interactive-tables" />

      <DemoBlock
        anchor="demo-charts"
        title="Charts"
        description="Comment + GFM table → Chart.js. Click to edit JSON and table. Multi chartType uses tabs."
      >
        <ChartDemo />
      </DemoBlock>
      <DemoBlock
        title="Streaming chart rows"
        description="Rows append every second; the chart updates without remount thrash."
      >
        <ChartStreamingDemo />
      </DemoBlock>

      <h2 className="demoGroupTitle">{t('Reading')}</h2>

      <DemoBlock
        anchor="demo-preview"
        title="Client Preview"
        description="MarkdownPreview renders the same markdown as the editor."
      >
        <PreviewDemo />
      </DemoBlock>
      <div className="propsNote">
        <h4>{t('Props 说明')}</h4>
        <p>
          {tx('给 ', 'Pass any markdown string to ')}<code>markdown</code>
          {tx(' 传任意 markdown 字符串即可。样式来自 ', '. Styles come from ')}
          <code>tiptap-markdown-react/style.css</code>.
        </p>
      </div>

      <DemoBlock
        anchor="demo-equations-ssr"
        title="SSR equations"
        description="renderReportHtml emits KaTeX HTML so reading pages work without the editor NodeView."
      >
        <MathSsrDemo />
      </DemoBlock>
      <div className="propsNote">
        <h4>{t('Props 说明')}</h4>
        <p>
          {tx('与编辑器演示同一份 markdown。已引入 ', 'Same markdown as the editor demo. Hosts already importing ')}
          <code>tiptap-markdown-react/style.css</code>
          {tx(' 的宿主自带 KaTeX 字体与样式。', ' get KaTeX fonts/styles.')}
        </p>
      </div>

      <DemoBlock
        anchor="demo-charts-ssr"
        title="SSR charts"
        description="renderReportHtml emits chart placeholders; ReportContentWithCharts hydrates Chart.js on the client."
      >
        <ChartSsrDemo />
      </DemoBlock>

      <DemoBlock
        anchor="demo-citations"
        title="Citation pills"
        description="[^n] becomes a mid-line circular number. Host mounts Popover via renderCitation NodeView slot — library never owns your source schema."
      >
        <CitationDemo />
      </DemoBlock>
      <div className="propsNote">
        <h4>{t('Props 说明')}</h4>
        <p>
          {tx('传 ', 'Pass ')}
          <code>renderCitation={'{({ index, defaultDom }) => …}'}</code>
          {tx(' 来包住每个圆标；按 ', ' to wrap each pill. Look up your own data by ')}
          <code>index</code>
          {tx(' 查自己的数据。可选的 ', '. Optional ')}
          <code>sources</code>
          {tx(' 只负责把 url/title 挂到节点上。', ' only attaches url/title onto nodes.')}
        </p>
      </div>

      <DemoBlock
        anchor="demo-citations-ssr"
        title="SSR reader + citations"
        description="renderReportHtml produces static pills; click a pill — CitationInteractive emits enter/leave, host owns the Popover. Inner <a> does not navigate (pointer-events:none); use the panel link."
      >
        <CitationSsrDemo />
      </DemoBlock>
      <div className="propsNote">
        <h4>{t('Props 说明')}</h4>
        <p>
          {tx('用 ', 'Use ')}
          <code>ReportContentInteractive</code>
          {tx('，或组合 ', ' or compose ')}
          <code>ReportContent</code> + <code>CitationInteractive</code>
          {tx('。只有点击事件：', '. Click only: ')}
          <code>onCitationEnter(ctx)</code> / <code>onCitationLeave()</code>
          {tx('。Popover 请渲染在内容树之外。', '. Render your Popover outside the content tree.')}
        </p>
      </div>

      <DemoBlock
        anchor="demo-markdown-out"
        title="Markdown Output"
        description="Edit on the left — live Markdown export on the right."
      >
        <MarkdownOutputDemo />
      </DemoBlock>
      <div className="propsNote">
        <h4>{t('Props 说明')}</h4>
        <p>
          {tx('调用 ', 'Call ')}<code>ref.getMarkdown()</code>
          {tx('，或订阅编辑器的 ', ' or subscribe to editor ')}
          <code>update</code>
          {tx(' 事件。', ' events.')}
        </p>
      </div>

      <h2 className="demoGroupTitle">{t('Navigation')}</h2>

      <DemoBlock
        anchor="demo-toc"
        title="Table of Contents"
        description="Headings show as ticks on the editor’s left edge. Hover to expand, click to jump."
      >
        <EditorTocDemo />
      </DemoBlock>
      <div className="propsNote">
        <h4>{t('Props 说明')}</h4>
        <p>
          <code>toc</code>
          {tx(
            ' 默认打开。没有标题或宽度小于 768px 时不显示。传 false 可关掉。',
            ' is on by default. Hidden when there are no headings or the width is under 768px. Pass false to turn it off.',
          )}
        </p>
      </div>

      <h2 className="demoGroupTitle">{t('Theming')}</h2>

      <DemoBlock
        anchor="demo-theme"
        title="CSS Variables"
        description="Override --tmr-accent and other tokens without forking."
        controls={
          <p className="demoControlHint">
            Use the color picker above the editor to change accent live.
          </p>
        }
      >
        <ThemeDemo />
      </DemoBlock>
      <div className="propsNote">
        <h4>{t('Props 说明')}</h4>
        <p>
          {tx('在包裹元素上设置 CSS 变量即可。完整的 --tmr-* 清单见 API 页。', 'Set CSS variables on a wrapper element. See the API page for the full --tmr-* list.')}
        </p>
      </div>
      <ArticleFooter page="demos" />
    </DocsShell>
  );
}

function ApiPage() {
  const t = useT();
  const tx = useTx();
  const tocItems = [
    { id: 'api-playground', label: tx('试用 renderReportHtml', 'Try renderReportHtml') },
    { id: 'api-client', label: t('Client exports') },
    { id: 'api-server', label: t('Server exports') },
    { id: 'api-theme', label: t('CSS variables') },
  ];
  return (
    <DocsShell toc={<PageToc page="api" items={tocItems} />}>
      <div className="docsPageHead">
        <h1>{tx('API 参考', 'API')}</h1>
        <p>{tx('props、ref 方法、工具函数与主题变量的完整参考。', 'Complete reference for props, ref methods, utility functions, and theming tokens.')}</p>
      </div>

      <RenderPlayground />

      <section id="api-client" className="apiSection">
        <h2>tiptap-markdown-react</h2>
        <h3 id="api-wysiwyg-editor">MarkdownWysiwygEditor</h3>
        <ApiTable rows={EDITOR_API} />
        <p className="componentDesc">
          {tx('Markdown 导入是内建的：', 'Markdown ingestion is built in: ')}
          <code>markdownPaste</code>
          {tx(' 转换粘贴的 markdown 文本（对纯文本内容做启发式判断；Shift+粘贴与代码块原样保留），',
            ' converts pasted markdown text (heuristic on the plain-text content; Shift+paste and code blocks are left untouched), ')}
          <code>markdownFileDrop</code>
          {tx(' 经拖放或文件粘贴收 ', ' accepts ')}
          <code>.md</code> / <code>.markdown</code>
          {tx(' 文件，主栏 ', ' files via drag-drop or file paste, and ')}
          <code>EditorToolbar</code>
          {tx(' 自带 ', ' ships an ')}<em>{tx('导入', 'Import')}</em>
          {tx('下拉，文案随 ', ' dropdown whose text follows ')}
          <code>TiptapConfigProvider</code>
          {tx('，本地读取 ', ' and reads ')}<code>.md</code>
          {tx(' 并把其他文件交给 ', ' and hands any other file to ')}
          <code>onImportDocument</code>
          {tx('。传 ', '. Pass ')}
          <code>importMenuItems</code>
          {tx(' 拆分格式。底层扩展 ', ' to split formats. The underlying extensions ')}
          <code>MarkdownPaste</code> / <code>MarkdownFileDrop</code>
          {tx(' 已导出，供自建管线使用。', ' are exported for custom pipelines.')}
        </p>
        <h4 id="api-ref-methods">{tx('ref 方法', 'Ref methods')}</h4>
        <ApiTable rows={EDITOR_REF_API} />

        <h3 id="api-editor-toolbar">EditorToolbar</h3>
        <ApiTable rows={TOOLBAR_API} />
        <p className="componentDesc">
          {tx('更多菜单含 ', 'More menu includes ')}<em>{tx('行内公式', 'Inline equation')}</em> / <em>{tx('块级公式', 'Block equation')}</em>
          {tx('。点击已渲染的公式可原位编辑 LaTeX。按钮文案随 ', '. Click a rendered formula to edit LaTeX in place. Button text follows ')}
          <code>TiptapConfigProvider</code>.
        </p>
        <ApiTable rows={MATH_LABELS_API} />

        <h3 id="api-equations">{tx('公式', 'Equations')}</h3>
        <p className="componentDesc">
          {tx('公式内置于 ', 'Math lives in ')}<code>baseExtensions</code>
          {tx('（编辑器、预览与 SSR 共用）。Markdown 只认 ', ' (editor, preview, and SSR). Markdown uses ')}
          <code>$$</code>
          {tx('；单个 ', '; a single ')}<code>$</code>
          {tx(' 永远是美元符号，没有键入快捷方式。', ' is always a dollar sign. There is no typing shortcut.')}
        </p>
        <ApiTable rows={MATH_API} />

        <h3 id="api-interactive-tables">InteractiveTable / InteractiveTablePanel</h3>
        <p className="componentDesc">
          {tx('主入口与 /reader 均导出这两个组件。', 'Both components are available from the main and /reader entries.')}
          {' '}<a href="#/docs/interactive-tables">{tx('查看用法', 'Read the guide')}</a>
        </p>
        <ApiTable rows={INTERACTIVE_TABLE_API} />

        <h3 id="api-table-views">TableViews / TableViewProps</h3>
        <p className="componentDesc">
          {tx('把同一份 tableViews 传给 MarkdownWysiwygEditor、MarkdownPreview 和 ReportContentWithCharts。注册的组件会收到 config、columns、rows 和 fallback。', 'Pass the same tableViews to MarkdownWysiwygEditor, MarkdownPreview and ReportContentWithCharts. Registered components receive config, columns, rows and fallback.')}
        </p>
        <ApiTable rows={TABLE_VIEW_API} />

        <h3 id="api-markdown-preview">MarkdownPreview</h3>
        <ApiTable rows={PREVIEW_API} />

        <h3 id="api-citations">{tx('引用标注', 'Citations')}</h3>
        <p className="componentDesc">
          <code>[^n]</code>
          {tx(' 被解析成行内圆形圆标。编辑器 / 预览经 ', ' is parsed into a mid-line circular pill. Mount host UI with ')}
          <code>renderCitation</code>
          {tx('（NodeView）挂宿主 UI，SSR HTML 则经 ', ' on the editor/preview (NodeView), or ')}
          <code>onCitationEnter</code> / <code>onCitationLeave</code>
          {tx('（配合 ', ' on SSR HTML via ')}
          <code>CitationInteractive</code>
          {tx('）。同样按 ', '). Same ')}<code>index</code>
          {tx(' 查数据；阅读页的开合状态归宿主。库不定义你的来源 schema。', ' lookup; reader open state is host-owned. The library does not define your source schema.')}
        </p>
        <ApiTable rows={CITATION_API} />
        <h4 id="api-citation-interactive">CitationInteractive</h4>
        <ApiTable rows={CITATION_INTERACTIVE_API} />

        <h3 id="api-report-content">ReportContent</h3>
        <ApiTable rows={REPORT_CONTENT_API} />

        <h3 id="api-color-palette">ColorPalette</h3>
        <ApiTable rows={COLOR_PALETTE_API} />

        <h3 id="api-utilities">{tx('工具函数', 'Utilities')}</h3>
        <p className="componentDesc">
          {tx('可从 ', 'Tool functions you can import directly from ')}
          <code>tiptap-markdown-react</code>
          {tx(' 直接导入的工具函数：自定义滚动行为、程序化插入 markdown、生成目录锚点。',
            '. Use them for custom scroll behavior, programmatic markdown insertion, and TOC anchor generation.')}
        </p>

        <h4 id="api-scroll-to-heading">scrollToTocHeading</h4>
        <p className="componentDesc">
          {tx('平滑滚动到由 ', 'Smooth-scroll to a heading identified by its ')}
          <code>data-toc-id</code>
          {tx(' 属性标记的标题。用 ', ' attribute. Uses ')}
          <code>requestAnimationFrame</code>
          {tx(' + easeOutCubic，而非浏览器 ', ' + easeOutCubic instead of browser ')}
          <code>scrollIntoView()</code>
          {tx('——后者在 Chrome 的 flex + overflow 嵌套容器里会静默失效。尊重 ',
            ', which silently fails inside flex + overflow nested containers in Chrome. Respects ')}
          <code>prefers-reduced-motion: reduce</code>
          {tx('。', '.')}
        </p>
        <ApiTable rows={SCROLL_TO_TOC_HEADING_API} />

        <h4 id="api-insert-markdown">insertMarkdown</h4>
        <p className="componentDesc">
          {tx('在光标处程序化插入一段 markdown。可选的 ', 'Programmatically insert a markdown string at the cursor position. Optional ')}
          <code>sources</code>
          {tx(' 会在插入前富化 ', ' enriches ')}<code>[^n]</code>
          {tx('。省略 sources 时等价于 ', ' before insert. Equivalent to ')}
          <code>editor.chain().focus().insertContent(md, {'{'}contentType:'markdown'{'}'}).run()</code>。
        </p>
        <ApiTable rows={INSERT_MARKDOWN_API} />

        <h4 id="api-markdown-helpers">{tx('目录与 Markdown 工具函数', 'TOC / Markdown helpers')}</h4>
        <ApiTable rows={TOC_UTIL_API} />
      </section>

      <section id="api-server" className="apiSection">
        <h2>tiptap-markdown-react/server</h2>
        <h3 id="api-render-report-html">renderReportHtml(markdown, lockedTitlesOrOptions?)</h3>
        <ApiTable rows={RENDER_HTML_API} />
        <Snippet
          code={`import {
  renderReportHtml,
  ReportContent,
  extractToc,
  makeTocGetId,
  baseExtensions,
} from 'tiptap-markdown-react/server';

// legacy: second arg is lockedTitles[]
renderReportHtml(markdown, ['Advanced Usage']);

// with citations:
renderReportHtml(markdown, {
  lockedTitles: ['Advanced Usage'],
  sources: [{ index: '1', url: 'https://…' }],
});`}
        />
      </section>

      <section id="api-theme" className="apiSection">
        <h2>{tx('CSS 变量 (--tmr-*)', 'CSS variables (--tmr-*)')}</h2>
        <p className="componentDesc">
          {tx('在编辑器或阅读器的任意祖先上覆盖。先引入 ', 'Override on any ancestor of the editor or reader. Import ')}
          <code>tiptap-markdown-react/style.css</code>
          {tx('。', ' first.')}
        </p>
        <ApiTable rows={THEME_VARS} />
      </section>
      <ArticleFooter page="api" />
    </DocsShell>
  );
}

function MissingPage() {
  const tx = useTx();
  return (
    <div className="missingPage">
      <span className="missingCode">404</span>
      <h1>{tx('找不到这篇文档', 'Page not found')}</h1>
      <p>{tx('当前地址没有对应的文档。', 'There is no document at this address.')}</p>
      <code>{window.location.hash || '/'}</code>
      <div className="missingActions">
        <button type="button" onClick={openDocSearch}>{tx('搜索文档', 'Search docs')}</button>
        <a href="#/docs/quickstart">{tx('快速开始', 'Quickstart')}</a>
        <a href="#/api">{tx('API 参考', 'API reference')}</a>
        <a href="#/changelog">{tx('更新日志', 'Changelog')}</a>
      </div>
    </div>
  );
}

const icpFilingNumber = import.meta.env.VITE_ICP_RECORD?.trim();
const publicSecurityFilingNumber = import.meta.env.VITE_PUBLIC_SECURITY_RECORD?.trim();
const publicSecurityFilingCode = publicSecurityFilingNumber?.match(/^\S+公网安备(\d{14})号$/)?.[1];

function Documentation() {
  const { page, anchor, section } = useHashRoute();
  const { lang } = useLang();
  const tx = useTx();
  const guide = page === 'guide' ? guides.find((item) => item.slug === anchor) : undefined;
  const missing = page === 'not-found' || (page === 'guide' && !guide);
  const titles = {
    home: tx('快速开始', 'Quickstart'), components: tx('组件', 'Components'),
    demos: tx('交互演示', 'Demos'), api: tx('API 参考', 'API reference'),
    archive: tx('历史版本', 'Version archive'),
    changelog: tx('更新日志', 'Changelog'), guide: guide?.title[lang],
    'not-found': tx('找不到这篇文档', 'Page not found'),
  };

  useEffect(() => {
    document.title = (missing ? titles['not-found'] : titles[page]) + tx(' · MDKit 文档', ' · MDKit Docs');
  }, [lang, page, guide, missing]);

  useEffect(() => {
    const target = section ? document.getElementById(section) : null;
    if (!target) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [page, anchor, section]);

  return (
    <div className="site">
      <TopNav active={page} />
      {missing ? <DocsShell><MissingPage /></DocsShell> : <>
        {page === 'home' && (
          <DocsShell toc={<PageToc page="home" items={quickstartSections.map((s) => ({ id: s.id, label: tx(s.label, s.en) }))} />}>
            <Quickstart />
            <ArticleFooter page="home" />
          </DocsShell>
        )}
        {page === 'archive' && (
          <DocsShell toc={<PageToc page="archive" items={archiveSections.map((s) => ({ id: s.id, label: tx(s.label, s.en) }))} />}>
            <VersionArchive />
          </DocsShell>
        )}
        {page === 'guide' && guide && (
          <DocsShell toc={<PageToc page="guide" items={guide.sections.map((s) => ({ id: s.id, label: s.title[lang] }))} />}>
            <GuideArticle slug={guide.slug} />
            <ArticleFooter page="guide" slug={guide.slug} />
          </DocsShell>
        )}
        {page === 'components' && <ComponentsPage />}
        {page === 'demos' && <DemosPage />}
        {page === 'api' && <ApiPage />}
        {page === 'changelog' && <DocsShell><Changelog /><ArticleFooter page="changelog" /></DocsShell>}
      </>}
      {(icpFilingNumber || publicSecurityFilingCode) && (
        <footer className="siteFiling" lang="zh-CN">
          {icpFilingNumber && <a href="https://beian.miit.gov.cn/">{icpFilingNumber}</a>}
          {publicSecurityFilingCode && (
            <a href={`https://beian.mps.gov.cn/#/query/webSearch?code=${publicSecurityFilingCode}`}>
              <img src={publicSecurityFilingIcon} alt="" width={18} height={18} />
              {publicSecurityFilingNumber}
            </a>
          )}
        </footer>
      )}
    </div>
  );
}

export function App() {
  return (
    <LangProvider>
      <MarkdownLangBridge><Documentation /></MarkdownLangBridge>
    </LangProvider>
  );
}

/** 把站点自身的语言状态接到组件库的全局入口上。 */
function MarkdownLangBridge({ children }: { children: ReactNode }) {
  const { lang } = useLang();
  return <TiptapConfigProvider locale={lang}>{children}</TiptapConfigProvider>;
}
