---
order: 10
group: read
---

# 客户端预览

在预览面板里接收 Markdown 字符串。需要编辑和阅读模式并排显示时，两个视图可以使用同一份正文。

## 渲染预览 {#mount}

在客户端从主入口导入 `MarkdownPreview`。父级传入新的 `markdown` 值时，阅读内容也会更新。

```tsx
import { MarkdownPreview } from 'tiptap-markdown-react'
import 'tiptap-markdown-react/style.css'

export function Preview({ body }: { body: string }) {
  return <MarkdownPreview markdown={body} />
}
```

## 选择只读视图 {#compare}

用 `MarkdownPreview` 显示收到的 Markdown 字符串。如果需要复用编辑器的节点视图，并在同一组件切换编辑权限，可设置编辑器的 `editable={false}`。[客户端预览演示](#/demos?demo-preview)可以核对实际排版。

<!-- en -->

# Preview on the client

Give the preview panel a Markdown string. An editing view and a reading view can then present the same document side by side.

## Render the preview {#mount}

Import `MarkdownPreview` from the main entry in a client component. The preview updates when the parent supplies a new `markdown` value.

```tsx
import { MarkdownPreview } from 'tiptap-markdown-react'
import 'tiptap-markdown-react/style.css'

export function Preview({ body }: { body: string }) {
  return <MarkdownPreview markdown={body} />
}
```

## Choose a read-only view {#compare}

Use `MarkdownPreview` for a Markdown string. To reuse the editor's node views while toggling editing permissions in the same component, set its `editable={false}` prop. Inspect the [client preview demo](#/demos?demo-preview) for the rendered layout.
