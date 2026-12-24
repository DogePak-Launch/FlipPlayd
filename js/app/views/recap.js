// FlipPlayd — "Your 2026 in FlipPlayd" recap page (#/recap).
// Every number comes from data already saved in this browser: plays, playDays,
// favorites, ratings and reviews. No account and no network needed.
// "Copy my recap link" copies plain text only.

import { icon, esc, pageHead, fmtInt, plural } from '../ui.js';
import { store, syncFromStorage } from '../store.js';
import { GAME_MAP } from '../data/games.js';
import { readPlays } from './home-most-played.js';
import { readPlayDays, streakStats } from './play-streak.js';
import { durationText, MINUTES_PER_PLAY } from './playtime.js';
import { allAchievements } from './achievements.js';
import { copyToClipboard } from './saved.js';
import { toast } from '../toast.js';

const YEAR = 2026;

/* The recap numbers from the saved data. Bad or missing data gives zeros. */
export function recapStats(state = store.state) {
  const plays = readPlays();
  const days = readPlayDays();
  const counts = Object.values(plays).filter((n) => Number.isFinite(n) && n > 0);
  const totalPlays = counts.reduce((sum, n) => sum + n, 0);
  const totalMinutes = totalPlays * MINUTES_PER_PLAY;
  const ranked = Object.keys(plays)
    .filter((id) => plays[id] > 0)
    .map((id) => ({ id, count: plays[id] }))
    .sort((a, b) => (b.count - a.count) || a.id.localeCompare(b.id));
  const top = ranked.slice(0, 3).map((r) => ({
    id: r.id, count: r.count, minutes: r.count * MINUTES_PER_PLAY, game: GAME_MAP[r.id] || null,
  }));
  const streak = streakStats(days);
  const { journey, profile } = allAchievements(state);
  const badgesEarned = [...journey, ...profile].filter((b) => b.earned).length;
  const badgesTotal = journey.length + profile.length;
  const yearDays = days.filter((d) => String(d).startsWith(`${YEAR}-`)).length;
  return {
    totalPlays, totalMinutes, gamesPlayed: ranked.length, daysPlayed: days.length, yearDays,
    bestStreak: streak.best, currentStreak: streak.current, badgesEarned, badgesTotal, top,
  };
}

/* The recap page address (no account, no signup). */
export function recapLink() {
  try { return `${window.location.href.split('#')[0]}#/recap`; } catch (err) { return '#/recap'; }
}

/* Plain-text recap for the clipboard. No links to accounts, no sign-up. */
export function recapText(s = recapStats()) {
  const topLines = s.top.map((r, i) => {
    const title = r.game ? r.game.title : r.id;
    return `${i + 1}. ${title} — ${r.count} ${plural(r.count, 'play', 'plays')} (${durationText(r.minutes)})`;
  });
  return [
    `Your ${YEAR} in FlipPlayd`,
    `${fmtInt(s.totalPlays)} ${plural(s.totalPlays, 'play', 'plays')} · ${fmtInt(s.gamesPlayed)} ${plural(s.gamesPlayed, 'game', 'games')} played · ${fmtInt(s.daysPlayed)} ${plural(s.daysPlayed, 'day', 'days')} played · best streak ${fmtInt(s.bestStreak)} ${plural(s.bestStreak, 'day', 'days')} · ${fmtInt(s.badgesEarned)} of ${fmtInt(s.badgesTotal)} badges earned`,
    ...topLines,
  ].join('\n');
}

function statCard(key, value, label, sub, iconName, accent) {
  return `<div class="rc-card" data-recap-stat="${esc(key)}" style="--rc-accent:${esc(accent)}">
    <span class="rc-card-ico" aria-hidden="true">${icon(iconName)}</span>
    <strong class="rc-card-num" data-recap-value>${value}</strong>
    <span class="rc-card-label">${esc(label)}</span>
    <small class="rc-card-sub">${esc(sub)}</small>
  </div>`;
}

function topRow(rank, item) {
  const g = item.game;
  const title = g ? g.title : item.id;
  const img = g && g.image ? `<img src="${esc(g.image)}" alt="" loading="lazy" decoding="async">` : '';
  const link = g ? `<a class="rc-top-title" href="#/game/${esc(g.id)}">${esc(title)}</a>` : `<span class="rc-top-title">${esc(title)}</span>`;
  return `<li class="rc-top-row" data-recap-top="${esc(item.id)}">
    <span class="rc-top-rank">#${rank}</span>
    <span class="rc-top-art">${img}</span>
    <span class="rc-top-copy">${link}<small>${fmtInt(item.count)} ${plural(item.count, 'play', 'plays')} · ${esc(durationText(item.minutes))} of playtime</small></span>
  </li>`;
}

