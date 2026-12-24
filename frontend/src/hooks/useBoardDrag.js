import { useRef } from 'react';

const CLICK_DISTANCE = 5; // a smaller movement is still a click

const keepInside = (value, max) => Math.min(Math.max(value, 0), max);

// Lets the user drag notes that lie on a board. Give each note the props from dragProps(id).
// Positions are percentages of the board, so the notes still fit when the window changes size.
export default function useBoardDrag({ onMove, onDrop }) {
  const drag = useRef(null); // the note being dragged, and where the drag started
  const wasDragged = useRef(false);

  const handleDown = (event, id) => {
    const note = event.currentTarget;
    drag.current = {
      id,
      startX: event.pageX,
      startY: event.pageY,
      left: note.offsetLeft,
      top: note.offsetTop,
      position: null,
    };
    wasDragged.current = false;
    note.setPointerCapture(event.pointerId); // keeps following a mouse that moves too fast
  };

  const handleMove = (event) => {
    const current = drag.current;
    if (!current) return;
    const moveX = event.pageX - current.startX;
    const moveY = event.pageY - current.startY;
    if (!current.position && Math.hypot(moveX, moveY) < CLICK_DISTANCE) return;

    const note = event.currentTarget;
    const board = note.parentElement;
    const left = keepInside(current.left + moveX, board.clientWidth - note.offsetWidth);
    const top = keepInside(current.top + moveY, board.clientHeight - note.offsetHeight);
    current.position = {
      x: (left / board.clientWidth) * 100,
      y: (top / board.clientHeight) * 100,
    };
    onMove(current.id, current.position);
  };

  const handleUp = () => {
    const current = drag.current;
    drag.current = null;
    if (!current?.position) return;
    wasDragged.current = true;
    onDrop?.(current.id, current.position);
  };

  // The browser sends a click after every drag. Stop it, or the note would open.
  const handleClick = (event) => {
    if (wasDragged.current) event.stopPropagation();
    wasDragged.current = false;
  };

  return (id) => ({
    onPointerDown: (event) => handleDown(event, id),
    onPointerMove: handleMove,
    onPointerUp: handleUp,
    onPointerCancel: handleUp,
    onClickCapture: handleClick,
  });
}
