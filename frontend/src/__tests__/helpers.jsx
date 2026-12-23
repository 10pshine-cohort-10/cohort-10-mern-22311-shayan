import { fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import { authApi, clearToken, notesApi, saveToken, todosApi } from '../utils/api';

export const user = { id: 1, name: 'Sara Khan', email: 'sara@test.com' };
export const note = {
  id: 7,
  title: 'Shopping',
  content: '<p>Buy <strong>milk</strong></p>',
  color: 'sun',
  category: 'Home',
  is_pinned: false,
  board_x: null,
  board_y: null,
  updated_at: '2026-12-24T10:00:00.000Z',
};
export const todo = { id: 1, text: 'Call Ali', is_done: false };

export const pageOf = (notes, extra) => ({
  notes,
  total: notes.length,
  page: 1,
  totalPages: 1,
  ...extra,
});

export function openApp(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
}

export function openLoggedIn(path = '/notes') {
  saveToken('token');
  jest.spyOn(authApi, 'me').mockResolvedValue({ user });
  openApp(path);
}

// Every test starts with one note and one to-do. A test can change these answers.
export function mockServer() {
  beforeEach(() => {
    jest.spyOn(notesApi, 'list').mockResolvedValue(pageOf([note]));
    jest.spyOn(notesApi, 'get').mockResolvedValue({ note });
    jest.spyOn(notesApi, 'stats').mockResolvedValue({
      total: 1,
      pinned: 0,
      categories: [{ name: 'Home', count: 1 }],
      week: [],
    });
    jest.spyOn(todosApi, 'list').mockResolvedValue({ todos: [todo] });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    clearToken();
    localStorage.clear();
  });
}

// jsdom has no layout, so the board gets a size here: 1000 by 500
export function mockBoardSize() {
  jest.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1000);
  jest.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(500);
}

export function dragBy(element, x, y) {
  const send = (type, clientX, clientY) =>
    fireEvent(element, new MouseEvent(type, { bubbles: true, clientX, clientY }));
  send('pointerdown', 0, 0);
  send('pointermove', x, y);
  send('pointerup', x, y);
}
