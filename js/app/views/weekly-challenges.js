// FlipPlayd — Weekly challenges page (#/challenges).
// 4 challenges that reset each week (Monday, local time):
//   play 3 different games, save 2 games to Play Later, write 1 review, play 3 days in a row.
// Progress comes from the real saved data (plays, playLater, reviews, playDays).
// Each challenge has a coin reward. Claim pays once and then shows Done.
// Saved fields in flipplayd:site:v1 (only these change):
//   weeklyChallengeWeek: "YYYY-MM-DD" (Monday of the week the claims belong to)
//   weeklyChallengeClaims: ["play-3-games", ...]
// Coins go to the existing coins field, exactly as the Daily quests card does.

import { esc, icon, fmtInt, pageHead } from '../ui.js';
import { store } from '../store.js';
import { readPlays } from './home-most-played.js';
import { readPlayLater } from './play-later.js';
import { readReviews } from './game-review.js';
import { readPlayDays, streakStats } from './play-streak.js';
import { readSavedData, changeSaved, todayKey } from './saved.js';
import { toast } from '../toast.js';

export const WEEKLY = [
  { id: 'play-3-games', title: 'Play 3 different games', desc: 'Start three different games this week.', goal: 3, reward: 30, unit: 'games', iconName: 'gamepad' },
  { id: 'save-2', title: 'Save 2 games to Play Later', desc: 'Add two games to your Play Later list.', goal: 2, reward: 15, unit: 'saved', iconName: 'bookmark' },
  { id: 'write-1-review', title: 'Write 1 review', desc: 'Leave a review on any game you played.', goal: 1, reward: 20, unit: 'review', iconName: 'message' },
  { id: 'play-3-days', title: 'Play 3 days in a row', desc: 'Play at least one game on three days in a row.', goal: 3, reward: 40, unit: 'days in a row', iconName: 'flame' },
];
const IDS = WEEKLY.map((c) => c.id);

/* Monday of the week that holds the local date, as "YYYY-MM-DD". */
export function weekStartKey(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dow = (d.getDay() + 6) % 7; // 0 = Monday
  d.setDate(d.getDate() - dow);
  return todayKey(d);
}

/* Whole days (1 to 7) until next Monday, when the challenges reset. */
export function daysUntilReset(now = new Date()) {
  const dow = (now.getDay() + 6) % 7; // 0 = Monday
  return 7 - dow;
}

function cleanClaims(value) {
  if (!Array.isArray(value)) return [];
  return IDS.filter((id) => value.includes(id));
}

/* Progress for each challenge from the saved data. Each value is capped at the goal. */
export function weeklyProgress(now = new Date()) {
  const plays = readPlays();
  const differentGames = Object.values(plays).filter((n) => Number.isFinite(n) && n > 0).length;
  const saved = readPlayLater((id) => Boolean(id)).length;
  const reviews = Object.keys(readReviews()).length;
  const days = readPlayDays();
  const streak = streakStats(days);
  const start = weekStartKey(now);
  const daysThisWeek = days.filter((k) => k >= start && k <= todayKey(now)).length;
  const raw = {
    'play-3-games': differentGames,
    'save-2': saved,
    'write-1-review': reviews,
    'play-3-days': Math.max(streak.current, streak.best),
  };
  return {
    today: todayKey(now), start, daysThisWeek, currentStreak: streak.current, bestStreak: streak.best,
    items: WEEKLY.map((c) => ({ ...c, value: Math.min(c.goal, raw[c.id] || 0), raw: raw[c.id] || 0, done: (raw[c.id] || 0) >= c.goal })),
  };
}

/* This week's claim state. A saved week that is not this week gives no claims and 0 coins. */
export function weeklyState(now = new Date()) {
  const saved = readSavedData() || {};
  const week = weekStartKey(now);
  const sameWeek = saved.weeklyChallengeWeek === week;
  const claims = sameWeek ? cleanClaims(saved.weeklyChallengeClaims) : [];
  return { week, sameWeek, claims, coins: claims.reduce((sum, id) => sum + (WEEKLY.find((c) => c.id === id) || { reward: 0 }).reward, 0) };
}

/* Claim one challenge. Pays the reward once (never twice in a week) and saves.
   Returns { ok, paid, reason }. */
export function claimWeekly(id, now = new Date()) {
  const challenge = WEEKLY.find((c) => c.id === id);
  if (!challenge) return { ok: false, paid: 0, reason: 'unknown' };
  const state = weeklyState(now);
  if (state.claims.includes(id)) return { ok: false, paid: 0, reason: 'claimed' };
  const progress = weeklyProgress(now).items.find((c) => c.id === id);
  if (!progress || !progress.done) return { ok: false, paid: 0, reason: 'not-done' };
  let paid = 0;
  const beforeSaved = readSavedData();
  const keepReports = beforeSaved && Array.isArray(beforeSaved.reports) ? beforeSaved.reports : null;
  const saved = changeSaved((s) => {
    const sameWeek = s.weeklyChallengeWeek === state.week;
    const claims = sameWeek ? cleanClaims(s.weeklyChallengeClaims) : [];
    if (claims.includes(id)) return false;
    claims.push(id);
    s.weeklyChallengeWeek = state.week;
    s.weeklyChallengeClaims = claims;
    s.coins = (Number.isFinite(s.coins) ? s.coins : 0) + challenge.reward;
    if (Array.isArray(keepReports) && !Array.isArray(s.reports)) s.reports = keepReports;
    paid = challenge.reward;
  });
  if (!saved || !paid) return { ok: false, paid: 0, reason: 'storage' };
  /* The coin count in the top bar comes from the live store; keep it in step. */
  try { store.update((draft) => { draft.coins = saved.coins; draft.weeklyChallengeWeek = saved.weeklyChallengeWeek; draft.weeklyChallengeClaims = saved.weeklyChallengeClaims; }, { silent: true }); } catch (err) { /* ignore */ }
  return { ok: true, paid, reason: 'paid' };
}

