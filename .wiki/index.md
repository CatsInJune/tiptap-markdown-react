# tiptap-markdown-react 工程 Wiki（内部）

> **Agent 开工前先读本页**，再按需跳到对应页面。本目录是工程视角的内部知识库；对外文档在 [GitHub Wiki](https://github.com/CatsInJune/tiptap-markdown-react/wiki) 与 [README](../README.md)，两边不复制内容、互相链接。

**项目**：Markdown 优先的所见即所得编辑器 + 阅读器套件（Tiptap v3），Markdown 进 / Markdown 出，编辑器 + 客户端预览 + 服务端渲染三端一致。
**版本节奏**：高频小版本发布（见 `.wiki/decisions.md` 与 GitHub Wiki 的 Changelog）。
**最后更新**：2026-12-30

## 页面索引

| 页面 | 内容 | 什么时候读 |
| --- | --- | --- |
| [architecture.md](architecture.md) | 三入口分层、`src/` 代码地图、共享 tokenizer、[交互表格与独立面板](architecture.md#交互表格与独立面板)、测试布局 | 动任何代码前；找不到某功能在哪个文件时 |
| [conventions.md](conventions.md) | 硬约束（依赖锁版本、禁用词）、markdown 往返约束、i18n 双份同步、验收方法 | 改代码 / 加功能 / 改文案 / 改样式前 |
| [decisions.md](decisions.md) | 架构决策记录（为什么 `$` 是货币符、为什么没有合并单元格……） | 想改某个「看起来不合理」的行为前，先确认它是决策不是缺陷 |
| [perf-backlog.md](perf-backlog.md) | 性能实测档案（10–50 万字前后对比）、剩余瓶颈归因、候选优化 | 做性能工作前 |

## MDKit 文档站

[中文快速开始](https://mdkit.cn/#/docs/quickstart)是文档站入口。指南源文件位于 [site/src/content/docs](../site/src/content/docs)，组件、演示和 API 页面由 [App.tsx](../site/src/App.tsx) 组织。文档站目前固定显示中文，编辑器库仍支持由宿主设置语言。

交互表格的[接入指南](../site/src/content/docs/interactive-tables.md)和[示例源码](../site/src/InteractiveTableDemo.tsx)与 [README](../README.md#3c-custom-table-views) 共用同一套协议。修改 `tableViews` 或受控组件时，请同步核对站点的[示例](https://mdkit.cn/#/demos?demo-interactive-tables)、[组件](https://mdkit.cn/#/components?interactive-tables)和 [API](https://mdkit.cn/#/api?api-interactive-tables) 页面。

启用匿名评价后，读者可投票、改选或补充改进意见。维护者可按[文档评价指南](../deploy/mdkit/feedback.md)查看每篇文档的票数和留言。正式站的构建、发布和线上版本核对见[生产发布说明](../AGENTS.md#mdkitcn-生产发布)。

[站点更新日志](https://mdkit.cn/#/changelog)使用 [releases.ts](../site/src/releases.ts) 中的中英文记录。顶部的版本号从库的 `package.json` 读取。每次发版时，将对应版本的记录放在列表首位，填写版本提交的完整 SHA，并按变更类型选择标签。[版本一致性测试](../scripts/site-releases.test.mjs)会在 CI 中检查首条记录。

## 外部文档分工

| 载体 | 受众 | 内容 |
| --- | --- | --- |
| README | npm 用户（英文） | 安装、上手、完整 props/API 表 |
| [MDKit 文档站](https://mdkit.cn/) | 编辑器使用者（中文） | 集成指南、可运行示例和 API 参考 |
| GitHub Wiki | 库的使用者（中文） | 往返规则、架构讲解、性能基准数据、设计决策的用户视角、Changelog、发版流程 |
| `.wiki/`（本目录） | 本仓库的 AI agent 与开发者（中文） | 代码地图、工程约束、坑清单、内部待办 |

## 常用命令

```bash
npm run test        # vitest（含 happy-dom 的 .dom.test.tsx）
npm run typecheck   # tsc --noEmit
npm run build       # vite build + scripts/split-fonts.mjs
node site/scripts/perf-bench.mjs   # 性能基准（见 perf-backlog.md）
```
