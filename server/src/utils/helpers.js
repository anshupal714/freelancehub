export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const toInt = (v, def, min = 1, max = 100) => {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? def : Math.min(Math.max(n, min), max);
};

export const CATEGORIES = ['Web Dev', 'Design', 'Writing', 'Data Entry', 'Video Editing'];

export const normalizeList = (v) => {
  if (!v) return [];
  let arr = v;
  if (typeof v === 'string') {
    try { arr = JSON.parse(v); } catch { arr = v.split(/[\n,]/); }
  }
  if (!Array.isArray(arr)) arr = [arr];
  return arr.map((s) => String(s).trim()).filter(Boolean);
};
