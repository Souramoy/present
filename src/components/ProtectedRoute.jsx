import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="relative z-20 mx-auto flex min-h-[60vh] max-w-4xl items-center justify-center px-4">
        <p className="font-display text-lg text-[#E8BC70]">Checking your Express ticket...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
