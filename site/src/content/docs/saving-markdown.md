---
order: 3
group: start
---

# 保存 Markdown

把正文和文档标题分别存储。这样恢复草稿时，页面标题不会成为正文的第一个段落。

## 在保存时导出正文 {#body}

取得编辑器的 ref，在用户点击保存时调用 `getMarkdown()`。代码示例用宿主传入的 `onSave` 接收字符串。

```tsx
import { useRef } from 'react'
import { MarkdownWysiwygEditor, type MarkdownWysiwygEditorHandle } from 'tiptap-markdown-react'

export function Draft({ onSave }: { onSave: (body: string) => void }) {
  const ref = useRef<MarkdownWysiwygEditorHandle>(null)
  return <>
    <MarkdownWysiwygEditor ref={ref} />
    <button onClick={() => { if (ref.current) onSave(ref.current.getMarkdown()) }}>Save</button>
  </>
}
```

## 保存并恢复标题 {#title}

用 `documentTitle` 和 `onDocumentTitleChange` 接管标题。打开已保存文章时，将标题传回 `documentTitle`，正文传入 `initialMarkdown`。只需要正文的编辑器可以设置 `documentTitle={false}`。

<!-- en -->

# Save Markdown

Store the document body and title separately so restoring a draft keeps the title outside its first paragraph.

## Read the body on save {#body}

Read `getMarkdown()` through the editor ref when the user saves. The example delivers the string to a callback provided by the host.

```tsx
import { useRef } from 'react'
import { MarkdownWysiwygEditor, type MarkdownWysiwygEditorHandle } from 'tiptap-markdown-react'

export function Draft({ onSave }: { onSave: (body: string) => void }) {
  const ref = useRef<MarkdownWysiwygEditorHandle>(null)
  return <>
    <MarkdownWysiwygEditor ref={ref} />
    <button onClick={() => { if (ref.current) onSave(ref.current.getMarkdown()) }}>Save</button>
  </>
}
```

## Save and restore the title {#title}

Control the title with `documentTitle` and `onDocumentTitleChange`. When opening a saved article, pass its title into `documentTitle` and its saved body into `initialMarkdown`. Set `documentTitle={false}` for a body-only editor.
