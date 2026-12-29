# 决策记录

每条 = 决策 + 背景 + 影响面。对外（用户视角）的完整叙述在 [GitHub Wiki: Design-Decisions](https://github.com/CatsInJune/tiptap-markdown-react/wiki/Design-Decisions)，这里只留工程要点，两边不重复维护。

| # | 决策 | 背景 | 影响代码 | 状态 |
| --- | --- | --- | --- | --- |
| D1 | 单 `$` 永远是货币符；公式用 `$$…$$`（内联）/ 换行 `$$`（块） | 业务文本（财报/价格）里 `$` 是货币，标准 `$x$` 会误判；`$24.4B$` 也不是公式 | `math.ts`、`extensions.ts`（typography 配置） | 已拍板，保持现状 |
| D2 | 付费 Tiptap 组件不进 MIT 包 | `table-node` 注册接口 401、`image-align-button` 付费、`extension-figure` npm 404 | 表格手柄 `components/TableHandles.tsx`、图片对齐 `ImageAlignTools.tsx`、图注 `imageCaption.ts` 全部自研 | 长期 |
| D3 | 不暴露 `mergeCells`/`splitCell` | GFM 无 colspan，合并后导出 `| 1<br>2 |` 无法还原；只留「清空内容」「重置单元格样式」 | `TableHandles.tsx` | 长期（除非 GFM 改） |
| D4 | `@tiptap/*` 精确版本 | caret 跨小版本插件状态不兼容（pnpm 宿主错配 3.31.4/3.31.3） | `package.json` | 长期 |
| D5 | 样式「只在用到时」写 HTML | 未触碰内容保持原生 markdown；其他渲染器净化 style 只丢装饰不丢内容 | 各 `*Markdown.ts` 序列化器 | 长期 |
| D6 | 零 UI 框架、Radix + 内联 SVG、`--tmr-*` 主题 | 库的卖点；宿主可能带任何框架 | `components/`、`styles/` | 长期 |
| D7 | 移植逻辑不 vendor 源码 | LinkPopover 按官方 MIT 组件逻辑重写（修了官方两个 bug），无 Tailwind/额外依赖 | `components/LinkPopover.tsx` | 模式惯例 |
| D8 | tag/GitHub Release 停用 | 发布只走 npm + GitHub Wiki Changelog | 发布流程（GitHub Wiki: Release-Process） | 长期 |
| D9 | 目录扩展按需注册：`toc \|\| onTocChange` 传入才注册 TableOfContents | 官方扩展每内容事务全文档遍历两遍，不开目录的宿主不该付税（20 万字打字 P50 32.3→11.8ms）；扩展注册只在初始化，onTocChange 契约不变 | `components/MarkdownWysiwygEditor.tsx` | 已发布（1.9.2）；对使用者可见，**待同步 GitHub Wiki** |
| D10 | 官方 Emoji 的 addStorage 按引用缓存（WeakMap） | 官方 `Extension.storage` 是无缓存 getter，事务路径反复触发几千 emoji 的 O(N²) 重算（大事务自耗时 ~15%）；按 `options.emojis` 引用缓存，自定义 emojis 配置互不串 | `emoji/markdownEmoji.ts` | 已发布（1.9.2） |
| D11 | CJK 粗体边界用 `hooks.emStrongMask` 加开侧 `emStrong` 包装，不改 `Lexer.rules`、不压平文本 | CommonMark flanking 不认「标点**文字」闭合（`**多出的50元，不是多赚的净利润。**图中…` 出字面星号），也不认「文字**符号**文字」开启（`拿**“已经有人付款”**当作`、`拿**（已经有人付款）**当作`、`拿**《已经有人付款》**当作`）。闭侧：官方掩码钩子在定界扫描前把紧贴 `*`/`_` run 前面的标点做**长度保持**替换。开侧：掩码钩子够不着（左定界符读原文和前一字符），`emStrong` 在「定界符后是标点、前一字符是文字」时把前一字符当作标点再交给官方实现。raw 文本不变、序列化仍出 `**…**`。静态正则跨实例污染且 breaks/pedantic 是快照，按实例注入。收口在 `getCjkEmphasisMarked()`（编辑器/预览/renderReportHtml/normalize/版本 diff 五处同源） | `cjkEmphasis.ts` + 五个解析创建点；`cjkEmphasis.test.ts` | 已发布（1.12.2） |
| D12 | 工具栏显隐只有 `groups` 和 `hidden`；按钮显隐与点击能力分开 | 宿主要藏按钮，也要自己排分组。删掉 `showImport` / `showFullscreen`。默认清单不含 `image` / `search` / `history`，只传回调不会冒出按钮。`groups` 整栏替换，`{ more }` 是唯一「更多」。下拉内部不能单关。布局里有按钮但没有回调时仍渲染，点击无操作 | `toolbarLayout.ts`、`components/EditorToolbar.tsx`、`components/toolbarBody.tsx` | 已发布（1.12.0）；Wiki Changelog / Design-Decisions 已同步 |
| D13 | 版本对比是两级 Myers，画在选中版上 | 历史是宿主交来的 Markdown，没有 Yjs 步骤。面板关着不读全文。原文相同直接判同一版，规范化结果按字符串缓存。块的纯文本相同就跳过。改过的块按词做 Myers（中文 `Intl.Segmenter`），编辑距离过大整块替换。插入是装饰，删除是小组件。不采用付费 Compare / Snapshot | `versionHistory/diffSequence.ts`、`buildDiffDoc.ts`、`diffDecorations.ts`、`components/VersionDiffView.tsx`、`VersionHistoryPanel.tsx` | 已发布（1.12.3）；Wiki Changelog 已同步 |
| D14 | katex 保持 0.16.x，暂不升 0.19 | audit 报的是低危原型污染（GHSA-238p-pmpm-9mq7），修复版本 0.19.1；但 `@tiptap/extension-mathematics@3.31.3` 的 peer 只允许 `^0.16.4 \|\| ^0.17 \|\| ^0.18`，升 0.19 会破坏 peer。等上游放宽后再升，Dependabot 忽略 `>=0.19.0` | `package.json`、`.github/dependabot.yml` | 待上游放宽 peer |
| D15 | 开发工具链漏洞暂不随本次升级 | `npm audit` 的 critical/high 全在 dev 链（happy-dom / vitest / vite / tinypool），修复版本分别要求 v21 / v5 / v8，均为跨大版本；不在发布产物里，风险只落在开发与 CI。单独立项升级并用全量测试验证，不混在安全修复 PR 里 | `package.json`（devDependencies） | 单独排期 |
| D16 | 交互表格保留 GFM 原表，独立控制面板单独保存一条注释 | 读者在没有脚本或组件加载失败时仍能看到原表。两个块可独立拖动和保存，临时参数由宿主共享，避免改写正文和撤销历史 | [节点和挂载机制](architecture.md#交互表格与独立面板)、[控件事件](conventions.md#交互表格的事件边界) | 已实现 |

新增决策时：在本表加行；若对使用者可见，同步 GitHub Wiki 对应页。
