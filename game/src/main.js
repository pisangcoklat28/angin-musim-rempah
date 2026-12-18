// Browser glue for ANGIN MUSIM: input, timing, sound and animation around
// the pure world rules. Canvas is letterboxed to 1280×720 logical units.
import { W, H, SUITS, PORTS, RIVAL_DELAY_MS, TRICK_PAUSE_MS, FLIP_MS } from './config.js';
import {
  createMatch, startMatch, confirmSwap, placeBet, playCard,
  collectTrick, nextPort, legalFor, rivalOpts,
} from './world.js';
import { chooseCard } from './ai.js';
import { render, hintFor } from './render.js';
import { playerHandRects, buttonsFor, cardAt, hit, trickRects } from './input.js';
import { applyShot } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const state = createMatch(seed);
if (shot) applyShot(state, shot);
else startMatch(state), (state.phase = 'title');

const ui = {
  selected: new Set(),
  hoverIndex: -1,
  hoverButton: null,
  legal: null,
  muted: false,
  banner: null,
  floaters: [],
  ghosts: [],
  flip: null,
  now: shot ? 1000 : performance.now(),
};

let view = { scale: 1, ox: 0, oy: 0 };
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  view.scale = Math.min(canvas.width / W, canvas.height / H);
  view.ox = (canvas.width - W * view.scale) / 2;
  view.oy = (canvas.height - H * view.scale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - view.ox) / view.scale, y: (py - view.oy) / view.scale };
}

let lastStatus = '';
function refreshLegal() {
  ui.legal = state.phase === 'play' && state.turn === 'player'
    ? new Set(legalFor(state, 'player'))
    : null;
  const status = hintFor(state, ui.selected.size);
  if (status !== lastStatus) {
    lastStatus = status;
    statusEl.textContent = status;
  }
}

function portBanner() {
  const port = PORTS[state.portIndex];
  ui.banner = {
    title: `${port.name} ${port.year}`,
    sub: `Angin musim: ${SUITS[state.trump].name} · Harga pasar: ${SUITS[state.market].name} ×2`,
    until: ui.now + 2600,
  };
}

let rivalTimer = null;
let collectTimer = null;

function afterAction() {
  refreshLegal();
  if (state.phase === 'play' && state.turn === 'rival' && !rivalTimer) {
    rivalTimer = setTimeout(() => {
      rivalTimer = null;
      rivalMove();
    }, RIVAL_DELAY_MS);
  }
  if (state.phase === 'trickEnd' && !collectTimer) {
    const winner = state.trick.winner;
    ui.floaters.push({
      x: 640, y: 230,
      text: `+${state.trick.points} poin`,
      colour: winner === 'player' ? '#7ee89a' : '#ff9a7a',
      t0: ui.now,
    });
    if (winner === 'player') sfx.trickWin();
    else sfx.trickLose();
    collectTimer = setTimeout(() => {
      collectTimer = null;
      const rects = trickRects();
      const to = winner === 'player' ? { x: 560, y: 540 } : { x: 600, y: 60 };
      for (const part of [state.trick.lead, state.trick.follow]) {
        if (part) {
          ui.ghosts.push({
            card: part.card,
            from: part === state.trick.lead ? rects.lead : rects.follow,
            to, t0: performance.now(),
          });
        }
      }
      collectTrick(state);
      if (state.phase === 'portEnd') sfx.bell();
      if (state.phase === 'matchEnd') {
        if (state.matchWinner === 'player') sfx.win();
        else sfx.lose();
      }
      afterAction();
    }, TRICK_PAUSE_MS);
  }
}

function rivalMove() {
  if (state.phase !== 'play' || state.turn !== 'rival') return;
  const led = state.trick.lead ? state.trick.lead.card : null;
  const card = chooseCard(
    state.hands.rival, led, state.trump, state.market,
    7 - state.tricksPlayed, state.rng, rivalOpts(state),
  );
  ui.flip = { side: 'rival', t0: performance.now(), progress: 0 };
  sfx.flip();
  playCard(state, 'rival', card);
  afterAction();
}

function playerPlay(cardId) {
  const result = playCard(state, 'player', cardId);
  if (!result) {
    sfx.denied();
    return;
  }
  sfx.snap();
  afterAction();
}

function doButton(id) {
  if (id === 'start') {
    startMatch(state);
    ui.selected.clear();
    sfx.shuffle();
    setTimeout(() => sfx.deal(), 250);
    portBanner();
  } else if (id === 'restart') {
    state.seed += 1;
    const fresh = createMatch(state.seed);
    Object.assign(state, fresh);
    startMatch(state);
    ui.selected.clear();
    sfx.shuffle();
    portBanner();
  } else if (id === 'nextPort') {
    if (nextPort(state)) {
      ui.selected.clear();
      sfx.shuffle();
      portBanner();
    }
  } else if (id === 'confirmSwap') {
    const picks = [...ui.selected];
    if (confirmSwap(state, picks)) {
      if (picks.length) sfx.coin();
      else sfx.deal();
      ui.selected.clear();
    }
  } else if (id.startsWith('bet')) {
    const amount = Number(id.slice(3));
    if (placeBet(state, amount)) {
      if (amount > 0 || state.bets.rival > 0) sfx.coin();
      else sfx.snap();
    }
  }
  afterAction();
}

