'use client';

import type { TableViews } from '../tableView/types';
import { TableViewsContext, withTableView } from '../tableView/TableViewNode';
import { TableOfContents } from '@tiptap/extension-table-of-contents';
import { Markdown } from '@tiptap/markdown';
import { EditorContent, ReactNodeViewRenderer, useEditor } from '@tiptap/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePublishEditorLocale } from '../i18n/store';
import { useIsMobile } from '../hooks/useIsMobile';
import type { TocItem } from '../toc/extractToc';
import { makeTocGetId } from '../toc/tocSlug';
import { sameTocItems } from '../toc/readTocItems';
import { EditorToc } from './EditorToc';
import { useMarkdownLocale } from './TiptapConfigProvider';
import { createChart } from '../chart/createChart';
import { prepareChartMarkdown } from '../chart/prepareChartMarkdown';
import {
  enrichMarkdownCitations,
  type SourceRef,
} from '../citationUtils';
import type { RenderCitation } from '../citationTypes';
import { createCitationRef } from '../createCitationRef';
import { baseExtensions, pureCodeBlock, pureImage } from '../extensions';
import { stripBlockIdComments } from '../blockId/id';
import { getCjkEmphasisMarked } from '../cjkEmphasis';
import { CodeBlockView } from './CodeBlockView';
import { ImagePreviewHost } from './ImageLightbox';
import '../styles/chart.css';
import styles from '../styles/content.module.css';

export interface MarkdownPreviewProps {
  /** 要预览的 markdown 字符串。 */
  markdown: string;
  /**
   * 脚注来源列表：按 `index` 与正文 `[^n]` 对齐，写入节点的 url/title。
   * 业务数据与 Popover 仍由消费方通过 {@link renderCitation} 完成。
   */
  sources?: SourceRef[];
  /**
   * 脚注圆标 NodeView 插槽。用 Popover 等包住 `defaultDom`；
   * 用 `index` / `attrs` 查消费方自己的数据源。
   */
  renderCitation?: RenderCitation;
  /** 按注释中的 tableView 名称注册交互式表格。 */
  tableViews?: TableViews;
  className?: string;
  /**
   * 内置左缘目录（默认关闭）。传入后，有标题时显示短横线，悬停展开，点击滚动。
   * 宽度小于 768px 时不显示。
   */
  toc?: boolean;
}

/**
 * 轻量只读 markdown 预览（Tiptap + 官方 @tiptap/markdown，editable:false）。
 * 与 MarkdownWysiwygEditor 共用同一套 base 扩展与正文样式类，渲染同源——
 * 预览所见即编辑/插入后所得。用纯版 CodeBlock/Image（无 React 视图 / 删除快捷键）；
 * 图表用只读 NodeView（可渲染，不可编辑弹层）。
 *
 * 这是「客户端只读预览」；若需 SEO / 无 JS 静态渲染，请改用 server 入口的
 * renderReportHtml + ReportContent / ReportContentWithCharts。
 */
export function MarkdownPreview({
  markdown,
  sources,
  renderCitation,
  tableViews,
  className,
  toc = false,
}: MarkdownPreviewProps) {
  const locale = useMarkdownLocale();
  const mobile = useIsMobile(768);
  const [tocItems, setTocItems] = useState<TocItem[]>([]);
  const tocItemsRef = useRef<TocItem[]>([]);
  const prepared = useMemo(
    () =>
      prepareChartMarkdown(
        enrichMarkdownCitations(
          // 只读预览不挂 BlockIdMarkdown：显式剥掉块 ID 注释，避免依赖共享 marked
          // 是否已被某个编辑器注册过 ID tokenizer（否则同一行会被当未知 token 丢弃）。
          stripBlockIdComments(markdown),
          sources ?? [],
        ),
      ),
    [markdown, sources],
  );

  // 渲染插槽走 ref：宿主传内联函数时不会重建编辑器（useEditor 的 deps 是 extensions）。
  const renderCitationRef = useRef(renderCitation);
  renderCitationRef.current = renderCitation;
  const renderCitationStable = useCallback<RenderCitation>(
    (ctx) => {
      const fn = renderCitationRef.current;
      return fn ? fn(ctx) : ctx.defaultDom;
    },
    [],
  );

  // 预览代码块挂只读 NodeView（语言标签 + 复制 + 展开收起 + 行号槽）。
  // 仅客户端入口挂；server 入口（renderReportHtml）保持纯版，静态 HTML 零 React 依赖。
  const previewCodeBlock = useMemo(
    () =>
      pureCodeBlock.extend({
        addNodeView() {
          return ReactNodeViewRenderer(CodeBlockView);
        },
      }),
    [],
  );

  const extensions = useMemo(
    () => [
      ...baseExtensions.map(withTableView),
      previewCodeBlock,
      pureImage,
      createChart(),
      createCitationRef({ renderCitation: renderCitationStable }),
      // CJK 粗体边界修复走实例级 marked，所有解析路径统一注入。
      Markdown.configure({ marked: getCjkEmphasisMarked() }),
      // 与编辑器同一决策（D9）：不开目录就不注册，避免每事务全文档遍历。
      ...(toc
        ? [
            TableOfContents.configure({
              getId: makeTocGetId(),
              onUpdate: (anchors) => {
                const next = anchors
                  .filter(
                    (anchor) =>
                      anchor.originalLevel <= 6 && anchor.textContent.trim(),
                  )
                  .map((anchor) => ({
                    id: anchor.id,
                    level: anchor.originalLevel,
                    text: anchor.textContent,
                  }));
                if (sameTocItems(tocItemsRef.current, next)) return;
                tocItemsRef.current = next;
                setTocItems(next);
              },
            }),
          ]
        : []),
    ],
    [previewCodeBlock, renderCitationStable, toc],
  );

  const editor = useEditor(
    {
      extensions,
      content: prepared,
      contentType: 'markdown',
      editable: false,
      immediatelyRender: false,
      editorProps: {
        attributes: { class: styles.editorContent },
      },
    },
    [extensions],
  );

  usePublishEditorLocale(editor, locale);

  // 文档尾随空段不在这里处理：它是 StarterKit 的 TrailingNode 补的（文末是代码块/
  // 表格/图表时），事后删节点会被它重建；改成 appendTransaction 里删则会与它互相
  // 触发形成死循环。只读预览由消费方用 CSS 隐藏该空段即可。

  useEffect(() => {
    if (!editor) return;
    editor.commands.setContent(prepared, { contentType: 'markdown' });
  }, [editor, prepared]);

  const showToc = Boolean(editor && toc && !mobile && tocItems.length > 0);

  return (
    <div className={styles.editorHost}>
      {showToc && editor ? (
        <EditorToc items={tocItems} editorDom={editor.view.dom} locale={locale} />
      ) : null}
      <ImagePreviewHost locale={locale} activate="click">
        <TableViewsContext.Provider value={tableViews}>
          <EditorContent
            editor={editor}
            className={[className ?? styles.editorScroll, showToc ? styles.withToc : '']
              .filter(Boolean)
              .join(' ')}
          />
        </TableViewsContext.Provider>
      </ImagePreviewHost>
    </div>
  );
}
