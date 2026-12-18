// Pure match state machine — no DOM. The browser animates this; the Node
// balance sweep drives the very same functions with bot policies.
import { PORTS, HAND_SIZE, START_MODAL, MAX_SWAP, MAX_BET, HARBOUR_PRIZE, PORTS_TO_WIN } from './config.js';
import { makeRng, shuffle } from './random.js';
import { freshDeck, sortHand, legalCards, followWins, cardPoints } from './cards.js';
import { chooseCard, chooseBet, chooseSwaps } from './ai.js';

export const other = (side) => (side === 'player' ? 'rival' : 'player');

export function createMatch(seed) {
  return {
    seed,
    rng: makeRng(seed),
    phase: 'title',
    portIndex: 0,
    modal: { player: START_MODAL, rival: START_MODAL },
    portsWon: { player: 0, rival: 0 },
    trump: 0,
    market: 1,
    deck: [],
    hands: { player: [], rival: [] },
    points: { player: 0, rival: 0 },
    bets: { player: 0, rival: 0 },
    pot: 0,
    leader: 'player',
    turn: 'player',
    trick: { lead: null, follow: null, winner: null, points: 0 },
    tricksPlayed: 0,
    lastTrickWinner: null,
    portWinner: null,
    matchWinner: null,
    rivalSwapped: 0,
  };
}

export function startMatch(state) {
  state.modal = { player: START_MODAL, rival: START_MODAL };
  state.portsWon = { player: 0, rival: 0 };
  state.portIndex = 0;
  state.matchWinner = null;
  startPort(state);
}

export function startPort(state) {
  const deck = shuffle(freshDeck(), state.rng);
  state.trump = Math.floor(state.rng() * 4);
  do {
    state.market = Math.floor(state.rng() * 4);
  } while (state.market === state.trump);
  state.hands = { player: [], rival: [] };
  for (let i = 0; i < HAND_SIZE; i++) {
    state.hands.player.push(deck.pop());
    state.hands.rival.push(deck.pop());
  }
  state.deck = deck;
  state.hands.player = sortHand(state.hands.player, state.trump);
  state.hands.rival = sortHand(state.hands.rival, state.trump);
  state.points = { player: 0, rival: 0 };
  state.bets = { player: 0, rival: 0 };
  state.pot = 0;
  state.tricksPlayed = 0;
  state.trick = { lead: null, follow: null, winner: null, points: 0 };
  state.lastTrickWinner = null;
  state.portWinner = null;
  state.rivalSwapped = 0;
  state.leader = state.portIndex === 1 ? 'rival' : 'player';
  state.turn = state.leader;
  state.phase = 'swap';
}

function applySwap(state, side, picks) {
  const hand = state.hands[side].filter((id) => !picks.includes(id));
  state.modal[side] -= picks.length;
  for (let i = 0; i < picks.length; i++) hand.push(state.deck.pop());
  state.hands[side] = sortHand(hand, state.trump);
}

// Player confirms 0–2 swaps at 1 modal each; Karta quietly does his own.
export function confirmSwap(state, picks) {
  if (state.phase !== 'swap') return false;
  const clean = [...new Set(picks)].filter((id) => state.hands.player.includes(id));
  if (clean.length > MAX_SWAP || clean.length > state.modal.player) return false;
  applySwap(state, 'player', clean);
  const rivalPicks = chooseSwaps(state.hands.rival, state.trump, state.market, state.modal.rival);
  state.rivalSwapped = rivalPicks.length;
  if (rivalPicks.length) applySwap(state, 'rival', rivalPicks);
  state.phase = 'bet';
  return true;
}

export function placeBet(state, amount) {
  if (state.phase !== 'bet') return false;
  const bet = Math.max(0, Math.min(MAX_BET, amount, state.modal.player));
  const rivalBet = chooseBet(state.hands.rival, state.trump, state.market, state.modal.rival, state.rng);
  state.bets = { player: bet, rival: rivalBet };
  state.modal.player -= bet;
  state.modal.rival -= rivalBet;
  state.pot = bet + rivalBet;
  state.turn = state.leader;
  state.phase = 'play';
  return true;
}

