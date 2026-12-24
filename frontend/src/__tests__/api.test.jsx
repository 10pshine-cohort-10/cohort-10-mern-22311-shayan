import { authApi, clearToken, notesApi, saveToken, todosApi } from '../utils/api';
import { connectLive, disconnectLive } from '../utils/live';

const reply = (status, data) => ({
  ok: status < 400,
  status,
  json: async () => {
    if (data === undefined) throw new SyntaxError('No JSON');
    return data;
  },
});

describe('api', () => {
  beforeEach(() => {
    globalThis.fetch = jest.fn();
  });
  afterEach(clearToken);

  test('sends the saved token and encodes the search text', async () => {
    saveToken('abc');
    fetch.mockResolvedValue(reply(200, { notes: [] }));

    await notesApi.list({ search: 'a & b', page: 2 });

    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('/api/notes?search=a+%26+b&page=2&view=all&category=');
    expect(options.headers.Authorization).toBe('Bearer abc');
  });

  test('names its own window, so the server does not send the change back to it', async () => {
    connectLive('abc');
    fetch.mockResolvedValue(reply(200, {}));

    await notesApi.tidy();
    disconnectLive();
    await notesApi.tidy();

    const [first, second] = fetch.mock.calls.map(([, options]) => options.headers['X-Socket-Id']);
    expect(first).toBe('this-window');
    expect(second).toBeUndefined();
  });

  test('delete works without a response body', async () => {
    fetch.mockResolvedValue(reply(204));
    await expect(notesApi.moveToTrash(3)).resolves.toBeNull();
  });

  test('throws the message sent by the server', async () => {
    fetch.mockResolvedValue(reply(409, { message: 'Email already registered' }));
    await expect(authApi.register({})).rejects.toMatchObject({
      message: 'Email already registered',
      status: 409,
    });
  });

  test('announces an expired session', async () => {
    saveToken('old');
    const listener = jest.fn();
    window.addEventListener('session-expired', listener);
    fetch.mockResolvedValue(reply(401, { message: 'Invalid or expired token' }));

    await expect(authApi.me()).rejects.toThrow('Invalid or expired token');

    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener('session-expired', listener);
  });

  test('does not end a newer login when an old request is refused', async () => {
    saveToken('old');
    const listener = jest.fn();
    window.addEventListener('session-expired', listener);
    fetch.mockImplementation(async () => {
      saveToken('new');
      return reply(401, { message: 'Invalid or expired token' });
    });

    await expect(authApi.me()).rejects.toThrow('Invalid or expired token');

    expect(listener).not.toHaveBeenCalled();
    window.removeEventListener('session-expired', listener);
  });

  test('sends every note and to-do action to the right address', async () => {
    fetch.mockResolvedValue(reply(200, {}));
    await notesApi.setPinned(3, true);
    await notesApi.setPosition(3, { x: 10, y: 20 });
    await notesApi.tidy();
    await notesApi.restore(3);
    await notesApi.deleteForever(3);
    await todosApi.create('Buy milk');
    await todosApi.setDone(4, true);
    await todosApi.remove(4);

    const calls = fetch.mock.calls.map(([url, options]) => `${options.method} ${url}`);
    expect(calls).toEqual([
      'PATCH /api/notes/3/pin',
      'PATCH /api/notes/3/position',
      'POST /api/notes/tidy',
      'POST /api/notes/3/restore',
      'DELETE /api/notes/3/forever',
      'POST /api/todos',
      'PATCH /api/todos/4',
      'DELETE /api/todos/4',
    ]);
  });

  test('reports a request that was cancelled while the answer was arriving', async () => {
    const controller = new AbortController();
    controller.abort();
    fetch.mockResolvedValue(reply(200));
    await expect(notesApi.stats(controller.signal)).rejects.toThrow('No JSON');
  });

  test('gives a clear message when the backend is down', async () => {
    fetch.mockResolvedValue(reply(502));
    await expect(authApi.me()).rejects.toThrow('Could not reach the server');
  });
});
