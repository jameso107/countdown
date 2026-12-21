import { reducedMotion } from './util.js';

let toastTimer;
export function toast(message, ms = 2600) {
  const t = document.getElementById('toast');
  t.textContent = message;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

const HEARTS = ['♥', '♥', '♥', '✦', '✧'];
const COLORS = ['#c4566a', '#d8b46a', '#e8a0b4', '#9dbbdc', '#f4d9a0'];

// A small burst of hearts from a point on screen.
export function hearts(x, y, count = 22) {
  if (reducedMotion()) return;
  for (let i = 0; i < count; i++) {
    const h = document.createElement('span');
    h.className = 'heart-fx';
    h.textContent = HEARTS[i % HEARTS.length];
    h.style.color = COLORS[i % COLORS.length];
    h.style.left = `${x}px`;
    h.style.top = `${y}px`;
    h.style.fontSize = `${14 + Math.random() * 16}px`;
    document.body.append(h);
    const angle = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 120;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 60;
    h.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(${(Math.random() - 0.5) * 60}deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 80}px)) scale(0.9)`, opacity: 0 },
      ],
      { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    ).onfinish = () => h.remove();
  }
}

export function buzz(pattern = 18) {
  try { navigator.vibrate?.(pattern); } catch { /* ignore */ }
}
