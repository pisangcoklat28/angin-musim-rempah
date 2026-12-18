// Shared geometry: the renderer draws exactly what the pointer can hit.
import { W } from './config.js';

export const PLAYER_CARD = { w: 104, h: 146, y: 512 };
export const RIVAL_CARD = { w: 76, h: 107, y: 56 };
export const TRICK_CARD = { w: 112, h: 157, y: 242 };

function fan(count, card, spacing, centreY) {
  const total = card.w + spacing * Math.max(0, count - 1);
  const startX = (W - total) / 2;
  const mid = (count - 1) / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: startX + i * spacing,
    y: centreY + Math.abs(i - mid) * 5,
    w: card.w,
    h: card.h,
    rot: (i - mid) * 0.045,
    index: i,
  }));
}

export function playerHandRects(count) {
  const spacing = count > 1 ? Math.min(92, 560 / (count - 1)) : 92;
  return fan(count, PLAYER_CARD, spacing, PLAYER_CARD.y);
}

export function rivalHandRects(count) {
  const spacing = count > 1 ? Math.min(56, 340 / (count - 1)) : 56;
  return fan(count, RIVAL_CARD, spacing, RIVAL_CARD.y);
}

export function trickRects() {
  return {
    lead: { x: 524, y: TRICK_CARD.y, w: TRICK_CARD.w, h: TRICK_CARD.h, rot: -0.03 },
    follow: { x: 652, y: TRICK_CARD.y, w: TRICK_CARD.w, h: TRICK_CARD.h, rot: 0.03 },
  };
}

// Contextual buttons for the current phase. Overlay buttons sit centred;
// table buttons stack in the bottom-right column.
export function buttonsFor(state, selectedCount) {
  if (state.phase === 'title') {
    return [{ id: 'start', label: 'MULAI BERLAYAR', sub: 'set sail', x: 490, y: 556, w: 300, h: 58 }];
  }
  if (state.phase === 'matchEnd') {
    return [{ id: 'restart', label: 'MAIN LAGI', sub: 'play again', x: 490, y: 556, w: 300, h: 58 }];
  }
  if (state.phase === 'portEnd') {
    return [{ id: 'nextPort', label: 'PELABUHAN BERIKUTNYA', sub: 'next port', x: 460, y: 520, w: 360, h: 58 }];
  }
  if (state.phase === 'swap') {
    const label = selectedCount ? `TUKAR ${selectedCount} KARTU · ${selectedCount} MODAL` : 'TANPA TUKAR · LANJUT';
    return [{ id: 'confirmSwap', label, sub: 'confirm swap', x: 1064, y: 548, w: 200, h: 60 }];
  }
  if (state.phase === 'bet') {
    return [0, 1, 2, 3].map((n) => ({
      id: `bet${n}`,
      label: `TARUHAN ${n}`,
      sub: n === 0 ? 'no bet' : `${n} modal`,
      x: 1064,
      y: 356 + n * 64,
      w: 200,
      h: 54,
      disabled: n > state.modal.player,
    }));
  }
  return [];
}

export function hit(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

// Topmost card wins overlaps: scan the fan from the right.
export function cardAt(rects, x, y) {
  for (let i = rects.length - 1; i >= 0; i--) {
    if (hit(rects[i], x, y)) return i;
  }
  return -1;
}
