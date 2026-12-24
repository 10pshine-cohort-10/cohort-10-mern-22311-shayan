import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import { authApi } from '../utils/api';
import { formatDate } from '../utils/noteText';

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '' };

function FormMessage({ message }) {
  if (!message) return null;
  if (message.type === 'success') return <output className="success">{message.text}</output>;
  return (
    <p className="error" role="alert">
      {message.text}
    </p>
  );
}

export default function ProfilePage() {
  usePageTitle('Profile');
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [nameMessage, setNameMessage] = useState(null);
  const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);
  const [passwordMessage, setPasswordMessage] = useState(null);

  const handleNameSubmit = async (event) => {
    event.preventDefault();
    try {
      const data = await authApi.updateProfile({ name });
      // Ignore the answer if someone else is logged in by now, or nobody
      setUser((current) => (current?.id === data.user.id ? { ...current, ...data.user } : current));
      setNameMessage({ type: 'success', text: 'Name saved.' });
    } catch (err) {
      setNameMessage({ type: 'error', text: err.message });
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    try {
      await authApi.changePassword(passwords);
      setPasswords(EMPTY_PASSWORDS);
      setPasswordMessage({ type: 'success', text: 'Password changed.' });
    } catch (err) {
      setPasswordMessage({ type: 'error', text: err.message });
    }
  };

  const handlePasswordChange = (event) =>
    setPasswords((current) => ({ ...current, [event.target.name]: event.target.value }));

  return (
    <div className="profile">
      <header className="profile-head">
        <span className="avatar" aria-hidden="true">
          {user.name[0].toUpperCase()}
        </span>
        <div>
          <h1>{user.name}</h1>
          <p>{user.email}</p>
          {user.created_at && <p>Writing here since {formatDate(user.created_at)}</p>}
        </div>
      </header>

      <form className="panel" onSubmit={handleNameSubmit}>
        <h2>Your name</h2>
        <label>
          <span>Name</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            autoComplete="name"
            required
          />
        </label>
        <FormMessage message={nameMessage} />
        <button type="submit" className="button">
          Save name
        </button>
      </form>

      <form className="panel" onSubmit={handlePasswordSubmit}>
        <h2>Change password</h2>
        <label>
          <span>Current password</span>
          <input
            type="password"
            name="currentPassword"
            value={passwords.currentPassword}
            onChange={handlePasswordChange}
            autoComplete="current-password"
            required
          />
        </label>
        <label>
          <span>New password</span>
          <input
            type="password"
            name="newPassword"
            value={passwords.newPassword}
            onChange={handlePasswordChange}
            minLength={8}
            autoComplete="new-password"
            required
          />
        </label>
        <FormMessage message={passwordMessage} />
        <button type="submit" className="button">
          Change password
        </button>
      </form>
    </div>
  );
}