function onTap(x, y) {
  const buttons = buttonsFor(state, ui.selected.size);
  for (const btn of buttons) {
    if (!btn.disabled && hit(btn, x, y)) {
      doButton(btn.id);
      return;
    }
  }
  // Player plate toggles sound.
  if (hit({ x: 16, y: 556, w: 218, h: 66 }, x, y)) {
    toggleMute();
    return;
  }
  const rects = playerHandRects(state.hands.player.length)
    .map((rect, i) => ({ ...rect, y: rect.y - (ui.selected.has(state.hands.player[i]) ? 26 : 0) }));
  const index = cardAt(rects, x, y);
  if (index < 0) return;
  const cardId = state.hands.player[index];
  if (state.phase === 'swap') {
    if (ui.selected.has(cardId)) ui.selected.delete(cardId);
    else if (ui.selected.size < 2 && ui.selected.size < state.modal.player) {
      ui.selected.add(cardId);
      sfx.deal();
    } else sfx.denied();
    refreshLegal();
  } else if (state.phase === 'play' && state.turn === 'player') {
    playerPlay(cardId);
  }
}

function toggleMute() {
  ui.muted = !isMuted();
  setMuted(ui.muted);
}

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = toLogical(event);
  onTap(x, y);
});
canvas.addEventListener('pointermove', (event) => {
  const { x, y } = toLogical(event);
  const rects = playerHandRects(state.hands.player.length);
  ui.hoverIndex = cardAt(rects, x, y);
  const btn = buttonsFor(state, ui.selected.size).find((b) => !b.disabled && hit(b, x, y));
  ui.hoverButton = btn ? btn.id : null;
  canvas.style.cursor = btn || ui.hoverIndex >= 0 ? 'pointer' : 'default';
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') {
    toggleMute();
    return;
  }
  if (state.phase === 'bet' && ['0', '1', '2', '3'].includes(key)) {
    doButton(`bet${key}`);
    return;
  }
  if ((key === 'enter' || key === ' ') && state.phase !== 'play') {
    const buttons = buttonsFor(state, ui.selected.size).filter((b) => !b.disabled);
    if (buttons.length && state.phase !== 'bet') {
      event.preventDefault();
      doButton(buttons[0].id);
    }
    return;
  }
  const n = Number.parseInt(key, 10);
  if (n >= 1 && n <= state.hands.player.length) {
    const cardId = state.hands.player[n - 1];
    if (state.phase === 'swap') {
      if (ui.selected.has(cardId)) ui.selected.delete(cardId);
      else if (ui.selected.size < 2) ui.selected.add(cardId);
      else sfx.denied();
      refreshLegal();
    } else if (state.phase === 'play' && state.turn === 'player') {
      playerPlay(cardId);
    }
  }
});

function frame() {
  if (!shot) ui.now = performance.now();
  if (ui.flip) {
    ui.flip.progress = Math.min(1, (performance.now() - ui.flip.t0) / FLIP_MS);
    if (ui.flip.progress >= 1) ui.flip = null;
  }
  ui.floaters = ui.floaters.filter((f) => ui.now - f.t0 < 1400);
  ui.ghosts = ui.ghosts.filter((g) => performance.now() - g.t0 < 560);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#10131f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  render(ctx, state, ui);
  requestAnimationFrame(frame);
}

refreshLegal();
frame();

// Read-only handle for headless playtests: state snapshot + hit geometry.
window.__anginMusim = {
  snapshot() {
    return {
      phase: state.phase,
      turn: state.turn,
      portIndex: state.portIndex,
      trump: state.trump,
      market: state.market,
      modal: { ...state.modal },
      points: { ...state.points },
      pot: state.pot,
      bets: { ...state.bets },
      portsWon: { ...state.portsWon },
      hand: state.hands.player.slice(),
      rivalCount: state.hands.rival.length,
      legal: ui.legal ? [...ui.legal] : null,
      selected: [...ui.selected],
      trick: {
        lead: state.trick.lead ? { ...state.trick.lead } : null,
        follow: state.trick.follow ? { ...state.trick.follow } : null,
        winner: state.trick.winner,
      },
      portWinner: state.portWinner,
      matchWinner: state.matchWinner,
      muted: ui.muted,
    };
  },
  geometry() {
    return {
      handRects: playerHandRects(state.hands.player.length),
      buttons: buttonsFor(state, ui.selected.size),
    };
  },
};
