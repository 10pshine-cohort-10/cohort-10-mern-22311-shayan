import { useCallback, useEffect, useState } from 'react';
import { notesApi } from '../utils/api';
import useWindowEvent from './useWindowEvent';

const EMPTY_RESULT = { notes: [], total: 0, totalPages: 1 };

// Loads one page of notes. Loads it again when a filter or a note changes.
export default function useNotes({ view = 'all', search = '', category = '' } = {}) {
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState(EMPTY_RESULT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    const load = async () => {
      try {
        const data = await notesApi.list({ view, search, category, page, signal });
        if (signal.aborted) return;
        setResult({ ...data, searchedFor: search });
        setError('');
        // Removing the last note of the last page leaves that page empty
        if (page > data.totalPages) setPage(data.totalPages);
      } catch (err) {
        if (!signal.aborted) setError(err.message);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    };
    // Wait until typing stops, so we do not send a request for every letter
    const timer = setTimeout(load, search ? 300 : 0);

    // Runs before the next load: an old, slow answer can never replace a newer one
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [view, search, category, page, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  useWindowEvent('notes:changed', reload);

  // Changes one note on the screen without loading the list again
  const patchNote = useCallback(
    (id, changes) =>
      setResult((current) => ({
        ...current,
        notes: current.notes.map((note) => (note.id === id ? { ...note, ...changes } : note)),
      })),
    []
  );

  return { ...result, page, setPage, loading, error, reload, patchNote };
}
