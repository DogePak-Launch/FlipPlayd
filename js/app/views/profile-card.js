// FlipPlayd — "Download profile card" on #/profile/me.
// Draws a 1200 x 630 PNG on a canvas (name, badges count, plays, top genre and the
// FlipPlayd wordmark) and downloads it as a file. Same style as the game card.
// Every number comes from data saved in this browser. No network is used.

import { GAME_MAP } from '../data/games.js';
import { genreOf } from '../ui.js';
import { store, getRecent } from '../store.js';
import { readPlays } from './home-most-played.js';
import { readProfileName } from './profile-name.js';
import { journeyBadgeState } from './achievements.js';
import { profileBadgeState } from './profile-achievements.js';
import { realBadgeState } from './badge-engine.js';

export const PCARD_W = 1200;
export const PCARD_H = 630;

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function fitText(ctx, text, maxWidth, startSize, weight, family) {
  let size = startSize;
  while (size > 20) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

function fmt(n) {
  return (Number(n) || 0).toLocaleString('en-US');
}

/* The saved plays total for this player. Older data with only play history counts those games. */
export function totalPlays() {
  const plays = readPlays() || {};
  const sum = Object.keys(plays).reduce((acc, id) => acc + (Number(plays[id]) || 0), 0);
  return sum > 0 ? sum : getRecent().length;
}

/* The genre with the most saved plays (falls back to library and favorites when there are no plays). */
export function topGenre(state = store.state) {
  const plays = readPlays() || {};
  const counts = {};
  const add = (slug, n) => {
    const genre = genreOf(slug);
    if (!genre || !genre.label) return;
    counts[genre.slug] = (counts[genre.slug] || 0) + n;
  };
  Object.keys(plays).forEach((id) => {
    const game = GAME_MAP[id];
    if (game) add(game.genre, Number(plays[id]) || 0);
  });
  if (!Object.keys(counts).length) {
    (state.library || []).forEach((entry) => { const g = GAME_MAP[entry && entry.gameId]; if (g) add(g.genre, 1); });
    (state.favorites || []).forEach((id) => { const g = GAME_MAP[id]; if (g) add(g.genre, 1); });
  }
  const slugs = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  return slugs.length ? genreOf(slugs[0]).label : 'No plays yet';
}

/* The data written on the profile card. */
export function profileCardInfo(state = store.state) {
  let badges = 0;
  try {
    badges = journeyBadgeState(state).filter((b) => b.earned).length
      + profileBadgeState(state).badges.filter((b) => b.earned).length
      + realBadgeState(state).filter((b) => b.earned).length;
  } catch (err) { badges = 0; }
  const name = readProfileName(state);
  const handle = state && state.user && state.user.handle ? `@${state.user.handle}` : '@player';
  return { name, handle, badges, plays: totalPlays(), genre: topGenre(state), coins: Number.isFinite(state && state.coins) ? state.coins : 0 };
}

/* Draw the profile card on a canvas. info comes from profileCardInfo(). */
export function drawProfileCard(canvas, info) {
  const ctx = canvas.getContext('2d');
  const W = PCARD_W;
  const H = PCARD_H;
  canvas.width = W;
  canvas.height = H;
  const data = info || { name: 'You', handle: '@player', badges: 0, plays: 0, genre: 'No plays yet' };

  /* Background: deep navy with a soft mint glow. */
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0c1a2b');
  bg.addColorStop(0.55, '#0b1524');
  bg.addColorStop(1, '#0a2a2c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(180, 90, 20, 180, 90, 620);
  glow.addColorStop(0, 'rgba(22, 184, 137, 0.42)');
  glow.addColorStop(1, 'rgba(22, 184, 137, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  /* Subtle diagonal stripes. */
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  for (let x = -H; x < W; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.lineTo(x + H, 0);
    ctx.stroke();
  }
  ctx.restore();

  /* Accent bar on the left edge. */
  const bar = ctx.createLinearGradient(0, 0, 0, H);
  bar.addColorStop(0, '#16b889');
  bar.addColorStop(1, '#b9ff4b');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, 14, H);

  /* Avatar tile on the right with the player's initials. */
  const tileX = W - 400;
  const tileY = 74;
  const tileW = 330;
  const tileH = 330;
  ctx.save();
  roundRect(ctx, tileX, tileY, tileW, tileH, 40);
  ctx.clip();
  const tileBg = ctx.createLinearGradient(tileX, tileY, tileX + tileW, tileY + tileH);
  tileBg.addColorStop(0, '#1a3a44');
  tileBg.addColorStop(1, '#12253a');
  ctx.fillStyle = tileBg;
  ctx.fillRect(tileX, tileY, tileW, tileH);
  const initials = String(data.name || 'You').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'YO';
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.arc(tileX + tileW / 2, tileY + tileH / 2, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = "800 112px 'Bricolage Grotesque', Manrope, system-ui, sans-serif";
  ctx.fillText(initials, tileX + tileW / 2, tileY + tileH / 2 + 6);
  ctx.textAlign = 'left';
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  roundRect(ctx, tileX, tileY, tileW, tileH, 40);
  ctx.stroke();

  /* Wordmark, top left. */
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff';
  ctx.font = "800 40px 'Bricolage Grotesque', Manrope, system-ui, sans-serif";
  const brand = 'Flip';
  ctx.fillText(brand, 76, 108);
  const brandW = ctx.measureText(brand).width;
  ctx.fillStyle = '#36d6a6';
  ctx.fillText('Playd', 76 + brandW, 108);

  /* Eyebrow. */
  ctx.fillStyle = '#7fe7c4';
  ctx.font = "800 20px Manrope, system-ui, sans-serif";
  ctx.fillText('PLAYER CARD', 76, 170);

  /* Display name, fitted to the left column. */
  const titleMax = tileX - 76 - 44;
  const name = String(data.name || 'You');
  fitText(ctx, name, titleMax, 86, 800, "'Bricolage Grotesque', Manrope, system-ui, sans-serif");
  ctx.fillStyle = '#ffffff';
  ctx.fillText(name, 76, 286);

  /* Handle under the name. */
  ctx.fillStyle = '#9fb2c3';
  ctx.font = "700 26px Manrope, system-ui, sans-serif";
  ctx.fillText(String(data.handle || '@player'), 76, 330);

  /* Pills: badges, plays and top genre. */
  const pills = [
    { label: String(Number(data.badges) || 0), sub: Number(data.badges) === 1 ? 'badge' : 'badges', color: '#ffb84d' },
    { label: fmt(data.plays), sub: Number(data.plays) === 1 ? 'play' : 'plays', color: '#36d6a6' },
  ];
  const genreText = String(data.genre || 'No plays yet').slice(0, 22);
  let px = 76;
  const py = 372;
  const drawPill = (p) => {
    ctx.font = "800 38px Manrope, system-ui, sans-serif";
    const lw = ctx.measureText(p.label).width;
    ctx.font = "700 20px Manrope, system-ui, sans-serif";
    const sw = ctx.measureText(p.sub).width;
    const pw = lw + sw + 64;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, px, py, pw, 72, 36);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = p.color;
    ctx.font = "800 38px Manrope, system-ui, sans-serif";
    ctx.fillText(p.label, px + 24, py + 49);
    ctx.fillStyle = '#c7d2de';
    ctx.font = "700 20px Manrope, system-ui, sans-serif";
    ctx.fillText(p.sub, px + 24 + lw + 10, py + 48);
    px += pw + 16;
  };
  pills.forEach(drawPill);
  drawPill({ label: genreText, sub: 'top genre', color: '#7fe7c4' });

  /* Footer. */
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(76, 528, W - 152, 2);
  ctx.fillStyle = '#9aa7b4';
  ctx.font = "600 20px Manrope, system-ui, sans-serif";
  ctx.fillText('dogepak-launch.github.io/FlipPlayd', 76, 576);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7fe7c4';
  ctx.font = "800 20px Manrope, system-ui, sans-serif";
  ctx.fillText('Play on FlipPlayd', W - 76, 576);
  ctx.textAlign = 'left';

  return canvas;
}

/* Draw the card and request a PNG download. */
export async function downloadProfileCard(state = store.state) {
  const info = profileCardInfo(state);
  const canvas = document.createElement('canvas');
  drawProfileCard(canvas, info);
  const name = 'flipplayd-profile-card.png';
  const blob = await new Promise((resolve) => {
    if (canvas.toBlob) canvas.toBlob((b) => resolve(b), 'image/png');
    else resolve(null);
  });
  let url = '';
  let revoke = false;
  if (blob) { url = URL.createObjectURL(blob); revoke = true; }
  else { url = canvas.toDataURL('image/png'); }
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    try { a.remove(); } catch (err) { /* ignore */ }
    if (revoke) { try { URL.revokeObjectURL(url); } catch (err) { /* ignore */ } }
  }, 1500);
  return { name, width: PCARD_W, height: PCARD_H };
}
