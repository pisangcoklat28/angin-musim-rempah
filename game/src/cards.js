// Pure card rules: deck, points, sorting, legality and trick resolution.
import { SUITS, RANK_LABEL, COURT } from './config.js';

export const suitOf = (id) => Math.floor(id / 100);
export const rankOf = (id) => id % 100;
export const rankLabel = (id) => RANK_LABEL[rankOf(id)] || String(rankOf(id));
export const cardName = (id) => {
  const court = COURT[rankOf(id)];
  return court ? `${court} ${SUITS[suitOf(id)].name}` : `${rankOf(id)} ${SUITS[suitOf(id)].name}`;
};

export function freshDeck() {
  const deck = [];
  for (let suit = 0; suit < 4; suit++) {
    for (let rank = 2; rank <= 14; rank++) deck.push(suit * 100 + rank);
  }
  return deck;
}

// Face value of a card; the market suit is worth double at the harbour stall.
export function cardPoints(id, marketSuit) {
  const rank = rankOf(id);
  const base = rank === 14 ? 11 : Math.min(rank, 10);
  return suitOf(id) === marketSuit ? base * 2 : base;
}

// Plain suits first (suit, then rank), trump held apart at the right end.
export function sortHand(hand, trumpSuit) {
  return hand.slice().sort((a, b) => {
    const ta = suitOf(a) === trumpSuit ? 1 : 0;
    const tb = suitOf(b) === trumpSuit ? 1 : 0;
    if (ta !== tb) return ta - tb;
    if (suitOf(a) !== suitOf(b)) return suitOf(a) - suitOf(b);
    return rankOf(a) - rankOf(b);
  });
}

// The follower must answer in the led suit when holding any of it.
export function legalCards(hand, ledCard) {
  if (ledCard == null) return hand.slice();
  const led = suitOf(ledCard);
  const follow = hand.filter((id) => suitOf(id) === led);
  return follow.length ? follow : hand.slice();
}

// True when the follow card beats the led card under the seasonal wind.
export function followWins(ledCard, followCard, trumpSuit) {
  const led = suitOf(ledCard);
  const fol = suitOf(followCard);
  if (fol === led) return rankOf(followCard) > rankOf(ledCard);
  return fol === trumpSuit;
}
