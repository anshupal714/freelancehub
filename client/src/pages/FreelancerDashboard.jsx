import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Empty, Spinner, StatusBadge } from '../components/ui.jsx';
import { Stat } from './ClientDashboard.jsx';
import { date, money } from '../utils/format.js';

export default function FreelancerDashboard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState(null);
  const [proposals, setProposals] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/tasks/mine/freelancer'), api.get('/proposals/mine')])
      .then(([t, p]) => { setTasks(t.data.tasks); setProposals(p.data.proposals); })
      .catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>;
  if (!tasks || !proposals) return <Spinner />;

  const inEscrow = tasks.filter((t) => ['IN_PROGRESS', 'UNDER_REVIEW', 'DISPUTED'].includes(t.status)).reduce((s, t) => s + t.escrowAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold">Freelancer dashboard</h1>
        <Link to="/marketplace" className="btn-seal">Find funded tasks</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Available balance" value={money(user.walletBalance)} />
        <Stat label="Escrowed for your work" value={money(inEscrow)} />
        <Stat label="Active tasks" value={tasks.filter((t) => ['IN_PROGRESS', 'UNDER_REVIEW'].includes(t.status)).length} />
        <Stat label="Pending proposals" value={proposals.filter((p) => p.status === 'PENDING').length} />
      </div>

      <section>
        <h2 className="mb-3 text-xl font-bold">My tasks</h2>
        {tasks.length === 0 ? <Empty title="No assigned tasks yet">Send proposals on funded tasks in the <Link className="font-bold underline" to="/marketplace">marketplace</Link>.</Empty> : (
          <ul className="space-y-2">
            {tasks.map((t) => (
              <li key={t._id} className="panel flex flex-wrap items-center justify-between gap-3">
                <div><div className="font-bold">{t.title}</div><div className="text-xs text-ink-500">Client {t.client?.name} - due {date(t.deadline)}</div></div>
                <div className="flex items-center gap-3"><StatusBadge status={t.status} /><b>{money(t.escrowAmount || t.budget)}</b><Link to={`/workspace/${t._id}`} className="btn-primary">Workspace</Link></div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">My proposals</h2>
        {proposals.length === 0 ? <p className="text-sm text-ink-700">You have not bid on anything yet.</p> : (
          <ul className="space-y-2">
            {proposals.map((p) => (
              <li key={p._id} className="panel flex flex-wrap items-center justify-between gap-3">
                <Link to={`/tasks/${p.task?._id}`} className="font-bold hover:underline">{p.task?.title || 'Task removed'}</Link>
                <div className="flex items-center gap-3"><StatusBadge status={p.status} /><span className="text-sm">Bid {money(p.bidAmount)}</span></div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
