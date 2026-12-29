'use client';

// 副作用：增强 Editor.insertContent / getMarkdown 的 @tiptap/markdown 类型。
import '@tiptap/markdown';
// KaTeX 样式会打进 dist/style.css 与 dist/style-inline.css。版权与许可全文见
// THIRD_PARTY_LICENSES.md 第 4 节；字体的 OFL 全文同时落在 dist/fonts/OFL.txt。
import 'katex/dist/katex.min.css';
import './styles/math.css';
import './styles/chart.css';

// ── 编辑器 / 预览 ──
export {
  MarkdownWysiwygEditor,
  type FindBarOffset,
  type ImageResizeOptions,
  type MarkdownWysiwygEditorHandle,
  type MarkdownWysiwygEditorProps,
} from './components/MarkdownWysiwygEditor';
export type { TocRailBox } from './components/EditorToc';
export {
  MarkdownPreview,
  type MarkdownPreviewProps,
} from './components/MarkdownPreview';
export {
  TiptapConfigProvider,
  type TiptapConfigProviderProps,
} from './components/TiptapConfigProvider';

// ── 工具栏 / 色板 ──
export {
  EditorToolbar,
  type EditorToolbarProps,
  type ExtraToolbarItem,
  type FullscreenTarget,
  type ImportDocumentContext,
  type ImportDocumentProgress,
  type ImportDocumentResult,
  type ImportMenuItem,
} from './components/EditorToolbar';
export {
  defaultToolbarGroups,
  type ToolbarGroup,
  type ToolbarItemId,
  type ToolbarSlot,
} from './toolbarLayout';
export { ColorPalette, type ColorPaletteProps } from './components/ColorPalette';
export { CodeBlockView } from './components/CodeBlockView';
export {
  FindReplaceBar,
  type FindReplaceBarProps,
} from './components/FindReplaceBar';
export {
  VersionHistoryPanel,
  type DocumentVersion,
  type HistoryButtonOffset,
  type VersionHistoryPanelProps,
} from './components/VersionHistoryPanel';
export { LinkPopover, type LinkPopoverProps } from './components/LinkPopover';
// ── 悬停 / 点击就地交互（编辑器已内置；自建 Editor 管线可单独挂载） ──
export {
  ImageAlignTools,
  type ImageAlignToolsProps,
} from './components/ImageAlignTools';
export {
  TableHandles,
  type TableHandlesProps,
} from './components/TableHandles';
export {
  MathEditingLayer,
  type MathEditingLayerProps,
} from './components/MathEditingLayer';

// ── 链接编辑（浮层背后的命令；宿主自绘 UI 或无头流程可直接用） ──
export {
  applyLink,
  canSetLink,
  isLinkActive,
  normalizeLinkHref,
  openLinkUrl,
  readLinkHref,
  removeLink,
  sanitizeLinkUrl,
} from './linkEditing';

// ── 只读静态正文（阅读页请改从 ./reader 引入，避免与 ./server 重复注册 TableKit） ──
export { ReportContent, type ReportContentProps } from './ReportContent';
export {
  CitationInteractive,
  type CitationInteractiveProps,
} from './components/CitationInteractive';
export {
  ReportContentInteractive,
  type ReportContentInteractiveProps,
} from './components/ReportContentInteractive';

// ── 扩展（供组合 extraExtensions 或自建管线） ──
export {
  baseExtensions,
  blockIdBackfill,
  blockIdExtension,
  lowlight,
  pureCodeBlock,
  pureImage,
  pureChart,
  reportChart,
} from './extensions';
export { createChart } from './chart/createChart';
export { prepareChartMarkdown } from './chart/prepareChartMarkdown';
export { serializeChartPayload } from './chart/serialize';
export type {
  ChartConfig,
  ChartColumn,
  ChartPayload,
  ChartTheme,
  MvpChartType,
} from './chart/types';
export { ChartMount, mountChartsInContainer } from './components/ChartMount';
export {
  ReportContentWithCharts,
  type ReportContentWithChartsProps,
} from './components/ReportContentWithCharts';
export { CitationRef } from './CitationRef';
export { ImportPlaceholder } from './importPlaceholder';
export {
  ImageUploadNode,
  hasImageUpload,
  type ImageUploadConfig,
  type ImageUploadFn,
  type ImageUploadOptions,
} from './imageUpload';
export { createCitationRef } from './createCitationRef';
export type {
  RenderCitation,
  RenderCitationContext,
  CitationEnterContext,
  OnCitationEnter,
  OnCitationLeave,
} from './citationTypes';
export {
  findCitationRefElement,
  readCitationAttrs,
} from './citationDom';
export {
  applyCitationSources,
  enrichMarkdownCitations,
  extractFootnoteSources,
  type ExtractedFootnotes,
  type SourceRef,
} from './citationUtils';
export { stabilizeMarkdown } from './stabilizeMarkdown';
export { resetImageSize } from './resetImageSize';
export {
  isImageAlignActive,
  setImageAlign,
  setImageAlignAt,
} from './imageAlign';
export { setImageCaption, setImageCaptionAtPos } from './imageCaption';
export { setImageCrop, setImageCropAtPos } from './imageCrop';
export {
  imageMarkdownTokenizer,
  imageParseMarkdown,
  imageRenderMarkdown,
  normalizeImageAlign,
  normalizeImageCaption,
  normalizeImageCrop,
  type ImageAlign,
  type ImageCrop,
  type ImageSizeAttrs,
} from './imageMarkdown';
export { MarkdownPaste, looksLikeMarkdown } from './markdownPaste';
export { MarkdownFileDrop } from './markdownFileDrop';

