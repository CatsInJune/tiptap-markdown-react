import { expect, it } from 'vitest';
import pkg from '../package.json';
import { releases } from '../site/src/releases.ts';

it('文档站更新日志首条记录与组件库版本一致', () => {
  expect(releases[0].version, '请在 site/src/releases.ts 顶部补充本次发布说明').toBe(pkg.version);
  expect(releases.filter(({ version }) => version === pkg.version)).toHaveLength(1);
});
