import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import api, { errMsg } from '../api/axios.js';
import TaskCard from '../components/TaskCard.jsx';
import { Empty, Spinner } from '../components/ui.jsx';
import { CATEGORIES, toCents } from '../utils/format.js';

export default function Marketplace() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const category = params.get('category') || '';
  const sort = params.get('sort') || 'newest';
  const minB = params.get('min') || '';
  const maxB = params.get('max') || '';
  const page = Number(params.get('page') || 1);
  const urlQ = params.get('q') || '';

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: 1, ...patch }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next);
  };

  useEffect(() => {
    let cancel = false;
    setData(null);
    setError('');
    api
      .get('/tasks', {
        params: {
          q: urlQ || undefined, category: category || undefined, sort, page,
          minBudget: minB ? toCents(minB) : undefined,
          maxBudget: maxB ? toCents(maxB) : undefined,
        },
      })
      .then((r) => !cancel && setData(r.data))
      .catch((e) => !cancel && setError(errMsg(e)));
    return () => { cancel = true; };
  }, [urlQ, category, sort, minB, maxB, page]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Marketplace</h1>
        <p className="text-ink-700">Every task here has its budget locked in escrow.</p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); update({ q: q.trim() }); }} className="panel grid gap-3 md:grid-cols-6">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-ink-500" />
          <input className="input pl-9" placeholder="Search title, skill, keyword" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search tasks" />
        </div>
        <select className="input" value={category} onChange={(e) => update({ category: e.target.value })} aria-label="Category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input className="input" type="number" min="0" placeholder="Min $" value={minB} onChange={(e) => update({ min: e.target.value })} aria-label="Minimum budget" />
        <input className="input" type="number" min="0" placeholder="Max $" value={maxB} onChange={(e) => update({ max: e.target.value })} aria-label="Maximum budget" />
        <select className="input" value={sort} onChange={(e) => update({ sort: e.target.value })} aria-label="Sort">
          <option value="newest">Newest</option>
          <option value="budget_high">Budget: high to low</option>
          <option value="budget_low">Budget: low to high</option>
          <option value="deadline">Deadline: soonest</option>
        </select>
      </form>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {!data && !error && <Spinner />}
      {data && data.tasks.length === 0 && (
        <Empty title="No funded tasks match those filters">Try a broader search or clear the budget range.</Empty>
      )}
      {data && data.tasks.length > 0 && (
        <>
          <p className="text-sm text-ink-500">{data.total} task{data.total === 1 ? '' : 's'}</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.tasks.map((t) => <TaskCard key={t._id} task={t} />)}</div>
          {data.pages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button className="btn-ghost" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>Previous</button>
              <span className="text-sm">Page {page} of {data.pages}</span>
              <button className="btn-ghost" disabled={page >= data.pages} onClick={() => update({ page: page + 1 })}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
