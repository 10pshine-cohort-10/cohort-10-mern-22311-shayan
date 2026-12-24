import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { notesApi, todosApi } from '../utils/api';
import { dragBy, mockBoardSize, mockServer, note, openLoggedIn, pageOf } from './helpers';

mockServer();

describe('notes', () => {
  test('are listed as plain text', async () => {
    openLoggedIn();
    expect(await screen.findByText('Shopping')).toBeInTheDocument();
    expect(screen.getByText('Buy milk')).toBeInTheDocument();
  });

  test('are searched after typing stops, and "/" jumps to the search box', async () => {
    openLoggedIn();
    await screen.findByText('Shopping');
    notesApi.list.mockResolvedValue(pageOf([]));

    await userEvent.keyboard('/zzz');

    expect(await screen.findByText('No notes match this.')).toBeInTheDocument();
    expect(notesApi.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: 'zzz', page: 1 })
    );
  });

  test('can be filtered by category', async () => {
    openLoggedIn();
    await userEvent.click(await screen.findByRole('button', { name: 'Home 1' }));
    await waitFor(() =>
      expect(notesApi.list).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'Home' }))
    );
  });

  test('are split into pages', async () => {
    notesApi.list.mockResolvedValue(pageOf([note], { total: 13, totalPages: 2 }));
    openLoggedIn();
    await userEvent.click(await screen.findByRole('button', { name: 'Next page' }));
    expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument();
  });

  test('can be pinned', async () => {
    const setPinned = jest.spyOn(notesApi, 'setPinned').mockResolvedValue({ note });
    openLoggedIn();
    await userEvent.click(await screen.findByRole('button', { name: 'Pin Shopping' }));
    expect(setPinned).toHaveBeenCalledWith(7, true);
  });

  test('can be moved to the trash and back', async () => {
    jest.spyOn(notesApi, 'moveToTrash').mockResolvedValue(null);
    const restore = jest.spyOn(notesApi, 'restore').mockResolvedValue({ note });
    openLoggedIn();

    await userEvent.click(await screen.findByRole('button', { name: 'Move Shopping to trash' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));

    expect(restore).toHaveBeenCalledWith(7);
  });

  test('show a message when an action fails', async () => {
    jest.spyOn(notesApi, 'moveToTrash').mockRejectedValue(new Error('Internal server error'));
    openLoggedIn();
    await userEvent.click(await screen.findByRole('button', { name: 'Move Shopping to trash' }));
    expect(await screen.findByText('Internal server error')).toBeInTheDocument();
  });

  test('can be loaded again after an error', async () => {
    notesApi.list.mockRejectedValueOnce(new Error('Internal server error'));
    openLoggedIn();
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Shopping')).toBeInTheDocument();
  });

  test('go back to their old place when a move could not be saved', async () => {
    mockBoardSize();
    localStorage.setItem('notes_layout', 'board');
    notesApi.list.mockResolvedValue(pageOf([{ ...note, board_x: 10, board_y: 10 }]));
    jest.spyOn(notesApi, 'setPosition').mockRejectedValue(new Error('Internal server error'));
    openLoggedIn();
    const sticky = await screen.findByRole('button', { name: /Shopping/ });

    dragBy(sticky, 500, 125);

    expect(sticky.style.getPropertyValue('--x')).toBe('50%');
    expect(await screen.findByText('Internal server error')).toBeInTheDocument();
    expect(sticky.style.getPropertyValue('--x')).toBe('10%');
  });

  test('offer a retry when the numbers of the week do not load', async () => {
    notesApi.stats
      .mockRejectedValueOnce(new Error('down'))
      .mockRejectedValueOnce(new Error('down'));
    openLoggedIn();
    expect(await screen.findByText('Could not load your week.')).toBeInTheDocument();
    notesApi.stats.mockResolvedValue({ total: 1, pinned: 0, categories: [], week: [] });

    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText(/started this week/)).toBeInTheDocument();
  });

  test('start with an example for new users', async () => {
    notesApi.list.mockResolvedValue(pageOf([]));
    const create = jest.spyOn(notesApi, 'create').mockResolvedValue({ note });
    openLoggedIn();
    await userEvent.click(await screen.findByRole('button', { name: 'Show me an example' }));
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ title: 'Things to try here' }));
  });
});

describe('companion', () => {
  test('says how the day looks', async () => {
    jest.spyOn(Date.prototype, 'getHours').mockReturnValue(10);
    openLoggedIn();
    expect(await screen.findByText('Only 1 to-do left. You can do this.')).toBeInTheDocument();
  });

  test('sleeps at night', async () => {
    jest.spyOn(Date.prototype, 'getHours').mockReturnValue(2);
    openLoggedIn();
    expect(await screen.findByText('Zzz... wake me if you have an idea.')).toBeInTheDocument();
  });

  test('asks a question that becomes the title of a new note', async () => {
    openLoggedIn();
    await userEvent.click(await screen.findByRole('button', { name: 'Ask me something' }));
    await userEvent.click(await screen.findByRole('link', { name: 'Write about it' }));

    const title = await screen.findByLabelText('Title');
    expect(title.value).toMatch(/\?$/);
    await waitFor(() => expect(screen.getByLabelText('Note content')).toHaveFocus());
  });
});

