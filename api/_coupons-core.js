// Coupon book state and the rules for changing it. Shared by the Vercel
// function (api/coupons.js) and the local dev server (vite.config.js).
// Files starting with "_" in api/ are not deployed as their own routes.

import { COUPONS } from '../src/data/coupons.js';

export const STATE_PATH = 'coupons/state.json';

const BY_ID = new Map(COUPONS.map((c) => [c.id, c]));
const REDEMPTION_ID = /^[a-z0-9]{8,32}$/;
const MAX_NOTE = 280;
const MAX_REDEMPTIONS = 1000;

export function emptyState() {
  return { redemptions: [], updatedAt: null };
}

export function normalize(raw) {
  if (!raw || !Array.isArray(raw.redemptions)) return emptyState();
  return { redemptions: raw.redemptions, updatedAt: raw.updatedAt ?? null };
}

export function usedCount(state, couponId) {
  return state.redemptions.filter((r) => r.couponId === couponId).length;
}

const fail = (status, error) => ({ status, error });

// Returns { state } on success or { status, error } when the action is refused.
export function applyAction(state, body, now = new Date()) {
  const stamp = now.toISOString();

  if (body?.action === 'redeem') {
    const coupon = BY_ID.get(body.couponId);
    if (!coupon) return fail(400, 'That coupon isn’t in the book.');
    if (usedCount(state, coupon.id) >= (coupon.uses ?? 1)) return fail(409, 'That one’s all used up.');
    if (state.redemptions.length >= MAX_REDEMPTIONS) return fail(409, 'The book is full.');
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, MAX_NOTE) : '';
    const redemption = {
      id: crypto.randomUUID().replace(/-/g, '').slice(0, 16),
      couponId: coupon.id,
      note,
      redeemedAt: stamp,
      doneAt: null,
    };
    return { state: { redemptions: [...state.redemptions, redemption], updatedAt: stamp } };
  }

  if (body?.action === 'done' || body?.action === 'reopen' || body?.action === 'undo') {
    if (typeof body.id !== 'string' || !REDEMPTION_ID.test(body.id)) return fail(400, 'Bad redemption id.');
    if (!state.redemptions.some((r) => r.id === body.id)) return fail(404, 'That redemption is gone.');
    let redemptions;
    if (body.action === 'undo') {
      redemptions = state.redemptions.filter((r) => r.id !== body.id);
    } else {
      const doneAt = body.action === 'done' ? stamp : null;
      redemptions = state.redemptions.map((r) => (r.id === body.id ? { ...r, doneAt } : r));
    }
    return { state: { redemptions, updatedAt: stamp } };
  }

  return fail(400, 'Unknown action.');
}
