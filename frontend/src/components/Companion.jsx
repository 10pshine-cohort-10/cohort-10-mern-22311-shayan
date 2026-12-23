import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { questionLink } from '../utils/questions';
import Notepad from './Notepad';

const JUMP = { y: [0, -26, 0, -10, 0], scaleY: [1, 1.08, 0.9, 1.03, 1] };

const isSleepTime = () => new Date().getHours() < 5;

// The notepad at the top of the dashboard. It comments on the day, jumps when it has
// something new to say, and asks a question when it is clicked.
export default function Companion({ message, remark, onAsk }) {
  const isAsleep = isSleepTime() && !remark;
  const text = remark?.text || (isAsleep ? 'Zzz... wake me if you have an idea.' : message);

  return (
    <div className="companion">
      <motion.button
        type="button"
        aria-label="Ask me something"
        onClick={onAsk}
        whileHover={{ rotate: [0, -6, 6, 0] }}
      >
        {/* A new key starts the jump again */}
        <motion.span
          key={remark?.id ?? 'quiet'}
          animate={remark ? JUMP : undefined}
          transition={{ duration: 0.7 }}
        >
          <Notepad mood={isAsleep ? 'asleep' : 'awake'} />
        </motion.span>
      </motion.button>
      <AnimatePresence mode="wait">
        {text && (
          <motion.output
            key={text}
            className="bubble"
            initial={{ opacity: 0, scale: 0.85, x: -8 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {text}
            {remark?.isQuestion && <Link to={questionLink(text)}>Write about it</Link>}
          </motion.output>
        )}
      </AnimatePresence>
    </div>
  );
}
