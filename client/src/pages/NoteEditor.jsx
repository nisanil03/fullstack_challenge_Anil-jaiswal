import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { notesAPI } from '../services/api.js';
import QuillEditor from '../components/QuillEditor.jsx';
import RichTextPreview from '../components/RichTextPreview.jsx';
import { stripHtml } from '../utils/stripHtml.js';

export default function NoteEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [note, setNote] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [category, setCategory] = useState('General');
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [viewMode, setViewMode] = useState('edit');
  const saveTimer = useRef(null);

  useEffect(() => {
    notesAPI
      .getOne(id)
      .then((res) => {
        setNote(res.data);
        setTitle(res.data.title);
        setContent(res.data.content || '');
        setTags((res.data.tags || []).join(', '));
        setCategory(res.data.category || 'General');
      })
      .catch(() => {
        toast.error('Note not found');
        navigate('/notes');
      });
  }, [id, navigate]);

  const saveNote = async (silent = false) => {
    setSaving(true);
    try {
      const tagList = tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await notesAPI.update(id, {
        title,
        content,
        tags: tagList,
        category,
      });
      setNote(res.data);
      if (!silent) toast.success('Saved');
    } catch {
      toast.error('Save failed');
    } finally {
      setSaving(false);
    }
  };

  const scheduleAutoSave = () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveNote(true), 1200);
  };

  const handleContentChange = (value) => {
    setContent(value);
    scheduleAutoSave();
  };

  const runAI = async () => {
    if (!stripHtml(content)) {
      toast.error('Write some note content first');
      return;
    }
    setAiLoading(true);
    try {
      const res = await notesAPI.generateSummary(id);
      setNote(res.data.note);
      setTitle(res.data.note.title);
      if (res.data.aiFallback) {
        toast(res.data.message || 'Using local summary (Gemini unavailable)', { icon: '⚠️' });
      } else {
        toast.success('AI summary generated');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI failed');
    } finally {
      setAiLoading(false);
    }
  };

  const toggleShare = async () => {
    try {
      const res = await notesAPI.update(id, { isPublic: !note?.isPublic });
      setNote(res.data);
      if (res.data.isPublic && res.data.shareId) {
        const url = `${window.location.origin}/shared/${res.data.shareId}`;
        navigator.clipboard.writeText(url);
        toast.success('Public link copied!');
      } else {
        toast.success('Note is now private');
      }
    } catch {
      toast.error('Could not update sharing');
    }
  };

  const archiveNote = async () => {
    try {
      await notesAPI.update(id, { isArchived: true });
      toast.success('Note archived');
      navigate('/notes');
    } catch {
      toast.error('Archive failed');
    }
  };

  if (!note) {
    return <p className="text-center text-slate-500">Loading note...</p>;
  }

  const shareUrl = note.shareId ? `${window.location.origin}/shared/${note.shareId}` : '';

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => navigate('/notes')} className="btn-secondary">
          ← Back
        </button>
        <button type="button" onClick={() => saveNote()} className="btn-secondary">
          {saving ? 'Saving...' : 'Save'}
        </button>
        <button type="button" onClick={runAI} disabled={aiLoading} className="btn-accent">
          {aiLoading ? 'Working...' : '✨ AI Summary'}
        </button>
        <button type="button" onClick={toggleShare} className="btn-secondary">
          {note.isPublic ? '🔒 Private' : '🔗 Share'}
        </button>
        <button type="button" onClick={archiveNote} className="btn-secondary">
          Archive
        </button>
        <span className="ml-auto text-xs text-slate-400">{saving ? 'Auto-saving...' : 'Auto-save on'}</span>
      </header>

      {note.isPublic && shareUrl && (
        <p className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
          <strong>Public link:</strong>{' '}
          <a href={shareUrl} className="underline break-all">
            {shareUrl}
          </a>
        </p>
      )}

      <article className="card space-y-4 p-6">
        <input
          className="w-full border-0 bg-transparent text-3xl font-bold outline-none placeholder:text-slate-400"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            scheduleAutoSave();
          }}
          placeholder="Note title"
        />

        <section className="flex flex-wrap gap-3">
          <input
            className="input-field max-w-xs flex-1"
            placeholder="Tags: work, ideas"
            value={tags}
            onChange={(e) => {
              setTags(e.target.value);
              scheduleAutoSave();
            }}
          />
          <input
            className="input-field max-w-[10rem]"
            placeholder="Category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              scheduleAutoSave();
            }}
          />
        </section>

        <section className="flex gap-2 border-b border-slate-100 pb-3 dark:border-slate-700">
          {['edit', 'preview'].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={`rounded-lg px-3 py-1 text-sm capitalize ${
                viewMode === mode
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {mode}
            </button>
          ))}
          <span className="ml-auto self-center text-xs text-slate-400">Rich text editor (Quill)</span>
        </section>

        {viewMode === 'edit' ? (
          <QuillEditor
            value={content}
            onChange={handleContentChange}
            placeholder="Start writing your note..."
          />
        ) : (
          <section className="min-h-[280px] rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-600 dark:bg-slate-800">
            <RichTextPreview content={content} />
          </section>
        )}
      </article>

      {(note.summary || note.actionItems?.length > 0) && (
        <aside className="card border-l-4 border-l-emerald-500 p-5">
          <h2 className="mb-2 font-semibold text-emerald-700 dark:text-emerald-400">AI Insights</h2>
          {note.summary && <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{note.summary}</p>}
          {note.actionItems?.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm">
              {note.actionItems.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-emerald-500">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      )}
    </section>
  );
}
