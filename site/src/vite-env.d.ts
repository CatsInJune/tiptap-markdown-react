/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DOC_FEEDBACK_URL?: string;
  readonly VITE_ICP_RECORD?: string;
  readonly VITE_PUBLIC_SECURITY_RECORD?: string;
}

// 由 site/vite.config.ts 的 define 注入，取自根 package.json 的 version。
declare const __LIB_VERSION__: string;
declare const __PUBLISHED_DOC_SOURCES__: readonly string[];
