---
order: 2
group: start
---

# 挂载编辑器

让编辑器创建实例，再把同一个实例交给工具栏。工具栏可以放在宿主页面的独立区域。

## 连接工具栏 {#mount}

在 React 状态中保留实例。就绪回调会在编辑器销毁时收到 `null`，因此只在实例存在时显示工具栏。

```tsx
import { useState } from 'react'
import { EditorToolbar, MarkdownWysiwygEditor, type Editor } from 'tiptap-markdown-react'

export function Composer() {
  const [editor, setEditor] = useState<Editor | null>(null)
  return (
    <>
      {editor && <EditorToolbar editor={editor} />}
      <MarkdownWysiwygEditor initialMarkdown="# Draft" onEditorReady={setEditor} />
    </>
  )
}
```

## 验证选区与格式 {#verify}

选中段落中的文字，点击加粗。工具栏的选中状态会反映光标位置。需要查看导出结果时，在[实时演示](#/demos?demo-markdown-out)里切换相同的格式。

<!-- en -->

# Set up the editor

Let the editor create its instance, then give that instance to a toolbar anywhere in the same editing view.

## Connect a toolbar {#mount}

Keep the editor instance in React state. The ready callback receives `null` on teardown, so render the toolbar only while the instance exists.

```tsx
import { useState } from 'react'
import { EditorToolbar, MarkdownWysiwygEditor, type Editor } from 'tiptap-markdown-react'

export function Composer() {
  const [editor, setEditor] = useState<Editor | null>(null)
  return (
    <>
      {editor && <EditorToolbar editor={editor} />}
      <MarkdownWysiwygEditor initialMarkdown="# Draft" onEditorReady={setEditor} />
    </>
  )
}
```

## Verify formatting {#verify}

Select text in a paragraph and choose Bold. The toolbar reflects the formatting at the selection. Try the same edit in the [Markdown output demo](#/demos?demo-markdown-out) to inspect the exported text.
