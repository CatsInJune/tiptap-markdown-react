---
order: 16
group: review
---

# 比较与恢复版本

将应用保存的版本交给历史面板，让作者比较两个版本，或把旧稿恢复到当前编辑器。

## 准备快照 {#snapshot}

每个快照有稳定的 `id` 和供读者识别的 `title`。下面是一条带独立文档标题的整篇快照。将它放入 `VersionHistoryPanel` 的 `versions` 数组，并传入当前编辑器实例。

```ts
import type { DocumentVersion } from 'tiptap-markdown-react'

const versions: DocumentVersion[] = [{
  id: 'draft-a',
  title: 'Reviewed draft',
  documentTitle: 'Design notes',
  markdown: '## Decision\n\nKeep the reader static.',
  scope: 'document',
}]
```

## 比较后恢复 {#restore}

打开历史面板，选中一条版本记录，再选择对照版本查看文本增删。恢复整篇快照后，可用一次撤销返回原稿。若宿主控制 `documentTitle`，在 `onRestore` 中同步还原标题。

[打开历史面板演示](#/components?history)

<!-- en -->

# Compare and restore versions

Pass application-owned snapshots to the history panel so authors can compare two drafts or restore a saved version into the editor.

## Prepare snapshots {#snapshot}

Give each snapshot a stable `id` and a meaningful `title`. This full-document snapshot also records its document title. Pass it in the `versions` array of `VersionHistoryPanel` along with the current editor instance.

```ts
import type { DocumentVersion } from 'tiptap-markdown-react'

const versions: DocumentVersion[] = [{
  id: 'draft-a',
  title: 'Reviewed draft',
  documentTitle: 'Design notes',
  markdown: '## Decision\n\nKeep the reader static.',
  scope: 'document',
}]
```

## Compare and restore {#restore}

Open history, select a saved version, then choose a comparison target to inspect inserted and removed text. Undo once to revert a full-document restore. If the host controls `documentTitle`, restore that value from `onRestore`.

[Open the history panel demo](#/components?history)
