import { ANNIVERSARY_UNLOCK, TOGETHER_SINCE, WEDDING } from '../data/config.js';

// ── storage that never throws (private browsing, etc.) ──
export const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* ignore */ } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* ignore */ } },
};

// ── preview mode: ?preview unlocks the anniversary early on this device ──
const PREVIEW_KEY = 'hj-preview';
export function initPreview() {
  const params = new URLSearchParams(location.search);
  if (!params.has('preview')) return;
  if (params.get('preview') === 'off') store.remove(PREVIEW_KEY);
  else store.set(PREVIEW_KEY, '1');
  params.delete('preview');
  const qs = params.toString();
  history.replaceState(null, '', location.pathname + (qs ? `?${qs}` : '') + location.hash);
}
export const previewActive = () => store.get(PREVIEW_KEY) === '1';
export const isUnlocked = (now = Date.now()) => now >= ANNIVERSARY_UNLOCK.getTime() || previewActive();

// The clock the page shows. In preview mode before the unlock day it runs
// ahead to the same time of day on the unlock day, so everything (days
// together, "years ago today", the countdown) reads exactly as it will then.
export function nowMs() {
  const real = Date.now();
  if (!previewActive() || real >= ANNIVERSARY_UNLOCK.getTime()) return real;
  const today = new Date(real);
  today.setHours(0, 0, 0, 0);
  const days = Math.round((ANNIVERSARY_UNLOCK.getTime() - today.getTime()) / 86400000);
  return real + days * 86400000;
}
export const nowDate = () => new Date(nowMs());

// ── time ──
export const pad = (n) => String(n).padStart(2, '0');

export function splitDuration(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

export const msToWedding = (now = nowMs()) => WEDDING.getTime() - now;

// Calendar days between two local dates (DST-proof).
export function daysTogether(now = nowDate()) {
  const { year, month, day } = TOGETHER_SINCE;
  return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(year, month - 1, day)) / 86400000);
}

// If today falls in an anniversary week (Dec 21–27), how many years.
export function anniversaryYears(now = nowDate()) {
  const { year, month, day } = TOGETHER_SINCE;
  const years = now.getFullYear() - year;
  if (years < 1) return 0;
  const start = new Date(now.getFullYear(), month - 1, day);
  const diff = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - start) / 86400000);
  return diff >= 0 && diff < 7 ? years : 0;
}

export function isAnniversaryDay(now = nowDate()) {
  const { month, day } = TOGETHER_SINCE;
  return now.getMonth() === month - 1 && now.getDate() === day;
}

export function shortDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) node.append(c);
  return node;
}

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
