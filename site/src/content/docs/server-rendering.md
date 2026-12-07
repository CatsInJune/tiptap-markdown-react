---
order: 11
group: read
---

# 服务端渲染

在构建时或请求期间把 Markdown 转为 HTML，并向读者提供预先生成的正文和目录。

## 生成 HTML 和目录 {#render}

在服务端模块中调用 `renderReportHtml`。成功结果的 `html` 可交给 `ReportContent`，`toc` 可用于导航。将解析失败与正文为空分开处理。

```tsx
import { renderReportHtml, ReportContent } from 'tiptap-markdown-react/server'

export function Article({ markdown }: { markdown: string }) {
  const result = renderReportHtml(markdown)
  if (!result.ok) throw new Error('Could not render this article')
  return <ReportContent html={result.html} />
}
```

| 返回字段 | 读取方式 |
| --- | --- |
| `html` | 将成功生成的正文传给阅读组件。 |
| `ok` | 为 `false` 时保留上一次可用正文或展示错误。 |
| `tocDegraded` | 为 `true` 时仍可展示正文；本次目录生成已降级。 |

## 为阅读页添加交互 {#hydrate}

在客户端从 `tiptap-markdown-react/reader` 导入交互阅读组件，传入服务端 HTML。保持 `/server` 导入位于服务端模块，让浏览器中的阅读组件共享静态产物。

```tsx
import { ReportContentWithCharts } from 'tiptap-markdown-react/reader'

export function Reader({ html }: { html: string }) {
  return <ReportContentWithCharts html={html} />
}
```

<!-- en -->

# Render on the server

Convert Markdown to HTML at build or request time and send readers an article with its headings already rendered.

## Generate HTML and headings {#render}

Call `renderReportHtml` in a server module. Pass a successful result's `html` to `ReportContent` and use `toc` for navigation. Handle a parse failure separately from an empty document.

```tsx
import { renderReportHtml, ReportContent } from 'tiptap-markdown-react/server'

export function Article({ markdown }: { markdown: string }) {
  const result = renderReportHtml(markdown)
  if (!result.ok) throw new Error('Could not render this article')
  return <ReportContent html={result.html} />
}
```

| Result field | How to use it |
| --- | --- |
| `html` | Pass the rendered body to the reading component. |
| `ok` | When `false`, keep the last usable body or display an error. |
| `tocDegraded` | When `true`, display the body even though the outline could not be generated. |

## Add reader interactions {#hydrate}

Import interactive reading components from `tiptap-markdown-react/reader` on the client and pass them the server HTML. Keep `/server` imports in server modules so browser-side readers consume the finished article.

```tsx
import { ReportContentWithCharts } from 'tiptap-markdown-react/reader'

export function Reader({ html }: { html: string }) {
  return <ReportContentWithCharts html={html} />
}
```
