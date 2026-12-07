---
order: 5
group: author
---

# 导入 Markdown

已有文稿可以从剪贴板、文件或宿主的插入操作进入编辑器。先选好插入位置，再选择导入方式。

## 粘贴与拖入文件 {#paste}

1. 复制带有标题或列表的 Markdown 纯文本，粘贴到空段落。
2. 要保留原始字符，用 Shift 加粘贴快捷键。
3. 将 `.md` 或 `.markdown` 文件拖到目标位置，或从工具栏的导入菜单选择文件。

:::tip
粘贴到代码块内时，编辑器会保留原始文本。需要展示 Markdown 语法本身时，可先插入代码块。
:::

## 从应用插入内容 {#insert}

宿主有现成字符串时，可以调用 `insertMarkdown` 在光标处插入。示例中的 `editor` 来自 `onEditorReady`。

```ts
import { insertMarkdown } from 'tiptap-markdown-react'

insertMarkdown(editor, '## Notes\n\n- Review the draft')
```

用[导入演示](#/demos?demo-markdown-in)试一次粘贴或拖放。

<!-- en -->

# Import Markdown

Bring an existing draft in from the clipboard, a file, or an application action. Place the cursor where the draft should be inserted.

## Paste text or drop a file {#paste}

1. Copy plain Markdown with a heading or list and paste into an empty paragraph.
2. Hold Shift while pasting to keep the literal characters.
3. Drop a `.md` or `.markdown` file at the insertion point, or use the toolbar import menu.

:::tip
Paste inside a code block to preserve the literal text. This is useful when the draft itself needs to show Markdown syntax.
:::

## Insert from an application action {#insert}

When your host already has a string, use `insertMarkdown` to insert it at the cursor. Obtain `editor` from `onEditorReady`.

```ts
import { insertMarkdown } from 'tiptap-markdown-react'

insertMarkdown(editor, '## Notes\n\n- Review the draft')
```

Try pasting or dropping a file in the [import demo](#/demos?demo-markdown-in).
