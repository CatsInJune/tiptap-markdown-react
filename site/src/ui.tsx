import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ApiRow } from './site-data';
import { useT, useTx } from './lang';
export { DocsShell, PageToc, TopNav, openDocSearch, useHashRoute } from './navigation';
export type { HashRoute } from './navigation';

export function CopyRow({ text }: { text: string }) {
  const tx = useTx();
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('error');
    }
    timer.current = setTimeout(() => setStatus('idle'), 2000);
  }
  return (
    <div className="copyRow">
      <code>{text}</code>
      <button type="button" onClick={copy} aria-live="polite">
        {status === 'copied' ? tx('已复制', 'Copied') : status === 'error' ? tx('请手动复制', 'Copy manually') : tx('复制', 'Copy')}
      </button>
    </div>
  );
}

export function Snippet({ code }: { code: string }) {
  return (
    <pre className="snippet">
      <code>{code}</code>
    </pre>
  );
}

export function ImportRow({ name, source = 'tiptap-markdown-react' }: { name: string; source?: string }) {
  return (
    <div className="importRow">
      <span className="importLabel">import</span>
      <CopyRow text={`import { ${name} } from '${source}';`} />
    </div>
  );
}

export function NpmRow() {
  return (
    <div className="npmRow">
      <a
        href="https://www.npmjs.com/package/tiptap-markdown-react"
        target="_blank"
        rel="noreferrer"
        className="npmBadge"
      >
        npm v{__LIB_VERSION__}
      </a>
      <CopyRow text="npm install tiptap-markdown-react" />
    </div>
  );
}

export function DemoBlock({
  title,
  description,
  controls,
  children,
  anchor,
}: {
  title: string;
  description?: string;
  controls?: ReactNode;
  children: ReactNode;
  anchor?: string;
}) {
  const t = useT();
  return (
    <div className="demoBlock" id={anchor}>
      <div className="demoBlockHead">
        <h3>{t(title)}</h3>
        {description && <p>{t(description)}</p>}
      </div>
      {controls && <div className="demoControls">{controls}</div>}
      <div className="demoCard">
        <div className="demoCardBody">{children}</div>
      </div>
    </div>
  );
}

export function ApiTable({ rows }: { rows: ApiRow[] }) {
  const t = useT();
  const hasDefault = rows.some((r) => r.defaultVal !== undefined);
  return (
    <div className="apiTableWrap">
      <table className="apiTable">
        <thead>
          <tr>
            <th>{t('属性')}</th>
            <th>{t('说明')}</th>
            <th>{t('类型')}</th>
            {hasDefault && <th>{t('默认值')}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <td>
                <code>{row.name}</code>
              </td>
              <td>{t(row.desc)}</td>
              <td>
                <code className="typeCell">{row.type}</code>
              </td>
              {hasDefault && (
                <td>
                  {row.defaultVal ? (
                    <code>{row.defaultVal}</code>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ComponentSection({
  id,
  title,
  description,
  importName,
  serverImports,
  features,
  demo,
  api,
  refApi,
  extra,
}: {
  id: string;
  title: string;
  description: string;
  importName?: string;
  serverImports?: string;
  features: string[];
  demo?: ReactNode;
  api: ApiRow[];
  refApi?: ApiRow[];
  extra?: ReactNode;
}) {
  const t = useT();
  return (
    <section className="componentSection" id={id}>
      <h2>{t(title)}</h2>
      <p className="componentDesc">{t(description)}</p>
      {importName && <ImportRow name={importName} />}
      {serverImports && <ImportRow name={serverImports} source="tiptap-markdown-react/server" />}
      <NpmRow />
      <ul className="featureList">
        {features.map((f) => (
          <li key={f}>{t(f)}</li>
        ))}
      </ul>
      {demo && (
        <>
          <h3 className="sectionSub">{t('代码演示')}</h3>
          {demo}
        </>
      )}
      <h3 className="sectionSub">{t('API 参考')}</h3>
      <ApiTable rows={api} />
      {refApi && refApi.length > 0 && (
        <>
          <h4 className="sectionSubSm">{t('Ref 方法')}</h4>
          <ApiTable rows={refApi} />
        </>
      )}
      {extra}
    </section>
  );
}