// ── 目录工具 / 类型 ──
export { extractToc, type TocItem } from './toc/extractToc';
export { makeTocGetId } from './toc/tocSlug';
export { scrollToTocHeading } from './toc/scrollToTocHeading';

// ── 界面语言（组件内置中/英，宿主传 locale） ──
export type { LocaleCode } from './i18n';

// ── 评论锚定（编辑态专属） ──
export { CommentMark, type CommentMarkOptions, type CommentInterval } from './commentAnchor/CommentMark';
export {
  mapCommentAnchors,
  mergeCommentIntervals,
  blockTextHash,
  type CommentSegment,
  type CommentAnchorInput,
  type CommentAnchorResult,
  type CommentAnchorStatus,
  type CommentRange,
} from './commentAnchor/commentMapper';
export {
  commentAnchorPlugin,
  commentAnchorExtension,
  commentAnchorPluginKey,
  stripCommentAnchorMarks,
  COMMENT_ACTIVE_META,
  COMMENT_CLICK_META,
  COMMENT_GUTTER_META,
  type CommentAnchorPluginOptions,
  type CommentAnchorPluginState,
  type CommentGutterPayload,
} from './commentAnchor/commentAnchorPlugin';
export {
  applyCommentAnchorsToEditor,
  collectCommentIds,
  commentRangesById,
  focusComment,
  nextComment,
} from './commentAnchor/commentAnchorController';
export { CommentPopover, type CommentPopoverProps } from './commentAnchor/CommentPopover';
export type {
  CommentRef,
  CommentClickPayload,
  RenderComment,
  RenderCommentContext,
} from './commentAnchor/commentTypes';

// ── 其它 ──
export { useIsMobile } from './hooks/useIsMobile';
export * from './icons';

export { insertMarkdown } from './insertMarkdown';
export {
  cjkEmphasisHook,
  getCjkEmphasisMarked,
} from './cjkEmphasis';
export { findRangeByAnchor, type AnchorRange } from './anchorRange';
export {
  getMarkdownForRange,
  type GetMarkdownForRangeOptions,
  type MarkdownRange,
} from './markdownRange';
export { normalizeMarkdown } from './normalizeMarkdown';

// ── 块 ID（身份层基础，RFC §7.1-7.2）──
export { BlockIdMarkdown } from './blockId/BlockIdMarkdown';
export {
  BLOCK_ID_ATTR,
  BLOCK_ID_LINE_RE,
  createBlockId,
  formatBlockIdLine,
  normalizeBlockId,
  readBlockIdLine,
  stripBlockIdComments,
} from './blockId/id';
export { BLOCK_ID_BACKFILL_META } from './blockId/uniqueId';
export { blockIdTopLevelTypes } from './extensions';

// ── 分章（纯函数，RFC §7.3-7.4）──
export { splitIntoChapters } from './chapters/splitIntoChapters';
export { serializeChapterMarkdown } from './chapters/chapterMarkdown';
export {
  alignChapters,
  type ChapterBaseline,
  type ChapterDraft,
  type ChapterDelta,
} from './chapters/alignChapters';
export {
  PENDING_ANCHOR_CLASS,
  type PendingAnchor,
} from './pendingAnchor';
export { ParagraphStyles, type ParagraphStylesOptions } from './paragraphStyles';
export { replaceRangeWithMarkdown, type ReplaceRangeOptions } from './replaceRange';
export { FIND_DEBOUNCE_MS, runFindCommand } from './findReplace';
export { selectionKind, type SelectionKind } from './selectionKind';

// ── 斜杠菜单（键入 / 唤起块级插入弹窗） ──
export { SlashMenu, type SlashMenuOptions } from './slashMenu/SlashMenuExtension';
export {
  createDefaultSlashMenuItems,
  filterSlashItems,
} from './slashMenu/items';
export { insertSlashMarkdown } from './slashMenu/insertSlashMarkdown';
export type { SlashMenuItem } from './slashMenu/types';

// ── 快捷键抽屉（键位 + Markdown 写法对照） ──
export { ShortcutPanel } from './shortcuts/ShortcutPanel';
export { buildShortcutGroups } from './shortcuts/types';
export type { ShortcutEntry, ShortcutGroup } from './shortcuts/types';

// ── 常用 Tiptap 类型（宿主无需再安装 / import @tiptap/*） ──
export type { Editor } from '@tiptap/react';
export type { JSONContent } from '@tiptap/core';
// 必须**从类型上**再导出一次 @tiptap/markdown 的东西：文件顶部那个副作用 import 只保证
// 库自身编译时带上 `Editor.getMarkdown` 的 module augmentation，vite-plugin-dts 不会把它
// 写进 dist/index.d.ts，于是宿主那边 `editor.getMarkdown()` 报「属性不存在」。
// 类型再导出会让 TS 加载该模块的声明，augmentation 才跟着生效。
export type { MarkdownManager } from '@tiptap/markdown';
// 查找替换扩展同样再导出：宿主自建管线（extraExtensions / 自组 extensions）时不必再装一次
// @tiptap/extension-find-and-replace，拿到的也是与本组件注册的同一份（单例 schema）。
export { default as FindAndReplace } from '@tiptap/extension-find-and-replace';
export type {
  FindAndReplaceOptions,
  FindAndReplaceStorage,
  SearchResult as FindSearchResult,
} from '@tiptap/extension-find-and-replace';
export { readTableViewConfig } from './tableView/config';
export type { TableViewConfig, TableViewProps, TableViews } from './tableView/types';
export { InteractiveTable } from './interactiveTable/InteractiveTable';
export { InteractiveTablePanel } from './interactiveTable/InteractiveTablePanel';
export type {
  InteractiveTableCell,
  InteractiveTableControls,
  InteractiveTableField,
  InteractiveTableProps,
  InteractiveTableRow,
} from './interactiveTable/types';
