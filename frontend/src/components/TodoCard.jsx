import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Plus, X } from 'lucide-react';
import Confetti from './Confetti';

// "onTick" gets the number of to-dos that are left, so the companion can cheer
export default function TodoCard({ data, onTick }) {
  const { todos, left, getLeft, error, add, toggle, remove } = data;
  const [text, setText] = useState('');
  const [party, setParty] = useState(0); // a new number starts new confetti

  const handleAdd = async (event) => {
    event.preventDefault();
    if (!text.trim() || !(await add(text))) return;
    // Keep what was typed while the request was running
    setText((current) => (current === text ? '' : current));
  };

  const handleToggle = async (todo) => {
    const worked = await toggle(todo);
    if (!worked || todo.is_done) return;
    // Counted now, because another to-do may have been ticked in the meantime
    const nowLeft = getLeft();
    onTick(nowLeft);
    if (nowLeft === 0) setParty((count) => count + 1); // that was the last one
  };

  return (
    <section className="todo-card" aria-labelledby="todo-title">
      {party > 0 && <Confetti key={party} />}
      <header>
        <h2 id="todo-title">To-do list</h2>
        <span>{left ? `${left} left` : 'All clear'}</span>
      </header>
      <form onSubmit={handleAdd}>
        <input
          aria-label="New to-do"
          placeholder="Add something to do"
          value={text}
          maxLength={200}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" className="icon-button" aria-label="Add to-do">
          <Plus />
        </button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!data.loading && todos.length === 0 && (
        <p className="todo-empty">Nothing to do. Add one small thing, or enjoy the quiet.</p>
      )}
      <ul>
        <AnimatePresence initial={false}>
          {todos.map((todo) => (
            <motion.li
              key={todo.id}
              layout
              className={todo.is_done ? 'done' : ''}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 40 }}
            >
              <label>
                <input type="checkbox" checked={todo.is_done} onChange={() => handleToggle(todo)} />
                <span className="tick">
                  <Check />
                </span>
                <span>{todo.text}</span>
              </label>
              <button type="button" aria-label={`Remove ${todo.text}`} onClick={() => remove(todo)}>
                <X />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  );
}
