# 架构与代码地图

## 三个入口（产物级边界）

| 入口 | 定位 | 关键约束 |
| --- | --- | --- |
| `src/index.ts`（`tiptap-markdown-react`） | 编辑器 / 工具栏 / 实时预览 | 加载 `TableKit` |
| `src/server.ts`（`./server`） | RSC/ISR 的 `renderReportHtml` + 纯工具导出 | 不含 `'use client'` 代码、无浏览器 API 硬依赖；`ReportContent` 是 RSC 兼容的 React 组件（仍需 React peer）。也加载 `TableKit` |
| `src/reader.ts`（`./reader`） | 客户端阅读页水合 | **不 import `./extensions`**——`.` 与 `./server` 在模块加载时都会 `jsonID("cell")`，同一 JS realm 双载会抛 `Duplicate use of selection JSON ID cell` |

入口头的注释写了完整机制，改入口前先读。

## base / 增强分层（`src/extensions.ts`）

`baseExtensions` 是「内容 schema 级」扩展集：纯节点/标记定义，**不含 React NodeView 与键盘绑定**，被编辑器、预览、server 三处共用（server bundle 不能进 React 代码）。

关键规则（详见 `extensions.ts` 头注释）：CodeBlock / Image / CitationRef 会被客户端增强，**不放进 base**——否则编辑器追加增强版会和 base 纯版同名冲突（`Duplicate extension names`）。base 不含它们，由调用方注入：编辑器/预览注增强版，server 注纯版（`pureCodeBlock` / `pureImage` / `pureChart`）。

`InlineCode` 特意 `excludes: ''`：StarterKit 默认的 Code 禁止与其他 mark 共存，会在 `**bold \`code\` bold**` 导入时抛 RangeError。

## 共享 tokenizer

markdown 没有原生语法的样式（图片缩放/对齐/图注、段落对齐缩进行高、颜色字号）序列化为行内 HTML。解析端由**自建 tokenizer 认领整段标签**（先于 `window.DOMParser` 路径），内层再交回 inline lexer——这样 SSR（无 DOMParser）也能还原，且标签内的 `**加粗**` 等照常解析。相关序列化器都写在对应功能文件里（`imageMarkdown.ts`、`paragraphMarkdown.ts`、`paragraphStyles.ts`、`math.ts`、`detailsMarkdown.ts`），认领逻辑集中在 `extensions.ts`。

## 交互表格与独立面板

[TableViewExtension.ts](../src/tableView/TableViewExtension.ts) 在共享 schema 中定义两个原子块。Markdown 中的单行 JSON 注释决定块类型，位置由块在文档中的顺序决定。

| 注释 | 节点及保存内容 | 未挂载组件时 |
| --- | --- | --- |
| `<!-- {"tableView":"inventory","group":"stock"} -->` | `tableView` 只绑定紧随其后的一张 GFM 表，可隔空行。保存注释与表格源码，保留表格子节点供静态渲染 | 显示带原始格式的表格，缺表时隐藏 |
| `<!-- {"tableView":"filters","group":"stock","standalone":true} -->` | `tableViewPanel` 是叶节点，只保存注释。组件收到空的 `columns` 和 `rows` | 隐藏面板，后续表格独立处理 |

[config.ts](../src/tableView/config.ts) 校验 v1 配置，省略版本时采用 1。顶层出现 `standalone` 就保留独立节点，即使值有误也不会吞掉后表。只有 `true` 能启用面板。混用图表字段、未知顶层字段和不支持的版本都会触发回退。

- **编辑器和预览**使用 `withTableView` 增强节点。[TableViewNode.tsx](../src/tableView/TableViewNode.tsx) 从 Context 读取 `tableViews`，保留 `NodeViewContent` 接收原表，富文本复制和粘贴时携带表格源码。
- **服务端和阅读器**先由 `renderReportHtml` 输出原表和挂载点。[TableViewMount.tsx](../src/tableView/TableViewMount.tsx) 在 `ReportContentWithCharts` 内通过 Portal 挂载组件，沿用宿主 Context，无需加载编辑器。
- **同一份 HTML 的重渲染**由 [ReaderReportContent](../src/components/ReaderReportContent.tsx) 按 `html` 复用 `dangerouslySetInnerHTML` 对象。React 19 在对象引用变化时会重写正文，移除图表和面板的挂载点。更改外层属性、试算状态或上下文时要保留输入焦点，切换正文后才重新查找挂载点。
- **组件选择与回退**由 [TableViewRenderer.tsx](../src/tableView/TableViewRenderer.tsx) 负责。它只查找注册表自身的键，向组件传入纯文本表头和行。注册缺失、组件等待加载、返回空内容或渲染报错时，原表仍可阅读。每个视图独立处理异常。
- **受控组件**由 [InteractiveTable](../src/interactiveTable/InteractiveTable.tsx) 和 [InteractiveTablePanel](../src/interactiveTable/InteractiveTablePanel.tsx) 提供。宿主负责解释 `group`、`part` 和 `options`，校验数据并共享计算状态。`variant="heatmap"` 只给正文数据格着色，宿主按统一尺度提供 `heat`（−1 到 1）。`current` 从零计数，排除表头、行标题和表尾。

