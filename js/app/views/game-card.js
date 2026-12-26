// FlipPlayd — "Download game card" and "Share card" on the game page.
// Draws a 1200x630 PNG on a canvas (title, rating, plays, FlipPlayd wordmark)
// and downloads it as a file. The share card also lists the game tags.
// No signup, no network: the art is drawn in code.

import { tagsOf } from '../data/games.js';
import { genreOf } from '../ui.js';

export const CARD_W = 1200;
export const CARD_H = 630;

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
  const value = Number(n) || 0;
  return value.toLocaleString('en-US');
}

/* Draw the card for a game. opts: { plays, rating } */
export function drawGameCard(canvas, game, opts = {}) {
  const ctx = canvas.getContext('2d');
  const W = CARD_W;
  const H = CARD_H;
  canvas.width = W;
  canvas.height = H;
  const accent = game.accent || '#16b889';

  /* Background: deep navy with a soft accent glow. */
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0c1a2b');
  bg.addColorStop(0.55, '#0b1524');
  bg.addColorStop(1, '#0a2a2c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W - 200, 80, 20, W - 200, 80, 620);
  glow.addColorStop(0, 'rgba(22, 184, 137, 0.45)');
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
  bar.addColorStop(0, accent);
  bar.addColorStop(1, '#b9ff4b');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, 14, H);

  /* Art tile on the right. */
  const tileX = W - 420;
  const tileY = 74;
  const tileW = 352;
  const tileH = 352;
  ctx.save();
  roundRect(ctx, tileX, tileY, tileW, tileH, 40);
  ctx.clip();
  const tileBg = ctx.createLinearGradient(tileX, tileY, tileX + tileW, tileY + tileH);
  tileBg.addColorStop(0, '#1a3a44');
  tileBg.addColorStop(1, '#12253a');
  ctx.fillStyle = tileBg;
  ctx.fillRect(tileX, tileY, tileW, tileH);
  let drewArt = false;
  const hero = opts.art && opts.art.complete && opts.art.naturalWidth > 0 ? opts.art : null;
  if (hero) {
    /* Cover-fit the game art inside the tile. */
    const scale = Math.max(tileW / hero.naturalWidth, tileH / hero.naturalHeight);
    const dw = hero.naturalWidth * scale;
    const dh = hero.naturalHeight * scale;
    ctx.drawImage(hero, tileX + (tileW - dw) / 2, tileY + (tileH - dh) / 2, dw, dh);
    drewArt = true;
  }
  if (!drewArt) {
    /* Fallback: big play glyph on an accent circle. */
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(tileX + tileW / 2, tileY + tileH / 2, 96, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(tileX + tileW / 2 - 30, tileY + tileH / 2 - 44);
    ctx.lineTo(tileX + tileW / 2 + 48, tileY + tileH / 2);
    ctx.lineTo(tileX + tileW / 2 - 30, tileY + tileH / 2 + 44);
    ctx.closePath();
    ctx.fill();
  }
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
  const eyebrow = `GAME CARD · ${String(game.genre || 'GAME').toUpperCase()}`;
  ctx.fillText(eyebrow, 76, 170);

  /* Title, fitted to the left column. */
  const titleMax = tileX - 76 - 44;
  const title = String(game.title || 'FlipPlayd game');
  fitText(ctx, title, titleMax, 86, 800, "'Bricolage Grotesque', Manrope, system-ui, sans-serif");
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, 76, 286);

  /* Rating and plays pills (only when the game has a real rating or saved plays). */
  const hasRating = Number.isFinite(Number(game.rating)) && Number(game.rating) > 0;
  const plays = Number(opts.plays) || 0;
  const pills = [];
  if (hasRating) pills.push({ label: Number(game.rating).toFixed(1), sub: 'rating', color: '#ffb84d' });
  if (plays > 0) pills.push({ label: fmt(plays), sub: plays === 1 ? 'play' : 'plays', color: '#36d6a6' });
  let px = 76;
  const py = 346;
  pills.forEach((p) => {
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
  });

  /* Tagline or description. */
  const line = String(game.tagline || '').replace(/\\s+/g, ' ').trim();
  const unusedLine = String(game.tagline || '').replace(/\s+/g, ' ').trim();
  if (line) {
    ctx.fillStyle = '#c7d2de';
    ctx.font = "500 24px Manrope, system-ui, sans-serif";
    let text = line;
    const maxW = tileX - 76 - 44;
    while (text.length > 8 && ctx.measureText(text).width > maxW) text = text.slice(0, -2);
    if (text !== line) text = text.trimEnd() + '…';
    ctx.fillText(text, 76, 474);
  }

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

/* Draw the "Share card": a light 1200x630 PNG with the game name, its tags, your plays
   and your rating. opts: { plays, rating } (rating is 0 to 5, or 0 when not rated). */
export function drawShareCard(canvas, game, opts = {}) {
  const ctx = canvas.getContext('2d');
  const W = CARD_W;
  const H = CARD_H;
  canvas.width = W;
  canvas.height = H;
  const accent = game.accent || '#16b889';
  const genre = genreOf(game.genre);

  /* Light background with a soft green glow. */
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.6, '#f6fcfa');
  bg.addColorStop(1, '#e9f8f1');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W - 120, 40, 20, W - 120, 40, 520);
  glow.addColorStop(0, 'rgba(22, 184, 137, 0.22)');
  glow.addColorStop(1, 'rgba(22, 184, 137, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  /* Top accent bar. */
  const bar = ctx.createLinearGradient(0, 0, W, 0);
  bar.addColorStop(0, accent);
  bar.addColorStop(1, '#b9ff4b');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, W, 16);

  /* Wordmark. */
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0c1a2b';
  ctx.font = "800 38px 'Bricolage Grotesque', Manrope, system-ui, sans-serif";
  const brand = 'Flip';
  ctx.fillText(brand, 76, 108);
  const brandW = ctx.measureText(brand).width;
  ctx.fillStyle = '#0f9a74';
  ctx.fillText('Playd', 76 + brandW, 108);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#5b6672';
  ctx.font = "700 22px Manrope, system-ui, sans-serif";
  ctx.fillText('SHARE CARD', W - 76, 104);
  ctx.textAlign = 'left';

  /* Eyebrow: genre. */
  ctx.fillStyle = '#0b7a5c';
  ctx.font = "800 22px Manrope, system-ui, sans-serif";
  ctx.fillText(String(genre.label || 'GAME').toUpperCase(), 76, 180);

  /* Game name, fitted to the card width. */
  const maxW = W - 152;
  const title = String(game.title || 'FlipPlayd game');
  fitText(ctx, title, maxW, 96, 800, "'Bricolage Grotesque', Manrope, system-ui, sans-serif");
  ctx.fillStyle = '#0c1a2b';
  ctx.fillText(title, 76, 292);

  /* Tags as chips, up to 8, wrapped over two lines. */
  const tags = tagsOf(game).slice(0, 8);
  let tx = 76;
  let ty = 344;
  ctx.font = "700 24px Manrope, system-ui, sans-serif";
  tags.forEach((t) => {
    const label = `#${t.label}`;
    const tw = ctx.measureText(label).width + 32;
    if (tx + tw > W - 76 && tx > 76) { tx = 76; ty += 56; }
    ctx.fillStyle = '#e8f8f0';
    roundRect(ctx, tx, ty, tw, 44, 22);
    ctx.fill();
    ctx.strokeStyle = '#9edcc5';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#0b6b50';
    ctx.fillText(label, tx + 16, ty + 31);
    tx += tw + 10;
  });

  /* Your plays and your rating. */
  const plays = Math.max(0, Number(opts.plays) || 0);
  const rating = Number(opts.rating) || 0;
  const pills = [
    { label: String(plays), sub: plays === 1 ? 'play' : 'plays' },
    { label: rating > 0 ? `${rating} / 5` : 'Not rated', sub: rating > 0 ? 'your rating' : 'rate it on FlipPlayd' },
  ];
  let px = 76;
  const py = 470;
  pills.forEach((p) => {
    ctx.font = "800 38px Manrope, system-ui, sans-serif";
    const lw = ctx.measureText(p.label).width;
    ctx.font = "700 22px Manrope, system-ui, sans-serif";
    const sw = ctx.measureText(p.sub).width;
    const pw = lw + sw + 64;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, px, py, pw, 72, 36);
    ctx.fill();
    ctx.strokeStyle = '#c9ead9';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#0b7a5c';
    ctx.font = "800 38px Manrope, system-ui, sans-serif";
    ctx.fillText(p.label, px + 24, py + 49);
    ctx.fillStyle = '#5b6672';
    ctx.font = "700 22px Manrope, system-ui, sans-serif";
    ctx.fillText(p.sub, px + 24 + lw + 10, py + 48);
    px += pw + 16;
  });

  /* Footer. */
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f9a74';
  ctx.font = "800 22px Manrope, system-ui, sans-serif";
  ctx.fillText('Play on FlipPlayd', W - 76, 592);
  ctx.textAlign = 'left';

  return canvas;
}

