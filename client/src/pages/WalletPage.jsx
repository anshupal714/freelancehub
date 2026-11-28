import { useCallback, useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import api, { errMsg } from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { Field, Spinner } from '../components/ui.jsx';
import { date, money, toCents } from '../utils/format.js';

const LABEL = { TOPUP: 'Wallet top-up', WITHDRAWAL: 'Withdrawal', ESCROW_FUND: 'Locked in escrow', ESCROW_RELEASE: 'Payment received', ESCROW_REFUND: 'Escrow refund', PLATFORM_FEE: 'Platform fee' };

export default function WalletPage() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [amount, setAmount] = useState('50');
  const [out, setOut] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.get('/wallet').then((r) => setData(r.data)).catch((e) => toast.error(errMsg(e))), []); // eslint-disable-line
  useEffect(() => { load(); }, [load]);

  const act = async (path, value, msg) => {
    setBusy(true);
    try { await api.post(path, { amount: toCents(value) }); await Promise.all([load(), refresh()]); toast.success(msg); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  if (!data) return <Spinner />;
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold">Wallet</h1>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="panel bg-ink text-white md:col-span-1"><div className="text-sm text-ink-200">Available balance</div><div className="mt-1 font-display text-4xl font-extrabold">{money(user.walletBalance)}</div></div>
        <form className="panel space-y-3" onSubmit={(e) => { e.preventDefault(); act('/wallet/topup', amount, 'Funds added'); }}>
          <Field label="Add funds (USD)" hint="Simulated payment for local testing"><input className="input" type="number" min="5" max="10000" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required /></Field>
          <button className="btn-seal" disabled={busy}>Add funds</button>
        </form>
        <form className="panel space-y-3" onSubmit={(e) => { e.preventDefault(); act('/wallet/withdraw', out, 'Withdrawal requested'); setOut(''); }}>
          <Field label="Withdraw (USD)" hint="Simulated payout"><input className="input" type="number" min="1" step="0.01" value={out} onChange={(e) => setOut(e.target.value)} required /></Field>
          <button className="btn-ghost" disabled={busy}>Withdraw</button>
        </form>
      </div>
      <div className="panel">
        <h2 className="text-xl font-bold">Transactions</h2>
        {data.transactions.length === 0 ? <p className="mt-2 text-sm text-ink-700">Nothing yet.</p> : (
          <ul className="mt-3 divide-y divide-ink-100">
            {data.transactions.map((t) => {
              const incoming = t.payee === user._id && t.type !== 'PLATFORM_FEE';
              const outgoing = t.payer === user._id && !incoming;
              return (
                <li key={t._id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="flex items-center gap-3">
                    {incoming ? <ArrowDownLeft className="h-4 w-4 text-emerald-700" /> : <ArrowUpRight className="h-4 w-4 text-ink-500" />}
                    <div><div className="font-bold">{t.type === 'ESCROW_RELEASE' && outgoing ? 'Payment released' : LABEL[t.type]}</div><div className="text-xs text-ink-500">{t.task?.title ? `${t.task.title} - ` : ''}{date(t.createdAt)}</div></div>
                  </div>
                  <b className={incoming ? 'text-emerald-700' : ''}>{incoming ? '+' : outgoing ? '-' : ''}{money(t.amount)}</b>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
