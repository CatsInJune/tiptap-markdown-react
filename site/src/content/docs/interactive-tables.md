---
order: 19
group: customize
---

# 交互表格与独立面板

在步行计划中，把步速从每小时 4 公里调到 6 公里。走完 2 公里的用时会从 30 分钟变成 20 分钟。切到“原表”，仍能看到初始的 30 分钟。

## 在 Markdown 里标记两个块 {#markers}

打开[步行计划演示](#/demos?demo-interactive-tables)，切到 Markdown 对照下面的原文。

将 JSON 注释单独放一行。`standalone: true` 让控制面板独立成块。紧挨表格的第二条注释指定结果视图，中间可以留空行。版本默认为 1。每条注释只使用一种协议，避免混入 `chartType`。

```md
<!-- {"tableView":"tripPanel","group":"walk","standalone":true} -->

<!-- {"tableView":"tripTimes","group":"walk"} -->

| 距离 (km) | 直达 | 含休息 |
| --- | --- | --- |
| 2 | 30 min | 40 min |
| 4 | 60 min | 70 min |
| 6 | 90 min | 100 min |
```

## 注册 tableViews {#registry}

用注释中的名字注册两个 React 组件。把同一份注册表传给编辑器、客户端预览和阅读器。阅读器的 `html` 来自服务端的 `renderReportHtml(markdown).html`。

```tsx
import type { TableViews } from 'tiptap-markdown-react';

const tableViews: TableViews = { tripPanel: TripPanel, tripTimes: TripTimes };

<>
  <MarkdownWysiwygEditor initialMarkdown={markdown} tableViews={tableViews} />
  <MarkdownPreview markdown={markdown} tableViews={tableViews} />
  <ReportContentWithCharts html={html} tableViews={tableViews} />
</>
```

注册的组件收到 `config`、`columns`、`rows` 和 `fallback`。表头和单元格都是纯文本。独立块收到两个空数组。应用自行解释 `group`、`part` 和 `options`，并校验输入。未注册视图、组件抛出渲染异常或返回 `fallback` 时，原表仍然可读，独立面板会隐藏。

## 让滑块控制表格 {#controls}

在文档外层使用 React Context 共享步速和休息时间。一个页面有多组表时，可用 `config.group` 区分各组状态。把 `fields`、`title`、`resetLabel` 和 `onReset` 传给 `InteractiveTablePanel`。数字框和滑块共用一个受控值，单位转换与计算放在应用中。

`TripTimes` 直接使用原表的 `columns`。将每行首列的公里数换算成分钟，再加上休息时间。把结果传给 `InteractiveTable` 的 `rows`。启用 `variant="heatmap"` 后，单元格的 `heat` 从 −1 到 1，零值透明。示例以 60 分钟为界，提前到达为正，超时为负。

桌面编辑器允许分别拖动面板和表格。调用 `getMarkdown()` 保存新位置，滑块试算不会改写原表。如果只需要一个整体，可将面板属性直接传给 `InteractiveTable` 的 `controls`。

[完整示例源码](https://github.com/CatsInJune/tiptap-markdown-react/blob/main/site/src/InteractiveTableDemo.tsx) · [组件属性](#/api?api-interactive-tables) · [视图协议](#/api?api-table-views)

<!-- en -->

# Interactive tables and standalone panels

In the walking plan, change the speed from 4 to 6 km/h. Walking 2 km now takes 20 minutes. Select Original table to see the initial 30 minutes.

## Mark two blocks in Markdown {#markers}

Open the [walking plan demo](#/demos?demo-interactive-tables) and select Markdown to compare the source.

Put each JSON comment on its own line. Use `standalone: true` for an independent panel. The second comment names the view for the following table. Blank lines are allowed. The version defaults to 1. Use one protocol per comment and keep `chartType` separate.

```md
<!-- {"tableView":"tripPanel","group":"walk","standalone":true} -->

<!-- {"tableView":"tripTimes","group":"walk"} -->

| Distance (km) | Direct | With a break |
| --- | --- | --- |
| 2 | 30 min | 40 min |
| 4 | 60 min | 70 min |
| 6 | 90 min | 100 min |
```

## Register tableViews {#registry}

Register the two React components under the names from the comments. Share the registry across the editor, client preview and reader. Pass `renderReportHtml(markdown).html` from the server to the reader.

```tsx
import type { TableViews } from 'tiptap-markdown-react';

const tableViews: TableViews = { tripPanel: TripPanel, tripTimes: TripTimes };

<>
  <MarkdownWysiwygEditor initialMarkdown={markdown} tableViews={tableViews} />
  <MarkdownPreview markdown={markdown} tableViews={tableViews} />
  <ReportContentWithCharts html={html} tableViews={tableViews} />
</>
```

Each component receives `config`, `columns`, `rows` and `fallback`. Headings and cell contents are plain text. Standalone views receive two empty arrays. The app interprets `group`, `part` and `options` and validates inputs. If a component is missing, throws during rendering or returns `fallback`, the original table stays readable and the standalone panel stays hidden.

## Connect sliders to results {#controls}

Share speed and break duration through React Context around the document. Use `config.group` to separate multiple sets of controls. Pass `fields`, `title`, `resetLabel` and `onReset` to `InteractiveTablePanel`. Each slider and number input share a controlled value. Handle unit conversions and calculations in the app.

Reuse `columns` in `TripTimes`. Convert the distance in each first cell to minutes, add the break and pass both results to `InteractiveTable` as `rows`. With `variant="heatmap"`, cell `heat` ranges from −1 to 1. Zero stays transparent. This demo uses a 60-minute target, with positive values for time saved and negative values for delays.

In the desktop editor, move the panel and table separately. Export with `getMarkdown()` to keep their new positions. Changes to the sliders leave the source data intact. To move the two as a single unit, pass the same panel properties as `controls` to `InteractiveTable`.

[Full example](https://github.com/CatsInJune/tiptap-markdown-react/blob/main/site/src/InteractiveTableDemo.tsx) · [Component props](#/api?api-interactive-tables) · [View protocol](#/api?api-table-views)
