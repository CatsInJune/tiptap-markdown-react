---
order: 18
group: customize
---

# 自定义主题

通过编辑器或阅读器祖先元素上的 CSS 变量修改正文排版与强调色。同一组样式可以作用于写作和阅读两种视图。

## 限定主题作用范围 {#scope}

加载包的样式表后，在应用自己的容器类上设置变量。为编辑器和阅读页添加相同的容器类，就能共享正文样式。

```css
.article-surface {
  --tmr-accent: #694ac7;
  --tmr-text: #252331;
  --tmr-font-size: 18px;
  --tmr-line-height: 1.65;
}
```

## 调整交互状态 {#controls}

`--tmr-find-bg` 控制搜索匹配的底色，`--tmr-find-active-ring` 描画当前匹配，`--tmr-comment-ring` 描画选中的批注。在[主题演示](#/demos?demo-theme)中修改强调色，再到 [API 变量表](#/api?api-theme)查找需要覆盖的变量。

<!-- en -->

# Customize the theme

Set CSS variables on an ancestor of the editor or reader to customize typography and accent color. Share the same rules between writing and reading views.

## Scope the theme {#scope}

Load the package stylesheet and define overrides on your application's wrapper class. Apply that class around both the editor and the reader to share content styles.

```css
.article-surface {
  --tmr-accent: #694ac7;
  --tmr-text: #252331;
  --tmr-font-size: 18px;
  --tmr-line-height: 1.65;
}
```

## Style interactive states {#controls}

Use `--tmr-find-bg` for search matches, `--tmr-find-active-ring` for the current match, and `--tmr-comment-ring` for the selected comment. Change the accent in the [theme demo](#/demos?demo-theme) and consult the [API variable table](#/api?api-theme) for other tokens.
