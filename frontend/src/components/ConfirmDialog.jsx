import { useEffect, useRef } from 'react';

export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  busy = false,
  error = '',
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);

  // showModal keeps the keyboard focus inside the dialog
  useEffect(() => {
    dialogRef.current.showModal();
  }, []);

  // The Escape key must not close the dialog while the request is running
  const handleEscape = (event) => {
    if (busy) event.preventDefault();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="dialog-title"
      onCancel={handleEscape}
      onClose={onCancel}
    >
      <h2 id="dialog-title">{title}</h2>
      <p>{message}</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button type="button" className="button secondary" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </button>
        <button type="button" className="button danger" onClick={onConfirm} disabled={busy}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
