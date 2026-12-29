import { Language } from '../types';

export function formatUzs(amount: number, lang: Language = 'en'): string {
  const rounded = Math.round(amount);
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  if (lang === 'ru') return `${formatted} сум`;
  if (lang === 'uz') return `${formatted} so'm`;
  return `${formatted} UZS`;
}

export function formatDistance(km: number, lang: Language = 'en'): string {
  const value = km < 10 ? km.toFixed(1) : Math.round(km).toString();
  if (lang === 'ru') return `${value} км`;
  return `${value} km`;
}

export function formatDuration(min: number, lang: Language = 'en'): string {
  const m = Math.max(1, Math.round(min));
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const rem = m % 60;
    if (lang === 'ru') return rem ? `${h} ч ${rem} мин` : `${h} ч`;
    if (lang === 'uz') return rem ? `${h} s ${rem} daq` : `${h} s`;
    return rem ? `${h}h ${rem}m` : `${h}h`;
  }
  if (lang === 'ru') return `${m} мин`;
  if (lang === 'uz') return `${m} daq`;
  return `${m} min`;
}

export function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function formatDateShort(iso: string, lang: Language = 'en'): string {
  try {
    const d = new Date(iso);
    const locale = lang === 'ru' ? 'ru-RU' : lang === 'uz' ? 'uz-UZ' : 'en-GB';
    return d.toLocaleDateString(locale, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function generateOrderCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `UZ-${num}`;
}
