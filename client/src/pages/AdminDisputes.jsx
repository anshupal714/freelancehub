import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../api/axios.js';
import { useToast } from '../components/Toast.jsx';
import { Empty, Spinner, StatusBadge } from '../components/ui.jsx';
import { SubmissionList } from './Workspace.jsx';
import { date, money, time } from '../utils/format.js';

function Detail({ id, onResolved }) {
  const toast = useToast();
  const [d, setD] = useState(null);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { setD(null); api.get(`/disputes/${id}`).then((r) => setD(r.data)).catch((e) => toast.error(errMsg(e))); }, [id]); // eslint-disable-line

  const rule = async (ruling) => {
    const who = ruling === 'CLIENT' ? 'refund the client' : 'pay the freelancer (minus platform fee)';
    if (!window.confirm(`Rule to ${who}? This moves money and cannot be undone.`)) return;
    setBusy(true);
    try {
      await api.patch(`/disputes/${id}/resolve`, { ruling, adminNotes: notes });
      toast.success('Dispute resolved');
      onResolved();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  if (!d) return <Spinner />;
  const { dispute, task, messages, submissions } = d;
  return (
    <div className="space-y-4">
      <div className="panel">
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold">{task.title}</h2><StatusBadge status={dispute.status} /></div>
        <p className="mt-1 text-sm text-ink-700">Client <b>{task.client.name}</b> ({task.client.email}) vs freelancer <b>{task.freelancer?.name}</b> ({task.freelancer?.email}) - escrow <b>{money(task.escrowAmount)}</b></p>
        <p className="mt-3 text-sm"><b>Raised by {dispute.raisedBy.name} on {date(dispute.createdAt)}:</b></p>
        <p className="mt-1 whitespace-pre-wrap rounded-lg bg-red-50 p-3 text-sm">{dispute.reason}</p>
      </div>

      <div className="panel"><h3 className="mb-3 font-bold">Deliverables</h3><SubmissionList submissions={submissions} /></div>

      <div className="panel">
        <h3 className="mb-3 font-bold">Chat history</h3>
        <div className="max-h-80 space-y-2 overflow-y-auto text-sm">
          {messages.length === 0 && <p className="text-ink-500">No messages.</p>}
          {messages.map((m) => m.system
            ? <p key={m._id} className="rounded bg-ink-50 px-2 py-1 text-center text-xs">{m.text}</p>
            : <p key={m._id}><b>{m.sender?.name}</b> <span className="text-xs text-ink-500">{time(m.createdAt)}</span><br />{m.text}</p>)}
        </div>
      </div>

      {dispute.status === 'OPEN' ? (
        <div className="panel space-y-3">
          <h3 className="font-bold">Resolve</h3>
          <textarea className="input" rows={3} placeholder="Explain your ruling (visible in the task chat)" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="grid gap-2 sm:grid-cols-2">
            <button className="btn-ghost" disabled={busy || notes.trim().length < 5} onClick={() => rule('CLIENT')}>Rule for client: refund {money(task.escrowAmount)}</button>
            <button className="btn-primary" disabled={busy || notes.trim().length < 5} onClick={() => rule('FREELANCER')}>Rule for freelancer: pay out</button>
          </div>
        </div>
      ) : (
        <div className="panel text-sm"><b>Ruled for the {dispute.ruling === 'CLIENT' ? 'client (refunded)' : 'freelancer (paid)'}</b> by {dispute.resolvedBy?.name} on {date(dispute.resolvedAt)}.<p className="mt-1 text-ink-700">{dispute.adminNotes}</p></div>
      )}
    </div>
  );
}

export default function AdminDisputes() {
  const toast = useToast();
  const [status, setStatus] = useState('OPEN');
  const [list, setList] = useState(null);
  const [sel, setSel] = useState(null);

  const load = useCallback(() => api.get('/disputes', { params: { status } }).then((r) => setList(r.data.disputes)).catch((e) => toast.error(errMsg(e))), [status]); // eslint-disable-line
  useEffect(() => { setList(null); load(); }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold">Dispute center</h1>
        <select className="input w-40" value={status} onChange={(e) => { setStatus(e.target.value); setSel(null); }} aria-label="Filter">
          <option value="OPEN">Open</option><option value="RESOLVED">Resolved</option><option value="">All</option>
        </select>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-2">
          {!list ? <Spinner /> : list.length === 0 ? <Empty title="No disputes here">Frozen escrows will show up in this list.</Empty> : list.map((d) => (
            <button key={d._id} onClick={() => setSel(d._id)} className={`panel block w-full text-left transition hover:border-ink-500 ${sel === d._id ? 'border-ink' : ''}`}>
              <div className="flex items-center justify-between gap-2"><b className="line-clamp-1">{d.task?.title}</b><StatusBadge status={d.status} /></div>
              <p className="mt-1 text-xs text-ink-500">{d.task?.client?.name} vs {d.task?.freelancer?.name} - {money(d.task?.escrowAmount)} - {date(d.createdAt)}</p>
            </button>
          ))}
        </div>
        <div className="lg:col-span-2">
          {sel ? <Detail key={sel} id={sel} onResolved={() => { load(); setSel(null); }} /> : <Empty title="Select a dispute">Review the evidence, then rule for the client or the freelancer.</Empty>}
        </div>
      </div>
    </div>
  );
}
