import { Link } from 'react-router-dom';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <section className="auth-bg flex min-h-screen items-center justify-center px-4 py-12">
      <section className="w-full max-w-md">
        <Link to="/login" className="mb-8 block text-center">
          <span className="text-3xl font-bold tracking-tight text-white">Peblo</span>
          <span className="mt-1 block text-sm text-violet-200">AI Notes Workspace</span>
        </Link>
        <article className="card p-8 shadow-xl">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          <section className="mt-6">{children}</section>
          {footer && (
            <footer className="mt-6 border-t border-slate-100 pt-4 text-center text-sm dark:border-slate-700">
              {footer}
            </footer>
          )}
        </article>
      </section>
    </section>
  );
}
