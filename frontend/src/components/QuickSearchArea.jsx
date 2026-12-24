import { useCallback, useState } from 'react';
import { Outlet } from 'react-router-dom';
import useWindowEvent from '../hooks/useWindowEvent';
import QuickSearch from './QuickSearch';

// Makes the quick search available on every page of a logged-in user
export default function QuickSearchArea() {
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  const handleKey = useCallback(
    (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault(); // the browser uses Ctrl+K for its address bar
      open();
    },
    [open]
  );
  useWindowEvent('keydown', handleKey);

  return (
    <>
      {/* The side menu gets "open" with useOutletContext */}
      <Outlet context={{ openQuickSearch: open }} />
      {isOpen && <QuickSearch onClose={close} />}
    </>
  );
}
