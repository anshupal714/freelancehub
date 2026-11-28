import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../api/axios.js';
import { Field } from '../components/ui.jsx';

export default function Auth({ mode }) {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '', mode: 'client' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = isLogin ? await login(form.email, form.password) : await register(form);
      if (loc.state?.from) return nav(loc.state.from, { replace: true });
      nav(user.role === 'admin' ? '/admin/disputes' : user.activeMode === 'freelancer' ? '/dashboard/freelancer' : '/dashboard/client', { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <form onSubmit={submit} className="panel space-y-4">
        <h1 className="text-2xl font-extrabold">{isLogin ? 'Log in' : 'Create your account'}</h1>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {!isLogin && <Field label="Full name"><input className="input" required value={form.name} onChange={set('name')} autoComplete="name" /></Field>}
        <Field label="Email"><input className="input" type="email" required value={form.email} onChange={set('email')} autoComplete="email" /></Field>
        <Field label="Password" hint={isLogin ? undefined : 'At least 6 characters'}>
          <input className="input" type="password" required minLength={6} value={form.password} onChange={set('password')} autoComplete={isLogin ? 'current-password' : 'new-password'} />
        </Field>
        {!isLogin && (
          <Field label="I want to start as a" hint="You can switch any time from the navbar.">
            <select className="input" value={form.mode} onChange={set('mode')}>
              <option value="client">Client (post tasks)</option>
              <option value="freelancer">Freelancer (find work)</option>
            </select>
          </Field>
        )}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Please wait...' : isLogin ? 'Log in' : 'Create account'}</button>
        <p className="text-center text-sm text-ink-700">
          {isLogin ? 'New here? ' : 'Already registered? '}
          <Link className="font-bold underline" to={isLogin ? '/register' : '/login'}>{isLogin ? 'Create an account' : 'Log in'}</Link>
        </p>
        {isLogin && <p className="text-center text-xs text-ink-500">Demo (after seeding): client@demo.com / Demo@123</p>}
      </form>
    </div>
  );
}
