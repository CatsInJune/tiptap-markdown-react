---
order: 12
group: read
---

# 连接引用来源

使用数字引用标记关联正文和来源列表。弹层中展示哪些字段由宿主决定。

## 按编号绑定来源 {#sources}

正文中的 `[^1]` 与来源数组中字符串编号 `'1'` 对应。将 `sources` 同时传给需要一致显示的编辑器、预览或渲染方法。

```tsx
const sources = [{
  index: '1',
  title: 'Package README',
  url: 'https://github.com/CatsInJune/tiptap-markdown-react',
}]

export function CitationPreview() {
  return <MarkdownPreview markdown="Package details[^1]." sources={sources} />
}
```

## 响应阅读页点击 {#events}

服务端生成 HTML 后，在客户端用 `ReportContentInteractive` 显示正文。`onCitationEnter` 提供 `index` 和 `anchorEl`，可用于定位弹层。`onCitationLeave` 用于关闭弹层。

[试用阅读页引用](#/demos?demo-citations-ssr)

<!-- en -->

# Connect citation sources

Connect numeric citation markers to a source list. Your application controls the fields displayed in a citation popover.

## Match sources by index {#sources}

The marker `[^1]` matches a source with the string index `'1'`. Supply the same `sources` to the editor, preview, or rendering function that displays the article.

```tsx
const sources = [{
  index: '1',
  title: 'Package README',
  url: 'https://github.com/CatsInJune/tiptap-markdown-react',
}]

export function CitationPreview() {
  return <MarkdownPreview markdown="Package details[^1]." sources={sources} />
}
```

## Handle reader clicks {#events}

After rendering HTML on the server, display it with `ReportContentInteractive` on the client. Its `onCitationEnter` callback supplies an `index` and an `anchorEl` for positioning a popover. Close the popover from `onCitationLeave`.

[Try reader citations](#/demos?demo-citations-ssr)
