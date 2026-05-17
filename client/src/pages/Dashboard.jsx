import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { format, formatDistanceToNow } from 'date-fns';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import toast from 'react-hot-toast';
import { dashboardAPI, notesAPI } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const CHART_COLORS = ['#6366f1', '#8b5cf6', '#a855f7', '#ec4899', '#14b8a6', '#f59e0b'];

const statConfig = [
  { key: 'totalNotes', label: 'Active notes', icon: '📝', color: 'from-indigo-500 to-indigo-600' },
  { key: 'createdThisWeek', label: 'Created this week', icon: '✨', color: 'from-violet-500 to-violet-600' },
  { key: 'editsThisWeek', label: 'Edits this week', icon: '📈', color: 'from-emerald-500 to-emerald-600' },
  { key: 'publicCount', label: 'Public shares', icon: '🔗', color: 'from-sky-500 to-sky-600' },
];

function DashboardSkeleton() {
  return (
    <section className="animate-pulse space-y-6">
      <span className="block h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
      <ul className="grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <li key={i} className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        ))}
      </ul>
      <span className="block h-72 rounded-2xl bg-slate-200 dark:bg-slate-800" />
    </section>
  );
}

function StatCard({ label, value, icon, gradient, sub }) {
  return (
    <li className="stat-card overflow-hidden p-0">
      <span className={`block bg-gradient-to-br ${gradient} px-5 py-4 text-white`}>
        <span className="text-2xl">{icon}</span>
        <p className="mt-2 text-3xl font-bold">{value}</p>
        <p className="text-sm text-white/90">{label}</p>
        {sub && <p className="mt-1 text-xs text-white/75">{sub}</p>}
      </span>
    </li>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardAPI.stats();
      setStats(res.data);
    } catch {
      setError('Could not load dashboard data.');
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const createNote = async () => {
    try {
      const res = await notesAPI.create({ title: 'Untitled', content: '' });
      navigate(`/notes/${res.data.note_id}`);
    } catch {
      toast.error('Could not create note');
    }
  };

  if (loading) return <DashboardSkeleton />;

  if (error || !stats) {
    return (
      <article className="card py-16 text-center">
        <p className="text-red-600">{error || 'Something went wrong'}</p>
        <button type="button" onClick={loadStats} className="btn-primary mx-auto mt-4 w-auto px-8">
          Try again
        </button>
      </article>
    );
  }

  const chartData = stats.weeklyActivity.map((d) => ({
    ...d,
    label: format(new Date(d.date), 'EEE'),
  }));

  const maxTag = stats.mostUsedTags[0]?.count || 1;

  return (
    <section className="space-y-8">
      <header className="card overflow-hidden bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-700 p-6 text-white shadow-lg sm:p-8">
        <span className="flex flex-wrap items-start justify-between gap-4">
          <section>
            <p className="text-sm font-medium text-indigo-100">Welcome back</p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{user?.name || 'Writer'}</h1>
            <p className="mt-2 max-w-xl text-sm text-indigo-100">
              You have <strong>{stats.totalNotes}</strong> active notes
              {stats.archivedCount > 0 && (
                <>
                  {' '}
                  and <strong>{stats.archivedCount}</strong> archived
                </>
              )}
              .{' '}
              {stats.editedThisWeek > 0
                ? `${stats.editedThisWeek} updated this week.`
                : 'Start writing today!'}
            </p>
          </section>
          <section className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={createNote}
              className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-indigo-700 shadow hover:bg-indigo-50"
            >
              + New note
            </button>
            <Link
              to="/notes"
              className="rounded-lg border border-white/40 px-4 py-2 text-sm font-medium text-white hover:bg-white/10"
            >
              All notes
            </Link>
            <button
              type="button"
              onClick={loadStats}
              className="rounded-lg border border-white/40 px-4 py-2 text-sm text-white hover:bg-white/10"
              title="Refresh stats"
            >
              ↻ Refresh
            </button>
          </section>
        </span>
      </header>

      <ul className="grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
        {statConfig.map((item) => (
          <StatCard
            key={item.key}
            label={item.label}
            value={stats[item.key] ?? 0}
            icon={item.icon}
            gradient={item.color}
            sub={
              item.key === 'totalNotes' && stats.taggedCount
                ? `${stats.taggedCount} with tags`
                : undefined
            }
          />
        ))}
      </ul>

      <article className="grid gap-6 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <header className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900 dark:text-white">Weekly activity</h2>
            <span className="text-xs text-slate-500">{stats.editsThisWeek} note updates</span>
          </header>
          {chartData.some((d) => d.count > 0) ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData}>
                <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: 'none',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  }}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.date
                      ? format(new Date(payload[0].payload.date), 'EEEE, MMM d')
                      : ''
                  }
                />
                <Bar dataKey="count" name="Updates" fill="#6366f1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-16 text-center text-sm text-slate-500">
              No activity this week yet. Edit a note to see your chart.
            </p>
          )}
        </section>

        <section className="card flex flex-col p-5">
          <h2 className="font-semibold text-slate-900 dark:text-white">AI usage</h2>
          <p className="mt-1 text-sm text-slate-500">Powered by Gemini</p>

          <span className="relative mx-auto my-6 flex h-36 w-36 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="#e2e8f0" strokeWidth="10" className="dark:stroke-slate-700" />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="#6366f1"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${stats.aiUsage.adoptionPercent * 2.64} 264`}
              />
            </svg>
            <span className="absolute text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              {stats.aiUsage.adoptionPercent}%
            </span>
          </span>

          <ul className="mt-auto list-none space-y-2 p-0 text-sm">
            <li className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Notes with AI</span>
              <span className="font-semibold">{stats.aiUsage.notesWithAi}</span>
            </li>
            <li className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Total generations</span>
              <span className="font-semibold">{stats.aiUsage.totalGenerations}</span>
            </li>
          </ul>
        </section>
      </article>

      <article className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <header className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Recently edited</h2>
            <Link to="/notes" className="text-sm text-indigo-600 hover:underline">
              View all →
            </Link>
          </header>
          <ul className="list-none space-y-2 p-0">
            {stats.recentlyEdited.map((note) => (
              <li key={note.note_id}>
                <Link
                  to={`/notes/${note.note_id}`}
                  className="flex items-center gap-3 rounded-xl border border-transparent p-3 transition hover:border-indigo-200 hover:bg-indigo-50/50 dark:hover:border-indigo-800 dark:hover:bg-indigo-950/30"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-lg dark:bg-indigo-950">
                    📝
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-slate-900 dark:text-white">
                      {note.title || 'Untitled'}
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{note.category}</span>
                      <span>·</span>
                      <span>{formatDistanceToNow(new Date(note.updated_at), { addSuffix: true })}</span>
                      {note.aiUsed && (
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          AI
                        </span>
                      )}
                      {note.isPublic && (
                        <span className="rounded bg-sky-100 px-1.5 py-0.5 text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                          Public
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
            {stats.recentlyEdited.length === 0 && (
              <li className="py-8 text-center text-sm text-slate-500">
                No notes yet.{' '}
                <button type="button" onClick={createNote} className="text-indigo-600 hover:underline">
                  Create one
                </button>
              </li>
            )}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Top tags</h2>
          {stats.mostUsedTags.length > 0 ? (
            <ul className="list-none space-y-3 p-0">
              {stats.mostUsedTags.map((t) => (
                <li key={t.tag}>
                  <Link to={`/notes?tag=${encodeURIComponent(t.tag)}`} className="group block">
                    <span className="mb-1 flex justify-between text-sm">
                      <span className="font-medium text-indigo-600 group-hover:underline dark:text-indigo-400">
                        #{t.tag}
                      </span>
                      <span className="text-slate-500">{t.count}</span>
                    </span>
                    <span className="block h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <span
                        className="block h-full rounded-full bg-indigo-500 transition-all"
                        style={{ width: `${(t.count / maxTag) * 100}%` }}
                      />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Add tags to notes to see trends here.</p>
          )}
        </section>

        {stats.topCategories?.length > 0 && (
          <section className="card p-5 md:col-span-2 xl:col-span-1">
            <h2 className="mb-4 font-semibold">By category</h2>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={stats.topCategories}
                  dataKey="count"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={3}
                >
                  {stats.topCategories.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <ul className="mt-2 flex list-none flex-wrap justify-center gap-2 p-0 text-xs">
              {stats.topCategories.map((c, i) => (
                <li key={c.category} className="flex items-center gap-1">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
                  />
                  {c.category} ({c.count})
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </section>
  );
}