export function recapView() {
  syncFromStorage();
  const state = store.state;
  const s = recapStats(state);
  const html = `
  <div class="page page--recap">
    ${pageHead({
      eyebrow: `${icon('sparkles')} YEAR IN REVIEW`,
      title: `Your ${YEAR} in FlipPlayd`,
      desc: 'A quick look back at what you played this year. Every number comes from the plays, play days and badges saved in this browser.',
      actions: `<button class="btn btn-primary" type="button" data-recap-copy>${icon('copy')}<span data-recap-copy-label>Copy my recap link</span></button><a class="btn btn-ghost" href="#/playtime">${icon('clock')} Playtime stats</a>`,
    })}

    <section class="rc-hero panel" aria-label="Year in review summary">
      <div class="rc-hero-glow" aria-hidden="true"></div>
      <div class="rc-hero-copy">
        <p class="eyebrow">${icon('gamepad')} FLIPPLAYD ${YEAR} RECAP</p>
        <h2><span data-recap-hero-plays>${fmtInt(s.totalPlays)}</span> ${s.totalPlays === 1 ? 'play' : 'plays'} in ${YEAR}</h2>
        <p>${s.totalPlays > 0
    ? `${esc(durationText(s.totalMinutes))} of playtime across ${fmtInt(s.gamesPlayed)} ${plural(s.gamesPlayed, 'game', 'games')}. Keep going — your recap grows with every play.`
    : 'No plays saved yet. Open any game and press Play. Your recap then fills in right here.'}</p>
        <div class="chip-row rc-hero-chips">
          <span class="chip chip-sm">${icon('layers')} ${fmtInt(s.gamesPlayed)} ${plural(s.gamesPlayed, 'game', 'games').replace(/^\d+ /, '')}</span>
          <span class="chip chip-sm">${icon('calendar')} ${fmtInt(s.daysPlayed)} ${plural(s.daysPlayed, 'day', 'days').replace(/^\d+ /, '')} played</span>
          <span class="chip chip-sm">${icon('trophy')} ${fmtInt(s.badgesEarned)} of ${fmtInt(s.badgesTotal)} badges</span>
        </div>
      </div>
    </section>

    <section class="rc-grid" aria-label="Recap numbers">
      ${statCard('total-plays', fmtInt(s.totalPlays), s.totalPlays === 1 ? 'Total play' : 'Total plays', `${durationText(s.totalMinutes)} of playtime`, 'gamepad', '#16b889')}
      ${statCard('games-played', fmtInt(s.gamesPlayed), s.gamesPlayed === 1 ? 'Game played' : 'Games played', 'Different games started', 'grid', '#7c6cff')}
      ${statCard('days-played', fmtInt(s.daysPlayed), s.daysPlayed === 1 ? 'Day played' : 'Days played', 'All play days saved on this device', 'calendar', '#2fd8ff')}
      ${statCard('best-streak', fmtInt(s.bestStreak), 'Best streak', s.bestStreak === 1 ? 'day in a row · all saved days' : 'days in a row · all saved days', 'flame', '#ff7a3d')}
      ${statCard('badges-earned', fmtInt(s.badgesEarned), s.badgesEarned === 1 ? 'Badge earned' : 'Badges earned', `of ${fmtInt(s.badgesTotal)} available badges`, 'trophy', '#ffb84d')}
    </section>

    <section class="panel rc-top-panel" aria-labelledby="rc-top-title">
      <div class="panel-title-row"><h2 id="rc-top-title">${icon('crown')} Your top 3 games</h2><span class="rc-top-note">${s.totalPlays > 0 ? 'By number of plays, with time played' : 'No plays yet'}</span></div>
      ${s.top.length
    ? `<ol class="rc-top-list">${s.top.map((item, i) => topRow(i + 1, item)).join('')}</ol>`
    : `<div class="mini-empty">${icon('gamepad')} <span>Play a game to start your top 3 list. <a href="#/discover">Open Discover</a></span></div>`}
    </section>

    <div class="inline-note">${icon('info')}<div><strong>Your data stays on this device.</strong> The recap comes from the local FlipPlayd save in this browser. “Copy my recap link” copies plain text that you can paste anywhere.</div></div>
  </div>`;

  return {
    title: `Your ${YEAR} in FlipPlayd`,
    html,
    mount(root) {
      const btn = root.querySelector('[data-recap-copy]');
      const label = root.querySelector('[data-recap-copy-label]');
      let timer = null;
      const onClick = async () => {
        const text = recapText(recapStats(store.state));
        const ok = await copyToClipboard(text + '\n' + recapLink());
        if (ok) {
          toast('Recap text copied. Paste it anywhere you like.', { icon: 'check' });
          if (label) label.textContent = 'Copied!';
          window.clearTimeout(timer);
          timer = window.setTimeout(() => { if (label) label.textContent = 'Copy my recap link'; }, 2000);
        } else {
          toast('Copy did not work here. Select the text and copy it by hand.', { icon: 'alert', type: 'error' });
        }
      };
      if (btn) btn.addEventListener('click', onClick);
      return () => { window.clearTimeout(timer); if (btn) btn.removeEventListener('click', onClick); };
    },
  };
}
