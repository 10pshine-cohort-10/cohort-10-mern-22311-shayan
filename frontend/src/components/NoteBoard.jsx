import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Pin } from 'lucide-react';
import useBoardDrag from '../hooks/useBoardDrag';
import useWindowEvent from '../hooks/useWindowEvent';
import { htmlToText } from '../utils/noteText';

const isNarrowWindow = () => window.innerWidth <= 860; // the same width as in the CSS

// Rows for notes that were never dragged: two in a row on phones, four on wide screens
function startPosition(index, isNarrow) {
  const columns = isNarrow ? 2 : 4;
  const column = index % columns;
  const row = Math.floor(index / columns);
  return { x: 2 + column * (96 / columns), y: 3 + row * (isNarrow ? 15 : 32) + (column % 2) * 3 };
}

// Every note leans a little, and always the same way
const tiltOf = (note) => (note.id % 7) - 3;

// The same notes as in the grid, as stickies that can be moved around.
// "onPlace" saves the new position.
export default function NoteBoard({ notes, onPlace }) {
  const navigate = useNavigate();
  const [dragged, setDragged] = useState(null); // { id, x, y } while a note is moving
  const [topId, setTopId] = useState(null); // the last note that was moved lies on top
  const [isNarrow, setIsNarrow] = useState(isNarrowWindow);

  const handleResize = useCallback(() => setIsNarrow(isNarrowWindow()), []);
  useWindowEvent('resize', handleResize);

  const dragProps = useBoardDrag({
    onMove: (id, position) => {
      setTopId(id);
      setDragged({ id, ...position });
    },
    onDrop: (id, position) => {
      setDragged(null);
      onPlace(id, position);
    },
  });

  // The board draws itself again with every move of the mouse, so read the texts only once
  const previews = useMemo(
    () => new Map(notes.map((note) => [note.id, htmlToText(note.content).slice(0, 120)])),
    [notes]
  );

  const placeOf = (note, index) => {
    if (dragged?.id === note.id) return dragged;
    if (typeof note.board_x === 'number') return { x: note.board_x, y: note.board_y };
    return startPosition(index, isNarrow);
  };

  return (
    <div className="board note-board">
      {notes.map((note, index) => {
        const { x, y } = placeOf(note, index);
        const isDragged = dragged?.id === note.id;
        return (
          <motion.button
            key={note.id}
            type="button"
            className={`sticky color-${note.color} ${isDragged ? 'dragged' : ''}`}
            style={{ '--x': `${x}%`, '--y': `${y}%`, zIndex: note.id === topId ? 2 : 1 }}
            initial={{ scale: 0 }}
            animate={{ scale: isDragged ? 1.08 : 1, rotate: isDragged ? 0 : tiltOf(note) }}
            transition={{ type: 'spring', stiffness: 380, damping: 24 }}
            whileHover={{ scale: 1.05 }}
            onClick={() => navigate(`/notes/${note.id}`)}
            {...dragProps(note.id)}
          >
            {note.is_pinned && <Pin className="sticky-pin" />}
            <strong>{note.title}</strong>
            <span>{previews.get(note.id)}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
