import type { ReactNode } from 'react';

const paths = {
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  chevron: <path d="m8 10 4 4 4-4" />,
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  moon: <path d="M20.5 14.3A8.7 8.7 0 0 1 9.7 3.5a8.8 8.8 0 1 0 10.8 10.8Z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
  book: <><path d="M12 6.2c-2-1.4-5.2-2.1-9-1.4v13c3.8-.7 7 0 9 1.4 2-1.4 5.2-2.1 9-1.4v-13c-3.8-.7-7 0-9 1.4Z" /><path d="M12 6.2v13" /></>,
  file: <><path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h5" /></>,
  code: <><path d="m8 8-4 4 4 4m8-8 4 4-4 4M13.5 5l-3 14" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5zM3.5 12l8.5 5 8.5-5M3.5 16l8.5 5 8.5-5" /></>,
  review: <><path d="M21 11a8 8 0 0 1-8 8H8l-5 3V11a9 9 0 0 1 18 0Z" /><path d="m8.5 11.5 2 2 4.5-5" /></>,
  sliders: <><path d="M4 7h7m5 0h4M4 17h2m5 0h9"/><circle cx="13.5" cy="7" r="2.5" /><circle cx="8.5" cy="17" r="2.5" /></>,
  terminal: <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m7 9 3 3-3 3m6 0h4" /></>,
  list: <><path d="M8 6h13M8 12h10M8 18h13M3 6h.2M3 12h.2M3 18h.2" /></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  github: <><path d="M9 20c-4 1-4-2-5-2m10 4v-3.5c0-1-.3-1.7-.8-2.1 3.1-.4 6.4-1.5 6.4-7a5.2 5.2 0 0 0-1.4-3.7 5 5 0 0 0-.1-3.7s-1.2-.4-3.9 1.4a12 12 0 0 0-6.4 0C5.1 1.6 4 2 4 2a5.2 5.2 0 0 0-.2 3.7 5.1 5.1 0 0 0-1.4 3.7c0 5.4 3.4 6.6 6.5 7-.5.4-.9 1.2-.9 2.2V22" transform="translate(1 1) scale(.92)" /></>,
  external: <><path d="M13 4h7v7M20 4l-9 9M10 5H5v14h14v-5" /></>,
} satisfies Record<string, ReactNode>;
export type DocIconName = keyof typeof paths;

export function DocIcon({ name, size = 18 }: { name: DocIconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export function BrandMark() {
  return (
    <svg aria-hidden="true" className="doc-mark" viewBox="0 0 32 32" width="30" height="30" fill="none">
      <rect width="32" height="32" rx="8" fill="#6C4CFF" />
      <path d="M6 11.2 15.5 6l10 5.2-10 5.3z" fill="#fff" />
      <path d="m6.5 16 9 4.9 9.8-5.1M6.5 20.6l9 4.9 9.8-5.1" stroke="#C3F53C" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}
