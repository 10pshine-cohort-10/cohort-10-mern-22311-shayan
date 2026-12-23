import { Link, NavLink, Outlet, useOutletContext } from 'react-router-dom';
import { LogOut, NotebookPen, Plus, Search, Trash2, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import ThemeButton from './ThemeButton';

// A side menu on wide screens. On phones the CSS turns it into a bar at the bottom.
export default function Layout() {
  const { logout } = useAuth();
  const { openQuickSearch } = useOutletContext();

  return (
    <div className="shell">
      <aside className="sidebar">
        <Logo to="/notes" />
        <nav aria-label="Main">
          <Link to="/notes/new" className="new-note">
            <Plus />
            <span>New note</span>
          </Link>
          <NavLink to="/notes">
            <NotebookPen />
            <span>Notes</span>
          </NavLink>
          <NavLink to="/trash">
            <Trash2 />
            <span>Trash</span>
          </NavLink>
          <NavLink to="/profile">
            <UserRound />
            <span>Profile</span>
          </NavLink>
        </nav>
        <div className="sidebar-foot">
          <button type="button" className="quick-button" onClick={openQuickSearch}>
            <Search />
            <span>Jump to</span>
            <kbd>Ctrl K</kbd>
          </button>
          <ThemeButton />
          <button
            type="button"
            className="icon-button"
            title="Log out"
            aria-label="Log out"
            onClick={logout}
          >
            <LogOut />
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
