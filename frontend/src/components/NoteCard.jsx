import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ListChecks } from 'lucide-react';
import { countTasks, formatDate, htmlToText } from '../utils/noteText';

// "children" are the buttons in the corner. They differ between dashboard and trash.
export default function NoteCard({ note, linked = true, children }) {
  const tasks = countTasks(note.content);
  const body = (
    <>
      <h2>{note.title}</h2>
      <p>{htmlToText(note.content).slice(0, 260) || 'Nothing written yet'}</p>
      {tasks.total > 0 && (
        <span className="task-count">
          <ListChecks />
          {tasks.done} of {tasks.total} done
        </span>
      )}
    </>
  );

  return (
    <motion.li
      layout
      className={`note-card color-${note.color}`}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -6, rotate: -1 }}
      exit={{ opacity: 0, scale: 0.8, rotate: 6 }}
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
    >
      {linked ? (
        <Link to={`/notes/${note.id}`} className="note-body">
          {body}
        </Link>
      ) : (
        <div className="note-body">{body}</div>
      )}
      <footer>
        <time dateTime={note.updated_at}>{formatDate(note.updated_at)}</time>
        {note.category && <span className="tag">{note.category}</span>}
        <div className="card-actions">{children}</div>
      </footer>
    </motion.li>
  );
}
