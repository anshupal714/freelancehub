import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api/axios.js';
import { Field } from '../components/ui.jsx';
import { useToast } from '../components/Toast.jsx';
import { CATEGORIES, toCents } from '../utils/format.js';

export default function PostTask() {
  const nav = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [f, setF] = useState({ title: '', description: '', category: CATEGORIES[0], budget: '', deadline: '', deliverableFormat: '', skills: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/tasks', {
        ...f,
        budget: toCents(f.budget),
        deadline: new Date(`${f.deadline}T23:59:59`).toISOString(),
        skills: f.skills.split(',').map((s) => s.trim()).filter(Boolean),
      });
      toast.success('Draft saved. Fund the escrow to publish it.');
      nav(`/tasks/${data.task._id}`);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-extrabold">Post a task</h1>
      <p className="mt-1 text-ink-700">Your task stays a draft until you lock the budget in escrow on the next screen.</p>
      <form onSubmit={submit} className="panel mt-6 space-y-4">
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <Field label="Title"><input className="input" required minLength={5} maxLength={120} value={f.title} onChange={set('title')} placeholder="e.g. Fix mobile navbar overlap" /></Field>
        <Field label="Description" hint="What needs doing, what you will provide, what done looks like (min 20 characters)">
          <textarea className="input min-h-32" required minLength={20} maxLength={4000} value={f.description} onChange={set('description')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category"><select className="input" value={f.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Budget (USD)" hint="$5 to $10,000"><input className="input" type="number" required min="5" max="10000" step="0.01" value={f.budget} onChange={set('budget')} /></Field>
          <Field label="Deadline"><input className="input" type="date" required min={tomorrow} value={f.deadline} onChange={set('deadline')} /></Field>
          <Field label="Deliverable format"><input className="input" value={f.deliverableFormat} onChange={set('deliverableFormat')} placeholder="e.g. PDF, repo link, MP4" /></Field>
        </div>
        <Field label="Skills" hint="Comma separated, up to 8"><input className="input" value={f.skills} onChange={set('skills')} placeholder="React, CSS, Figma" /></Field>
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save draft and continue to payment'}</button>
      </form>
    </div>
  );
}
