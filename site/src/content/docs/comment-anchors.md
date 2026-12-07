---
order: 15
group: review
---

# 锚定批注

为需要复核的原文附上批注。批注内容、作者与状态由宿主存储，编辑器负责在本次编辑会话中标记匹配文字。

## 匹配一段原文 {#anchor}

每条批注有唯一 `commentId`。`segments` 中的 `exact` 填正文原文，重复文本可附上 `prefix` 和 `suffix` 来区分位置。

```tsx
<MarkdownWysiwygEditor
  initialMarkdown="Run the review before publishing."
  comments={[{
    commentId: 'review-1',
    segments: [{ exact: 'the review' }],
    body: 'Which checklist should we use?',
  }]}
/>
```

## 连接侧栏与选区 {#select}

侧栏选择批注时，用编辑器 ref 调用 `focusComment(id)`；点击正文标记时，用 `onCommentClick` 收到的 `commentIds` 更新侧栏。导出 Markdown 只会得到原文，请单独保存批注记录。

[试用批注定位](#/components?comment-anchors)

<!-- en -->

# Anchor review comments

Attach review comments to their source text. The host stores discussion, author, and status while the editor marks the matching passage during the editing session.

## Match a passage {#anchor}

Give every comment a unique `commentId`. Put the quoted text in `segments[].exact`. When text repeats, supply `prefix` and `suffix` to distinguish the intended occurrence.

```tsx
<MarkdownWysiwygEditor
  initialMarkdown="Run the review before publishing."
  comments={[{
    commentId: 'review-1',
    segments: [{ exact: 'the review' }],
    body: 'Which checklist should we use?',
  }]}
/>
```

## Connect an external sidebar {#select}

When a sidebar item is selected, call `focusComment(id)` on the editor ref. Use the `commentIds` from `onCommentClick` to select the corresponding sidebar item when a mark is clicked. Persist comment records separately from exported Markdown.

[Try comment navigation](#/components?comment-anchors)
