import { Navigate, Outlet } from 'react-router-dom';
import Notepad from './Notepad';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute() {
  const { user, status, loadAgain } = useAuth();

  if (status === 'loading') return <p className="page-message">Loading...</p>;
  if (status === 'error') {
    return (
      <div className="page-message">
        <Notepad mood="asleep" />
        <p>Could not reach the server.</p>
        <button type="button" className="button" onClick={loadAgain}>
          Try again
        </button>
      </div>
    );
  }
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
