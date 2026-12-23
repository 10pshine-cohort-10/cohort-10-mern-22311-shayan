import { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import NoteCard from '../components/NoteCard';
import NoteGrid from '../components/NoteGrid';
import Notepad from '../components/Notepad';
import useNotes from '../hooks/useNotes';
import usePageTitle from '../hooks/usePageTitle';
import { notesApi } from '../utils/api';

export default function TrashPage() {
  usePageTitle('Trash');
  const data = useNotes({ view: 'trash' });
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleRestore = async (note) => {
    try {
      await notesApi.restore(note.id);
      setError('');
      data.reload();
    } catch (err) {
      setError(err.message);
    }
  };

  const closeDialog = () => {
    setNoteToDelete(null);
    setError('');
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await notesApi.deleteForever(noteToDelete.id);
      closeDialog();
      data.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <header className="page-head">
        <h1>Trash</h1>
      </header>
      {error && !noteToDelete && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <NoteGrid
        data={data}
        renderNote={(note) => (
          <NoteCard key={note.id} note={note} linked={false}>
            <button
              type="button"
              aria-label={`Restore ${note.title}`}
              onClick={() => handleRestore(note)}
            >
              <RotateCcw />
            </button>
            <button
              type="button"
              aria-label={`Delete ${note.title} forever`}
              onClick={() => setNoteToDelete(note)}
            >
              <Trash2 />
            </button>
          </NoteCard>
        )}
        empty={
          <div className="page-message">
            <Notepad mood="asleep" />
            <p>The trash is empty.</p>
          </div>
        }
      />

      {noteToDelete && (
        <ConfirmDialog
          title="Delete this note?"
          message={`"${noteToDelete.title}" cannot be restored after this.`}
          confirmLabel="Delete forever"
          busy={deleting}
          error={error}
          onConfirm={handleDelete}
          onCancel={closeDialog}
        />
      )}
    </>
  );
}
