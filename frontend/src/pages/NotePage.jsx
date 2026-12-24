import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import NoteEditor from '../components/NoteEditor';
import Notepad from '../components/Notepad';
import { notesApi } from '../utils/api';
import { pickColor } from '../utils/colors';

const newNote = (title) => ({ title, content: '', color: pickColor(), category: '' });

// Used for both a new note (no id in the URL) and an existing one
export default function NotePage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  // The companion's questions arrive as /notes/new?title=...
  const [note, setNote] = useState(() =>
    id ? null : newNote((searchParams.get('title') || '').slice(0, 255))
  );
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    if (id) {
      notesApi
        .get(id, controller.signal)
        .then((data) => setNote(data.note))
        .catch((err) => {
          if (!controller.signal.aborted) setError(err.message);
        });
    }
    // Only used for suggestions while typing a category, so a failure can be ignored
    notesApi
      .stats(controller.signal)
      .then((stats) => setCategories(stats.categories.map((category) => category.name)))
      .catch(() => {});

    return () => controller.abort();
  }, [id]);

  if (note) return <NoteEditor note={note} categories={categories} />;

  return (
    <main className="page-message">
      {error ? (
        <>
          <Notepad mood="asleep" />
          <p role="alert">{error}</p>
          <Link to="/notes" className="button">
            Back to notes
          </Link>
        </>
      ) : (
        <p>Loading...</p>
      )}
    </main>
  );
}
