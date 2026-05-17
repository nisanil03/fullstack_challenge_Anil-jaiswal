import MarkdownPreview from './MarkdownPreview.jsx';

/** Renders Quill HTML or legacy Markdown/plain text notes */
export default function RichTextPreview({ content }) {
  if (!content?.trim()) {
    return <p className="text-slate-400 italic">Nothing to preview yet.</p>;
  }

  const isHtml = /<[a-z][\s\S]*>/i.test(content);

  if (isHtml) {
    return (
      <article
        className="prose prose-slate max-w-none dark:prose-invert ql-content"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  }

  return <MarkdownPreview content={content} />;
}
