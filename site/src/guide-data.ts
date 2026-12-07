const files = import.meta.glob<string>('./content/docs/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

type Translation = { zh: string; en: string };

interface GuideSection {
  id: string;
  title: Translation;
  body: Translation;
}

export interface Guide {
  slug: string;
  order: number;
  group: Translation;
  title: Translation;
  intro: Translation;
  sections: GuideSection[];
}

const groups: Record<string, Translation> = {
  start: { zh: '入门', en: 'Getting started' },
  author: { zh: '编辑', en: 'Authoring' },
  read: { zh: '阅读与发布', en: 'Reading & publishing' },
  review: { zh: '审阅', en: 'Review' },
  customize: { zh: '自定义', en: 'Customization' },
};

function parseTranslation(text: string, path: string) {
  const title = text.trimStart().match(/^# (.+)\n/)?.[1];
  const headings = [...text.matchAll(/^## (.+?) \{#([\w-]+)\}$/gm)];
  if (!title || headings.length === 0) throw new Error(`Missing guide headings in ${path}`);
  const intro = text.slice(0, headings[0].index).trim().split('\n').slice(1).join('\n').trim();
  const sections = headings.map((match, index) => ({
    id: match[2],
    title: match[1],
    body: text.slice(match.index! + match[0].length, headings[index + 1]?.index).trim(),
  }));
  return { title, intro, sections };
}

function parseGuide(path: string, source: string): Guide {
  const header = source.match(/^---\n([\s\S]+?)\n---\n/);
  if (!header) throw new Error(`Missing guide metadata in ${path}`);
  const group = groups[header[1].match(/^group: (\w+)$/m)?.[1] ?? ''];
  const order = Number(header[1].match(/^order: (\d+)$/m)?.[1]);
  const [zhText, enText] = source.slice(header[0].length).split(/^<!-- en -->$/m);
  if (!group || !Number.isFinite(order) || !enText) throw new Error(`Incomplete guide in ${path}`);
  const zh = parseTranslation(zhText, path);
  const en = parseTranslation(enText, path);
  if (zh.sections.length !== en.sections.length) throw new Error(`Mismatched guide sections in ${path}`);
  return {
    slug: path.split('/').pop()!.replace(/\.md$/, ''),
    order,
    group,
    title: { zh: zh.title, en: en.title },
    intro: { zh: zh.intro, en: en.intro },
    sections: zh.sections.map((section, index) => {
      const translation = en.sections[index];
      if (translation.id !== section.id) throw new Error(`Mismatched section ${section.id} in ${path}`);
      return {
        id: section.id,
        title: { zh: section.title, en: translation.title },
        body: { zh: section.body, en: translation.body },
      };
    }),
  };
}

export const guides: Guide[] = Object.entries(files)
  .map(([path, source]) => parseGuide(path, source))
  .sort((a, b) => a.order - b.order);
