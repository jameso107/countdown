// The coupon book. State lives on the server (api/coupons.js) so Hannah's
// redemptions show up on James's phone too.

import { COUPONS } from '../data/coupons.js';
import { loadCoupons, couponAction } from './api.js';
import { el, store, shortDate } from './util.js';
import { toast, hearts, buzz } from './fx.js';

const WHO_KEY = 'countdown.who'; // shared with the Parlor's identity (src/net.js)
const BY_ID = new Map(COUPONS.map((c) => [c.id, c]));

export function summarize(state) {
  const total = COUPONS.reduce((n, c) => n + (c.uses ?? 1), 0);
  if (!state) return { total, left: total, waiting: 0 };
  const used = state.redemptions.filter((r) => BY_ID.has(r.couponId)).length;
  const waiting = state.redemptions.filter((r) => !r.doneAt && BY_ID.has(r.couponId)).length;
  return { total, left: Math.max(0, total - used), waiting };
}

export function createCoupons({ onState } = {}) {
  const list = document.getElementById('coupon-list');
  const todo = document.getElementById('todo');
  const viewer = document.getElementById('viewer');
  const lede = document.querySelector('.coupons .lede');
  const sheet = document.getElementById('sheet');
  const scrim = document.getElementById('scrim');

  let state = null;
  let who = store.get(WHO_KEY);
  let pollTimer = null;
  let stampId = null;
  let busy = false;

  scrim.addEventListener('click', closeSheet);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && pollTimer) refresh();
  });

  async function refresh({ quiet = true } = {}) {
    try {
      setState(await loadCoupons());
    } catch (err) {
      if (!quiet) toast(err.message);
    }
  }

  function setState(next) {
    // polling returns the same state most of the time; don't redraw for nothing
    if (state && JSON.stringify(next) === JSON.stringify(state)) return;
    state = next;
    onState?.(state);
    render();
  }

  function redemptionsFor(id) {
    return (state?.redemptions ?? []).filter((r) => r.couponId === id);
  }

  // ── rendering ──

  function render() {
    renderViewer();
    renderTodo();
    renderList();
  }

  function renderViewer() {
    if (!who) {
      lede.textContent = `${COUPONS.length} promises, redeemable any time.`;
      viewer.className = 'who';
      viewer.replaceChildren(
        el('p', {}, 'Who’s holding the phone?'),
        el('div', { class: 'btns' },
          el('button', { class: 'btn btn-navy', onclick: () => setWho('hannah') }, 'Hannah'),
          el('button', { class: 'btn btn-ghost', onclick: () => setWho('james') }, 'James'),
        ),
      );
      return;
    }
    viewer.className = 'viewer';
    lede.textContent = who === 'hannah'
      ? `${COUPONS.length} promises, redeemable any time. Redeem one and it shows up on my phone too.`
      : 'Whatever Hannah redeems lands at the top. Mark it done once you’ve delivered.';
    viewer.replaceChildren(
      el('span', {}, who === 'hannah' ? 'Viewing as Hannah ♥' : 'Viewing as James'),
      el('button', { onclick: () => setWho(who === 'hannah' ? 'james' : 'hannah') }, 'Switch'),
    );
  }

  function setWho(next) {
    who = next;
    store.set(WHO_KEY, next);
    render();
  }

  function renderTodo() {
    todo.replaceChildren();
    if (who !== 'james') return;
    const waiting = (state?.redemptions ?? [])
      .filter((r) => !r.doneAt && BY_ID.has(r.couponId))
      .sort((a, b) => b.redeemedAt.localeCompare(a.redeemedAt));
    const box = el('section', { class: 'todo' }, el('h2', {}, `Waiting on you${waiting.length ? ` · ${waiting.length}` : ''}`));
    if (!state) box.append(el('p', { class: 'todo-empty' }, 'Loading…'));
    else if (!waiting.length) box.append(el('p', { class: 'todo-empty' }, 'Nothing waiting. Enjoy it while it lasts.'));
    for (const r of waiting) {
      const c = BY_ID.get(r.couponId);
      box.append(el('div', { class: 'todo-item' },
        el('span', { class: 'e', 'aria-hidden': 'true' }, c.emoji),
        el('div', {},
          el('div', { class: 't' }, c.title),
          r.note ? el('div', { class: 'n' }, `“${r.note}”`) : null,
          el('div', { class: 'd' }, `Redeemed ${shortDate(r.redeemedAt)}`),
        ),
        el('button', { class: 'btn btn-navy', onclick: (e) => act({ action: 'done', id: r.id }, 'Marked done ✓', e) }, 'Done'),
      ));
    }
    todo.append(box);
  }

  function renderList() {
    list.replaceChildren();
    if (!who) return;
    list.append(el('h2', { class: 'list-h' }, 'The book'));
    COUPONS.forEach((c, i) => list.append(couponCard(c, i)));
    // cards rise in on first show only, not on every refresh
    requestAnimationFrame(() => setTimeout(() => { list.dataset.settled = '1'; }, 900));
  }

  function couponCard(c, i) {
    const uses = c.uses ?? 1;
    const reds = redemptionsFor(c.id);
    const left = Math.max(0, uses - reds.length);
    const latest = reds[reds.length - 1];
    const pending = reds.find((r) => !r.doneAt);
    const allDone = reds.length > 0 && reds.every((r) => r.doneAt);

    const card = el('article', { class: `coupon${left === 0 ? ' is-spent' : ''}`, 'data-id': c.id, style: `animation-delay:${Math.min(i, 8) * 0.04}s` },
      el('div', { class: 'coupon-stub' },
        el('span', { class: 'e', 'aria-hidden': 'true' }, c.emoji),
        el('span', { class: 'no' }, `No. ${String(i + 1).padStart(2, '0')}`),
      ),
    );

    const foot = el('div', { class: 'coupon-foot' });
    if (uses > 1) {
      foot.append(el('span', { class: 'uses', 'aria-label': `${left} of ${uses} left` },
        Array.from({ length: uses }, (_, k) => el('i', { class: k < left ? null : 'spent' })),
        el('span', {}, `${left} left`)));
    } else {
      foot.append(el('span'));
    }

    const status = el('div', { class: 'state' });
    if (pending) {
      status.append(el('b', {}, `Redeemed ${shortDate(pending.redeemedAt)}`), el('br'), who === 'hannah' ? 'James is on it' : 'Waiting on you');
      if (who === 'hannah') {
        status.append(el('br'), el('button', { class: 'linkish', onclick: (e) => act({ action: 'undo', id: pending.id }, 'Un-redeemed. It’s back in the book.', e) }, 'Undo'));
      }
    } else if (latest?.doneAt && left > 0) {
      status.append(`Last enjoyed ${shortDate(latest.doneAt)}`);
    }

    if (who === 'hannah' && left > 0 && !pending) {
      foot.append(el('button', { class: 'btn btn-navy', onclick: () => openSheet(c) }, 'Redeem'));
    } else if (status.childNodes.length) {
      foot.append(status);
    } else if (left === 0 && latest) {
      foot.append(el('div', { class: 'state' }, allDone ? `Enjoyed ${shortDate(latest.doneAt)}` : `Redeemed ${shortDate(latest.redeemedAt)}`));
    }

    card.append(el('div', { class: 'coupon-body' },
      el('h3', {}, c.title),
      el('p', { class: 'fine' }, c.fine),
      foot,
    ));

    if (left === 0 || pending) {
      const done = allDone && left === 0;
      card.classList.add('has-stamp');
      card.append(el('span', { class: `stamp${done ? ' done' : ''}${stampId === c.id ? ' pop' : ''}` }, done ? 'Enjoyed ♥' : 'Redeemed'));
    }
    return card;
  }

  // ── actions ──

  async function act(body, message, evt) {
    if (busy) return;
    busy = true;
    const btn = evt?.currentTarget;
    if (btn) btn.disabled = true;
    try {
      setState(await couponAction(body));
      toast(message);
      buzz();
    } catch (err) {
      toast(err.message);
      if (err.state) setState(err.state);
      if (btn) btn.disabled = false;
    } finally {
      busy = false;
    }
  }

  function openSheet(c) {
    const note = el('textarea', {
      id: 'redeem-note',
      maxlength: '280',
      placeholder: c.id === 'wild-card' ? 'What do you want?' : 'When, where, any details…',
    });
    const go = el('button', { class: 'btn btn-gold' }, 'Redeem');
    go.addEventListener('click', () => redeem(c, note.value, go));
    sheet.replaceChildren(
      el('div', { class: 'big-e', 'aria-hidden': 'true' }, c.emoji),
      el('h2', { id: 'sheet-title' }, c.title),
      el('p', { class: 'sub' }, 'Redeem this one?'),
      el('label', { for: 'redeem-note' }, c.id === 'wild-card' ? 'Your wish' : 'Add a note (optional)'),
      note,
      el('div', { class: 'row' },
        el('button', { class: 'btn btn-ghost', onclick: closeSheet }, 'Not yet'),
        go,
      ),
    );
    scrim.hidden = false;
    sheet.hidden = false;
  }

  async function redeem(c, noteText, btn) {
    if (busy) return;
    if (c.id === 'wild-card' && !noteText.trim()) {
      toast('Tell me what you want first ♥');
      return;
    }
    busy = true;
    btn.disabled = true;
    btn.textContent = 'Redeeming…';
    try {
      const next = await couponAction({ action: 'redeem', couponId: c.id, note: noteText });
      stampId = c.id;
      setState(next);
      stampId = null;
      buzz([20, 40, 30]);
      showSent(c, noteText.trim());
      const card = list.querySelector(`[data-id="${c.id}"]`);
      if (card) {
        const r = card.getBoundingClientRect();
        hearts(r.left + r.width * 0.75, r.top + r.height / 2);
      }
    } catch (err) {
      toast(err.message);
      if (err.state) setState(err.state);
      btn.disabled = false;
      btn.textContent = 'Redeem';
    } finally {
      busy = false;
    }
  }

  // After redeeming: confirm, and offer a pre-written text to James.
  function showSent(c, note) {
    const body = `Redeeming my coupon: ${c.emoji} ${c.title}${note ? ` — ${note}` : ''} ♥`;
    sheet.replaceChildren(
      el('div', { class: 'big-e', 'aria-hidden': 'true' }, '💌'),
      el('h2', { id: 'sheet-title' }, 'Redeemed!'),
      el('p', { class: 'sub' }, 'It’s saved on James’s phone too. Want to give him a heads-up?'),
      el('div', { class: 'row' },
        el('button', { class: 'btn btn-ghost', onclick: closeSheet }, 'Done'),
        el('a', { class: 'btn btn-gold', href: `sms:?&body=${encodeURIComponent(body)}`, onclick: () => setTimeout(closeSheet, 400), style: 'text-align:center;text-decoration:none' }, 'Text James'),
      ),
    );
  }

  function closeSheet() {
    sheet.hidden = true;
    scrim.hidden = true;
  }

  return {
    refresh,
    enter() {
      delete list.dataset.settled;
      render();
      refresh({ quiet: false });
      pollTimer = setInterval(refresh, 20000);
    },
    leave() {
      clearInterval(pollTimer);
      pollTimer = null;
      closeSheet();
    },
  };
}
