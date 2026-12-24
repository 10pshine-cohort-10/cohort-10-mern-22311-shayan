import { useCallback, useEffect, useRef, useState } from 'react';
import { todosApi } from '../utils/api';
import useWindowEvent from './useWindowEvent';

const countLeft = (todos) => todos.filter((todo) => !todo.is_done).length;

export default function useTodos() {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);
  const latest = useRef([]); // the newest list, also before React has drawn it

  const change = useCallback((update) => {
    latest.current = update(latest.current);
    setTodos(latest.current);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    todosApi
      .list(controller.signal)
      .then((data) => {
        change(() => data.todos);
        setLoading(false);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [reloadCount, change]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  useWindowEvent('todos:changed', reload);

  // Runs a request and says if it worked. The message is shown when it did not.
  const attempt = async (action) => {
    try {
      await action();
      setError('');
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  };

  const add = (text) =>
    attempt(async () => {
      const { todo } = await todosApi.create(text);
      change((current) => [todo, ...current]);
    });

  const toggle = (todo) =>
    attempt(async () => {
      const { is_done: isDone } = await todosApi.setDone(todo.id, !todo.is_done);
      change((current) =>
        current.map((item) => (item.id === todo.id ? { ...item, is_done: isDone } : item))
      );
    });

  const remove = (todo) =>
    attempt(async () => {
      await todosApi.remove(todo.id);
      change((current) => current.filter((item) => item.id !== todo.id));
    });

  const left = countLeft(todos);
  const getLeft = () => countLeft(latest.current);
  return { todos, left, getLeft, loading, error, add, toggle, remove };
}
