export const money = (cents = 0) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);

export const toCents = (dollars) => Math.round(Number(dollars) * 100);

export const date = (d) => (d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

export const time = (d) => new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export const daysLeft = (d) => {
  const n = Math.ceil((new Date(d) - Date.now()) / 86400000);
  return n < 0 ? 'Overdue' : n === 0 ? 'Due today' : `${n}d left`;
};

export const CATEGORIES = ['Web Dev', 'Design', 'Writing', 'Data Entry', 'Video Editing'];
