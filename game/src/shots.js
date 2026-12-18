// Screenshot staging (?shot=…&seed=…): real rules played forward to a
// settled scene, animations frozen by the caller.
import {
  startMatch, confirmSwap, placeBet, playCard, collectTrick,
  simulateMatch, rivalOpts, legalFor,
} from './world.js';
import { chooseCard, chooseBet, chooseSwaps } from './ai.js';

const COMPETENT = { mistake: 0.08, sharpness: 0.75 };

function botMove(state, playerOpts = COMPETENT) {
  const side = state.turn;
  const led = state.trick.lead ? state.trick.lead.card : null;
  const card = chooseCard(
    state.hands[side], led, state.trump, state.market,
    7 - state.tricksPlayed, state.rng,
    side === 'player' ? playerOpts : rivalOpts(state),
  );
  playCard(state, side, card);
}

// Bot opening (swap + bet), two full tricks, then Karta leads a card that
// awaits Sari's answer — the live table, mid-duel.
function stagePlay(state) {
  startMatch(state);
  confirmSwap(state, chooseSwaps(state.hands.player, state.trump, state.market, state.modal.player));
  placeBet(state, chooseBet(state.hands.player, state.trump, state.market, state.modal.player, state.rng));
  // Showcase line: Sari opens with market cargo, then answers in kind, so
  // the second trick goes to Karta and he must lead the third.
  const showcase = [2, 1];
  for (let trick = 0; trick < 2; trick++) {
    let guard = 0;
    while (state.phase === 'play' && guard++ < 4) {
      if (state.turn === 'player' && showcase.length) {
        const legal = legalFor(state, 'player');
        playCard(state, 'player', legal[showcase.shift() % legal.length]);
      } else {
        botMove(state);
      }
    }
    if (state.phase === 'trickEnd') collectTrick(state);
  }
  if (state.phase === 'play' && state.turn === 'rival') botMove(state);
}

// Whole matches with a thumb on the scale until the wanted ending lands.
function stageEnding(state, wantWin) {
  const opts = wantWin ? { mistake: 0, sharpness: 1 } : { mistake: 0.45, sharpness: 0.25 };
  for (let offset = 0; offset < 400; offset++) {
    const sim = simulateMatch(state.seed + offset * 131, opts);
    if ((sim.matchWinner === 'player') === wantWin) {
      Object.assign(state, sim);
      return;
    }
  }
}

export function applyShot(state, shot) {
  if (shot === 'title') {
    startMatch(state);
    state.phase = 'title';
  } else if (shot === 'play') {
    stagePlay(state);
  } else if (shot === 'win') {
    stageEnding(state, true);
  } else if (shot === 'loss') {
    stageEnding(state, false);
  }
  return state;
}
