import type { TableViewConfig } from './types';

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

/** 声明了独立块的注释即使填错值也不能吞掉下一张表。options 中的同名字段不算。 */
export function hasStandaloneField(marker: string): boolean {
  try {
    const json: unknown = JSON.parse(marker);
    return isObject(json) && 'standalone' in json;
  } catch {
    return /"standalone"\s*:/.test(marker);
  }
}

/** 只接受已知的 v1 字段。拒绝混用图表协议和其他顶层指令。 */
export function readTableViewConfig(marker: string): TableViewConfig | null {
  let json: unknown;
  try {
    json = JSON.parse(marker);
  } catch {
    return null;
  }
  if (!isObject(json)) return null;
  const { tableView, version = 1, group, part, options, standalone } = json;
  if (
    typeof tableView !== 'string' || !tableView.trim() || version !== 1 ||
    (group !== undefined && typeof group !== 'string') ||
    (part !== undefined && typeof part !== 'string') ||
    (standalone !== undefined && standalone !== true) ||
    (options !== undefined && !isObject(options)) ||
    Object.keys(json).some((key) =>
      !['tableView', 'version', 'group', 'part', 'options', 'standalone'].includes(key),
    )
  ) return null;
  return { tableView, version, group, part, options, standalone };
}