/* Draw the share card and download it as flipplayd-<game-id>.png. */
export async function downloadShareCard(game, opts = {}) {
  const canvas = document.createElement('canvas');
  drawShareCard(canvas, game, opts);
  const id = String((game && game.id) || 'game').replace(/[^a-z0-9-]/gi, '') || 'game';
  const name = `flipplayd-${id}.png`;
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
  return { name, width: CARD_W, height: CARD_H };
}

/* Make a canvas for the game, wait for its art to load (or move on after a short wait),
   draw the card, and request a PNG download. */
export async function downloadGameCard(game, opts = {}) {
  const canvas = document.createElement('canvas');
  let art = null;
  drawGameCard(canvas, game, { ...opts, art });
  const name = `flipplayd-${String(game.id || 'game').replace(/[^a-z0-9-]/gi, '')}-card.png`;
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
  return { name, width: CARD_W, height: CARD_H };
}

/* Draw the "Share card" for a collection: a light 1200x630 PNG with the collection name,
   the game count and the first 3 game names. col = { id, name, games: [game, ...] }. */
export function drawCollectionShareCard(canvas, col, opts = {}) {
  const ctx = canvas.getContext('2d');
  const W = CARD_W;
  const H = CARD_H;
  canvas.width = W;
  canvas.height = H;
  const accent = opts.accent || '#16b889';
  const list = Array.isArray(col && col.games) ? col.games.filter(Boolean) : [];
  const name = String((col && col.name) || 'Collection');
  const count = list.length;

  /* Light background with a soft green glow, like the game share card. */
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.6, '#f6fcfa');
  bg.addColorStop(1, '#e9f8f1');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W - 120, 40, 20, W - 120, 40, 520);
  glow.addColorStop(0, 'rgba(22, 184, 137, 0.22)');
  glow.addColorStop(1, 'rgba(22, 184, 137, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  /* Top accent bar. */
  const bar = ctx.createLinearGradient(0, 0, W, 0);
  bar.addColorStop(0, accent);
  bar.addColorStop(1, '#b9ff4b');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, W, 16);

  /* Wordmark. */
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0c1a2b';
  ctx.font = "800 38px 'Bricolage Grotesque', Manrope, system-ui, sans-serif";
  const brand = 'Flip';
  ctx.fillText(brand, 76, 108);
  const brandW = ctx.measureText(brand).width;
  ctx.fillStyle = '#0f9a74';
  ctx.fillText('Playd', 76 + brandW, 108);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#5b6672';
  ctx.font = "700 22px Manrope, system-ui, sans-serif";
  ctx.fillText('COLLECTION CARD', W - 76, 104);
  ctx.textAlign = 'left';

  /* Eyebrow + collection name, fitted to the card width. */
  ctx.fillStyle = '#0b7a5c';
  ctx.font = "800 22px Manrope, system-ui, sans-serif";
  ctx.fillText('COLLECTION', 76, 180);
  const maxW = W - 152;
  const size = fitText(ctx, name, maxW, 88, 800, "'Bricolage Grotesque', Manrope, system-ui, sans-serif");
  ctx.fillStyle = '#0c1a2b';
  ctx.font = `800 ${size}px 'Bricolage Grotesque', Manrope, system-ui, sans-serif`;
  ctx.fillText(name, 76, 286);

  /* Game count pill. */
  ctx.font = "800 34px Manrope, system-ui, sans-serif";
  const countLabel = String(count);
  const cw = ctx.measureText(countLabel).width;
  ctx.font = "700 22px Manrope, system-ui, sans-serif";
  const sub = count === 1 ? 'game' : 'games';
  const sw = ctx.measureText(sub).width;
  const pw = cw + sw + 64;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 76, 330, pw, 68, 34);
  ctx.fill();
  ctx.strokeStyle = '#c9ead9';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#0b7a5c';
  ctx.font = "800 34px Manrope, system-ui, sans-serif";
  ctx.fillText(countLabel, 100, 377);
  ctx.fillStyle = '#5b6672';
  ctx.font = "700 22px Manrope, system-ui, sans-serif";
  ctx.fillText(sub, 100 + cw + 10, 376);

  /* First 3 game names. */
  ctx.fillStyle = '#5b6672';
  ctx.font = "700 22px Manrope, system-ui, sans-serif";
  ctx.fillText(count ? 'First 3 games' : 'No games in this collection yet', 76, 452);
  const firstThree = list.slice(0, 3);
  firstThree.forEach((game, i) => {
    const y = 496 + i * 38;
    ctx.fillStyle = '#0b7a5c';
    ctx.font = "800 24px Manrope, system-ui, sans-serif";
    ctx.fillText(`${i + 1}.`, 76, y);
    ctx.fillStyle = '#0c1a2b';
    ctx.font = "700 26px Manrope, system-ui, sans-serif";
    const gName = String(game.title || 'Untitled');
    ctx.fillText(gName, 108, y);
    const nw = ctx.measureText(gName).width;
    const genre = genreOf(game.genre);
    ctx.fillStyle = '#6b7783';
    ctx.font = "600 20px Manrope, system-ui, sans-serif";
    ctx.fillText(`· ${String(genre.label || game.genre || '')}`, 108 + nw + 12, y - 1);
  });

  /* Footer. */
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f9a74';
  ctx.font = "800 22px Manrope, system-ui, sans-serif";
  ctx.fillText('Play on FlipPlayd', W - 76, 592);
  ctx.textAlign = 'left';

  return canvas;
}

/* Draw the collection share card and download it as flipplayd-collection-<id>.png. */
export async function downloadCollectionShareCard(col, opts = {}) {
  const canvas = document.createElement('canvas');
  drawCollectionShareCard(canvas, col, opts);
  const id = String((col && col.id) || 'collection').replace(/[^a-z0-9-]/gi, '') || 'collection';
  const name = `flipplayd-collection-${id}.png`;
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
  return { name, width: CARD_W, height: CARD_H };
}
