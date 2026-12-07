import { useId, useState } from 'react';
import { renderReportHtml } from 'tiptap-markdown-react/server';
import { useTx } from './lang';

export function RenderPlayground() {
  const tx = useTx();
  const inputId = useId();
  const [markdown, setMarkdown] = useState(() => tx('# 第一章\n\n一份 **Markdown** 文档。', '# Chapter one\n\nA **Markdown** document.'));
  const [withToc, setWithToc] = useState(true);
  const [result, setResult] = useState(() => renderReportHtml(markdown));
  const [field, setField] = useState<'html' | 'toc'>('html');
  const value = field === 'html' ? result.html : JSON.stringify(result.toc, null, 2);
  return (
    <section id="api-playground" className="renderPlayground">
      <h2>{tx('试用 renderReportHtml', 'Try renderReportHtml')}</h2>
      <p>{tx('输入 Markdown，在浏览器本地运行渲染函数，查看返回的 HTML 和目录。', 'Enter Markdown and run the renderer locally to inspect the HTML and heading index it returns.')}</p>
      <div className="renderFrame">
        <div className="renderInput">
          <label htmlFor={inputId}>Markdown</label>
          <textarea id={inputId} value={markdown} spellCheck={false} onChange={event => setMarkdown(event.target.value)} />
          <div className="renderControls">
            <label><input type="checkbox" checked={withToc} onChange={event => setWithToc(event.target.checked)} /> includeToc</label>
            <button type="button" onClick={() => setResult(renderReportHtml(markdown, { includeToc: withToc }))}>
              {tx('运行', 'Run')}
            </button>
          </div>
        </div>
        <div className="renderResult">
          <div className="renderFields" role="group" aria-label={tx('返回字段', 'Result field')}>
            {(['html', 'toc'] as const).map(key => (
              <button type="button" key={key} aria-pressed={field === key} onClick={() => setField(key)}>{key}</button>
            ))}
          </div>
          <pre tabIndex={0} aria-live="polite"><code>{result.ok ? (value || tx('空字符串', 'Empty string')) : tx('渲染失败', 'Rendering failed')}</code></pre>
        </div>
      </div>
    </section>
  );
}
