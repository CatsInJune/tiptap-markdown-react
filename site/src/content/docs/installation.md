---
order: 1
group: start
---

# 安装

在已有 React 项目中装入编辑器及其样式，验证 Markdown 标题是否能直接编辑。

## 安装 npm 包 {#package}

项目需要 React 和 React DOM 18 或更高版本。编辑器包会带入所需的 Tiptap 扩展。

```sh
npm install tiptap-markdown-react
```

## 加载内容样式 {#styles}

在应用入口导入一次样式，然后在客户端组件挂载下面的编辑器。Vite 等打包工具会处理样式表引用的数学字体。

```tsx
import { MarkdownWysiwygEditor } from 'tiptap-markdown-react'
import 'tiptap-markdown-react/style.css'

export function Draft() {
  return <MarkdownWysiwygEditor initialMarkdown="# Hello" />
}
```

## 检查安装 {#check}

点击 Hello，在标题末尾输入一个字。若项目原本已装 Tiptap，运行下面的命令核对解析出的版本。本库当前使用 3.31.3，宿主直接依赖的 `@tiptap/*` 也应固定到同一版本。

```sh
npm ls @tiptap/core @tiptap/pm
```

<!-- en -->

# Installation

Add the editor and its styles to an existing React project, then check that a Markdown heading is editable.

## Install the package {#package}

Use React and React DOM 18 or later. The editor package installs its Tiptap extensions.

```sh
npm install tiptap-markdown-react
```

## Load the content styles {#styles}

Import the stylesheet once in your application entry. Mount the editor in a client component. Bundlers such as Vite resolve the math font assets referenced by the stylesheet.

```tsx
import { MarkdownWysiwygEditor } from 'tiptap-markdown-react'
import 'tiptap-markdown-react/style.css'

export function Draft() {
  return <MarkdownWysiwygEditor initialMarkdown="# Hello" />
}
```

## Check the installation {#check}

Click Hello and type at the end of the heading. If your application already uses Tiptap, check the resolved versions below. The library uses 3.31.3. Pin direct `@tiptap/*` dependencies to that exact version.

```sh
npm ls @tiptap/core @tiptap/pm
```
