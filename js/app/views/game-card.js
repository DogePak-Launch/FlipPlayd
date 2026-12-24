// FlipPlayd — "Download game card" on the game page.
// Draws a 1200x630 PNG on a canvas (title, rating, plays, FlipPlayd wordmark)
// and downloads it as a file. No signup, no network: the art is drawn in code.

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

  /* Rating and plays pills. */
  const rating = Number(game.rating) || 0;
  const plays = Number(opts.plays) || 0;
  const pills = [
    { label: String(rating.toFixed(1)), sub: 'rating', color: '#ffb84d' },
    { label: fmt(plays), sub: plays === 1 ? 'play' : 'plays', color: '#36d6a6' },
  ];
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
  const line = String(game.tagline || '').replace(/\s+/g, ' ').trim();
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

/* Make a canvas for the game, wait for its art to load (or move on after a short wait),
   draw the card, and request a PNG download. */
export async function downloadGameCard(game, opts = {}) {
  const canvas = document.createElement('canvas');
  let art = null;
  if (game.image) {
    art = await new Promise((resolve) => {
      const img = new Image();
      let done = false;
      const finish = (value) => { if (!done) { done = true; resolve(value); } };
      img.onload = () => finish(img);
      img.onerror = () => finish(null);
      img.src = game.image;
      window.setTimeout(() => finish(null), 1200);
    });
  }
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