describe('to-do list', () => {
  test('adds, ticks and removes a to-do', async () => {
    jest
      .spyOn(todosApi, 'create')
      .mockResolvedValue({ todo: { id: 2, text: 'Buy chai', is_done: false } });
    jest.spyOn(todosApi, 'setDone').mockResolvedValue({ id: 2, is_done: true });
    const remove = jest.spyOn(todosApi, 'remove').mockResolvedValue(null);
    openLoggedIn();

    await userEvent.type(await screen.findByLabelText('New to-do'), 'Buy chai{Enter}');
    expect(await screen.findByText('2 left')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Buy chai' }));
    expect(await screen.findByText('1 left')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Remove Call Ali' }));
    expect(await screen.findByText('All clear')).toBeInTheDocument();
    expect(remove).toHaveBeenCalledWith(1);
  });

  test('celebrates the last one', async () => {
    jest.spyOn(todosApi, 'setDone').mockResolvedValue({ id: 1, is_done: true });
    openLoggedIn();
    const card = await screen.findByRole('region', { name: 'To-do list' });

    await userEvent.click(await within(card).findByRole('checkbox', { name: 'Call Ali' }));

    expect(await screen.findByText('All done! You have earned a chai.')).toBeInTheDocument();
    expect(card.querySelector('.confetti')).toBeInTheDocument();
  });

  test('celebrates when the last two are ticked at the same time', async () => {
    todosApi.list.mockResolvedValue({
      todos: [
        { id: 1, text: 'Call Ali', is_done: false },
        { id: 2, text: 'Buy chai', is_done: false },
      ],
    });
    const answers = [];
    jest
      .spyOn(todosApi, 'setDone')
      .mockImplementation(() => new Promise((resolve) => answers.push(resolve)));
    openLoggedIn();
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Call Ali' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Buy chai' }));

    await act(async () => answers.forEach((resolve) => resolve({ is_done: true })));

    expect(await screen.findByText('All done! You have earned a chai.')).toBeInTheDocument();
  });

  test('keeps what is typed while a to-do is being added', async () => {
    let answer;
    jest.spyOn(todosApi, 'create').mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      })
    );
    openLoggedIn();
    const input = await screen.findByLabelText('New to-do');
    await userEvent.type(input, 'Buy chai{Enter}');
    await userEvent.clear(input);
    await userEvent.type(input, 'Buy milk');

    await act(async () => answer({ todo: { id: 2, text: 'Buy chai', is_done: false } }));

    expect(await screen.findByText('Buy chai')).toBeInTheDocument();
    expect(input).toHaveValue('Buy milk');
  });

  test('shows why a to-do was not added', async () => {
    jest.spyOn(todosApi, 'create').mockRejectedValue(new Error('Too many to-dos'));
    openLoggedIn();
    await userEvent.type(await screen.findByLabelText('New to-do'), 'One more{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many to-dos');
  });
});

describe('theme', () => {
  test('switches between light and dark', async () => {
    openLoggedIn();
    await userEvent.click(await screen.findByRole('button', { name: 'Use dark theme' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    await userEvent.click(screen.getByRole('button', { name: 'Use light theme' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });
});

test('the theme changes even when the browser cannot store it', async () => {
  openLoggedIn();
  const button = await screen.findByRole('button', { name: 'Use dark theme' });
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('QuotaExceededError');
  });
  await userEvent.click(button);
  await userEvent.click(await screen.findByRole('button', { name: 'Use light theme' }));
  expect(document.documentElement).toHaveAttribute('data-theme', 'light');
});

describe('trash', () => {
  test('cannot be closed with Escape while a note is being deleted', async () => {
    jest.spyOn(notesApi, 'deleteForever').mockReturnValue(new Promise(() => {}));
    openLoggedIn('/trash');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Shopping forever' }));
    const dialog = screen.getByRole('dialog');
    // fireEvent answers false when the page stopped the event
    expect(fireEvent(dialog, new Event('cancel', { cancelable: true }))).toBe(true);

    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete forever' }));

    expect(fireEvent(dialog, new Event('cancel', { cancelable: true }))).toBe(false);
  });

  test('restores a note', async () => {
    const restore = jest.spyOn(notesApi, 'restore').mockResolvedValue({ note });
    openLoggedIn('/trash');
    await userEvent.click(await screen.findByRole('button', { name: 'Restore Shopping' }));
    expect(restore).toHaveBeenCalledWith(7);
    expect(notesApi.list).toHaveBeenCalledWith(expect.objectContaining({ view: 'trash' }));
  });

  test('deletes forever only after confirmation, and shows errors', async () => {
    const deleteForever = jest
      .spyOn(notesApi, 'deleteForever')
      .mockRejectedValueOnce(new Error('Internal server error'))
      .mockResolvedValue(null);
    openLoggedIn('/trash');

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Shopping forever' }));
    expect(deleteForever).not.toHaveBeenCalled();

    const dialog = screen.getByRole('dialog');
    const confirm = within(dialog).getByRole('button', { name: 'Delete forever' });
    await userEvent.click(confirm);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Internal server error');
    await userEvent.click(confirm);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(deleteForever).toHaveBeenCalledTimes(2);
  });
});
