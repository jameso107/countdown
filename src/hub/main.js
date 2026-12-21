import './hub.css';
import { ANNIVERSARY_UNLOCK } from '../data/config.js';
import {
  initPreview, previewActive, isUnlocked, splitDuration, msToWedding, pad,
  daysTogether, anniversaryYears, isAnniversaryDay,
} from './util.js';
import { Fireworks } from './fireworks.js';
import { createStory, yearsTogether } from './story.js';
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

const story = createStory(views.story);
const coupons = createCoupons({ onState: updateCouponSummary });
const memory = createMemory();
const controllers = { home, story, coupons, memory };
const LOCKED = new Set(['story', 'coupons']);

// ── routing (#/, #/story, #/coupons, #/memory) ──
let current = null;
function route() {
  let name = location.hash.replace(/^#\/?/, '').split('/')[0] || 'home';
  if (!views[name]) name = 'home';
  if (LOCKED.has(name) && !isUnlocked()) {
    toast('Not yet! This opens at midnight ✨');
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
      toast('Not yet! This opens at midnight ✨');
    }
  });
});

// ── the clock ──
function tick() {
  const now = Date.now();
  const left = msToWedding(now);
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
  $('together-days').textContent = daysTogether().toLocaleString();

  updateLocks(now);
  updateBanner(now);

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
    toast('It’s midnight. Happy anniversary ♥', 5000);
    coupons.refresh();
  }
  wasUnlocked = unlocked;
}

function updateBanner(now) {
  const banner = $('anniv-banner');
  const unlockAt = ANNIVERSARY_UNLOCK.getTime();
  const untilUnlock = unlockAt - now;

  // In preview mode, show the banner the way it will look on the day.
  const shownAs = previewActive() && untilUnlock > 0 ? new Date(unlockAt) : new Date(now);
  const years = anniversaryYears(shownAs);

  if (isUnlocked(now) && years > 0) {
    banner.hidden = false;
    banner.classList.remove('teaser');
    banner.setAttribute('href', '#/story');
    $('anniv-kicker').textContent = isAnniversaryDay(shownAs) ? 'Happy anniversary' : 'Anniversary week';
    $('anniv-title').textContent = `Happy ${years} years, Hannah\u00a0♥`;
    $('anniv-sub').textContent = 'Start here: our story, then your coupon book →';
  } else if (!isUnlocked(now) && untilUnlock < 86400000) {
    const { hours, minutes } = splitDuration(untilUnlock);
    banner.hidden = false;
    banner.classList.add('teaser');
    banner.removeAttribute('href');
    $('anniv-kicker').textContent = 'Tonight at midnight';
    $('anniv-title').textContent = 'Something’s waiting for you';
    $('anniv-sub').textContent = hours > 0 ? `In ${hours}h ${minutes}m. Come back then ♥` : `In ${minutes} minutes. Almost ♥`;
  } else {
    banner.hidden = true;
  }
}

function updateCouponSummary(state) {
  const { left, total, waiting } = summarize(state);
  $('coupons-summary').textContent = left === total
    ? `${COUPONS.length} coupons, all yours`
    : `${left} of ${total} left${waiting ? ` · ${waiting} in progress` : ''}`;
}

// ── go ──
document.querySelector('.tile-story .tile-title').textContent = `Our ${yearsTogether()} Years`;
$('preview-pill').hidden = !previewActive();
tick();
route();
if (isUnlocked()) loadCoupons().then(updateCouponSummary).catch(() => {});
