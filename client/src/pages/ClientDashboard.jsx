import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import api, { errMsg } from '../api/axios.js';
import { Empty, Spinner, StatusBadge } from '../components/ui.jsx';
import { date, money } from '../utils/format.js';

export const Stat = ({ label, value }) => (
  <div className="panel"><div className="text-sm text-ink-500">{label}</div><div className="mt-1 font-display text-3xl font-extrabold">{value}</div></div>
);

export default function ClientDashboard() {
  const [tasks, setTasks] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/tasks/mine/client').then((r) => setTasks(r.data.tasks)).catch((e) => setError(errMsg(e))); }, []);

  if (error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>;
  if (!tasks) return <Spinner />;

  const held = tasks.filter((t) => ['HELD', 'FROZEN'].includes(t.escrowStatus)).reduce((s, t) => s + t.escrowAmount, 0);
  const count = (...st) => tasks.filter((t) => st.includes(t.status)).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold">Client dashboard</h1>
        <Link to="/post-task" className="btn-seal"><Plus className="h-4 w-4" /> Post a task</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Held in escrow" value={money(held)} />
        <Stat label="Open for bids" value={count('OPEN_FUNDED')} />
        <Stat label="In progress / review" value={count('IN_PROGRESS', 'UNDER_REVIEW', 'DISPUTED')} />
        <Stat label="Completed" value={count('COMPLETED')} />
      </div>
      {tasks.length === 0 ? <Empty title="No tasks yet"><Link className="font-bold underline" to="/post-task">Post your first task</Link> and lock the budget in escrow.</Empty> : (
        <div className="panel overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink-100 text-ink-500"><tr><th className="p-3">Task</th><th className="p-3">Status</th><th className="p-3">Budget</th><th className="p-3">Freelancer</th><th className="p-3">Deadline</th><th className="p-3" /></tr></thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t._id} className="border-b border-ink-50 last:border-0">
                  <td className="p-3 font-bold">{t.title}</td>
                  <td className="p-3"><StatusBadge status={t.status} /></td>
                  <td className="p-3">{money(t.budget)}</td>
                  <td className="p-3">{t.freelancer?.name || '-'}</td>
                  <td className="p-3">{date(t.deadline)}</td>
                  <td className="p-3 text-right">
                    <Link className="btn-ghost" to={['IN_PROGRESS', 'UNDER_REVIEW', 'DISPUTED', 'COMPLETED', 'REFUNDED'].includes(t.status) ? `/workspace/${t._id}` : `/tasks/${t._id}`}>
                      {t.status === 'DRAFT' ? 'Fund' : t.status === 'UNDER_REVIEW' ? 'Review' : 'Open'}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
