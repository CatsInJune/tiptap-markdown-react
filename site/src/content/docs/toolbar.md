---
order: 4
group: author
---

# 编排工具栏

用分组定义宿主页面的操作顺序。工具栏接收同一个编辑器实例，分组之间自动出现分隔线。

## 设置操作与顺序 {#layout}

每个内层数组代表一组。下面的工具栏把行内格式与链接分开，适合狭窄的评论输入框。

```tsx
<EditorToolbar
  editor={editor}
  groups={[['bold', 'italic'], ['link']]}
/>
```

## 精简默认工具栏 {#default}

要从默认工具栏移除几个按钮，只传 `hidden`。需要完整重排时使用 `groups`。自定义按钮通过 `extraToolbarItems` 注册，在显式分组中用它的 `key` 定位。

```tsx
<EditorToolbar editor={editor} hidden={['link', 'import']} />
```

在[工具栏演示](#/demos?demo-toolbar)中试用格式、链接与图片操作。

<!-- en -->

# Compose the toolbar

Define the action order for your editing view. All groups operate on the same editor instance and separators appear between groups.

## Set the action order {#layout}

Each inner array defines a group. This compact layout separates inline formatting from the link action.

```tsx
<EditorToolbar
  editor={editor}
  groups={[['bold', 'italic'], ['link']]}
/>
```

## Trim the default layout {#default}

To remove a few default actions, pass `hidden` on its own. Use `groups` for a full layout. Register a custom action in `extraToolbarItems` and place its `key` in an explicit group.

```tsx
<EditorToolbar editor={editor} hidden={['link', 'import']} />
```

Open the [toolbar demo](#/demos?demo-toolbar) to try formatting, links, and images.
