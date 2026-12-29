import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// happy-dom 未实现 :focus-within，整组焦点效果另用真实浏览器校验。
const css = readFileSync(new URL('./interactiveTable.module.css', import.meta.url), 'utf8');

describe('交互表格焦点样式', () => {
  it('由含单位的圆角外框指示数字框焦点，输入框内不再叠加第二圈', () => {
    expect(css).toMatch(/\.number:focus-within\s*\{[^}]*outline:\s*2px solid var\(--it-accent\)/);
    expect(css).toMatch(/\.number input:focus\s*\{[^}]*outline:\s*none/);
    expect(css).not.toMatch(/:is\(input,\s*button,\s*\.scroll\):focus-visible/);
  });

  it('滑块、重置按钮和横向滚动区仍有键盘焦点提示', () => {
    expect(css).toMatch(
      /:is\(input\[type='range'\],\s*button,\s*\.scroll\):focus-visible\s*\{[^}]*outline:\s*2px solid/,
    );
  });
});
