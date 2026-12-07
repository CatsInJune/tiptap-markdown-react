import { HelpfulVote } from './HelpfulVote';
import { guides } from './guide-data';
import { useLang, useTx } from './lang';
import type { PageId } from './site-data';

const repository = 'https://github.com/CatsInJune/tiptap-markdown-react';

export function ArticleFooter({ page, slug }: { page: PageId; slug?: string }) {
  const { lang } = useLang();
  const tx = useTx();
  const pages = [
    { id: 'home', title: tx('快速开始', 'Quickstart'), href: '#/docs/quickstart' },
    ...guides.map((guide) => ({ id: guide.slug, title: guide.title[lang], href: '#/docs/' + guide.slug })),
    { id: 'components', title: tx('组件', 'Components'), href: '#/components' },
    { id: 'demos', title: tx('交互演示', 'Demos'), href: '#/demos' },
    { id: 'api', title: tx('API 参考', 'API reference'), href: '#/api' },
    { id: 'changelog', title: tx('更新日志', 'Changelog'), href: '#/changelog' },
  ];
  const feedbackUrl = import.meta.env.VITE_DOC_FEEDBACK_URL?.trim();
  const id = slug || page;
  const index = pages.findIndex((entry) => entry.id === id);
  const source = slug ? 'content/docs/' + slug + '.md'
    : page === 'home' ? 'Quickstart.tsx' : page === 'changelog' ? 'GuideArticle.tsx' : 'App.tsx';
  const canEdit = __PUBLISHED_DOC_SOURCES__.includes(source);
  const sourcePath = 'site/src/' + source;
  const contributionUrl = canEdit ? repository + '/edit/main/' + sourcePath
    : repository + '/issues/new?' + new URLSearchParams({
      title: tx('文档建议：', 'Docs feedback: ') + pages[index].title,
      body: tx('对应文件', 'Source file') + ' `' + sourcePath + '`\n\n' + tx('修改建议', 'Suggested change') + '\n',
    });

  return (
    <footer className="articleFooter">
      <div className="articleFeedbackRow">
        {feedbackUrl && <HelpfulVote endpoint={feedbackUrl} pageKey={id} key={lang + '/' + id} />}
        <a href={contributionUrl}>
          {canEdit ? tx('在 GitHub 编辑此页', 'Edit this page on GitHub') : tx('在 GitHub 建议修改', 'Suggest a change on GitHub')}
        </a>
      </div>
      <nav className="articlePager" aria-label={tx('相邻文档', 'Adjacent pages')}>
        {[pages[index - 1], pages[index + 1]].map((entry, position) => entry && (
          <a key={entry.id} href={entry.href} rel={position ? 'next' : 'prev'}>
            <small>{position ? tx('下一篇', 'Next') : tx('上一篇', 'Previous')}</small>
            <strong>{entry.title}</strong>
          </a>
        ))}
      </nav>
    </footer>
  );
}
