// One card-playing policy with a sharpness dial, shared by Juragan Karta
// and by the balance-sweep bots so the sweep plays the identical rules.
import { suitOf, rankOf, cardPoints, legalCards, followWins } from './cards.js';

const byRank = (a, b) => rankOf(a) - rankOf(b);

// How strong a hand looks before the taruhan: high cards, trump weight,
// market cargo, aces and a short suit to trump in from.
export function handStrength(hand, trumpSuit, marketSuit) {
  let score = 0;
  const counts = [0, 0, 0, 0];
  for (const id of hand) {
    const suit = suitOf(id);
    const rank = rankOf(id);
    counts[suit]++;
    if (rank >= 11) score += rank - 8;
    if (rank === 14) score += 3;
    if (suit === trumpSuit) score += 2 + Math.max(0, rank - 9) * 0.7;
    if (suit === marketSuit) score += 1.5 + Math.max(0, rank - 10) * 0.5;
  }
  for (let s = 0; s < 4; s++) {
    if (s !== trumpSuit && counts[s] === 0) score += 3;
    if (s !== trumpSuit && counts[s] === 1) score += 1.2;
  }
  return score;
}

export function chooseBet(hand, trumpSuit, marketSuit, modal, rng) {
  const strength = handStrength(hand, trumpSuit, marketSuit);
  let bet = strength >= 34 ? 3 : strength >= 27 ? 2 : strength >= 21 ? 1 : 0;
  if (bet > 0 && rng() < 0.18) bet -= 1; // sometimes shade down, keep them guessing
  return Math.max(0, Math.min(bet, modal, 3));
}

// Weak plain cards worth paying 1 modal to replace.
export function chooseSwaps(hand, trumpSuit, marketSuit, modal) {
  if (modal <= 3) return [];
  return hand
    .filter((id) => suitOf(id) !== trumpSuit && suitOf(id) !== marketSuit && rankOf(id) <= 6)
    .sort(byRank)
    .slice(0, 2);
}

function leadCard(hand, trumpSuit, marketSuit, tricksLeft) {
  const marketAce = hand.find((id) => suitOf(id) === marketSuit && rankOf(id) === 14);
  if (marketAce != null) return marketAce;
  if (tricksLeft <= 2) {
    const ace = hand.filter((id) => rankOf(id) === 14 && suitOf(id) !== trumpSuit).sort(byRank)[0];
    if (ace != null) return ace;
    const trumpAce = hand.find((id) => suitOf(id) === trumpSuit && rankOf(id) === 14);
    if (trumpAce != null) return trumpAce;
  }
  // Probe low from the longest plain suit; hoard the wind (trump) for later.
  const plain = hand.filter((id) => suitOf(id) !== trumpSuit);
  if (!plain.length) return hand.slice().sort(byRank)[0];
  const counts = [0, 0, 0, 0];
  for (const id of plain) counts[suitOf(id)]++;
  let bestSuit = -1;
  for (let s = 0; s < 4; s++) if (s !== trumpSuit && (bestSuit < 0 || counts[s] > counts[bestSuit])) bestSuit = s;
  const inSuit = plain.filter((id) => suitOf(id) === bestSuit).sort(byRank);
  const cheap = inSuit.find((id) => suitOf(id) !== marketSuit || rankOf(id) <= 8);
  return cheap ?? inSuit[0];
}

function followCard(hand, ledCard, trumpSuit, marketSuit, tricksLeft) {
  const legal = legalCards(hand, ledCard);
  const ledSuit = suitOf(ledCard);
  const inSuit = legal.filter((id) => suitOf(id) === ledSuit).sort(byRank);
  const winners = inSuit.filter((id) => followWins(ledCard, id, trumpSuit));
  if (winners.length) {
    const cheapest = winners[0];
    const worth = cardPoints(ledCard, marketSuit) + cardPoints(cheapest, marketSuit);
    if (worth >= 14 || tricksLeft <= 2 || rankOf(cheapest) <= 10) return cheapest;
  } else if (!inSuit.length) {
    const trumps = legal.filter((id) => suitOf(id) === trumpSuit).sort(byRank);
    const ledWorth = cardPoints(ledCard, marketSuit);
    if (trumps.length && (ledWorth >= 16 || (tricksLeft <= 2 && ledWorth >= 10))) return trumps[0];
  }
  // Duck: shed the lowest card that is neither trump nor market cargo.
  const shed = legal
    .filter((id) => suitOf(id) !== trumpSuit && suitOf(id) !== marketSuit)
    .sort(byRank)[0];
  if (shed != null) return shed;
  const plain = legal.filter((id) => suitOf(id) !== trumpSuit).sort(byRank)[0];
  return plain ?? legal.slice().sort(byRank)[0];
}

// opts: { mistake, sharpness } — mistake plays a random legal card,
// low sharpness sometimes falls back to naive lowest-card play.
export function chooseCard(hand, ledCard, trumpSuit, marketSuit, tricksLeft, rng, opts) {
  const legal = legalCards(hand, ledCard);
  if (legal.length === 1) return legal[0];
  if (rng() < (opts.mistake ?? 0)) return legal[Math.floor(rng() * legal.length)];
  if (rng() > (opts.sharpness ?? 1)) {
    const plain = legal.filter((id) => suitOf(id) !== trumpSuit).sort(byRank);
    return plain[0] ?? legal.slice().sort(byRank)[0];
  }
  return ledCard == null
    ? leadCard(hand, trumpSuit, marketSuit, tricksLeft)
    : followCard(hand, ledCard, trumpSuit, marketSuit, tricksLeft);
}
