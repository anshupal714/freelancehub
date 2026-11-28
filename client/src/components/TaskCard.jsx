import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { EscrowBadge, Rating } from './ui.jsx';
import { money, daysLeft } from '../utils/format.js';

export default function TaskCard({ task }) {
  return (
    <Link to={`/tasks/${task._id}`} className="panel flex flex-col gap-3 transition hover:border-ink-500">
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-md bg-ink-50 px-2 py-0.5 text-xs font-medium text-ink-700">{task.category}</span>
        <span className="font-display text-xl font-extrabold">{money(task.budget)}</span>
      </div>
      <h3 className="text-lg font-bold leading-snug">{task.title}</h3>
      <p className="line-clamp-2 text-sm text-ink-700">{task.description}</p>
      <div className="flex flex-wrap gap-1.5">
        {task.skills?.slice(0, 4).map((s) => (
          <span key={s} className="rounded-full border border-ink-100 px-2 py-0.5 text-xs">{s}</span>
        ))}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-ink-100 pt-3 text-xs text-ink-700">
        <span className="flex items-center gap-2">{task.client?.name} <Rating value={task.client?.rating?.avg} count={task.client?.rating?.count} /></span>
        <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{daysLeft(task.deadline)}</span>
      </div>
      <EscrowBadge />
    </Link>
  );
}
