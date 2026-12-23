import { AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// The grid of cards, or the board if one is given.
// Also shows the loading, error and empty states, and the page buttons.
export default function NoteGrid({ data, renderNote, empty, board }) {
  const { notes, page, setPage, totalPages, loading, error, reload } = data;

  if (loading) return <p className="page-message">Loading...</p>;
  if (error) {
    return (
      <div className="page-message" role="alert">
        <p className="error">{error}</p>
        <button type="button" className="button" onClick={reload}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <>
      {board && notes.length > 0 ? (
        board
      ) : (
        <ul className="note-grid">
          <AnimatePresence mode="popLayout">{notes.map(renderNote)}</AnimatePresence>
        </ul>
      )}
      {notes.length === 0 && empty}
      {totalPages > 1 && (
        <nav className="pager" aria-label="Pages">
          <button
            type="button"
            className="icon-button"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft />
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="icon-button"
            aria-label="Next page"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight />
          </button>
        </nav>
      )}
    </>
  );
}
