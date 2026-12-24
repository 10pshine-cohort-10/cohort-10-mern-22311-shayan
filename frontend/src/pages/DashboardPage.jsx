import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pin, Search, Trash2 } from 'lucide-react';
import Companion from '../components/Companion';
import NoteBoard from '../components/NoteBoard';
import NoteCard from '../components/NoteCard';
import NoteFilters, { ALL_NOTES } from '../components/NoteFilters';
import NoteGrid from '../components/NoteGrid';
import Notepad from '../components/Notepad';
import Toast from '../components/Toast';
import TodoCard from '../components/TodoCard';
import WeekCard from '../components/WeekCard';
import { useAuth } from '../context/AuthContext';
import useCompanion from '../hooks/useCompanion';
import useNotes from '../hooks/useNotes';
import usePageTitle from '../hooks/usePageTitle';
import useTodos from '../hooks/useTodos';
import useWindowEvent from '../hooks/useWindowEvent';
import { notesApi } from '../utils/api';
import { EXAMPLE_NOTE } from '../utils/exampleNote';
import { cheerFor, dayMessage } from '../utils/remarks';

const EMPTY_STATS = { total: 0, pinned: 0, categories: [], week: [] };
const LAYOUT_KEY = 'notes_layout';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return 'Up late';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState(ALL_NOTES);
  const [layout, setLayout] = useState(() => localStorage.getItem(LAYOUT_KEY) || 'grid');
  const [stats, setStats] = useState(null);
  const [statsFailed, setStatsFailed] = useState(false);
  const [statsTry, setStatsTry] = useState(0);
  const [toast, setToast] = useState(null);
  const searchRef = useRef(null);
  const lastMoves = useRef({}); // the newest move of every note on the board

  const companion = useCompanion();
  const todos = useTodos();
  const data = useNotes({ ...filter, search });
  const { notes, setPage, reload, patchNote } = data;
  usePageTitle('Notes');

  // The list changes after every action, so the numbers are loaded again with it
  useEffect(() => {
    const controller = new AbortController();
    notesApi
      .stats(controller.signal)
      .then((data) => {
        setStats(data);
        setStatsFailed(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatsFailed(true);
      });
    return () => controller.abort();
  }, [notes, statsTry]);

  // "/" jumps to the search box, unless the user is typing somewhere
  const handleKey = useCallback((event) => {
    if (event.key !== '/' || event.target.closest('input, textarea')) return;
    event.preventDefault();
    searchRef.current.focus();
  }, []);
  useWindowEvent('keydown', handleKey);

  const closeToast = useCallback(() => setToast(null), []);

  const showFilter = (next) => {
    setFilter(next);
    setPage(1);
  };

  const handleSearch = (event) => {
    setSearch(event.target.value);
    setPage(1);
  };

  const showLayout = (next) => {
    setLayout(next);
    localStorage.setItem(LAYOUT_KEY, next);
    if (next === 'board') companion.say('Drag them anywhere. I remember where you put them.');
  };

  // Runs a request, then loads the list again. A failure is shown in the toast.
  const act = async (request, { remark, nextToast = null } = {}) => {
    try {
      await request();
      setToast(nextToast);
      if (remark) companion.say(remark);
      reload();
    } catch (err) {
      setToast({ text: err.message });
    }
  };

  const handlePin = (note) =>
    act(() => notesApi.setPinned(note.id, !note.is_pinned), {
      remark: note.is_pinned ? '' : 'Good choice. That one stays on top.',
    });

  const handleTrash = (note) => {
    const undo = () => act(() => notesApi.restore(note.id), { remark: 'Phew. It is back.' });
    act(() => notesApi.moveToTrash(note.id), { nextToast: { text: 'Moved to trash', undo } });
  };

  const handlePlace = async (id, { x, y }) => {
    const before = notes.find((note) => note.id === id);
    const move = { x, y };
    lastMoves.current[id] = move;
    patchNote(id, { board_x: x, board_y: y });
    try {
      await notesApi.setPosition(id, move);
    } catch (err) {
      // Put the note back, unless it was moved again in the meantime
      if (lastMoves.current[id] === move) {
        patchNote(id, { board_x: before.board_x, board_y: before.board_y });
      }
      setToast({ text: err.message });
    }
  };

  const handleTidy = () => act(notesApi.tidy, { remark: 'Much better. I like straight rows.' });

  const isFiltered = Boolean(search) || filter !== ALL_NOTES;
  const isReady = stats && !todos.loading;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>
            {greeting()}, {user.name.split(' ')[0]}
          </h1>
          <Companion
            message={isReady ? dayMessage(stats, todos.left) : ''}
            remark={companion.remark}
            onAsk={companion.ask}
          />
        </div>
        <label className="search">
          <Search />
          <input
            ref={searchRef}
            type="search"
            aria-label="Search your notes"
            placeholder="Search notes"
            value={search}
            onChange={handleSearch}
          />
          <kbd>/</kbd>
        </label>
      </header>

      <div className="overview">
        <TodoCard data={todos} onTick={(left) => companion.say(cheerFor(left))} />
        {statsFailed && !stats ? (
          <section className="week-card">
            <p role="alert">Could not load your week.</p>
            <button
              type="button"
              className="button secondary"
              onClick={() => setStatsTry((count) => count + 1)}
            >
              Try again
            </button>
          </section>
        ) : (
          <WeekCard stats={stats || EMPTY_STATS} />
        )}
      </div>

      <NoteFilters
        stats={stats || EMPTY_STATS}
        filter={filter}
        onFilter={showFilter}
        layout={layout}
        onLayout={showLayout}
        onTidy={handleTidy}
      />

      <NoteGrid
        data={data}
        board={layout === 'board' && <NoteBoard notes={notes} onPlace={handlePlace} />}
        renderNote={(note) => (
          <NoteCard key={note.id} note={note}>
            <button
              type="button"
              aria-label={`Pin ${note.title}`}
              aria-pressed={note.is_pinned}
              onClick={() => handlePin(note)}
            >
              <Pin />
            </button>
            <button
              type="button"
              aria-label={`Move ${note.title} to trash`}
              onClick={() => handleTrash(note)}
            >
              <Trash2 />
            </button>
          </NoteCard>
        )}
        empty={
          isFiltered ? (
            <div className="page-message">
              <Notepad mood="asleep" />
              <p>No notes match this.</p>
            </div>
          ) : (
            <div className="page-message">
              <p>A blank page. What is on your mind?</p>
              <div className="actions">
                <Link to="/notes/new" className="button">
                  Write your first note
                </Link>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => act(() => notesApi.create(EXAMPLE_NOTE))}
                >
                  Show me an example
                </button>
              </div>
            </div>
          )
        }
      />

      <Toast toast={toast} onClose={closeToast} />
    </>
  );
}
