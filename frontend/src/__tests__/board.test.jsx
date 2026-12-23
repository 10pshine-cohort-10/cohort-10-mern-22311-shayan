import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { notesApi } from '../utils/api';
import { dragBy, mockBoardSize, mockServer, note, openLoggedIn, pageOf } from './helpers';

mockServer();

async function openBoard() {
  openLoggedIn();
  await userEvent.click(await screen.findByRole('button', { name: 'Board' }));
  return screen.findByRole('button', { name: /Shopping/ });
}

test('shows the notes as stickies, and a click opens one', async () => {
  const sticky = await openBoard();
  expect(sticky).toHaveTextContent('Buy milk');

  await userEvent.click(sticky);
  expect(await screen.findByLabelText('Title')).toHaveValue('Shopping');
});

test('is remembered for the next visit', async () => {
  localStorage.setItem('notes_layout', 'board');
  openLoggedIn();
  expect(await screen.findByRole('button', { name: 'Tidy up' })).toBeInTheDocument();
});

test('saves the place where a note is dropped, without opening the note', async () => {
  const setPosition = jest.spyOn(notesApi, 'setPosition').mockResolvedValue(null);
  mockBoardSize();
  const sticky = await openBoard();

  dragBy(sticky, 400, 250);
  fireEvent.click(sticky); // browsers send a click after every drag

  expect(setPosition).toHaveBeenCalledWith(7, { x: 40, y: 50 });
  expect(sticky.style.getPropertyValue('--x')).toBe('40%');
  expect(screen.queryByLabelText('Title')).not.toBeInTheDocument();
});

test('uses the saved places', async () => {
  notesApi.list.mockResolvedValue(pageOf([{ ...note, board_x: 12.5, board_y: 60 }]));
  const sticky = await openBoard();
  expect(sticky.style.getPropertyValue('--x')).toBe('12.5%');
  expect(sticky.style.getPropertyValue('--y')).toBe('60%');
});

test('shows a message when the place could not be saved', async () => {
  jest.spyOn(notesApi, 'setPosition').mockRejectedValue(new Error('Internal server error'));
  mockBoardSize();
  dragBy(await openBoard(), 100, 100);
  expect(await screen.findByText('Internal server error')).toBeInTheDocument();
});

test('can be tidied up', async () => {
  const tidy = jest.spyOn(notesApi, 'tidy').mockResolvedValue(null);
  await openBoard();
  const loads = notesApi.list.mock.calls.length;

  await userEvent.click(screen.getByRole('button', { name: 'Tidy up' }));

  expect(tidy).toHaveBeenCalled();
  await waitFor(() => expect(notesApi.list.mock.calls.length).toBeGreaterThan(loads));
});
