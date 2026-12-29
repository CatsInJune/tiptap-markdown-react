type ReleaseKind = 'features' | 'breaking' | 'fixes';
export type Filter = 'all' | ReleaseKind;
type Copy = { zh: string; en: string };

export const filterLabels: Record<Filter, Copy> = {
  all: { zh: '全部', en: 'All' },
  features: { zh: '新功能', en: 'Features' },
  breaking: { zh: '兼容性变更', en: 'Breaking' },
  fixes: { zh: '修复', en: 'Fixes' },
};

interface Release {
  version: string;
  commit: string;
  kinds: ReleaseKind[];
  title: Copy;
  body: Copy;
  migration?: Copy;
}

export const releases: Release[] = [
  {
    version: '1.22.0', commit: '561e6538c83ee6e4e07ef05fbf5e03970d1e527e', kinds: ['features', 'fixes'],
    title: { zh: '交互表格与独立控制面板', en: 'Interactive tables and independent controls' },
    body: {
      zh: '在编辑器或阅读器中拖动滑块、输入数值，结果表会实时更新，原始 Markdown 数据保持不变。面板和表格可以分别拖动并保存位置。修复了 React 19 中正文未变时，外层组件更新导致面板消失或输入框失焦的问题。',
      en: 'Use sliders or numeric inputs in the editor and reader to update results without changing the original Markdown data. Move the panel and table separately and save their positions. Fixed a React 19 issue where parent updates could remove the panel or interrupt typing even when the document was unchanged.',
    },
  },
  {
    version: '1.21.0', commit: 'ad3bd7abc78deaa2a596b2fa57e038fc29e05e47', kinds: ['fixes'],
    title: { zh: '改进 Markdown 往返与引用链接处理', en: 'More reliable Markdown round-trips and citation links' },
    body: { zh: '图表单元格里的竖线和换行可以保留，含特殊字符的图片地址可通过 HTML 表示。脚注与引用链接在生成时会检查 URL 协议。', en: 'Chart cells preserve pipes and line breaks. Image URLs containing special characters can round-trip through HTML. Footnotes and citations validate URL protocols when generating links.' },
  },
  {
    version: '1.20.0', commit: '075eb99c2334ad11d70bf5886698f45fa624fd7c', kinds: ['features', 'breaking'],
    title: { zh: '统一语言入口，编辑器接管就地操作', en: 'A shared locale provider and editor-owned controls' },
    body: { zh: '编辑器本身支持表格手柄、图片工具和点击修改公式。语言提供器同时控制编辑及阅读组件的文案。', en: 'The editor hosts table handles, image tools, and click-to-edit equations. A locale provider coordinates labels across editor and reader components.' },
    migration: { zh: '将组件上的 locale 属性移至 TiptapConfigProvider。手工搭建的编辑器仍可单独挂载表格、图片和公式工具。', en: 'Move component-level locale props to TiptapConfigProvider. Custom editor pipelines can still mount the table, image, and math controls individually.' },
  },
  {
    version: '1.12.8', commit: '749b97b4ce824eb2acd82ae7634ab11da167d526', kinds: ['fixes'],
    title: { zh: '历史面板立即高亮选中的版本', en: 'History selection updates immediately' },
    body: { zh: '点击历史版本后，列表会立即标出所选行。长文档的预览仍可在后台准备。', en: 'Selecting a saved version immediately highlights its row while the long-document preview is prepared.' },
  },
  {
    version: '1.12.4', commit: '1aefb994edad490dbbe050e8309f15f8b3a61100', kinds: ['fixes'],
    title: { zh: '分块加载长文档历史预览', en: 'Chunked history previews for long documents' },
    body: { zh: '历史面板先渲染首屏，再补上后续内容。切换已打开过的版本时可以复用解析结果。', en: 'History renders the first preview chunk before the remaining document. The panel reuses parsed version data when a reader revisits a snapshot.' },
  },
  {
    version: '1.12.0', commit: 'e038dffc1cd3b2fa836ef5f854675cb337861a67', kinds: ['features', 'fixes'],
    title: { zh: '按宿主需求编排工具栏', en: 'Configurable toolbar groups' },
    body: { zh: '用 groups 指定控件顺序，或用 hidden 从默认布局移除按钮。导入进度更新也会保留已有的占位动画。', en: 'Use groups to order controls or hidden to remove buttons from the default layout. Import progress updates now preserve the existing placeholder animation.' },
  },
];
