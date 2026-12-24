import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const TOAST_TIME = 6000;

// A short message at the bottom. "toast" is null or { text, undo }, where undo is optional.
export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, TOAST_TIME);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  return (
    <AnimatePresence>
      {toast && (
        <motion.output
          className="toast"
          initial={{ y: 60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 60, opacity: 0 }}
        >
          {toast.text}
          {toast.undo && (
            <button type="button" onClick={toast.undo}>
              Undo
            </button>
          )}
        </motion.output>
      )}
    </AnimatePresence>
  );
}
