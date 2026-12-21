// Memory Match with our photos. Solo (fewest moves) or Hannah vs. James on
// one phone: find a pair and you go again.

import { PHOTOS } from '../photos.js';
import { el, store } from './util.js';
import { hearts, buzz } from './fx.js';

const PAIRS = 8;
const BEST_KEY = 'hj-mm-best';
const MODE_KEY = 'hj-mm-mode';
const NAMES = { hannah: 'Hannah', james: 'James' };

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createMemory() {
  const grid = document.getElementById('mm-grid');
  const status = document.getElementById('mm-status');
  const tabs = [...document.querySelectorAll('.mm-modes button')];

  let mode = store.get(MODE_KEY) === 'versus' ? 'versus' : 'solo';
  let cards = [];
  let open = [];
  let lock = false;
  let moves = 0;
  let found = 0;
  let started = 0;
  let elapsed = 0;
  let clock = null;
  let turn = 'hannah';
  let scores = { hannah: 0, james: 0 };
  let winText = null;

  tabs.forEach((t) => t.addEventListener('click', () => {
    mode = t.dataset.mode;
    store.set(MODE_KEY, mode);
    newGame();
  }));
  document.getElementById('mm-restart').addEventListener('click', newGame);

  function newGame() {
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.mode === mode)));
    clearInterval(clock);
    clock = null;
    open = [];
    lock = false;
    moves = 0;
    found = 0;
    started = 0;
    elapsed = 0;
    turn = Math.random() < 0.5 ? 'hannah' : 'james';
    scores = { hannah: 0, james: 0 };
    winText = null;

    const picks = shuffle(PHOTOS).slice(0, PAIRS);
    const deck = shuffle([...picks, ...picks].map((p, i) => ({ photo: p, key: p.file, i })));
    grid.replaceChildren();
    cards = deck.map((d, i) => {
      const node = el('button', { class: 'mm-card', 'aria-label': 'Hidden card', style: `animation-delay:${i * 0.025}s` },
        el('span', { class: 'mm-face mm-back', 'aria-hidden': 'true' }, el('span', {}, 'H', el('i', {}, '+'), 'J')),
        el('span', { class: 'mm-face mm-front' }, el('img', { src: d.photo.file, alt: '', draggable: 'false', loading: 'eager' })),
      );
      const card = { ...d, node, up: false, matched: false };
      node.addEventListener('click', () => flip(card));
      grid.append(node);
      return card;
    });
    renderStatus();
  }

  function flip(card) {
    if (lock || card.up || card.matched) return;
    if (!clock) startClock();
    card.up = true;
    card.node.classList.add('up');
    card.node.setAttribute('aria-label', 'Photo card');
    open.push(card);
    if (open.length < 2) return;

    moves++;
    const [a, b] = open;
    if (a.key === b.key) {
      open = [];
      found++;
      for (const c of [a, b]) {
        c.matched = true;
        c.node.classList.add('matched');
        if (mode === 'versus') c.node.classList.add(`by-${turn}`);
      }
      if (mode === 'versus') scores[turn]++;
      buzz(15);
      if (found === PAIRS) win(b.node);
      renderStatus();
    } else {
      lock = true;
      renderStatus();
      setTimeout(() => {
        for (const c of [a, b]) {
          c.up = false;
          c.node.classList.remove('up');
          c.node.setAttribute('aria-label', 'Hidden card');
        }
        open = [];
        lock = false;
        if (mode === 'versus') turn = turn === 'hannah' ? 'james' : 'hannah';
        renderStatus();
      }, 950);
    }
  }

  function startClock() {
    started = performance.now() - elapsed * 1000;
    clock = setInterval(() => { elapsed = Math.floor((performance.now() - started) / 1000); renderStatus(); }, 1000);
  }

  function win(node) {
    clearInterval(clock);
    clock = null;
    if (mode === 'solo') {
      const best = Number(store.get(BEST_KEY)) || 0;
      const isBest = !best || moves < best;
      if (isBest) store.set(BEST_KEY, String(moves));
      winText = { big: `Cleared in ${moves} moves`, small: isBest ? 'A new best!' : `Best so far: ${best} moves` };
    } else {
      const { hannah, james } = scores;
      winText = hannah === james
        ? { big: `A tie, ${hannah}–${james}`, small: 'Fitting, honestly.' }
        : { big: `${NAMES[hannah > james ? 'hannah' : 'james']} wins, ${Math.max(hannah, james)}–${Math.min(hannah, james)}`, small: 'Rematch?' };
    }
    const r = node.getBoundingClientRect();
    setTimeout(() => hearts(r.left + r.width / 2, r.top + r.height / 2, 28), 300);
  }

  const fmtTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  function renderStatus() {
    const banner = winText ? el('div', { class: 'mm-win' }, el('b', {}, winText.big), el('span', {}, winText.small)) : null;
    if (mode === 'solo') {
      const best = store.get(BEST_KEY);
      status.replaceChildren(
        el('div', { class: 'mm-stat' }, el('small', {}, 'Moves'), el('b', {}, String(moves))),
        el('div', { class: 'mm-stat', style: 'text-align:center' }, el('small', {}, 'Time'), el('b', {}, fmtTime(elapsed))),
        el('div', { class: 'mm-stat', style: 'text-align:right' }, el('small', {}, 'Best'), el('b', {}, best ? String(best) : '–')),
      );
    } else {
      status.replaceChildren(
        el('div', { class: `mm-player${turn === 'hannah' && !winText ? ' turn' : ''}` },
          el('small', {}, 'Hannah'), el('b', {}, String(scores.hannah))),
        el('div', { class: 'mm-turn-label' }, winText ? 'Game over' : `${NAMES[turn]}’s turn`),
        el('div', { class: `mm-player right${turn === 'james' && !winText ? ' turn' : ''}` },
          el('small', {}, 'James'), el('b', {}, String(scores.james))),
      );
    }
    status.previousElementSibling?.classList.contains('mm-win') && status.previousElementSibling.remove();
    if (banner) status.before(banner);
  }

  return {
    enter() {
      if (!cards.length || winText) newGame();
    },
    leave() {
      // pauses the timer; the next flip picks up where it left off
      clearInterval(clock);
      clock = null;
    },
  };
}
