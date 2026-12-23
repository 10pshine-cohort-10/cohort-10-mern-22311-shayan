import { motion } from 'motion/react';
import { COLORS } from '../utils/colors';

const PIECES = Array.from({ length: 36 }, (_, index) => {
  const angle = (index / 36) * Math.PI * 2;
  const distance = 140 + (index % 5) * 45;
  return {
    id: index,
    color: COLORS[index % COLORS.length],
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance * 0.7,
    turn: (index % 2 ? 1 : -1) * (180 + index * 12),
  };
});

export default function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {PIECES.map((piece) => (
        <motion.span
          key={piece.id}
          className={`color-${piece.color}`}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
          animate={{
            x: piece.x,
            y: [0, piece.y - 60, piece.y + 160],
            scale: [0, 1.3, 1],
            rotate: piece.turn,
            opacity: [1, 1, 0],
          }}
          transition={{ duration: 1.6, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}
