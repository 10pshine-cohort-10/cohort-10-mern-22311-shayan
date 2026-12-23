import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { notesApi } from '../utils/api';
import { mockServer, note, openLoggedIn, pageOf } from './helpers';

mockServer();

async function openQuickSearch(path) {
  openLoggedIn(path);
  await screen.findByText('Shopping');
  await userEvent.keyboard('{Control>}k{/Control}');
  return screen.findByRole('option', { name: 'Shopping' });
}

test('opens with Ctrl+K, finds a note and opens it with Enter', async () => {
  await openQuickSearch();
  notesApi.list.mockResolvedValue(pageOf([{ ...note, id: 8, title: 'Milk prices' }]));

  await userEvent.keyboard('milk');
  await screen.findByRole('option', { name: 'Milk prices' });
  await userEvent.keyboard('{Enter}');

  await waitFor(() => expect(notesApi.get).toHaveBeenCalledWith('8', expect.anything()));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('runs a command that was chosen with the arrow keys', async () => {
  await openQuickSearch();
  await userEvent.keyboard('t');
  await userEvent.keyboard('{Backspace}');

  // One note, then "New note". Up from the first row goes to the last one.
  await userEvent.keyboard('{ArrowDown}');
  expect(screen.getByRole('option', { name: 'New note' })).toHaveAttribute('aria-selected', 'true');
  await userEvent.keyboard('{ArrowUp}{ArrowUp}');
  expect(screen.getByRole('option', { name: 'Log out' })).toHaveAttribute('aria-selected', 'true');

  await userEvent.keyboard('{Enter}');
  expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
});

test('can be used with the mouse', async () => {
  openLoggedIn();
  await userEvent.click(await screen.findByRole('button', { name: /Jump to/ }));
  await userEvent.click(await screen.findByRole('option', { name: 'Trash' }));
  expect(await screen.findByRole('heading', { name: 'Trash' })).toBeInTheDocument();
});

test('ignores a quick Enter while it is still searching, then says that nothing was found', async () => {
  await openQuickSearch();
  notesApi.list.mockResolvedValue(pageOf([]));

  await userEvent.keyboard('zzz{Enter}');

  expect(screen.getByText('Searching...')).toBeInTheDocument();
  expect(await screen.findByText('Nothing found.')).toBeInTheDocument();
});
