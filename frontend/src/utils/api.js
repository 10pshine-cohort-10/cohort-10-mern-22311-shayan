import { getSocketId } from './live';

export const TOKEN_KEY = 'notes_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// One place for every request: adds the token, reads JSON and turns failures into errors
async function request(path, { method = 'GET', body, signal } = {}) {
  const token = getToken();
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  // Lets the server tell every tab about a change except this one
  if (getSocketId()) headers['X-Socket-Id'] = getSocketId();

  const response = await fetch(`/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });
  // Delete sends no body, and a stopped backend sends no JSON
  const data = await response.json().catch((err) => {
    if (signal?.aborted) throw err; // the page was left while the answer was arriving
    return null;
  });

  if (!response.ok) {
    // The login expired: AuthContext listens for this and shows the login page.
    // A late answer to an older login must not end the new one.
    const isCurrent = token && token === getToken();
    if (response.status === 401 && isCurrent) window.dispatchEvent(new Event('session-expired'));
    const error = new Error(data?.message || 'Could not reach the server. Please try again.');
    error.status = response.status;
    throw error;
  }
  return data;
}

export const authApi = {
  register: (values) => request('/auth/register', { method: 'POST', body: values }),
  login: (values) => request('/auth/login', { method: 'POST', body: values }),
  me: () => request('/auth/me'),
  updateProfile: (values) => request('/auth/profile', { method: 'PUT', body: values }),
  changePassword: (values) => request('/auth/password', { method: 'PUT', body: values }),
};

const notePath = (id) => `/notes/${encodeURIComponent(id)}`;

export const notesApi = {
  list: ({ search = '', page = 1, view = 'all', category = '', signal } = {}) =>
    request(`/notes?${new URLSearchParams({ search, page, view, category })}`, { signal }),
  stats: (signal) => request('/notes/stats', { signal }),
  get: (id, signal) => request(notePath(id), { signal }),
  create: (note) => request('/notes', { method: 'POST', body: note }),
  update: (id, note) => request(notePath(id), { method: 'PUT', body: note }),
  setPinned: (id, pinned) => request(`${notePath(id)}/pin`, { method: 'PATCH', body: { pinned } }),
  setPosition: (id, position) =>
    request(`${notePath(id)}/position`, { method: 'PATCH', body: position }),
  tidy: () => request('/notes/tidy', { method: 'POST' }),
  moveToTrash: (id) => request(notePath(id), { method: 'DELETE' }),
  restore: (id) => request(`${notePath(id)}/restore`, { method: 'POST' }),
  deleteForever: (id) => request(`${notePath(id)}/forever`, { method: 'DELETE' }),
};

export const todosApi = {
  list: (signal) => request('/todos', { signal }),
  create: (text) => request('/todos', { method: 'POST', body: { text } }),
  setDone: (id, done) => request(`/todos/${id}`, { method: 'PATCH', body: { done } }),
  remove: (id) => request(`/todos/${id}`, { method: 'DELETE' }),
};
