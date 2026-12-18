// Procedural canvas renderer: spice-port scene, felt table, hand-drawn cards.
import { W, H, SUITS, PORTS, COURT } from './config.js';
import { suitOf, rankOf, rankLabel, cardPoints, cardName } from './cards.js';
import { playerHandRects, rivalHandRects, trickRects, buttonsFor } from './input.js';

const GOLD = '#e8b64c';
const CREAM = '#fdf6e3';
const INK = '#2b2118';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, font, colour, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  ctx.textAlign = 'left';
}

// ---- suit emblems -------------------------------------------------------
export function drawEmblem(ctx, suit, x, y, r, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  if (suit === 0) {
    // Cengkeh: clove bud on a stem.
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.35, r * 0.42, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.2);
    ctx.quadraticCurveTo(r * 0.1, r * 0.7, -r * 0.15, r);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, -r * 0.75);
    ctx.lineTo(0, -r * 1.05);
    ctx.lineTo(r * 0.4, -r * 0.75);
    ctx.stroke();
  } else if (suit === 1) {
    // Pala: nutmeg oval wrapped in mace arcs.
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.58, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    for (const off of [-0.32, 0, 0.32]) {
      ctx.beginPath();
      ctx.ellipse(off * r, 0, r * 0.2, r * 0.78, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (suit === 2) {
    // Lada: a cluster of pepper berries.
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.2, -r * 0.4, 0, r * 0.7);
    ctx.stroke();
    const berries = [[-0.45, -0.45], [0.4, -0.3], [-0.5, 0.15], [0.45, 0.3], [0, 0.75], [-0.15, -0.05]];
    for (const [bx, by] of berries) {
      ctx.beginPath();
      ctx.arc(bx * r, by * r, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Kopi: coffee bean with its crease.
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.62, r * 0.88, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f3e2cf';
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 0.72);
    ctx.quadraticCurveTo(r * 0.45, 0, -r * 0.05, r * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCourt(ctx, id, x, y, r) {
  const suit = SUITS[suitOf(id)];
  const rank = rankOf(id);
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = suit.tint;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = suit.colour;
  ctx.stroke();
  ctx.clip();
  if (rank === 14) {
    drawEmblem(ctx, suitOf(id), 0, 0, r * 0.72, suit.colour);
    ctx.restore();
    return;
  }
  // Shoulders and face.
  ctx.fillStyle = suit.dark;
  ctx.beginPath();
  ctx.ellipse(0, r * 1.05, r * 0.72, r * 0.62, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -r * 0.08, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-r * 0.15, -r * 0.12, r * 0.045, 0, Math.PI * 2);
  ctx.arc(r * 0.15, -r * 0.12, r * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, r * 0.08, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  if (rank === 11) {
    // Juragan: broad trader hat.
    ctx.fillStyle = suit.colour;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.42, r * 0.78, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-r * 0.4, -r * 0.85, r * 0.8, r * 0.45);
  } else if (rank === 12) {
    // Nakhoda: wrapped headcloth with a knot.
    ctx.fillStyle = suit.colour;
    ctx.beginPath();
    ctx.arc(0, -r * 0.34, r * 0.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.48, -r * 0.55, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = suit.dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.34);
    ctx.lineTo(r * 0.5, -r * 0.34);
    ctx.stroke();
  } else {
    // Sultan: gold crown.
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, -r * 0.3);
    ctx.lineTo(-r * 0.48, -r * 0.78);
    ctx.lineTo(-r * 0.22, -r * 0.48);
    ctx.lineTo(0, -r * 0.92);
    ctx.lineTo(r * 0.22, -r * 0.48);
    ctx.lineTo(r * 0.48, -r * 0.78);
    ctx.lineTo(r * 0.48, -r * 0.3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---- cards --------------------------------------------------------------
export function drawCardFace(ctx, id, rect, opts = {}) {
  const suit = SUITS[suitOf(id)];
  const { x, y, w, h } = rect;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rect.rot || 0);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  rr(ctx, 0, 0, w, h, 9);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = opts.selected ? 4 : 2.5;
  ctx.strokeStyle = opts.selected ? GOLD : suit.colour;
  ctx.stroke();
  rr(ctx, 5, 5, w - 10, h - 10, 6);
  ctx.lineWidth = 1;
  ctx.strokeStyle = suit.colour;
  ctx.globalAlpha = 0.55;
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Corner rank + mini emblem, top-left.
  text(ctx, rankLabel(id), 10, 24, `bold ${Math.round(w * 0.2)}px Georgia, serif`, suit.dark);
  drawEmblem(ctx, suitOf(id), 17, 40, 8, suit.colour);
  // Rotated corner, bottom-right, hugging the edge.
  ctx.save();
  ctx.translate(w - 9, h - 8);
  ctx.rotate(Math.PI);
  text(ctx, rankLabel(id), 0, 14, `bold ${Math.round(w * 0.15)}px Georgia, serif`, suit.dark);
  drawEmblem(ctx, suitOf(id), 7, 26, 6, suit.colour);
  ctx.restore();
  // Centre art.
  if (rankOf(id) >= 11) drawCourt(ctx, id, w / 2, h * 0.37, w * 0.29);
  else drawEmblem(ctx, suitOf(id), w / 2, h * 0.4, w * 0.3, suit.colour);
  if (COURT[rankOf(id)]) {
    text(ctx, COURT[rankOf(id)], w / 2, h * 0.37 + w * 0.29 + 17, `italic bold 13px Georgia, serif`, suit.dark, 'center');
  }
  // Foot: suit name and points, kept clear of the rotated corner.
  const pts = cardPoints(id, opts.marketSuit);
  const isMarket = suitOf(id) === opts.marketSuit;
  text(ctx, suit.name, 12, h - 26, 'bold 13px Georgia, serif', suit.dark);
  text(ctx, `${pts} poin`, 12, h - 10, '12px Georgia, serif', INK);
  if (isMarket) text(ctx, '×2', 52, h - 10, 'bold 13px Georgia, serif', '#b3392e');
  if (opts.dim) {
    rr(ctx, 0, 0, w, h, 9);
    ctx.fillStyle = 'rgba(22,22,34,0.58)';
    ctx.fill();
  }
  if (opts.glow) {
    rr(ctx, -3, -3, w + 6, h + 6, 11);
    ctx.lineWidth = 4;
    ctx.strokeStyle = GOLD;
    ctx.stroke();
  }
  if (opts.selected) {
    rr(ctx, w / 2 - 30, -12, 60, 20, 6);
    ctx.fillStyle = GOLD;
    ctx.fill();
    text(ctx, 'TUKAR', w / 2, 2, 'bold 12px Georgia, serif', INK, 'center');
  }
  ctx.restore();
}

export function drawCardBack(ctx, rect) {
  const { x, y, w, h } = rect;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rect.rot || 0);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  rr(ctx, 0, 0, w, h, 8);
  ctx.fillStyle = '#26355e';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.clip();
  // Batik diamond lattice.
  ctx.strokeStyle = 'rgba(232,182,76,0.5)';
  ctx.lineWidth = 1.2;
  const step = 18;
  for (let d = -h; d < w + h; d += step) {
    ctx.beginPath();
    ctx.moveTo(d, 0);
    ctx.lineTo(d + h, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(d + h, 0);
    ctx.lineTo(d, h);
    ctx.stroke();
  }
  // Spice-star medallion.
  ctx.translate(w / 2, h / 2);
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const rad = i % 2 ? w * 0.14 : w * 0.3;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#26355e';
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rect.rot || 0);
  rr(ctx, -w / 2, -h / 2, w, h, 8);
  ctx.lineWidth = 2;
  ctx.strokeStyle = GOLD;
  ctx.stroke();
  ctx.restore();
}

// ---- scene --------------------------------------------------------------
function drawScene(ctx, state, now) {
  const port = PORTS[state.portIndex];
  const sky = ctx.createLinearGradient(0, 0, 0, 430);
  sky.addColorStop(0, port.sky[0]);
  sky.addColorStop(0.6, port.sky[1]);
  sky.addColorStop(1, port.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 430);
  // Low sun, right.
  const sun = ctx.createRadialGradient(1080, 330, 10, 1080, 330, 170);
  sun.addColorStop(0, port.sun);
  sun.addColorStop(0.25, port.sun + 'cc');
  sun.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(880, 130, 400, 320);
  ctx.fillStyle = port.sun;
  ctx.beginPath();
  ctx.arc(1080, 330, 42, 0, Math.PI * 2);
  ctx.fill();
  // Sea with moving light streaks.
  ctx.fillStyle = port.sea;
  ctx.fillRect(0, 400, W, H - 400);
  ctx.strokeStyle = 'rgba(255,235,190,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = 415 + i * 12;
    const off = ((now / 40 + i * 137) % 240) - 120;
    const x = 900 + ((i * 89) % 300) + off * 0.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 46 + (i % 4) * 14, y);
    ctx.stroke();
  }
  // Silhouettes: junks, warehouse roofs, palms.
  ctx.fillStyle = 'rgba(18,24,38,0.85)';
  for (const [jx, jy, s] of [[300, 392, 1], [880, 398, 0.7]]) {
    ctx.beginPath();
    ctx.moveTo(jx - 55 * s, jy);
    ctx.lineTo(jx + 55 * s, jy);
    ctx.lineTo(jx + 38 * s, jy + 14 * s);
    ctx.lineTo(jx - 38 * s, jy + 14 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(jx - 2 * s, jy - 62 * s, 4 * s, 62 * s);
    ctx.beginPath();
    ctx.moveTo(jx, jy - 62 * s);
    ctx.lineTo(jx + 44 * s, jy - 8 * s);
    ctx.lineTo(jx, jy - 8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(jx, jy - 54 * s);
    ctx.lineTo(jx - 36 * s, jy - 8 * s);
    ctx.lineTo(jx, jy - 8 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(0, 426, 240, 14);
  ctx.beginPath();
  ctx.moveTo(-10, 428);
  ctx.lineTo(70, 398);
  ctx.lineTo(150, 428);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(120, 428);
  ctx.lineTo(190, 404);
  ctx.lineTo(255, 428);
  ctx.closePath();
  ctx.fill();
  for (const px of [1210, 1150]) {
    ctx.strokeStyle = 'rgba(18,24,38,0.9)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(px, 500);
    ctx.quadraticCurveTo(px - 14, 430, px - 30, 385);
    ctx.stroke();
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const ang = Math.PI * (0.05 + i * 0.17);
      ctx.beginPath();
      ctx.moveTo(px - 30, 385);
      ctx.quadraticCurveTo(
        px - 30 + Math.cos(ang) * 55, 385 - Math.sin(ang) * 42,
        px - 30 + Math.cos(ang) * 76, 385 - Math.sin(ang) * 26 + 10,
      );
      ctx.stroke();
    }
  }
  // Felt table.
  ctx.save();
  ctx.translate(640, 368);
  ctx.beginPath();
  ctx.ellipse(0, 8, 372, 216, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#5a3a20';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, 372, 216, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#6f4826';
  ctx.fill();
  const felt = ctx.createRadialGradient(0, -30, 60, 0, 0, 360);
  felt.addColorStop(0, '#2f7d52');
  felt.addColorStop(1, '#1c5236');
  ctx.beginPath();
  ctx.ellipse(0, 0, 348, 196, 0, 0, Math.PI * 2);
  ctx.fillStyle = felt;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, 330, 182, 0, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(232,182,76,0.7)';
  ctx.stroke();
  ctx.restore();
}

function panel(ctx, x, y, w, h, alpha = 0.88) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = `rgba(24,20,28,${alpha})`;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(232,182,76,0.65)';
  ctx.stroke();
}

function coin(ctx, x, y, r = 9) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#a87c22';
  ctx.stroke();
  text(ctx, 'M', x, y + r * 0.42, `bold ${Math.round(r * 1.1)}px Georgia, serif`, '#7a5a10', 'center');
}

function drawLeftPanel(ctx, state) {
  panel(ctx, 16, 16, 218, 452);
  text(ctx, 'ANGIN MUSIM', 125, 48, 'bold 21px Georgia, serif', GOLD, 'center');
  text(ctx, 'Duel Kartu Bandar Rempah', 125, 68, 'italic 11.5px Georgia, serif', '#e8dcc0', 'center');
  let y = 100;
  PORTS.forEach((port, i) => {
    const current = i === state.portIndex && state.phase !== 'title';
    if (current) {
      rr(ctx, 28, y - 18, 194, 27, 7);
      ctx.fillStyle = 'rgba(232,182,76,0.22)';
      ctx.fill();
    }
    const won = state.portsWon.player > i && i < state.portIndex;
    text(ctx, `${i + 1}. ${port.name}`, 38, y, `${current ? 'bold ' : ''}15px Georgia, serif`, current ? GOLD : '#e8dcc0');
    text(ctx, String(port.year), 212, y, '13px Georgia, serif', '#b9a888', 'right');
    y += 32;
    void won;
  });
  y += 2;
  text(ctx, `Menang Sari ${state.portsWon.player} — ${state.portsWon.rival} Karta`, 125, y, 'bold 14.5px Georgia, serif', '#fff', 'center');
  y += 34;
  coin(ctx, 44, y - 5);
  text(ctx, `Modal Sari`, 62, y, '14px Georgia, serif', '#cfe8d4');
  text(ctx, String(state.modal.player), 212, y, 'bold 16px Georgia, serif', '#9fe8b0', 'right');
  y += 28;
  coin(ctx, 44, y - 5);
  text(ctx, `Modal Karta`, 62, y, '14px Georgia, serif', '#f0d4cc');
  text(ctx, String(state.modal.rival), 212, y, 'bold 16px Georgia, serif', '#ffb09a', 'right');
  y += 32;
  text(ctx, 'Taruhan di meja (pot)', 38, y, '13px Georgia, serif', '#e8dcc0');
  coin(ctx, 178, y - 5, 8);
  text(ctx, String(state.pot), 212, y, 'bold 16px Georgia, serif', GOLD, 'right');
  y += 40;
  text(ctx, 'POIN PELABUHAN', 125, y, 'bold 12px Georgia, serif', '#b9a888', 'center');
  y += 46;
  text(ctx, String(state.points.player), 78, y, 'bold 42px Georgia, serif', '#7ee89a', 'center');
  text(ctx, '—', 125, y, 'bold 30px Georgia, serif', '#e8dcc0', 'center');
  text(ctx, String(state.points.rival), 172, y, 'bold 42px Georgia, serif', '#ff9a7a', 'center');
  y += 24;
  text(ctx, 'Sari', 78, y, '12px Georgia, serif', '#cfe8d4', 'center');
  text(ctx, 'Karta', 172, y, '12px Georgia, serif', '#f0d4cc', 'center');
}

function drawPlaques(ctx, state) {
  const trump = SUITS[state.trump];
  const market = SUITS[state.market];
  panel(ctx, 1062, 16, 202, 96);
  text(ctx, 'ANGIN MUSIM · TRUMP', 1163, 40, 'bold 12.5px Georgia, serif', GOLD, 'center');
  drawEmblem(ctx, state.trump, 1104, 76, 20, trump.colour === '#6b4226' ? '#c98a5a' : trump.colour);
  text(ctx, trump.name, 1136, 74, 'bold 20px Georgia, serif', '#fff');
  text(ctx, 'mengalahkan semua', 1136, 94, 'italic 11.5px Georgia, serif', '#e8dcc0');
  panel(ctx, 1062, 124, 202, 96);
  text(ctx, 'HARGA PASAR · MARKET', 1163, 148, 'bold 12.5px Georgia, serif', GOLD, 'center');
  drawEmblem(ctx, state.market, 1104, 184, 20, market.colour);
  text(ctx, market.name, 1136, 182, 'bold 20px Georgia, serif', '#fff');
  text(ctx, 'poinnya dobel ×2', 1136, 202, 'italic 11.5px Georgia, serif', '#e8dcc0');
}

function drawPlates(ctx, state, ui) {
  panel(ctx, 496, 12, 288, 38);
  text(ctx, 'Juragan Karta', 640, 37, 'bold 17px Georgia, serif', '#fff', 'center');
  coin(ctx, 756, 31, 8);
  text(ctx, String(state.modal.rival), 740, 37, 'bold 14px Georgia, serif', GOLD, 'right');
  text(ctx, `${state.hands.rival.length} kartu`, 512, 37, '12.5px Georgia, serif', '#e8dcc0');
  panel(ctx, 16, 556, 218, 66);
  text(ctx, 'Sari, Bandar Muda', 34, 584, 'bold 16px Georgia, serif', '#fff');
  coin(ctx, 44, 604, 8);
  text(ctx, `modal ${state.modal.player}`, 60, 609, '13.5px Georgia, serif', '#cfe8d4');
  text(ctx, ui.muted ? 'suara: mati (M)' : 'suara: hidup (M)', 216, 609, '12px Georgia, serif', '#b9a888', 'right');
}

export function hintFor(state, selectedCount) {
  switch (state.phase) {
    case 'title': return 'Selamat datang di bandar rempah · welcome, spice trader';
    case 'swap': return selectedCount
      ? `${selectedCount} kartu ditandai — tekan tombol tukar, atau pilih lagi (maks 2)`
      : 'Pilih 0–2 kartu untuk ditukar (1 modal/kartu), lalu lanjut · swap up to 2';
    case 'bet': return 'Pasang taruhan 0–3 modal · place your bet (keys 0–3)';
    case 'play':
      if (state.turn === 'rival') return 'Juragan Karta berpikir…';
      return state.trick.lead
        ? 'Giliranmu menjawab — ikuti jenis kartu pemimpin bila bisa'
        : 'Giliranmu memimpin trik ini · lead any card (keys 1–7)';
    case 'trickEnd': return state.trick.winner === 'player' ? 'Trik untuk Sari!' : 'Trik untuk Karta.';
    case 'portEnd': return state.portWinner === 'player' ? 'Pelabuhan ini milik Sari!' : 'Karta mengambil pelabuhan ini.';
    case 'matchEnd': return state.matchWinner === 'player' ? 'Sari jadi Bandar Besar!' : 'Kapalmu karam kali ini.';
    default: return '';
  }
}

function drawButtons(ctx, state, ui) {
  for (const btn of buttonsFor(state, ui.selected.size)) {
    const hover = ui.hoverButton === btn.id && !btn.disabled;
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 12);
    ctx.fillStyle = btn.disabled ? 'rgba(90,84,80,0.85)' : hover ? '#f2c96b' : GOLD;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#8a6420';
    ctx.stroke();
    text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 2, 'bold 15.5px Georgia, serif', INK, 'center');
    text(ctx, btn.sub, btn.x + btn.w / 2, btn.y + btn.h / 2 + 19, 'italic 11px Georgia, serif', '#5a4510', 'center');
  }
}

function drawTableCards(ctx, state, ui) {
  // Deck stack.
  if (state.deck.length) {
    for (let i = 2; i >= 0; i--) {
      drawCardBack(ctx, { x: 312 + i * 3, y: 292 - i * 3, w: 72, h: 101, rot: -0.06 });
    }
    text(ctx, 'tumpukan', 352, 416, 'italic 12.5px Georgia, serif', '#e8dcc0', 'center');
    text(ctx, `${state.deck.length} kartu`, 352, 433, '11.5px Georgia, serif', '#b9a888', 'center');
  }
  // Trick cards.
  const rects = trickRects();
  const { lead, follow, winner } = state.trick;
  if (lead) {
    const flip = ui.flip && ui.flip.side === lead.side ? ui.flip.progress : 1;
    if (flip < 0.5) drawCardBack(ctx, { ...rects.lead, w: rects.lead.w * (1 - flip) + 8 });
    else drawCardFace(ctx, lead.card, rects.lead, { marketSuit: state.market, glow: winner === lead.side });
    text(ctx, lead.side === 'player' ? 'Sari memimpin' : 'Karta memimpin', rects.lead.x + 56, rects.lead.y + 178, 'italic 13px Georgia, serif', '#fff', 'center');
  }
  if (follow) {
    const flip = ui.flip && ui.flip.side === follow.side ? ui.flip.progress : 1;
    if (flip < 0.5) drawCardBack(ctx, { ...rects.follow, w: rects.follow.w * (1 - flip) + 8 });
    else drawCardFace(ctx, follow.card, rects.follow, { marketSuit: state.market, glow: winner === follow.side });
    text(ctx, follow.side === 'player' ? 'jawaban Sari' : 'jawaban Karta', rects.follow.x + 56, rects.follow.y + 178, 'italic 13px Georgia, serif', '#fff', 'center');
  }
  // Collect ghosts flying to the winner.
  for (const ghost of ui.ghosts) {
    const t = Math.min(1, (ui.now - ghost.t0) / 520);
    const x = ghost.from.x + (ghost.to.x - ghost.from.x) * t;
    const y = ghost.from.y + (ghost.to.y - ghost.from.y) * t - Math.sin(t * Math.PI) * 40;
    ctx.save();
    ctx.globalAlpha = 1 - t * 0.35;
    drawCardFace(ctx, ghost.card, { x, y, w: 84, h: 118, rot: (t - 0.5) * 0.5 }, { marketSuit: state.market });
    ctx.restore();
  }
}

function drawHands(ctx, state, ui) {
  const rivalRects = rivalHandRects(state.hands.rival.length);
  rivalRects.forEach((rect) => drawCardBack(ctx, rect));
  const rects = playerHandRects(state.hands.player.length);
  state.hands.player.forEach((id, i) => {
    const selected = ui.selected.has(id);
    const raised = selected || ui.hoverIndex === i;
    const rect = { ...rects[i], y: rects[i].y - (raised ? 26 : 0) };
    const dim = state.phase === 'play' && state.turn === 'player' && ui.legal && !ui.legal.has(id);
    drawCardFace(ctx, id, rect, { marketSuit: state.market, selected, dim });
    if (state.phase === 'play' || state.phase === 'swap') {
      text(ctx, String(i + 1), rect.x + rect.w / 2, rect.y + rect.h + 16, 'bold 12px Georgia, serif', 'rgba(255,255,255,0.75)', 'center');
    }
  });
}

function aceFan(ctx, state, cx, cy, now) {
  const ids = [14, 113, 212, 311];
  ids.forEach((id, i) => {
    const bob = Math.sin(now / 700 + i * 1.3) * 5;
    drawCardFace(ctx, id, {
      x: cx + (i - 1.5) * 118 - 52, y: cy + bob, w: 104, h: 146, rot: (i - 1.5) * 0.09,
    }, { marketSuit: state.market });
  });
}

function drawOverlays(ctx, state, ui) {
  if (state.phase === 'title') {
    ctx.fillStyle = 'rgba(12,14,26,0.62)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'ANGIN MUSIM', 640, 128, 'bold 84px Georgia, serif', GOLD, 'center');
    text(ctx, 'Duel Kartu Bandar Rempah · a spice-port trick-taking duel', 640, 164, 'italic 19px Georgia, serif', '#f4e8cc', 'center');
    aceFan(ctx, state, 640, 196, ui.now);
    panel(ctx, 330, 392, 620, 132, 0.92);
    text(ctx, 'Sari, Bandar Muda, melawan Juragan Karta di tiga pelabuhan Nusantara.', 640, 426, '16px Georgia, serif', '#fff', 'center');
    text(ctx, 'Angin musim (trump) mengalahkan semua; kartu harga pasar poinnya dobel.', 640, 452, '16px Georgia, serif', '#fff', 'center');
    text(ctx, 'Tukar kartu, pasang taruhan modal, menangkan 2 dari 3 pelabuhan.', 640, 478, '16px Georgia, serif', '#fff', 'center');
    text(ctx, 'Swap, bet your modal, follow suit, and take two of three ports.', 640, 504, 'italic 13.5px Georgia, serif', '#b9a888', 'center');
    return;
  }
  if (state.phase === 'portEnd') {
    ctx.fillStyle = 'rgba(12,14,26,0.55)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, 370, 168, 540, 330, 0.94);
    const port = PORTS[state.portIndex];
    const next = PORTS[Math.min(state.portIndex + 1, PORTS.length - 1)];
    const won = state.portWinner === 'player';
    text(ctx, won ? `${port.name} milik Sari!` : `${port.name} diambil Karta`, 640, 232, 'bold 34px Georgia, serif', won ? '#7ee89a' : '#ff9a7a', 'center');
    text(ctx, `Poin ${state.points.player} — ${state.points.rival}`, 640, 278, 'bold 24px Georgia, serif', '#fff', 'center');
    text(ctx, `Modal Sari ${state.modal.player} · Modal Karta ${state.modal.rival}`, 640, 316, '17px Georgia, serif', '#e8dcc0', 'center');
    text(ctx, `Pelabuhan dimenangkan: Sari ${state.portsWon.player} — ${state.portsWon.rival} Karta`, 640, 348, '17px Georgia, serif', '#e8dcc0', 'center');
    text(ctx, `Berikutnya berlayar ke ${next.name} ${next.year} — Karta makin tajam.`, 640, 392, 'italic 15.5px Georgia, serif', GOLD, 'center');
    text(ctx, won ? 'The harbour prize and the pot are yours.' : 'The pot and harbour prize sail with Karta.', 640, 424, 'italic 13.5px Georgia, serif', '#b9a888', 'center');
    return;
  }
  if (state.phase === 'matchEnd') {
    ctx.fillStyle = 'rgba(12,14,26,0.62)';
    ctx.fillRect(0, 0, W, H);
    const won = state.matchWinner === 'player';
    text(ctx, won ? 'BANDAR BESAR!' : 'KAPALMU KARAM', 640, 128, 'bold 72px Georgia, serif', won ? GOLD : '#ff9a7a', 'center');
    text(ctx, won
      ? 'Sari menguasai jalur rempah — Karta angkat topi di dermaga.'
      : 'Karta menyimpan rempahnya; angin musim belum berpihak.',
    640, 168, 'italic 18px Georgia, serif', '#f4e8cc', 'center');
    aceFan(ctx, state, 640, 200, ui.now);
    panel(ctx, 400, 392, 480, 132, 0.92);
    text(ctx, `Pelabuhan: Sari ${state.portsWon.player} — ${state.portsWon.rival} Karta`, 640, 436, 'bold 21px Georgia, serif', '#fff', 'center');
    text(ctx, `Modal akhir Sari ${state.modal.player} · Karta ${state.modal.rival}`, 640, 470, '17px Georgia, serif', '#e8dcc0', 'center');
    text(ctx, won ? 'You are the great spice trader of the archipelago.' : 'Your ship went down — sail again with the next monsoon.', 640, 500, 'italic 13.5px Georgia, serif', '#b9a888', 'center');
  }
}

export function render(ctx, state, ui) {
  ctx.clearRect(0, 0, W, H);
  drawScene(ctx, state, ui.now);
  drawLeftPanel(ctx, state);
  drawPlaques(ctx, state);
  drawPlates(ctx, state, ui);
  if (state.phase !== 'title' && state.phase !== 'matchEnd') {
    drawTableCards(ctx, state, ui);
    drawHands(ctx, state, ui);
  }
  // Hint bar, clear of the player plate and hand.
  panel(ctx, 250, 682, 780, 32, 0.85);
  text(ctx, hintFor(state, ui.selected.size), 640, 703, '15px Georgia, serif', '#f4e8cc', 'center');
  // Banner announcements.
  if (ui.banner && ui.now < ui.banner.until) {
    const remain = ui.banner.until - ui.now;
    ctx.save();
    ctx.globalAlpha = Math.min(1, remain / 400);
    panel(ctx, 390, 176, 500, 84, 0.92);
    text(ctx, ui.banner.title, 640, 214, 'bold 26px Georgia, serif', GOLD, 'center');
    text(ctx, ui.banner.sub, 640, 242, '15px Georgia, serif', '#fff', 'center');
    ctx.restore();
  }
  // Point floaters.
  for (const floater of ui.floaters) {
    const t = (ui.now - floater.t0) / 1300;
    if (t < 0 || t > 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    text(ctx, floater.text, floater.x, floater.y - t * 56, 'bold 26px Georgia, serif', floater.colour, 'center');
    ctx.restore();
  }
  drawOverlays(ctx, state, ui);
  drawButtons(ctx, state, ui);
}

export { cardName };
