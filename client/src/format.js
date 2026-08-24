export function fmtMoney(v, digits = 0) {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return '—';
  return Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: digits, minimumFractionDigits: digits });
}

export function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso.length <= 10 ? iso + 'T00:00:00' : iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('pt-BR');
}

export function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(iso) {
  if (!iso) return '—';
  const then = new Date(iso);
  const now = new Date();
  const sec = Math.floor((now - then) / 1000);
  if (sec < 60) return 'agora';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} min atrás`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} h atrás`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day} d atrás`;
  return fmtDate(iso);
}

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const first = parts[0][0] || '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export function relativeDay(dateStr) {
  if (!dateStr) return { label: '—', cls: '' };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(dateStr.length <= 10 ? dateStr + 'T00:00:00' : dateStr);
  d.setHours(0, 0, 0, 0);
  const diff = Math.round((d - today) / 86400000);
  if (diff === 0) return { label: 'Hoje', cls: 'due-today' };
  if (diff === 1) return { label: 'Amanhã', cls: 'due-tomorrow' };
  if (diff === -1) return { label: 'Ontem', cls: 'due-overdue' };
  if (diff < 0) return { label: `${Math.abs(diff)} dias atrasado`, cls: 'due-overdue' };
  return { label: `em ${diff} dias`, cls: 'due-future' };
}

export function compactNum(v) {
  if (v === null || v === undefined) return '—';
  if (v >= 1e6) return (v / 1e6).toFixed(1).replace('.', ',') + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(0) + 'k';
  return String(v);
}

export function fmtNumber(v) {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return '—';
  return Number(v).toLocaleString('pt-BR');
}

export function toIsoLocal(dateStr, timeStr) {
  if (dateStr && timeStr) {
    return new Date(`${dateStr}T${timeStr}`).toISOString();
  }
  return dateStr;
}
