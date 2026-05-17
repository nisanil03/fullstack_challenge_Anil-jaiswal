import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/** Keeps logged-in users off login/signup pages */
export default function GuestRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <p className="p-8 text-center text-slate-500">Loading...</p>;
  }

  if (user) {
    return <Navigate to="/notes" replace />;
  }

  return children;
}
