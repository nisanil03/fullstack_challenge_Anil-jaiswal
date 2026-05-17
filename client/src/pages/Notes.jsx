import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { notesAPI } from '../services/api.js';
import { stripHtml } from '../utils/stripHtml.js';

export default function Notes() {
  const [searchParams] = useSearchParams();
  const [notes, setNotes] = useState([]);
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState(searchParams.get('tag') || '');
  const [showArchived, setShowArchived] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const urlTag = searchParams.get('tag') || '';
    setTag(urlTag);
  }, [searchParams]);

  const loadNotes = async () => {
    try {
      const res = await notesAPI.getAll({
        search: search || undefined,
        tag: tag || undefined,
        archived: showArchived ? 'true' : undefined,
      });
      setNotes(res.data);
    } catch {
      toast.error('Could not load notes');
    }
  };

  useEffect(() => {
    loadNotes();
  }, [search, tag, showArchived]);

  const createNote = async () => {
    try {
      const res = await notesAPI.create({ title: 'Untitled', content: '' });
      navigate(`/notes/${res.data.note_id}`);
    } catch {
      toast.error('Could not create note');
    }
  };

  return (
    <section>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <section>
          <h1 className="page-title">My Notes</h1>
          <p className="mt-1 text-sm text-slate-500">Create, search, and organize your workspace</p>
        </section>
        <button type="button" onClick={createNote} className="btn-primary w-auto px-6">
          + New Note
        </button>
      </header>

      <form className="card mb-6 flex flex-wrap gap-3 p-4" onSubmit={(e) => e.preventDefault()}>
        <input
          placeholder="Search notes..."
          className="input-field min-w-[200px] flex-1"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <input
          placeholder="Filter by tag"
          className="input-field w-40"
          value={tag}
          onChange={(e) => setTag(e.target.value)}
        />
        <label className="flex items-center gap-2 self-center text-sm text-slate-600">
          <input
            type="checkbox"
            className="rounded"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
          />
          Archived
        </label>
      </form>

      <ul className="grid gap-3 sm:grid-cols-2">
        {notes.map((note) => (
          <li key={note.note_id}>
            <Link
              to={`/notes/${note.note_id}`}
              className="card block p-5 transition hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-600"
            >
              <h2 className="font-semibold text-slate-900 dark:text-white">{note.title}</h2>
              <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                {stripHtml(note.content)?.slice(0, 120) || 'Empty note'}
              </p>
              <p className="mt-3 text-xs text-slate-400">
                {format(new Date(note.updated_at), 'MMM d, yyyy · h:mm a')}
              </p>
              {note.tags?.length > 0 && (
                <p className="mt-2 flex flex-wrap gap-1">
                  {note.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"
                    >
                      #{t}
                    </span>
                  ))}
                </p>
              )}
            </Link>
          </li>
        ))}
      </ul>
      {notes.length === 0 && (
        <article className="card py-16 text-center">
          <p className="text-slate-500">No notes yet.</p>
          <button type="button" onClick={createNote} className="btn-primary mx-auto mt-4 w-auto px-8">
            Create your first note
          </button>
        </article>
      )}
    </section>
  );
}
