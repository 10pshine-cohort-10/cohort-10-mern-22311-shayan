import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import Logo from '../components/Logo';
import Notepad from '../components/Notepad';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import { authApi } from '../utils/api';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, signIn } = useAuth();
  usePageTitle(isRegister ? 'Sign up' : 'Log in');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [inPassword, setInPassword] = useState(false);

  if (user) return <Navigate to="/notes" replace />;

  const handleChange = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { name, email, password } = form;
      const data = isRegister
        ? await authApi.register({ name, email, password })
        : await authApi.login({ email, password });
      signIn(data);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-art">
        <Logo />
        {/* It looks away while you type a hidden password */}
        <Notepad mood={inPassword && !showPassword ? 'asleep' : 'awake'} />
      </div>
      <form className="auth-form" onSubmit={handleSubmit}>
        <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>

        {isRegister && (
          <label>
            <span>Name</span>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              maxLength={100}
              autoComplete="name"
              required
            />
          </label>
        )}
        <label>
          <span>Email</span>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            maxLength={150}
            autoComplete="email"
            required
          />
        </label>
        <div className="field">
          <label htmlFor="password">Password</label>
          <div className="password">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={form.password}
              onChange={handleChange}
              onFocus={() => setInPassword(true)}
              onBlur={() => setInPassword(false)}
              minLength={isRegister ? 8 : undefined}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide characters' : 'Show characters'}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff /> : <Eye />}
            </button>
          </div>
        </div>
        {isRegister && <p className="hint">Use at least 8 characters.</p>}

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="button" disabled={busy}>
          {isRegister ? 'Sign up' : 'Log in'}
        </button>
        <p className="hint">
          {isRegister ? 'Already have an account? ' : 'New here? '}
          <Link to={isRegister ? '/login' : '/register'}>
            {isRegister ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </form>
    </main>
  );
}
