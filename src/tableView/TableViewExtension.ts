import { mergeAttributes, Node, type MarkdownToken, type MarkdownTokenizer } from '@tiptap/core';
import { hasStandaloneField } from './config';

// 认领无效配置，供后续修复。解析配置与选择组件在展示层进行。
const MARKER = /^ {0,3}<!--[ \t]*(\{[^\n]*?"tableView"[ \t]*:[^\n]*?)[ \t]*-->[ \t]*(?:\n|$)/;

// 服务端没有 DOMParser，直接将单元格中的换行标签映射到 HardBreak。
// 只处理 HTML token，代码片段与转义的字面文本保持原意。
function withBreaks(token: MarkdownToken): MarkdownToken {
  if (token.type === 'html' && /^<br\s*\/?>$/i.test(token.raw ?? '')) {
    return { ...token, type: 'br' };
  }
  return token.tokens ? { ...token, tokens: token.tokens.map(withBreaks) } : token;
}

function withTableBreaks(table: MarkdownToken): MarkdownToken {
  const header: MarkdownToken[] = table.header ?? [];
  const rows: MarkdownToken[][] = table.rows ?? [];
  return {
    ...table,
    header: header.map(withBreaks),
    rows: rows.map((row) => row.map(withBreaks)),
  };
}

const tokenizer: MarkdownTokenizer = {
  name: 'tableView',
  level: 'block',
  start(src) {
    return src.search(/^ {0,3}<!--[ \t]*\{[^\n]*?"tableView"[ \t]*:/m);
  },
  tokenize(src, _tokens, lexer) {
    const match = MARKER.exec(src);
    if (!match) return;
    const raw = match[0];
    const token = { type: 'tableView', raw, marker: match[1] };
    if (hasStandaloneField(token.marker)) return { ...token, standalone: true };
    const tail = src.slice(raw.length).replace(/^(?:[ \t]*\n)+/, '');
    // 只给 marked 原生 GFM 解析器紧邻的候选表，正文、围栏和缩进代码都不跨越。
    const header = /^([^\n]+)\n([ \t|:-]+)(?:\n|$)/.exec(tail);
    if (!header || !header[1].includes('|') || !header[2].includes('|') ||
      !header[2].includes('-') || /^\s*<!--/.test(tail)) return token;
    const end = tail.search(/\n[ \t]*\n/);
    const [table] = lexer.blockTokens(end < 0 ? tail : tail.slice(0, end));
    if (table?.type !== 'table' || !table.raw) return token;
    // 编辑器预处理会为脚注补来源，来源元数据不能写回 Markdown。
    const source = table.raw.trimEnd().replace(
      /<span class="citation-ref" data-index="(\d+)"[^>]*>.*?<\/span>/g,
      '[^$1]',
    );
    return {
      ...token,
      raw: src.slice(0, src.length - tail.length + table.raw.length),
      source,
      tokens: [table],
    };
  },
};

const markerAttribute = {
  default: '',
  rendered: false,
  parseHTML: (el: HTMLElement) => el.getAttribute('data-table-view'),
};

function comment(marker: unknown): string {
  return '<!-- ' + String(marker ?? '').replace(/-->/g, '--\\u003e') + ' -->';
}

/**
 * 面板没有子内容，必须是叶节点。若与表格共用 table?，手柄从空内容的
 * 内侧取到起点，再按整个节点的长度选择会多选下一块。
 */
export const tableViewPanel = Node.create({
  name: 'tableViewPanel',
  group: 'block',
  atom: true,
  // 只允许通过块手柄移动。叶节点原生 draggable 会在滑动 range 时抢走指针。
  draggable: false,
  isolating: true,
  addAttributes() {
    return { marker: markerAttribute };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="tableView"][data-table-view][data-table-view-panel]' }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'tableView',
        'data-table-view': node.attrs.marker,
        'data-table-view-panel': '',
        hidden: 'hidden',
      }),
      ['div', { 'data-table-view-host': '' }],
      ['div', { 'data-table-view-fallback': '' }],
    ];
  },
  renderMarkdown(node) {
    return comment(node.attrs?.marker);
  },
});

/** 保留原始表格源码做无损往返，真实表格子节点负责 SSR、脚注与富文本回退。 */
export const tableView = Node.create({
  name: 'tableView',
  group: 'block',
  atom: true,
  draggable: true,
  isolating: true,
  content: 'table?',
  addAttributes() {
    return {
      marker: markerAttribute,
      source: { default: '', rendered: false, parseHTML: () => '' },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="tableView"][data-table-view]:not([data-table-view-panel])' }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'tableView',
        'data-table-view': node.attrs.marker,
        ...(node.childCount ? {} : { hidden: 'hidden' }),
      }),
      ['div', { 'data-table-view-host': '' }],
      ['div', { 'data-table-view-fallback': '' }, 0],
    ];
  },
  markdownTokenizer: tokenizer,
  parseMarkdown(token, helpers) {
    if (token.standalone) {
      return helpers.createNode(tableViewPanel.name, { marker: token.marker });
    }
    return helpers.createNode(
      'tableView',
      { marker: token.marker, source: token.source ?? '' },
      helpers.parseChildren((token.tokens ?? []).map(withTableBreaks)),
    );
  },
  renderMarkdown(node, helpers) {
    const table = node.attrs?.source || helpers.renderChildren(node.content ?? []).trim();
    return [comment(node.attrs?.marker), table].filter(Boolean).join('\n\n');
  },
});
