---
order: 9
group: author
---

# 用表格绘制图表

把图表配置存在 HTML 注释中，把数值留在 Markdown 表格里。这样数据可以和图表一起编辑、导出并再次导入。

## 指定横轴与数据列 {#series}

`x` 和 `y` 使用表头名称。将配置注释放在数据表格前，在编辑器中点击生成的图表可以继续调整配置或原始表格。

```md
<!-- {"chartType":"line","x":"stage","y":"count","title":"Drafts"} -->

| stage | count |
| --- | --- |
| Draft | 12 |
| Review | 8 |
```

## 在阅读页显示图表 {#read}

服务端 `renderReportHtml` 输出图表占位符。在客户端阅读页从 `/reader` 入口导入 `ReportContentWithCharts`，将返回的 `html` 传进去。对照[阅读页图表示例](#/demos?demo-charts-ssr)检查图表是否出现。

<!-- en -->

# Build charts from tables

Keep the chart configuration in an HTML comment and values in a Markdown table so authors can edit and export both together.

## Choose the axis and series {#series}

Use column headers for `x` and `y`. Place the configuration comment immediately before the table. Click the resulting chart in the editor to revise the configuration or source data.

```md
<!-- {"chartType":"line","x":"stage","y":"count","title":"Drafts"} -->

| stage | count |
| --- | --- |
| Draft | 12 |
| Review | 8 |
```

## Display a chart in a reader {#read}

The server's `renderReportHtml` emits chart placeholders. Import `ReportContentWithCharts` from the client `/reader` entry and pass it the returned `html`. Compare the result with the [reader chart demo](#/demos?demo-charts-ssr).
