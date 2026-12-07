---
order: 8
group: author
---

# 编写公式

用 KaTeX 展示行内符号与独立公式。同一份 Markdown 可用于编辑器、预览和服务端生成的阅读页。

## 识别行内与块级语法 {#syntax}

将下面的示例作为 Markdown 导入。行内公式的两个双美元分隔符在同一行。块级公式的两端各占一行。单个美元符号保留货币含义。

```md
Energy is $$E = mc^2$$.

$$
\frac{a}{b}
$$
```

## 在正文中修改 LaTeX {#edit}

从更多菜单或斜杠菜单插入公式，或点击已有公式。行内输入按 Enter 确认，块级输入按 Cmd/Ctrl + Enter 确认。在[公式演示](#/demos?demo-equations)中试改分母。

<!-- en -->

# Write equations

Use KaTeX for inline expressions and display equations. The same Markdown works in the editor, preview, and server-rendered reading page.

## Use inline and block syntax {#syntax}

Import the following as Markdown. Put the double-dollar delimiters on one line for inline math and on separate lines for display math. A single dollar sign is preserved as currency.

```md
Energy is $$E = mc^2$$.

$$
\frac{a}{b}
$$
```

## Edit LaTeX in the document {#edit}

Insert an equation from the More or slash menu, or click an existing formula. Press Enter for an inline equation and Cmd/Ctrl + Enter for a block. Change the denominator in the [equations demo](#/demos?demo-equations).
