import { Loader2, ShieldCheck, Star } from 'lucide-react';

const STATUS = {
  DRAFT: ['Draft - not funded', 'bg-ink-100 text-ink-700'],
  OPEN_FUNDED: ['Open - escrow funded', 'bg-seal-100 text-seal-600'],
  IN_PROGRESS: ['In progress', 'bg-blue-100 text-blue-800'],
  UNDER_REVIEW: ['Under review', 'bg-purple-100 text-purple-800'],
  COMPLETED: ['Completed', 'bg-emerald-100 text-emerald-800'],
  DISPUTED: ['Disputed', 'bg-red-100 text-red-700'],
  CANCELLED: ['Cancelled', 'bg-gray-200 text-gray-700'],
  REFUNDED: ['Refunded', 'bg-gray-200 text-gray-700'],
  PENDING: ['Pending', 'bg-seal-100 text-seal-600'],
  ACCEPTED: ['Accepted', 'bg-emerald-100 text-emerald-800'],
  REJECTED: ['Declined', 'bg-gray-200 text-gray-700'],
  WITHDRAWN: ['Withdrawn', 'bg-gray-200 text-gray-700'],
  OPEN: ['Open', 'bg-red-100 text-red-700'],
  RESOLVED: ['Resolved', 'bg-emerald-100 text-emerald-800'],
};

export const StatusBadge = ({ status }) => {
  const [label, cls] = STATUS[status] || [status, 'bg-gray-100 text-gray-700'];
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${cls}`}>{label}</span>;
};

export const EscrowBadge = () => (
  <span className="inline-flex items-center gap-1 rounded-full bg-seal-100 px-2.5 py-0.5 text-xs font-bold text-seal-600">
    <ShieldCheck className="h-3.5 w-3.5" /> Escrow Funded
  </span>
);

export const Rating = ({ value = 0, count = 0 }) => (
  <span className="inline-flex items-center gap-1 text-xs text-ink-700">
    <Star className="h-3.5 w-3.5 fill-seal text-seal" />
    {count ? `${value.toFixed(1)} (${count})` : 'New'}
  </span>
);

export const Spinner = ({ label = 'Loading' }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-ink-500" role="status">
    <Loader2 className="h-5 w-5 animate-spin" /> {label}...
  </div>
);

export const Empty = ({ title, children }) => (
  <div className="rounded-xl border border-dashed border-ink-200 bg-white/60 p-10 text-center">
    <p className="font-display text-lg font-bold">{title}</p>
    <div className="mt-2 text-sm text-ink-700">{children}</div>
  </div>
);

export const Field = ({ label, children, hint }) => (
  <label className="block">
    <span className="label">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-ink-500">{hint}</span>}
  </label>
);
