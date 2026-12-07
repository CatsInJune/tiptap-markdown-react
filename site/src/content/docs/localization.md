---
order: 17
group: customize
---

# 切换界面语言

通过单个语言入口切换编辑器、工具栏、查找条和阅读组件。切换语言只改变控件文案，文档原文继续由用户编辑。

## 设置语言提供器 {#provider}

用 `TiptapConfigProvider` 包住需要本地化的组件树。`locale` 接受 `zh` 和 `en`，缺省值为 `en`。宿主自己的语言开关可以直接驱动这个属性。

```tsx
import { MarkdownWysiwygEditor, TiptapConfigProvider } from 'tiptap-markdown-react'

<TiptapConfigProvider locale="zh">
  <MarkdownWysiwygEditor />
</TiptapConfigProvider>
```

## 局部覆盖阅读器语言 {#reader}

嵌套语言提供器可以让单个预览区域使用另一种语言。纯阅读客户端从 `tiptap-markdown-react/reader` 导入提供器与阅读组件。打开[中文界面演示](#/components?i18n)中的工具栏菜单，可以查看中文按钮和提示。

<!-- en -->

# Localize the interface

Switch labels across the editor, toolbar, find bar, and reading components with one provider. The document text remains author-controlled.

## Set the locale provider {#provider}

Wrap the component tree in `TiptapConfigProvider`. Its `locale` accepts `zh` or `en` and defaults to `en`. Bind it to your application's language switcher.

```tsx
import { MarkdownWysiwygEditor, TiptapConfigProvider } from 'tiptap-markdown-react'

<TiptapConfigProvider locale="zh">
  <MarkdownWysiwygEditor />
</TiptapConfigProvider>
```

## Override a reader subtree {#reader}

Nest a provider to give one preview a different language. In a reader-only client, import the provider and reading components from `tiptap-markdown-react/reader`. Open a toolbar menu in the [Chinese interface demo](#/components?i18n) to see the localized labels.
