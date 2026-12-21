// "Our 3 Years": a tap-through story. Tap the right side (or swipe left) for
// the next chapter, the left side to go back.

import { STORY } from '../data/story.js';
import { PHOTOS } from '../photos.js';
import { el, splitDuration, msToWedding, daysTogether, isAnniversaryDay } from './util.js';

const DEFAULT_CYCLE = 2600;
const SIZES = new Map(PHOTOS.map((p) => [p.file.split('/').pop(), p]));

export function yearsTogether() {
  return Math.max(1, Math.round(daysTogether() / 365.25));
}

export function createStory(root) {
  const slides = [];
  let index = 0;
  let cycleTimer = null;
  let isOpen = false;
  let progress;

  build();

  function build() {
    progress = el('div', { class: 'story-progress', 'aria-hidden': 'true' });

    // Intro card
    slides.push({
      node: el('article', { class: 'slide card' },
        el('p', { class: 'eyebrow', 'data-intro-eyebrow': true }),
        el('p', { class: 'big', 'data-years': true }),
        el('p', { class: 'big-sub' }, 'years of us'),
        el('p', { class: 'note', 'data-intro-note': true }),
        el('p', { class: 'hint' }, 'Tap to begin  →'),
      ),
    });

    // Chapters
    STORY.forEach((ch, i) => {
      // Each photo is a figure: the photo itself, plus a blurred copy behind it
      // that fills the screen when the photo's shape doesn't match.
      const imgs = ch.photos.map((file, j) => {
        const size = SIZES.get(file);
        const fig = el('figure', { class: `ph${j === 0 ? ' on' : ''}`, 'data-aspect': size ? size.w / size.h : '' },
          el('img', { class: 'bg', 'data-src': `/photos/${file}`, alt: '', draggable: 'false', 'aria-hidden': 'true' }),
          el('img', { class: 'fg', 'data-src': `/photos/${file}`, alt: '', draggable: 'false', style: ch.position ? `object-position:${ch.position}` : null }),
        );
        return fig;
      });
      slides.push({
        imgs,
        cycle: ch.cycle || DEFAULT_CYCLE,
        node: el('article', { class: 'slide', 'aria-label': ch.title },
          el('div', { class: 'slide-photos' }, imgs),
          el('div', { class: 'slide-text' },
            el('p', { class: 'chap' }, ch.date || `Chapter ${i + 1}`),
            el('h2', {}, ch.title),
            ch.caption ? el('p', {}, ch.caption) : null,
          ),
        ),
      });
    });

    // Outro card
    slides.push({
      node: el('article', { class: 'slide card' },
        el('p', { class: 'eyebrow' }, 'Next chapter'),
        el('h2', { class: 'outro-title', 'data-outro-title': true }),
        el('p', { class: 'countline', 'data-countline': true }),
        el('div', { class: 'actions' },
          el('a', { class: 'btn btn-gold', href: '#/coupons' }, 'Open your coupon book'),
          el('a', { class: 'btn btn-light', href: '#/' }, 'Back home'),
        ),
      ),
    });

    slides.forEach(() => progress.append(el('span')));

    root.append(
      progress,
      ...slides.map((s) => s.node),
      el('button', { class: 'story-tap prev', 'aria-label': 'Previous', onclick: () => go(index - 1) }),
      el('button', { class: 'story-tap next', 'aria-label': 'Next', onclick: () => go(index + 1) }),
      el('button', { class: 'story-close', 'aria-label': 'Close', onclick: () => { location.hash = '#/'; } }, '×'),
    );

    // swipe
    let sx = 0, sy = 0;
    root.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    root.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (dy > 110 && Math.abs(dy) > Math.abs(dx)) { location.hash = '#/'; return; }
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { e.preventDefault(); go(index + (dx < 0 ? 1 : -1)); }
    });

    window.addEventListener('keydown', (e) => {
      if (!isOpen) return;
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(index + 1); }
      else if (e.key === 'ArrowLeft') go(index - 1);
      else if (e.key === 'Escape') location.hash = '#/';
    });
  }

  function fillCards() {
    const years = yearsTogether();
    const days = daysTogether();
    const q = (sel) => root.querySelector(sel);
    q('[data-intro-eyebrow]').textContent = isAnniversaryDay() ? `${spell(years)} years ago today` : 'Since December 21, 2023';
    q('[data-years]').textContent = String(years);
    q('[data-intro-note]').textContent = `${days.toLocaleString()} days. Here are a few of my favorites.`;
    q('[data-outro-title]').textContent = `Happy ${years} years, Hannah.`;
    const { days: left } = splitDuration(msToWedding());
    const line = q('[data-countline]');
    line.replaceChildren(el('b', {}, `${left.toLocaleString()} days`), 'until July 4, 2027 at Bay Pointe.');
  }

  function hydrate(i) {
    const screen = window.innerWidth / window.innerHeight;
    for (let k = i; k <= i + 2 && k < slides.length; k++) {
      slides[k].imgs?.forEach((fig) => {
        // crop only when the photo is close to the screen's shape
        const ratio = Number(fig.dataset.aspect) / screen;
        fig.classList.toggle('fit', ratio > 1.4 || ratio < 0.72);
        fig.querySelectorAll('img').forEach((img) => { if (!img.src) img.src = img.dataset.src; });
      });
    }
  }

  function go(i) {
    if (i < 0 || i >= slides.length) return;
    slides[index].node.classList.remove('active');
    index = i;
    const s = slides[index];
    hydrate(index);
    s.node.classList.add('active');
    [...progress.children].forEach((bar, k) => bar.classList.toggle('seen', k <= index));

    clearInterval(cycleTimer);
    if (s.imgs && s.imgs.length > 1) {
      let at = s.imgs.findIndex((img) => img.classList.contains('on'));
      cycleTimer = setInterval(() => {
        s.imgs[at].classList.remove('on');
        at = (at + 1) % s.imgs.length;
        s.imgs[at].classList.add('on');
      }, s.cycle);
    }
  }

  return {
    enter() {
      isOpen = true;
      fillCards();
      document.body.classList.add('no-scroll');
      const start = index >= slides.length - 1 ? 0 : index;
      slides.forEach((s) => s.node.classList.remove('active'));
      index = start;
      go(start);
    },
    leave() {
      isOpen = false;
      clearInterval(cycleTimer);
      document.body.classList.remove('no-scroll');
    },
  };
}

function spell(n) {
  return ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] ?? String(n);
}