export function legalFor(state, side) {
  const led = state.trick.lead && state.trick.lead.side !== side ? state.trick.lead.card : null;
  return legalCards(state.hands[side], led);
}

// Plays one card. Returns 'lead', 'trick' (resolved, awaiting collect) or null.
export function playCard(state, side, cardId) {
  if (state.phase !== 'play' || state.turn !== side) return null;
  if (!legalFor(state, side).includes(cardId)) return null;
  state.hands[side] = state.hands[side].filter((id) => id !== cardId);
  if (!state.trick.lead) {
    state.trick.lead = { side, card: cardId };
    state.turn = other(side);
    return 'lead';
  }
  state.trick.follow = { side, card: cardId };
  const lead = state.trick.lead;
  const winner = followWins(lead.card, cardId, state.trump) ? side : lead.side;
  const points = cardPoints(lead.card, state.market) + cardPoints(cardId, state.market);
  state.trick.winner = winner;
  state.trick.points = points;
  state.points[winner] += points;
  state.tricksPlayed++;
  state.lastTrickWinner = winner;
  state.phase = 'trickEnd';
  return 'trick';
}

export function collectTrick(state) {
  if (state.phase !== 'trickEnd') return;
  const winner = state.trick.winner;
  state.trick = { lead: null, follow: null, winner: null, points: 0 };
  if (state.tricksPlayed >= HAND_SIZE) {
    endPort(state);
    return;
  }
  state.leader = winner;
  state.turn = winner;
  state.phase = 'play';
}

function endPort(state) {
  let winner;
  if (state.points.player === state.points.rival) winner = state.lastTrickWinner;
  else winner = state.points.player > state.points.rival ? 'player' : 'rival';
  state.portWinner = winner;
  state.modal[winner] += state.pot + HARBOUR_PRIZE;
  state.pot = 0;
  state.portsWon[winner]++;
  if (state.portsWon[winner] >= PORTS_TO_WIN) {
    state.matchWinner = winner;
    state.phase = 'matchEnd';
  } else {
    state.phase = 'portEnd';
  }
}

export function nextPort(state) {
  if (state.phase !== 'portEnd') return false;
  state.portIndex = Math.min(state.portIndex + 1, PORTS.length - 1);
  startPort(state);
  return true;
}

export function rivalOpts(state) {
  const port = PORTS[state.portIndex];
  return { mistake: port.mistake, sharpness: port.sharpness };
}

// One full bot-vs-bot match for the balance sweep. The player bot swaps and
// bets with the same judgement Karta uses; only its card play differs by level.
export function simulateMatch(seed, playerOpts) {
  const state = createMatch(seed);
  startMatch(state);
  let guard = 0;
  while (state.phase !== 'matchEnd' && guard++ < 500) {
    if (state.phase === 'swap') {
      confirmSwap(state, chooseSwaps(state.hands.player, state.trump, state.market, state.modal.player));
    } else if (state.phase === 'bet') {
      placeBet(state, chooseBet(state.hands.player, state.trump, state.market, state.modal.player, state.rng));
    } else if (state.phase === 'play') {
      const side = state.turn;
      const led = state.trick.lead ? state.trick.lead.card : null;
      const opts = side === 'player' ? playerOpts : rivalOpts(state);
      const card = chooseCard(
        state.hands[side], led, state.trump, state.market,
        HAND_SIZE - state.tricksPlayed, state.rng, opts,
      );
      playCard(state, side, card);
    } else if (state.phase === 'trickEnd') {
      collectTrick(state);
    } else if (state.phase === 'portEnd') {
      nextPort(state);
    }
  }
  return state;
}
