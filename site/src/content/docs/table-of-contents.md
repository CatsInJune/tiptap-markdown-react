---
order: 13
group: read
---

# 构建文档目录

从正文标题生成导航。可以直接启用编辑器内置的目录，也可以在站点侧栏里显示自己的目录列表。

## 启用内置目录 {#enable}

把 `toc` 传给编辑器或预览，将小节写为 Markdown 标题。在宽度达到 768px 且有标题时，悬停左侧刻度即可展开目录，点击条目跳转。

```tsx
<MarkdownPreview markdown={'# Handbook\n\n## Operations\n\nRead the runbook.'} toc />
```

## 使用自定义目录 {#custom}

编辑时通过 `onTocChange` 接收目录项；服务端渲染时从 `renderReportHtml` 的 `toc` 读取。每项包含 `id`、`level`、`text`。自定义滚动容器中，用实际标题 ID 和容器调用 `scrollToTocHeading`。

```ts
scrollToTocHeading(item.id, scrollContainer)
```

[试用目录演示](#/demos?demo-toc)

<!-- en -->

# Build a table of contents

Build navigation from document headings. Enable the editor's built-in outline or display your own list in the application sidebar.

## Enable the built-in outline {#enable}

Pass `toc` to the editor or preview and use Markdown headings for sections. At widths of at least 768px, hover over the left ticks to reveal headings, then select one to jump.

```tsx
<MarkdownPreview markdown={'# Handbook\n\n## Operations\n\nRead the runbook.'} toc />
```

## Build your own outline {#custom}

Read outline items from `onTocChange` during editing, or from the `toc` returned by `renderReportHtml` on the server. Each item has an `id`, `level`, and `text`. For an independent scrolling pane, pass the heading ID and its scroll container to `scrollToTocHeading`.

```ts
scrollToTocHeading(item.id, scrollContainer)
```

[Try the outline demo](#/demos?demo-toc)
