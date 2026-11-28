import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Briefcase, Menu, ShieldAlert, UserRound, Wallet, X, LogOut, Vault } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from './Toast.jsx';
import { money } from '../utils/format.js';

export default function Navbar() {
  const { user, logout, switchMode } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  const changeMode = async (mode) => {
    if (mode === user.activeMode) return;
    try {
      await switchMode(mode);
      nav(mode === 'client' ? '/dashboard/client' : '/dashboard/freelancer');
    } catch (e) {
      toast.error('Could not switch mode');
    }
  };

  const link = ({ isActive }) => `rounded-md px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-ink-100' : 'hover:bg-ink-50'}`;
  const dash = user?.activeMode === 'freelancer' ? '/dashboard/freelancer' : '/dashboard/client';

  return (
    <header className="sticky top-0 z-40 border-b border-ink-100 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-display text-xl font-extrabold">
          <Vault className="h-6 w-6 text-seal-600" /> FreelanceHub
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
          <NavLink to="/marketplace" className={link}>Marketplace</NavLink>
          {user && <NavLink to={dash} className={link}>Dashboard</NavLink>}
          {user?.activeMode === 'client' && <NavLink to="/post-task" className={link}>Post a task</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin/disputes" className={link}><ShieldAlert className="mr-1 inline h-4 w-4" />Disputes</NavLink>}
        </nav>

        <div className="ml-auto hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="flex rounded-lg border border-ink-200 bg-white p-0.5 text-xs font-bold" role="group" aria-label="Switch mode">
                {['client', 'freelancer'].map((m) => (
                  <button key={m} onClick={() => changeMode(m)} aria-pressed={user.activeMode === m}
                    className={`rounded-md px-3 py-1.5 capitalize ${user.activeMode === m ? 'bg-ink text-white' : 'text-ink-700 hover:bg-ink-50'}`}>
                    {m === 'client' ? <Briefcase className="mr-1 inline h-3.5 w-3.5" /> : <UserRound className="mr-1 inline h-3.5 w-3.5" />}{m}
                  </button>
                ))}
              </div>
              <Link to="/wallet" className="flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-sm font-bold">
                <Wallet className="h-4 w-4 text-seal-600" /> {money(user.walletBalance)}
              </Link>
              <button onClick={async () => { await logout(); nav('/'); }} className="btn-ghost px-2.5" aria-label="Log out"><LogOut className="h-4 w-4" /></button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">Log in</Link>
              <Link to="/register" className="btn-primary">Sign up</Link>
            </>
          )}
        </div>

        <button className="ml-auto md:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
          {open ? <X /> : <Menu />}
        </button>
      </div>

      {open && (
        <div className="space-y-2 border-t border-ink-100 bg-paper px-4 py-3 md:hidden" onClick={() => setOpen(false)}>
          <Link className="block py-1.5" to="/marketplace">Marketplace</Link>
          {user ? (
            <>
              <Link className="block py-1.5" to={dash}>Dashboard</Link>
              {user.activeMode === 'client' && <Link className="block py-1.5" to="/post-task">Post a task</Link>}
              <Link className="block py-1.5" to="/wallet">Wallet ({money(user.walletBalance)})</Link>
              {user.role === 'admin' && <Link className="block py-1.5" to="/admin/disputes">Disputes</Link>}
              <div className="flex gap-2 pt-1">
                {['client', 'freelancer'].map((m) => (
                  <button key={m} onClick={() => changeMode(m)} className={`flex-1 capitalize ${user.activeMode === m ? 'btn-primary' : 'btn-ghost'}`}>{m}</button>
                ))}
              </div>
              <button className="btn-ghost w-full" onClick={async () => { await logout(); nav('/'); }}>Log out</button>
            </>
          ) : (
            <div className="flex gap-2"><Link to="/login" className="btn-ghost flex-1">Log in</Link><Link to="/register" className="btn-primary flex-1">Sign up</Link></div>
          )}
        </div>
      )}
    </header>
  );
}
