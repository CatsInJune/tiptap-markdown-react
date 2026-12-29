import { describe, expect, it } from 'vitest';
import { normalizeMarkdown } from '../normalizeMarkdown';
import { renderReportHtml } from '../renderReportHtml';
import { readTableViewConfig } from './config';

const MARKER = '<!-- {"tableView":"demo","group":"x","part":"detail"} -->';
const TABLE = '| A | B |\n| --- | --- |\n| a\\|b | **90.00 / +5%**<br>[^1] |';
const MD = [MARKER, TABLE].join('\n\n');
const PANEL = '<!-- {"tableView":"filters","version":1,"group":"x","standalone":true} -->';

describe('tableView', () => {
  it('preserves source and renders a static accessible table', () => {
    expect(normalizeMarkdown(MD)).toBe(MD);
    const { html, ok } = renderReportHtml(MD);
    expect(ok).toBe(true);
    expect(html).toContain('data-type="tableView"');
    expect(html).toContain('<table');
    expect(html).toContain('<strong>90.00 / +5%</strong>');
    expect(html).toContain('citation-ref');
    expect(html).toContain('<br');
    expect(html).toContain('a|b');
    expect(html).not.toContain('&lt;!--');
    expect(html).not.toContain('data-table-view-source');
  });

  it('binds one table only and escapes comment terminators', () => {
    const source = MARKER.replace('demo', '-->') + '\n' + TABLE + '\n\n' + TABLE;
    const normalized = normalizeMarkdown(source);
    expect(normalized).toContain('--\\u003e');
    expect(renderReportHtml(source).html.match(/<table\b/g)).toHaveLength(2);
  });

  it.each(['正文', '## 标题'])('does not consume %s between marker and table', (line) => {
    const source = [MARKER, line, TABLE].join('\n\n');
    expect(normalizeMarkdown(source)).toContain(MARKER + '\n\n' + line);
    expect(renderReportHtml(source).html).toMatch(/<\/div>.*<table\b/s);
  });

  it('does not absorb adjacent text, another table view or ordinary charts', () => {
    const chart = '<!-- {"chartType":"line","x":"x","y":"y"} -->\n\n| x | y |\n| --- | --- |\n| a | 1 |';
    const source = [MD, '说明', MD.replace('detail', 'summary'), chart].join('\n\n');
    const normalized = normalizeMarkdown(source);
    expect(normalized).toContain([MD, '说明', MD.replace('detail', 'summary')].join('\n\n'));
    expect(normalizeMarkdown(normalized)).toBe(normalized);
    const { html } = renderReportHtml(normalized);
    expect(html.match(/data-type="tableView"/g)).toHaveLength(2);
    expect(html.match(/data-type="chart"/g)).toHaveLength(1);
  });

  it('defaults to v1 and accepts only structured options', () => {
    expect(readTableViewConfig('{"tableView":"demo","options":{"n":3}}')).toMatchObject({
      tableView: 'demo', version: 1, options: { n: 3 },
    });
    expect(readTableViewConfig('{"tableView":"demo","script":"run"}')).toBeNull();
  });

  it('round trips standalone markers without binding the adjacent table, chart or other view', () => {
    const plain = '| Day | Activity |\n| --- | --- |\n| Wed | Walk |';
    const chart = '<!-- {"chartType":"line","x":"x","y":"y"} -->\n\n| x | y |\n| --- | --- |\n| a | 1 |';
    for (const next of [plain, MD, chart]) {
      const source = PANEL + '\n' + next;
      const normalized = normalizeMarkdown(source);
      expect(normalized).toBe(PANEL + '\n\n' + normalizeMarkdown(next));
      expect(normalizeMarkdown(normalized)).toBe(normalized);
      const html = renderReportHtml(source).html;
      expect(html).toBe(renderReportHtml(PANEL).html + renderReportHtml(next).html);
    }
    expect(normalizeMarkdown(PANEL)).toBe(PANEL);
    const pair = renderReportHtml(PANEL + '\n\n' + MD).html;
    expect(pair.match(/data-type="tableView"/g)).toHaveLength(2);
    expect(pair.match(/data-table-view-panel/g)).toHaveLength(1);
    expect(renderReportHtml(PANEL).html).toMatch(/^<div[^>]*hidden/);
    expect(renderReportHtml(PANEL).html).not.toContain('<table');
    expect(readTableViewConfig('{"tableView":"x","part":"filters","standalone":true}'))
      .toMatchObject({ standalone: true, part: 'filters', version: 1 });
  });

  it.each(['false', '0', '1', '"true"', 'null', '{}', '[]', 'true,'])(
    'rejects standalone: %s without taking over an ordinary table', (flag) => {
      const marker = '{"tableView":"filters","standalone":' + flag + '}';
      const source = '<!-- ' + marker + ' -->';
      expect(readTableViewConfig(marker)).toBeNull();
      expect(normalizeMarkdown(source + '\n' + TABLE)).toBe(source + '\n\n' + normalizeMarkdown(TABLE));
    },
  );

  it('does not interpret a nested option as the standalone flag', () => {
    const source = '<!-- {"tableView":"demo","options":{"standalone":true}} -->\n\n' + TABLE;
    expect(normalizeMarkdown(source)).toBe(source);
    expect(renderReportHtml(source).html).not.toContain('hidden="hidden"');
  });

  it('does not transform fenced or indented code', () => {
    const code = ['~~~md', MD, '~~~', '', ...MD.split('\n').map(line => '    ' + line)].join('\n');
    expect(renderReportHtml(code).html).not.toContain('data-type="tableView"');
  });

  it.each(['{"tableView":}', '{"tableView":" "}', '{"tableView":"demo","chartType":"column"}',
    '{"tableView":"demo","version":2}', '{"tableView":"demo","options":[]}'])(
    'keeps invalid config %s for repair without activating it', (json) => {
      const source = '<!-- ' + json + ' -->\n\n' + TABLE;
      expect(normalizeMarkdown(source)).toBe(source);
      expect(readTableViewConfig(json)).toBeNull();
      expect(renderReportHtml(source).html).toContain('<table');
    },
  );
});