## `src/` 顶层文件速查

按职责分组（`.test.ts(x)` 同名配对，未列出）：

- **入口与组装**：`index.ts`（导出面，~69 个导出）、`server.ts`、`reader.ts`、`extensions.ts`（baseExtensions + 共享 lowlight）
- **编辑器组件**：`components/MarkdownWysiwygEditor.tsx`（主组件）、`MarkdownPreview.tsx`、`ReportContent.tsx`（server 用）、`components/ReaderReportContent.tsx` 等；`components/TiptapConfigProvider.tsx`（全局语言入口，组件不再各自收 `locale`）
- **工具栏**：`toolbarLayout.ts`（`groups` / `hidden` 解析）、`components/EditorToolbar.tsx`、`components/toolbarBody.tsx`、`components/toolbarChrome.tsx`、`ColorPalette.tsx`、`LinkPopover.tsx`、`components/FindReplaceBar.tsx`（可与 `findReplace.ts` 配合）
- **编辑器就地交互**：`components/TableHandles.tsx`（表格悬停手柄）、`ImageAlignTools.tsx`（图片对齐 / 裁剪 / 图注）、`MathEditingLayer.tsx`（公式点击编辑）、`BlockDragHandle.tsx`（块拖拽）。前三者由 `MarkdownWysiwygEditor` 挂载，并从 `index.ts` 导出给自建 Editor 管线；`EditorToolbar` 不再挂它们。
- **功能域目录**（`src/<域>/`，各自带 Extension + 序列化 + 测试）：
  - `chart/` — 图表（注释 JSON + GFM 表；`ChartExtension`、`codeBlockChartParse`、`createChart`）
  - `tableView/`、`interactiveTable/` — [注释解析、视图挂载和受控组件](#交互表格与独立面板)
  - `commentAnchor/` — 评论锚（session-only mark、gutter、popover、`commentMapper` 段落定位）
  - `emoji/` — `:smile:` 短代码（`markdownEmoji.ts`、`EmojiSuggestion.tsx`）
  - `slashMenu/` — 斜杠菜单（官方 `@tiptap/suggestion` 自绘）
  - `blockDrag/` — 块拖拽（含列表内 drop 规则）
  - `toc/` — 目录抽取与 slug（`extractToc`、`tocSlug`、`scrollToTocHeading`）
  - `versionHistory/` — 历史版本面板的 diff/还原（`buildDiffDoc`、`diffSequence` Myers、`diffDecorations`、`restoreVersion`）。对比画在选中版上，不另造合并文档
  - `shortcuts/` — 快捷键抽屉面板
- **单文件功能**：`math.ts`（公式往返）、`imageMarkdown.ts` / `imageUpload.ts` / `imageResize.dom` / `imageAlign.ts` / `imageCaption.ts` / `imageCrop.ts` / `imagePreview.ts`（图片系）、`paragraphStyles.ts` / `paragraphMarkdown.ts`（段落三件套）、`numberingFormat.ts`、`supSub`（序列化器在 `extensions.ts`）、`highlightMarkdown` / `textStyleMarkdown`（测试见证语法）、`findReplace.ts`、`formatBrush.ts`、`fullscreen.ts`、`characterCount.ts`（正文文档标题在 `components/MarkdownWysiwygEditor.tsx` 内，无独立文件）
- **markdown 管线**：`markdownPaste.ts`（粘贴启发式 `looksLikeMarkdown`）、`markdownFileDrop.ts`、`importMenu.ts`、`insertMarkdown.ts`、`normalizeMarkdown.ts`、`stabilizeMarkdown.ts`（补未闭合围栏）、`markdownRange.ts` / `replaceRange.ts` / `anchorRange.ts`（区间级操作）、`pendingAnchor.ts`
- **服务端/阅读**：`renderReportHtml.ts`、`citationUtils.ts` / `CitationRef.ts` / `extractFootnoteSources`（脚注抽取）、`ReportContentInteractive.tsx`（水合）
- **i18n**：`labels.ts`（类型 + 英文默认）、`i18n/zh.ts`（中文包）、`i18n/store.ts`
- **样式**：`styles/*.module.css`（每功能一个），内容样式在 `styles/content.module.css`，主题变量 `--tmr-*`

## 测试布局

- 单测与 DOM 测试同目录共存：`*.test.ts`（node 环境）/ `*.dom.test.tsx`（happy-dom，文件头 `// @vitest-environment happy-dom`）
- markdown 往返行为变更必须补往返用例（模式：`getMarkdown()` 断言 → 重新 parse → 再断言）
- 没有布局/视觉快照测试——见 [conventions.md](conventions.md) 的验收方法
