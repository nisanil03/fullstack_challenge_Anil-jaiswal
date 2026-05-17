import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { sharedAPI } from '../services/api.js';
import RichTextPreview from '../components/RichTextPreview.jsx';

export default function SharePage() {
  const { shareId } = useParams();
  const [note, setNote] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    sharedAPI
      .get(shareId)
      .then((res) => setNote(res.data))
      .catch(() => setError('This note is not available or is private.'));
  }, [shareId]);

  if (error) {
    return (
      <section className="auth-bg flex min-h-screen items-center justify-center px-4">
        <article className="card max-w-md p-8 text-center">
          <p className="text-lg font-medium text-red-600">{error}</p>
          <Link to="/login" className="btn-primary mt-6 inline-block">
            Go to Peblo Notes
          </Link>
        </article>
      </section>
    );
  }

  if (!note) {
    return (
      <section className="auth-bg flex min-h-screen items-center justify-center">
        <p className="text-white">Loading shared note...</p>
      </section>
    );
  }

  return (
    <section className="auth-bg min-h-screen px-4 py-10">
      <article className="card mx-auto max-w-2xl overflow-hidden shadow-2xl">
        <header className="border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-violet-50 px-6 py-5 dark:border-slate-700 dark:from-indigo-950 dark:to-violet-950">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Peblo Notes · Shared</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            {note.title || 'Untitled'}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Updated {format(new Date(note.updated_at), 'MMMM d, yyyy')}
            {note.category && ` · ${note.category}`}
          </p>
          {note.tags?.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-2">
              {note.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300"
                >
                  #{t}
                </span>
              ))}
            </p>
          )}
        </header>

        <section className="px-6 py-6">
          {note.content?.trim() ? (
            <RichTextPreview content={note.content} />
          ) : (
            <p className="italic text-slate-400">This note has no content yet.</p>
          )}
        </section>

        {note.summary && (
          <aside className="mx-6 mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/50">
            <h2 className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">Summary</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{note.summary}</p>
            {note.actionItems?.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm text-slate-600 dark:text-slate-400">
                {note.actionItems.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="text-emerald-500">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}

        <footer className="border-t border-slate-100 px-6 py-4 text-center dark:border-slate-700">
          <Link to="/signup" className="text-sm font-medium text-indigo-600 hover:underline">
            Create your own notes on Peblo →
          </Link>
        </footer>
      </article>
    </section>
  );
}
