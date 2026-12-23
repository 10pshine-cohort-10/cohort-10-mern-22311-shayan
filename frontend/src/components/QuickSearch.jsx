import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Lightbulb,
  LogOut,
  Moon,
  NotebookPen,
  Plus,
  Search,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import useNotes from '../hooks/useNotes';
import { questionAt, questionLink } from '../utils/questions';
import { getTheme, setTheme } from '../utils/theme';

const MAX_NOTES = 5;

// Opened with Ctrl+K. Finds notes and runs commands without the mouse.
export default function QuickSearch({ onClose }) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const dialogRef = useRef(null);
  const [text, setText] = useState('');
  const [selected, setSelected] = useState(0);
  const search = text.trim();
  const matches = (label) => label.toLowerCase().includes(search.toLowerCase());

  const { notes, searchedFor, error } = useNotes({ search });
  const isSearching = searchedFor !== search;
  // Until the new answer arrives, keep only the titles that match. Otherwise a quick Enter
  // could open a note from the search before.
  const found = isSearching ? notes.filter((note) => matches(note.title)) : notes;

  useEffect(() => {
    dialogRef.current.showModal();
  }, []);

  const commands = [
    { label: 'New note', Icon: Plus, run: () => navigate('/notes/new') },
    {
      label: 'Give me something to write about',
      Icon: Lightbulb,
      // The seconds give another question almost every time
      run: () => navigate(questionLink(questionAt(new Date().getSeconds()))),
    },
    { label: 'All notes', Icon: NotebookPen, run: () => navigate('/notes') },
    { label: 'Trash', Icon: Trash2, run: () => navigate('/trash') },
    { label: 'Profile', Icon: UserRound, run: () => navigate('/profile') },
    {
      label: 'Switch between light and dark',
      Icon: Moon,
      run: () => setTheme(getTheme() === 'dark' ? 'light' : 'dark'),
    },
    { label: 'Log out', Icon: LogOut, run: logout },
  ].filter((command) => matches(command.label));

  const options = [
    ...found.slice(0, MAX_NOTES).map((note) => ({
      id: note.id,
      label: note.title,
      color: note.color,
      Icon: FileText,
      run: () => navigate(`/notes/${note.id}`),
    })),
    ...commands.map((command) => ({ ...command, id: command.label })),
  ];
  const emptyText = error || (isSearching ? 'Searching...' : 'Nothing found.');
  // The list gets shorter while typing, so the selected row may no longer exist
  const current = Math.min(selected, options.length - 1);

  const choose = (option) => {
    onClose();
    option.run();
  };

  // With the arrow keys, the selected row can be outside the visible part of the list
  const moveTo = (index) => {
    setSelected(index);
    document.getElementById(`quick-${index}`).scrollIntoView({ block: 'nearest' });
  };

  const handleKey = (event) => {
    if (!options.length) return;
    if (event.key === 'ArrowDown') moveTo((current + 1) % options.length);
    else if (event.key === 'ArrowUp') moveTo((current - 1 + options.length) % options.length);
    else if (event.key === 'Enter') choose(options[current]);
    else return;
    event.preventDefault();
  };

  return (
    // closedby="any" lets a click outside close the dialog
    <dialog
      ref={dialogRef}
      className="quick"
      aria-label="Quick search"
      closedby="any"
      onClose={onClose}
    >
      <label className="search">
        <Search />
        <input
          role="combobox"
          aria-expanded="true"
          aria-controls="quick-list"
          aria-activedescendant={options.length ? `quick-${current}` : undefined}
          aria-label="Find a note or a command"
          placeholder="Find a note or a command"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setSelected(0);
          }}
          onKeyDown={handleKey}
        />
        <kbd>Esc</kbd>
      </label>
      <div id="quick-list" role="listbox" aria-label="Results">
        {options.map((option, index) => (
          <button
            key={option.id}
            id={`quick-${index}`}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={index === current}
            onMouseMove={() => setSelected(index)}
            onClick={() => choose(option)}
          >
            <span className={`quick-icon color-${option.color || 'night'}`}>
              <option.Icon />
            </span>
            {option.label}
          </button>
        ))}
        {!options.length && <p>{emptyText}</p>}
      </div>
    </dialog>
  );
}
