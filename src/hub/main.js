import './hub.css';
import { ANNIVERSARY_UNLOCK } from '../data/config.js';
import {
  initPreview, previewActive, isUnlocked, splitDuration, msToWedding, pad,
  daysTogether, anniversaryYears, nowMs, nowDate,
} from './util.js';
import { Fireworks } from './fireworks.js';
import { createCoupons, summarize } from './coupons.js';
import { createMemory } from './memory.js';
import { toast } from './fx.js';
import { loadCoupons } from './api.js';
import { COUPONS } from '../data/coupons.js';

initPreview();

const $ = (id) => document.getElementById(id);
const views = Object.fromEntries([...document.querySelectorAll('[data-view]')].map((v) => [v.dataset.view, v]));

// ── home ──
const fireworks = new Fireworks(document.querySelector('.fireworks'));
let homeScroll = 0;
const home = {
  enter() { fireworks.start(); requestAnimationFrame(() => window.scrollTo(0, homeScroll)); },
  leave() { fireworks.stop(); homeScroll = window.scrollY; },
};

const coupons = createCoupons({ onState: updateCouponSummary });
const memory = createMemory();
const controllers = { home, coupons, memory };
const LOCKED = new Set(['coupons']);

// ── routing (#/, #/coupons, #/memory) ──
let current = null;
function route() {
  let name = location.hash.replace(/^#\/?/, '').split('/')[0] || 'home';
  if (!views[name]) name = 'home';
  if (LOCKED.has(name) && !isUnlocked()) {
    toast('Opens at midnight');
    history.replaceState(null, '', location.pathname + location.search);
    name = 'home';
  }
  if (name === current) return;
  if (current) controllers[current]?.leave();
  for (const [key, node] of Object.entries(views)) node.hidden = key !== name;
  current = name;
  if (name !== 'home') window.scrollTo(0, 0);
  controllers[name]?.enter();
}
window.addEventListener('hashchange', route);

// Locked tiles: gently refuse until midnight.
document.querySelectorAll('[data-locked]').forEach((tile) => {
  tile.addEventListener('click', (e) => {
    if (!isUnlocked()) {
      e.preventDefault();
      toast('Opens at midnight');
    }
  });
});

// ── the clock ──
function tick() {
  const now = Date.now();
  const shown = nowMs(); // same as now, except in preview mode
  const left = msToWedding(shown);
  const { days, hours, minutes, seconds } = splitDuration(left);

  if (left <= 0) {
    $('cd-days').textContent = '♥';
    $('cd-days-label').textContent = 'today’s the day';
  } else {
    $('cd-days').textContent = days.toLocaleString();
    $('cd-days-label').textContent = days === 1 ? 'day' : 'days';
  }
  $('cd-h').textContent = pad(hours);
  $('cd-m').textContent = pad(minutes);
  $('cd-s').textContent = pad(seconds);
  $('together-days').textContent = daysTogether(new Date(shown)).toLocaleString();

  updateLocks(now);
  updateBanner(now, shown);

  setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
}

let wasUnlocked = null;
function updateLocks(now) {
  const unlocked = isUnlocked(now);
  const { hours, minutes, seconds, days } = splitDuration(ANNIVERSARY_UNLOCK.getTime() - now);
  const label = days >= 1 ? 'Opens Dec 21' : `Opens in ${hours}:${pad(minutes)}:${pad(seconds)}`;
  document.querySelectorAll('[data-locked]').forEach((tile) => {
    tile.classList.toggle('is-locked', !unlocked);
    const chip = tile.querySelector('.lock-chip');
    chip.hidden = unlocked;
    if (!unlocked) chip.textContent = label;
  });
  if (unlocked && wasUnlocked === false) {
    toast('Happy anniversary ♥', 5000);
    coupons.refresh();
  }
  wasUnlocked = unlocked;
}

// During anniversary week: one line, which opens the coupon book.
function updateBanner(now, shown) {
  const years = anniversaryYears(new Date(shown));
  const show = isUnlocked(now) && years > 0;
  $('anniv-banner').hidden = !show;
  if (show) $('anniv-title').textContent = `Happy ${years} years, Hannah\u00a0♥`;
}

function updateCouponSummary(state) {
  const { left, total, waiting } = summarize(state);
  $('coupons-summary').textContent = left === total
    ? `${COUPONS.length} coupons`
    : `${left} of ${total} left${waiting ? ` · ${waiting} in progress` : ''}`;
}

// ── go ──
updateCouponSummary(null);
$('preview-pill').hidden = !previewActive();
if (previewActive() && Date.now() < ANNIVERSARY_UNLOCK.getTime()) {
  $('preview-pill').firstChild.textContent = `Previewing ${nowDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · `;
}
tick();
route();
if (isUnlocked()) loadCoupons().then(updateCouponSummary).catch(() => {});
