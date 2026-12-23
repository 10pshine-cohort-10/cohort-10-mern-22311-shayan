import { useState } from 'react';
import { motion } from 'motion/react';
import { Plus } from 'lucide-react';
import useBoardDrag from '../hooks/useBoardDrag';
import { COLORS } from '../utils/colors';

const START_NOTES = [
  { id: 1, text: 'Drag me around', color: 'sun', x: 6, y: 14, tilt: -5 },
  { id: 2, text: 'Call Ammi before 9', color: 'coral', x: 38, y: 48, tilt: 3 },
  { id: 3, text: 'Chai, then the demo', color: 'mint', x: 68, y: 16, tilt: 6 },
];
const MAX_NOTES = 9;

// A small board on the landing page. Nothing here is saved.
export default function TryBoard() {
  const [notes, setNotes] = useState(START_NOTES);
  const [text, setText] = useState('');

  const dragProps = useBoardDrag({
    onMove: (id, position) =>
      setNotes((current) =>
        current.map((note) => (note.id === id ? { ...note, ...position } : note))
      ),
  });

  const handleAdd = (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    setNotes((current) => {
      const id = current.at(-1).id + 1;
      const note = {
        id,
        text: text.trim(),
        color: COLORS[(id + 2) % COLORS.length],
        // Steps through the board, so new notes do not land on top of each other
        x: (id * 23) % 72,
        y: (id * 31) % 58,
        tilt: (id % 5) * 3 - 6,
      };
      return [...current, note].slice(-MAX_NOTES);
    });
    setText('');
  };

  return (
    <div className="try">
      <form onSubmit={handleAdd}>
        <input
          aria-label="Your thought"
          placeholder="Type a thought and press Enter"
          maxLength={60}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" className="icon-button" aria-label="Stick it on the board">
          <Plus />
        </button>
      </form>
      <div className="board">
        {notes.map((note) => (
          <motion.p
            key={note.id}
            className={`sticky color-${note.color}`}
            style={{ '--x': `${note.x}%`, '--y': `${note.y}%` }}
            initial={{ scale: 0, rotate: 0 }}
            animate={{ scale: 1, rotate: note.tilt }}
            whileHover={{ scale: 1.04 }}
            {...dragProps(note.id)}
          >
            {note.text}
          </motion.p>
        ))}
      </div>
    </div>
  );
}
