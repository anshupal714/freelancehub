import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, ExternalLink, FileText, Gavel, RotateCcw, Send, Upload } from 'lucide-react';
import api, { errMsg } from '../api/axios.js';
import { createSocket } from '../api/socket.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { Field, Spinner, StatusBadge } from '../components/ui.jsx';
import { date, money, time } from '../utils/format.js';

export function SubmissionList({ submissions }) {
  if (!submissions.length) return <p className="text-sm text-ink-700">No work submitted yet.</p>;
  return (
    <ul className="space-y-3">
      {submissions.map((s) => (
        <li key={s._id} className="rounded-lg border border-ink-100 p-3 text-sm">
          <div className="flex items-center justify-between"><b>Version {s.version}</b><span className="text-xs text-ink-500">{date(s.createdAt)}</span></div>
          {s.note && <p className="mt-1 whitespace-pre-wrap text-ink-700">{s.note}</p>}
          <ul className="mt-2 space-y-1">
            {s.links.map((l) => <li key={l}><a className="inline-flex items-center gap-1 break-all font-bold underline" href={l} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-3.5 w-3.5 shrink-0" />{l}</a></li>)}
            {s.files.map((f) => <li key={f.url}><a className="inline-flex items-center gap-1 font-bold underline" href={f.url} target="_blank" rel="noopener noreferrer"><FileText className="h-3.5 w-3.5" />{f.name} <span className="font-normal text-ink-500">({Math.max(1, Math.round(f.size / 1024))} KB)</span></a></li>)}
          </ul>
          {s.status === 'REVISION_REQUESTED' && <p className="mt-2 rounded bg-seal-100 p-2 text-xs"><b>Revision requested:</b> {s.revisionNotes}</p>}
          {s.status === 'APPROVED' && <p className="mt-2 text-xs font-bold text-emerald-700">Approved</p>}
        </li>
      ))}
    </ul>
  );
}

function Chat({ taskId, user }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState('');
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);
  const endRef = useRef(null);
  const typingTimer = useRef(null);

  useEffect(() => {
    let alive = true;
    api.get(`/tasks/${taskId}/messages`).then((r) => alive && setMessages(r.data.messages));
    const socket = createSocket();
    socketRef.current = socket;
    const join = () => socket.emit('workspace:join', taskId, (res) => setConnected(!!res?.ok));
    socket.on('connect', join);
    socket.on('disconnect', () => setConnected(false));
    socket.on('message:new', (m) => setMessages((prev) => (prev.some((x) => x._id === m._id) ? prev : [...prev, m])));
    socket.on('typing', ({ name }) => {
      setTyping(`${name} is typing...`);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTyping(''), 1500);
    });
    return () => { alive = false; socket.disconnect(); clearTimeout(typingTimer.current); };
  }, [taskId]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    socketRef.current.emit('message:send', { taskId, text: body }, (res) => { if (!res?.ok) alert(res?.error || 'Could not send'); });
    setText('');
  };

  return (
    <div className="panel flex h-[32rem] flex-col p-0 lg:h-[calc(100vh-14rem)]">
      <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
        <h2 className="font-bold">Workspace chat</h2>
        <span className={`text-xs font-bold ${connected ? 'text-emerald-700' : 'text-ink-500'}`}>{connected ? 'Live' : 'Connecting...'}</span>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 && <p className="text-center text-sm text-ink-500">No messages yet. Say hello and confirm the details.</p>}
        {messages.map((m) => m.system ? (
          <p key={m._id} className="mx-auto max-w-md rounded-lg bg-ink-50 px-3 py-2 text-center text-xs text-ink-700">{m.text}</p>
        ) : (
          <div key={m._id} className={`flex flex-col ${m.sender?._id === user._id ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[80%] whitespace-pre-wrap break-words rounded-xl px-3 py-2 text-sm ${m.sender?._id === user._id ? 'bg-ink text-white' : 'bg-ink-100'}`}>{m.text}</div>
            <span className="mt-0.5 text-[11px] text-ink-500">{m.sender?.name} - {time(m.createdAt)}</span>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <div className="h-5 px-4 text-xs text-ink-500">{typing}</div>
      <form onSubmit={send} className="flex gap-2 border-t border-ink-100 p-3">
        <input className="input" value={text} maxLength={2000} placeholder="Write a message" aria-label="Message"
          onChange={(e) => { setText(e.target.value); socketRef.current?.emit('typing', { taskId }); }} />
        <button className="btn-primary" aria-label="Send"><Send className="h-4 w-4" /></button>
      </form>
    </div>
  );
}

function SubmitForm({ taskId, onDone }) {
  const toast = useToast();
  const [note, setNote] = useState('');
  const [links, setLinks] = useState('');
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('note', note);
    fd.append('links', links);
    files.forEach((f) => fd.append('files', f));
    setBusy(true);
    try {
      await api.post(`/tasks/${taskId}/submissions`, fd);
      toast.success('Work submitted for review');
      setNote(''); setLinks(''); setFiles([]);
      onDone();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Links (one per line)"><textarea className="input" rows={2} value={links} onChange={(e) => setLinks(e.target.value)} placeholder="https://github.com/you/repo/pull/1" /></Field>
      <Field label="Files" hint="Up to 5 files, 10 MB each">
        <input className="input" type="file" multiple onChange={(e) => setFiles(Array.from(e.target.files).slice(0, 5))} />
      </Field>
      <Field label="Note to client"><textarea className="input" rows={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <button className="btn-seal w-full" disabled={busy}><Upload className="h-4 w-4" />{busy ? 'Uploading...' : 'Submit work'}</button>
    </form>
  );
}

export default function Workspace() {
  const { id } = useParams();
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [task, setTask] = useState(null);
  const [subs, setSubs] = useState([]);
  const [error, setError] = useState('');
  const [revNotes, setRevNotes] = useState('');
  const [showRev, setShowRev] = useState(false);
  const [dispute, setDispute] = useState('');
  const [showDispute, setShowDispute] = useState(false);

  const load = useCallback(async () => {
    try {
      const [t, s] = await Promise.all([api.get(`/tasks/${id}`), api.get(`/tasks/${id}/submissions`)]);
      setTask(t.data.task);
      setSubs(s.data.submissions);
    } catch (e) { setError(errMsg(e)); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, ok) => {
    try { await fn(); toast.success(ok); await Promise.all([load(), refresh()]); } catch (e) { toast.error(errMsg(e)); }
  };

  if (error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>;
  if (!task) return <Spinner />;

  const isClient = task.client._id === user._id;
  const isFreelancer = task.freelancer?._id === user._id;
  const canDispute = (isClient || isFreelancer) && ['IN_PROGRESS', 'UNDER_REVIEW'].includes(task.status);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to={`/tasks/${task._id}`} className="text-sm text-ink-500 hover:underline">Task details</Link>
          <h1 className="text-2xl font-extrabold">{task.title}</h1>
        </div>
        <div className="flex items-center gap-3"><StatusBadge status={task.status} /><span className="font-display text-xl font-extrabold">{money(task.escrowAmount || task.budget)}</span></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3"><Chat taskId={task._id} user={user} /></div>

        <div className="space-y-4 lg:col-span-2">
          {task.status === 'DISPUTED' && <p className="panel border-red-300 bg-red-50 text-sm text-red-800">A dispute is open. Escrow is frozen until an admin rules on it. Keep chatting and add evidence here.</p>}
          {task.status === 'COMPLETED' && <p className="panel border-emerald-300 bg-emerald-50 text-sm text-emerald-900">Completed. Payment was released from escrow. <Link className="font-bold underline" to={`/tasks/${task._id}`}>Leave a rating</Link></p>}
          {task.status === 'REFUNDED' && <p className="panel text-sm">This task was refunded to the client.</p>}

          {isFreelancer && task.status === 'IN_PROGRESS' && (
            <div className="panel">
              <h2 className="mb-3 text-lg font-bold">{task.revisionCount ? `Submit revision ${task.revisionCount + 1}` : 'Deliver your work'}</h2>
              <SubmitForm taskId={task._id} onDone={load} />
            </div>
          )}
          {isFreelancer && task.status === 'UNDER_REVIEW' && <p className="panel text-sm">Submitted. Waiting for the client to approve or request changes.</p>}

          {isClient && task.status === 'UNDER_REVIEW' && (
            <div className="panel space-y-3">
              <h2 className="text-lg font-bold">Review the submission</h2>
              <p className="text-sm text-ink-700">Approving releases {money(task.escrowAmount)} to the freelancer (a 10% platform fee applies).</p>
              <button className="btn-primary w-full" onClick={() => window.confirm('Approve and release payment? This cannot be undone.') && run(() => api.post(`/tasks/${task._id}/approve`), 'Payment released')}>
                <CheckCircle2 className="h-4 w-4" /> Approve and release payment
              </button>
              {!showRev ? <button className="btn-ghost w-full" onClick={() => setShowRev(true)}><RotateCcw className="h-4 w-4" /> Request revision</button> : (
                <div className="space-y-2">
                  <textarea className="input" rows={3} placeholder="What should change?" value={revNotes} onChange={(e) => setRevNotes(e.target.value)} />
                  <button className="btn-seal w-full" onClick={() => run(() => api.post(`/tasks/${task._id}/revision`, { notes: revNotes }), 'Revision requested').then(() => { setShowRev(false); setRevNotes(''); })}>Send revision request</button>
                </div>
              )}
            </div>
          )}

          <div className="panel"><h2 className="mb-3 text-lg font-bold">Deliverables</h2><SubmissionList submissions={subs} /></div>

          {canDispute && (
            <div className="panel">
              {!showDispute ? (
                <button className="btn-ghost w-full text-red-700" onClick={() => setShowDispute(true)}><Gavel className="h-4 w-4" /> Raise a dispute</button>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-ink-700">This freezes the escrow and sends the case to an admin. Describe what went wrong.</p>
                  <textarea className="input" rows={4} minLength={20} placeholder="At least 20 characters" value={dispute} onChange={(e) => setDispute(e.target.value)} />
                  <div className="flex gap-2">
                    <button className="btn-danger flex-1" onClick={() => run(() => api.post(`/tasks/${task._id}/disputes`, { reason: dispute }), 'Dispute raised. Escrow frozen.').then(() => setShowDispute(false))}>Freeze escrow and raise dispute</button>
                    <button className="btn-ghost" onClick={() => setShowDispute(false)}>Cancel</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
