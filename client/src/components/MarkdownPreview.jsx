import { marked } from 'marked';

marked.setOptions({ breaks: true, gfm: true });

export default function MarkdownPreview({ content }) {
  if (!content?.trim()) {
    return <p className="text-slate-400 italic">Nothing to preview yet.</p>;
  }

  const html = marked.parse(content);

  return (
    <article
      className="prose prose-slate max-w-none dark:prose-invert prose-headings:font-semibold prose-a:text-indigo-600"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