function challengeHTML(item, claims) {
  const claimed = claims.includes(item.id);
  const pct = Math.round((item.value / item.goal) * 100);
  const state = claimed ? 'done' : (item.done ? 'ready' : 'open');
  const status = claimed ? 'Done' : (item.done ? 'Ready to claim' : `${item.value} of ${item.goal} ${esc(item.unit)}`);
  const button = claimed
    ? `<span class="wc-btn wc-btn--done" data-claim-done>${icon('check')}Done</span>`
    : `<button class="wc-btn" type="button" data-action="claim-weekly" data-id="${esc(item.id)}" ${item.done ? '' : 'disabled aria-disabled="true"'}>${icon('coin')}Claim +${item.reward}</button>`;
  return `<li class="wc-card${item.done ? ' is-complete' : ''}${claimed ? ' is-claimed' : ''}" data-challenge="${esc(item.id)}" data-state="${state}" data-value="${item.value}" data-goal="${item.goal}">
      <span class="wc-ico" aria-hidden="true">${icon(item.iconName)}</span>
      <div class="wc-body">
        <div class="wc-top"><h3>${esc(item.title)}</h3><span class="wc-reward" title="Coin reward">${icon('coin')}+${item.reward}</span></div>
        <p class="wc-desc">${esc(item.desc)}</p>
        <div class="wc-bar" role="progressbar" aria-label="${esc(item.title)} progress" aria-valuemin="0" aria-valuemax="${item.goal}" aria-valuenow="${item.value}"><i style="width:${pct}%"></i></div>
        <div class="wc-meta"><span class="wc-status" data-claim-status>${status}</span>${button}</div>
      </div>
    </li>`;
}

export function weeklyPageView() {
  const now = new Date();
  const progress = weeklyProgress(now);
  /* The claim state (this week's claims and coins) comes from the saved device data. */
  const state = weeklyState(now);
  const days = daysUntilReset(now);
  const resetLine = days === 1 ? 'Resets in 1 day' : `Resets in ${days} days`;
  const html = `
  <div class="page page--wc">
    ${pageHead({
    eyebrow: `${icon('trophy')} WEEKLY CHALLENGES`,
    title: 'Weekly challenges',
    desc: 'Four challenges, one week. Progress comes from the plays, Play Later saves, reviews and play days saved in this browser. Claim coins when a challenge is complete.',
    actions: `<a class="btn btn-ghost" href="#/achievements">${icon('trophy')} Achievements</a><a class="btn btn-ghost" href="#/discover">${icon('compass')} Discover</a>`,
  })}
    <section class="wc-summary" aria-label="This week">
      <div class="wc-sum-card"><span class="wc-sum-ico">${icon('calendar')}</span><strong data-wc-reset="${days}">${esc(resetLine)}</strong><small>Week of ${esc(new Date(`${progress.start}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))}</small></div>
      <div class="wc-sum-card"><span class="wc-sum-ico">${icon('coin')}</span><strong data-wc-coins>${fmtInt(state.coins)}</strong><small>Coins earned this week</small></div>
      <div class="wc-sum-card"><span class="wc-sum-ico">${icon('check')}</span><strong data-wc-claimed>${state.claims.length} of ${WEEKLY.length}</strong><small>Challenges claimed</small></div>
    </section>
    <ul class="wc-list" data-wc-list>${progress.items.map((item) => challengeHTML(item, state.claims)).join('')}</ul>
    <p class="gt-fine">${icon('info')} Challenges reset every Monday. Coins are added to your Flip Coins on this device and each challenge pays once a week.</p>
  </div>`;

  return {
    title: 'Weekly Challenges',
    html,
    mount(root) {
      const list = root && root.querySelector('[data-wc-list]');
      if (!list) return undefined;
      const onClick = (event) => {
        const btn = event.target.closest ? event.target.closest('[data-action="claim-weekly"]') : null;
        if (!btn) return;
        const id = btn.dataset.id;
        const res = claimWeekly(id, new Date());
        const card = btn.closest('[data-challenge]');
        if (!res.ok) {
          if (res.reason === 'claimed') toast('This challenge is already claimed this week.', { icon: 'check' });
          else toast('Finish this challenge first, then claim the coins.', { icon: 'info' });
          return;
        }
        if (card) {
          card.classList.add('is-complete', 'is-claimed');
          card.dataset.state = 'done';
          btn.outerHTML = `<span class="wc-btn wc-btn--done" data-claim-done>${icon('check')}Done</span>`;
          const status = card.querySelector('[data-claim-status]');
          if (status) status.textContent = 'Done';
        }
        const s = weeklyState(new Date());
        const coins = root.querySelector('[data-wc-coins]');
        if (coins) coins.textContent = fmtInt(s.coins);
        const claimed = root.querySelector('[data-wc-claimed]');
        if (claimed) claimed.textContent = `${s.claims.length} of ${WEEKLY.length}`;
        const balance = document.getElementById('coin-balance');
        if (balance) balance.textContent = fmtInt(Number.isFinite(store.state.coins) ? store.state.coins : 0);
        toast(`+${res.paid} coins claimed! They are in your Flip Coins now.`, { icon: 'coin' });
      };
      list.addEventListener('click', onClick);
      return () => list.removeEventListener('click', onClick);
    },
  };
}
