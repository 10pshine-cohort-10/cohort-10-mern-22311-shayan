import { useCallback, useEffect, useRef, useState } from 'react';
import useWindowEvent from './useWindowEvent';

const DELAY = 800;

// Saves the draft shortly after the last change. "save" must return a promise.
export default function useAutosave(draft, save) {
  const [status, setStatus] = useState('idle'); // idle, saving, saved or error
  const latest = useRef(draft);
  const saved = useRef(draft);
  const queue = useRef(Promise.resolve(true));

  const isDirty = useCallback(() => latest.current !== saved.current, []);

  // Saves run one after another, so a new note is never created twice.
  // The answer is true when everything is saved.
  const flush = useCallback(() => {
    queue.current = queue.current.then(async () => {
      if (!isDirty()) return true;
      setStatus('saving');
      try {
        // The user may type while a save is running, so go on until nothing is left
        while (isDirty()) {
          const current = latest.current;
          await save(current);
          saved.current = current;
        }
        setStatus('saved');
        return true;
      } catch {
        setStatus('error');
        return false;
      }
    });
    return queue.current;
  }, [save, isDirty]);

  useEffect(() => {
    latest.current = draft;
    if (!isDirty()) return undefined;
    const timer = setTimeout(flush, DELAY);
    return () => clearTimeout(timer);
  }, [draft, flush, isDirty]);

  // Save what is left when the user leaves with the browser's back button
  useEffect(
    () => () => {
      flush();
    },
    [flush]
  );

  // Closing the tab cannot wait for a request, so the browser asks first
  const warnBeforeClosing = useCallback(
    (event) => {
      if (isDirty()) event.preventDefault();
    },
    [isDirty]
  );
  useWindowEvent('beforeunload', warnBeforeClosing);

  // Takes over a draft that came from the server, so there is nothing to save
  const accept = useCallback((current) => {
    latest.current = current;
    saved.current = current;
  }, []);

  return { status, flush, isDirty, accept };
}
