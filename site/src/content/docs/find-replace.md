---
order: 14
group: review
---

# 查找与替换

在文档内逐项检查术语，或将同一用词一次替换。查找条会随编辑权限调整可用操作。

## 检查匹配项 {#search}

1. 在正在编辑的正文中按 Cmd/Ctrl + F，输入要查找的词。
2. 用 Enter 跳到下一处。要避免命中较长词的一部分，打开全词匹配。
3. 输入替换内容后选择单次替换或全部替换。全部替换可以一次撤销。

## 放入宿主容器 {#host}

使用 `findBarContainer` 将查找条挂载到应用提供的元素。下面的宿主带独立停靠区，编辑器继续管理快捷键、开关状态和匹配高亮。

```tsx
const dock = useRef<HTMLDivElement>(null)

return <>
  <div ref={dock} />
  <MarkdownWysiwygEditor findBarContainer={() => dock.current} />
</>
```

[查看三种查找条布局](#/components?find)

<!-- en -->

# Find and replace

Review each occurrence of a term in a document or replace them together. The find bar adapts its actions to the editor's permissions.

## Review matches {#search}

1. Focus the document, press Cmd/Ctrl + F, and enter a term.
2. Press Enter to advance. Enable whole-word matching to skip partial matches.
3. Enter replacement text and replace one match or all of them. Replace All is a single undo step.

## Place the bar in a host container {#host}

Use `findBarContainer` to mount the bar in a host element. The example provides a docking area while the editor retains its shortcut, visibility state, and match highlighting.

```tsx
const dock = useRef<HTMLDivElement>(null)

return <>
  <div ref={dock} />
  <MarkdownWysiwygEditor findBarContainer={() => dock.current} />
</>
```

[Explore the three find bar layouts](#/components?find)
