import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Clock, Lock, MessageSquare, Star } from 'lucide-react';
import api, { errMsg } from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { EscrowBadge, Field, Rating, Spinner, StatusBadge } from '../components/ui.jsx';
import { date, daysLeft, money, toCents } from '../utils/format.js';

function FundPanel({ task, onDone }) {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const short = user.walletBalance < task.budget;

  const fund = async () => {
    setBusy(true);
    try {
      await api.post(`/tasks/${task._id}/fund`);
      await refresh();
      toast.success('Funds locked in escrow. Your task is live.');
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  const del = async () => {
    if (!window.confirm('Delete this draft?')) return;
    try { await api.delete(`/tasks/${task._id}`); window.location.assign('/dashboard/client'); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="panel border-seal bg-seal-100/40">
      <h2 className="flex items-center gap-2 text-xl font-bold"><Lock className="h-5 w-5" /> Lock funds in escrow</h2>
      <p className="mt-1 text-sm text-ink-700">This draft is not visible to freelancers until the budget is held in escrow. You release it only when you approve the work.</p>
      <dl className="mt-4 space-y-1 text-sm">
        <div className="flex justify-between"><dt>Escrow amount</dt><dd className="font-bold">{money(task.budget)}</dd></div>
        <div className="flex justify-between"><dt>Your wallet</dt><dd className={short ? 'font-bold text-red-700' : 'font-bold'}>{money(user.walletBalance)}</dd></div>
      </dl>
      {short && <p className="mt-3 text-sm text-red-700">Your wallet is {money(task.budget - user.walletBalance)} short. <Link className="font-bold underline" to="/wallet">Add funds</Link></p>}
      <div className="mt-4 flex gap-2">
        <button className="btn-seal" onClick={fund} disabled={busy || short}>{busy ? 'Locking...' : `Pay ${money(task.budget)} into escrow`}</button>
        <button className="btn-ghost" onClick={del}>Delete draft</button>
      </div>
    </div>
  );
}

function Proposals({ task, onChange }) {
  const toast = useToast();
  const [list, setList] = useState(null);
  useEffect(() => { api.get(`/tasks/${task._id}/proposals`).then((r) => setList(r.data.proposals)).catch((e) => toast.error(errMsg(e))); }, [task._id]); // eslint-disable-line

  const accept = async (p) => {
    if (!window.confirm(`Accept this bid for ${money(p.bidAmount)}? Other bids will be declined.`)) return;
    try { await api.patch(`/proposals/${p._id}/accept`); toast.success('Freelancer assigned'); onChange(); } catch (e) { toast.error(errMsg(e)); }
  };
  const cancel = async () => {
    if (!window.confirm('Cancel this task and refund the escrow to your wallet?')) return;
    try { await api.post(`/tasks/${task._id}/cancel`); toast.success('Task cancelled. Escrow refunded.'); onChange(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="panel">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Proposals {list && `(${list.filter((p) => p.status === 'PENDING').length})`}</h2>
        <button className="btn-ghost" onClick={cancel}>Cancel and refund</button>
      </div>
      {!list ? <Spinner /> : list.length === 0 ? <p className="mt-3 text-sm text-ink-700">No proposals yet. Freelancers can see your task in the marketplace.</p> : (
        <ul className="mt-4 divide-y divide-ink-100">
          {list.map((p) => (
            <li key={p._id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2"><b>{p.freelancer.name}</b><Rating value={p.freelancer.rating?.avg} count={p.freelancer.rating?.count} /><StatusBadge status={p.status} /></div>
                <p className="mt-1 whitespace-pre-wrap text-sm text-ink-700">{p.coverLetter}</p>
                <p className="mt-1 text-xs text-ink-500">Delivers in {p.deliveryDays} day{p.deliveryDays > 1 ? 's' : ''}</p>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-display text-xl font-extrabold">{money(p.bidAmount)}</div>
                {p.status === 'PENDING' && <button className="btn-primary mt-2" onClick={() => accept(p)}>Accept</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProposalForm({ task, onDone }) {
  const toast = useToast();
  const [f, setF] = useState({ coverLetter: '', bid: (task.budget / 100).toString(), deliveryDays: 3 });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/tasks/${task._id}/proposals`, { coverLetter: f.coverLetter, bidAmount: toCents(f.bid), deliveryDays: Number(f.deliveryDays) });
      toast.success('Proposal sent');
      onDone();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="panel space-y-3">
      <h2 className="text-xl font-bold">Send a proposal</h2>
      <Field label="Why you?"><textarea className="input min-h-28" required minLength={20} maxLength={1500} value={f.coverLetter} onChange={set('coverLetter')} placeholder="Relevant experience and how you will approach it" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Your bid (USD)" hint={`Max ${money(task.budget)}`}><input className="input" type="number" step="0.01" min="5" max={task.budget / 100} required value={f.bid} onChange={set('bid')} /></Field>
        <Field label="Delivery (days)"><input className="input" type="number" min="1" max="90" required value={f.deliveryDays} onChange={set('deliveryDays')} /></Field>
      </div>
      <button className="btn-primary" disabled={busy}>{busy ? 'Sending...' : 'Submit proposal'}</button>
    </form>
  );
}

function RatePanel({ task, isClient, onDone }) {
  const toast = useToast();
  const mine = isClient ? task.ratingForFreelancer : task.ratingForClient;
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  if (mine?.rating) return <div className="panel text-sm">You rated {isClient ? 'the freelancer' : 'the client'} <b>{mine.rating}/5</b>. Thanks!</div>;
  const submit = async (e) => {
    e.preventDefault();
    try { await api.post(`/tasks/${task._id}/rate`, { rating, comment }); toast.success('Rating saved'); onDone(); } catch (err) { toast.error(errMsg(err)); }
  };
  return (
    <form onSubmit={submit} className="panel space-y-3">
      <h2 className="text-xl font-bold">Rate the {isClient ? 'freelancer' : 'client'}</h2>
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)}>
            <Star className={`h-7 w-7 ${n <= rating ? 'fill-seal text-seal' : 'text-ink-200'}`} />
          </button>
        ))}
      </div>
      <textarea className="input" maxLength={500} placeholder="Optional comment" value={comment} onChange={(e) => setComment(e.target.value)} />
      <button className="btn-primary">Save rating</button>
    </form>
  );
}

export default function TaskDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try { setData((await api.get(`/tasks/${id}`)).data); setError(''); } catch (e) { setError(errMsg(e)); }
  }, [id]);
  useEffect(() => { load(); }, [load, user?._id]);

  if (error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>;
  if (!data) return <Spinner />;

  const { task, myProposal, proposalCount } = data;
  const isClient = user && task.client._id === user._id;
  const isFreelancer = user && task.freelancer?._id === user._id;
  const inWorkspace = !['DRAFT', 'OPEN_FUNDED', 'CANCELLED'].includes(task.status);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div className="panel">
          <div className="flex flex-wrap items-center gap-2"><StatusBadge status={task.status} />{task.escrowStatus === 'HELD' && <EscrowBadge />}<span className="text-sm text-ink-500">{task.category}</span></div>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight">{task.title}</h1>
          <p className="mt-4 whitespace-pre-wrap text-ink-700">{task.description}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">{task.skills?.map((s) => <span key={s} className="rounded-full border border-ink-100 px-2 py-0.5 text-xs">{s}</span>)}</div>
        </div>

        {isClient && task.status === 'DRAFT' && <FundPanel task={task} onDone={load} />}
        {isClient && task.status === 'OPEN_FUNDED' && <Proposals task={task} onChange={load} />}
        {!isClient && user && task.status === 'OPEN_FUNDED' && (
          myProposal ? (
            <div className="panel">
              <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Your proposal</h2><StatusBadge status={myProposal.status} /></div>
              <p className="mt-2 text-sm">Bid {money(myProposal.bidAmount)} - {myProposal.deliveryDays} day(s)</p>
              {myProposal.status === 'PENDING' && <button className="btn-ghost mt-3" onClick={async () => { await api.patch(`/proposals/${myProposal._id}/withdraw`); load(); }}>Withdraw</button>}
            </div>
          ) : <ProposalForm task={task} onDone={load} />
        )}
        {!user && task.status === 'OPEN_FUNDED' && (
          <div className="panel text-center"><p className="mb-3">Log in to send a proposal. The budget is already in escrow.</p><Link to="/login" state={{ from: `/tasks/${task._id}` }} className="btn-primary">Log in</Link></div>
        )}
        {task.status === 'COMPLETED' && (isClient || isFreelancer) && <RatePanel task={task} isClient={isClient} onDone={load} />}
      </div>

      <aside className="space-y-4">
        <div className="panel space-y-3 text-sm">
          <div className="flex items-baseline justify-between"><span>Budget</span><span className="font-display text-3xl font-extrabold">{money(task.budget)}</span></div>
          <div className="flex justify-between"><span>Deadline</span><span className="flex items-center gap-1 font-bold"><Clock className="h-4 w-4" />{date(task.deadline)} ({daysLeft(task.deadline)})</span></div>
          <div className="flex justify-between"><span>Deliverable</span><b>{task.deliverableFormat}</b></div>
          {task.status === 'OPEN_FUNDED' && <div className="flex justify-between"><span>Proposals</span><b>{proposalCount}</b></div>}
          <hr className="border-ink-100" />
          <div><span className="text-ink-500">Client</span><div className="flex items-center gap-2 font-bold">{task.client.name} <Rating value={task.client.rating?.avg} count={task.client.rating?.count} /></div></div>
          {task.freelancer && <div><span className="text-ink-500">Freelancer</span><div className="flex items-center gap-2 font-bold">{task.freelancer.name} <Rating value={task.freelancer.rating?.avg} count={task.freelancer.rating?.count} /></div></div>}
        </div>
        {inWorkspace && (isClient || isFreelancer || user?.role === 'admin') && (
          <button className="btn-seal w-full py-3" onClick={() => nav(`/workspace/${task._id}`)}><MessageSquare className="h-4 w-4" /> Open workspace</button>
        )}
      </aside>
    </div>
  );
}
