import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { io, socket } from 'socket.io-client';
import { authApi, clearToken, getToken, saveToken, TOKEN_KEY } from '../utils/api';
import { dragBy, mockBoardSize, mockServer, openApp, openLoggedIn, user } from './helpers';

mockServer();

describe('landing page', () => {
  test('greets visitors, and lets them add a note to the board', async () => {
    openApp('/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Catch the thought');

    await userEvent.type(screen.getByLabelText('Your thought'), 'Learn Jest{Enter}');
    expect(screen.getByText('Learn Jest')).toBeInTheDocument();
  });

  test('moves a note on the board by dragging', () => {
    mockBoardSize();
    openApp('/');
    const sticky = screen.getByText('Drag me around');

    dragBy(sticky, 500, 125);

    expect(sticky.style.getPropertyValue('--x')).toBe('50%');
    expect(sticky.style.getPropertyValue('--y')).toBe('25%');
  });

  test('keeps notes inside the board', () => {
    mockBoardSize();
    openApp('/');
    const sticky = screen.getByText('Drag me around');

    dragBy(sticky, 9000, -9000);

    expect(sticky.style.getPropertyValue('--x')).toBe('100%');
    expect(sticky.style.getPropertyValue('--y')).toBe('0%');
  });

  test('is skipped by users who are logged in', async () => {
    openLoggedIn('/');
    expect(await screen.findByText('Shopping')).toBeInTheDocument();
  });

  test('shows a page for unknown addresses', () => {
    openApp('/nothing-here');
    expect(screen.getByText('This page is blank')).toBeInTheDocument();
  });
});

describe('authentication', () => {
  test('sends visitors to the login page', async () => {
    openApp('/notes');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  test('logs in, opens the dashboard and starts live updates', async () => {
    const login = jest.spyOn(authApi, 'login').mockResolvedValue({ user, token: 'new-token' });
    openApp('/login');

    await userEvent.type(screen.getByLabelText('Email'), 'sara@test.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret-123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Sara');
    expect(login).toHaveBeenCalledWith({ email: 'sara@test.com', password: 'secret-123' });
    expect(getToken()).toBe('new-token');
    expect(io).toHaveBeenLastCalledWith({ auth: { token: 'new-token' } });
  });

  test('can show the password', async () => {
    openApp('/login');
    await userEvent.click(screen.getByRole('button', { name: 'Show characters' }));
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text');
  });

  test('shows the reason when registration fails', async () => {
    jest.spyOn(authApi, 'register').mockRejectedValue(new Error('Email already registered'));
    openApp('/register');

    await userEvent.type(screen.getByLabelText('Name'), 'Sara');
    await userEvent.type(screen.getByLabelText('Email'), 'sara@test.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret-123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email already registered');
  });

  test('logs out and stops live updates', async () => {
    openLoggedIn();
    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(getToken()).toBeNull();
    expect(socket.disconnect).toHaveBeenCalled();
  });

  test('follows a login or logout in another tab', async () => {
    const storageChanges = () =>
      act(async () => window.dispatchEvent(new StorageEvent('storage', { key: TOKEN_KEY })));
    openLoggedIn();
    await screen.findByText('Shopping');

    clearToken();
    await storageChanges();
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();

    saveToken('token of Ali');
    authApi.me.mockResolvedValue({ user: { ...user, id: 2, name: 'Ali Raza' } });
    await storageChanges();
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Ali');
  });

  test('ignores a late answer that belongs to an old login', async () => {
    saveToken('old');
    let answer;
    jest.spyOn(authApi, 'me').mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      })
    );
    openApp('/notes');

    clearToken();
    await act(async () => window.dispatchEvent(new StorageEvent('storage', { key: TOKEN_KEY })));
    await act(async () => answer({ user }));

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  test('forgets a login that is no longer valid', async () => {
    saveToken('old');
    jest.spyOn(authApi, 'me').mockRejectedValue(Object.assign(new Error('x'), { status: 401 }));
    openApp('/notes');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });

  test('keeps the login and offers a retry when the server is down', async () => {
    saveToken('token');
    jest.spyOn(authApi, 'me').mockRejectedValueOnce(new Error('down')).mockResolvedValue({ user });
    openApp('/notes');

    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Shopping')).toBeInTheDocument();
    expect(getToken()).toBe('token');
  });
});

describe('profile', () => {
  test('updates the name', async () => {
    jest.spyOn(authApi, 'updateProfile').mockResolvedValue({ user: { ...user, name: 'Sara K' } });
    openLoggedIn('/profile');

    await userEvent.type(await screen.findByLabelText('Name'), ' K');
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }));

    expect(await screen.findByText('Name saved.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sara K' })).toBeInTheDocument();
  });

  test('reports a wrong current password, then a successful change', async () => {
    jest
      .spyOn(authApi, 'changePassword')
      .mockRejectedValueOnce(new Error('Current password is incorrect'))
      .mockResolvedValue({ message: 'Password changed' });
    openLoggedIn('/profile');

    await userEvent.type(await screen.findByLabelText('Current password'), 'secret-123');
    await userEvent.type(screen.getByLabelText('New password'), 'new-secret-123');
    const submit = screen.getByRole('button', { name: 'Change password' });

    await userEvent.click(submit);
    expect(await screen.findByRole('alert')).toHaveTextContent('Current password is incorrect');
    await userEvent.click(submit);
    expect(await screen.findByText('Password changed.')).toBeInTheDocument();
  });
});
