// ANGIN MUSIM — shared constants for the spice-port card duel.
export const W = 1280;
export const H = 720;
export const HAND_SIZE = 7;
export const START_MODAL = 12;
export const MAX_SWAP = 2;
export const MAX_BET = 3;
export const HARBOUR_PRIZE = 3;
export const PORTS_TO_WIN = 2;

export const SUITS = [
  { name: 'Cengkeh', gloss: 'clove', colour: '#b3392e', dark: '#7c231b', tint: '#f7e3df' },
  { name: 'Pala', gloss: 'nutmeg', colour: '#c98a1b', dark: '#8a5c0e', tint: '#f8ecd4' },
  { name: 'Lada', gloss: 'pepper', colour: '#2e7d4f', dark: '#1c5233', tint: '#e0f0e6' },
  { name: 'Kopi', gloss: 'coffee', colour: '#6b4226', dark: '#472a15', tint: '#efe4da' },
];

export const COURT = { 11: 'Juragan', 12: 'Nakhoda', 13: 'Sultan', 14: 'As' };
export const RANK_LABEL = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };

export const PORTS = [
  {
    name: 'Sunda Kelapa', year: 1527, mistake: 0.26, sharpness: 0.55,
    sky: ['#2c4a73', '#7fa6c9', '#f2c48d'], sea: '#1d4e5e', sun: '#ffd9a0',
  },
  {
    name: 'Banten', year: 1596, mistake: 0.17, sharpness: 0.72,
    sky: ['#3a2d5e', '#8a5a8e', '#f0a56b'], sea: '#274b63', sun: '#ffc98a',
  },
  {
    name: 'Makassar', year: 1660, mistake: 0.10, sharpness: 0.88,
    sky: ['#123c46', '#2e7d74', '#cfe8b8'], sea: '#155263', sun: '#fff0b8',
  },
];

export const RIVAL_DELAY_MS = 780;
export const TRICK_PAUSE_MS = 1250;
export const FLIP_MS = 340;
