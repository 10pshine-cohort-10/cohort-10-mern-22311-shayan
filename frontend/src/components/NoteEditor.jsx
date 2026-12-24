import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import useAutosave from '../hooks/useAutosave';
import usePageTitle from '../hooks/usePageTitle';
import useWindowEvent from '../hooks/useWindowEvent';
import { getToken, notesApi } from '../utils/api';
import { COLORS } from '../utils/colors';
import { announce } from '../utils/live';
import { countWords, downloadNote } from '../utils/noteText';
import ConfirmDialog from './ConfirmDialog';
import RichTextEditor from './RichTextEditor';

const STATUS_TEXT = { saving: 'Saving...', saved: 'Saved' };

// The part of a note that can be edited here
const toDraft = ({ title, content, color, category }) => ({
  title,
  content: content || '',
  color,
  category,
});

export default function NoteEditor({ note, categories }) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState(() => toDraft(note));
  const [isLeaving, setIsLeaving] = useState(false);
  const noteId = useRef(note.id); // empty until a new note is saved for the first time
  const serverCopy = useRef(JSON.stringify(toDraft(note)));
  const loginToken = useRef(getToken()); // the login that opened this note
  const version = useRef(0); // goes up with every save and every load
  const isOpen = useRef(true);
  const titleRef = useRef(null);
  const editorRef = useRef(null);
  const title = draft.title.trim() || 'Untitled';
  usePageTitle(title);

  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  // A new note starts in the title, or in the text if it already has a title
  useEffect(() => {
    if (note.id) return;
    if (note.title) editorRef.current.commands.focus();
    else titleRef.current.focus();
  }, [note]);

  const save = useCallback(async (current) => {
    // Another tab may have switched accounts. This note must not end up in that account.
    if (getToken() !== loginToken.current) throw new Error('The login has changed');
    version.current += 1;
    const body = { ...current, title: current.title.trim() || 'Untitled' };
    const { note: stored } = noteId.current
      ? await notesApi.update(noteId.current, body)
      : await notesApi.create(body);
    noteId.current = stored.id;
    serverCopy.current = JSON.stringify(toDraft(stored));

    if (isOpen.current) {
      // Put the id of a new note in the address bar, so a refresh opens this note
      window.history.replaceState(window.history.state, '', `/notes/${stored.id}`);
    } else {
      // The user already left. The list that is open now still shows the old version.
      announce('notes:changed');
    }
  }, []);

  const { status, flush, isDirty, accept } = useAutosave(draft, save);

  // The note was changed in another window. Show that version, unless there are
  // changes here that are not saved yet.
  const followOtherWindow = useCallback(async () => {
    if (!noteId.current || isDirty()) return;
    version.current += 1;
    const startedAt = version.current;
    try {
      const { note: remote } = await notesApi.get(noteId.current);
      const next = toDraft(remote);
      const copy = JSON.stringify(next);
      // Skip an answer that is older than a save or another load
      const isOld = version.current !== startedAt;
      if (isOld || isDirty() || copy === serverCopy.current) return;

      serverCopy.current = copy;
      accept(next);
      setDraft(next);
      editorRef.current.commands.setContent(next.content, { emitUpdate: false });
    } catch {
      // If there is a real problem, the next save shows it
    }
  }, [isDirty, accept]);
  useWindowEvent('notes:changed', followOtherWindow);

  const change = (field, value) => setDraft((current) => ({ ...current, [field]: value }));

  const goBack = () => navigate('/notes');

  const handleBack = async () => {
    if (await flush()) goBack();
    else setIsLeaving(true);
  };

  // Enter in the title jumps into the text
  const handleTitleKey = (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    editorRef.current.commands.focus('start');
  };

  return (
    <main className={`note-page color-${draft.color}`}>
      <header className="note-bar">
        <button
          type="button"
          className="icon-button"
          aria-label="Back to notes"
          onClick={handleBack}
        >
          <ArrowLeft />
        </button>
        <output className="save-status">
          {STATUS_TEXT[status]}
          {status === 'error' && (
            <button type="button" onClick={flush}>
              Not saved. Try again
            </button>
          )}
        </output>
        <button
          type="button"
          className="icon-button"
          title="Print or save as PDF"
          aria-label="Print or save as PDF"
          onClick={() => window.print()}
        >
          <Printer />
        </button>
        <button
          type="button"
          className="icon-button"
          title="Download as text"
          aria-label="Download as text"
          onClick={() => downloadNote(title, draft.content)}
        >
          <Download />
        </button>
      </header>

      <div className="note-head">
        <textarea
          ref={titleRef}
          className="note-title"
          aria-label="Title"
          placeholder="Give it a title"
          rows={1}
          maxLength={255}
          value={draft.title}
          // A title is one line of text, but long titles may wrap
          onChange={(event) => change('title', event.target.value.replace(/\n/g, ' '))}
          onKeyDown={handleTitleKey}
        />
        <div className="note-options">
          <input
            aria-label="Category"
            placeholder="Add a category"
            list="category-list"
            maxLength={40}
            value={draft.category}
            onChange={(event) => change('category', event.target.value)}
          />
          <datalist id="category-list">
            {categories.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <fieldset className="swatches">
            <legend className="visually-hidden">Note colour</legend>
            {COLORS.map((color) => (
              <label key={color} className={`color-${color}`} title={color}>
                <input
                  type="radio"
                  name="color"
                  aria-label={color}
                  checked={draft.color === color}
                  onChange={() => change('color', color)}
                />
              </label>
            ))}
          </fieldset>
          <span className="word-count">{countWords(draft.content)} words</span>
        </div>
      </div>

      <div className="note-sheet">
        <RichTextEditor
          ref={editorRef}
          initialContent={draft.content}
          onChange={(content) => change('content', content)}
        />
      </div>

      {isLeaving && (
        <ConfirmDialog
          title="Leave without saving?"
          message="Your last changes could not be saved."
          confirmLabel="Leave"
          cancelLabel="Stay"
          onConfirm={goBack}
          onCancel={() => setIsLeaving(false)}
        />
      )}
    </main>
  );
}
