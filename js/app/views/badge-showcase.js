// FlipPlayd — Badge showcase on the profile page.
// A row of the badges earned so far, then a progress bar for the next badge to earn.
// Read-only: the badges and counts come from the existing achievement data.

import { icon, esc } from '../ui.js';
import { store } from '../store.js';
import { journeyBadgeState } from './achievements.js';
import { profileBadgeState } from './profile-achievements.js';

/* Every badge with its progress: Player Journey badges first, then the player badges. */
export function showcaseBadges(state = store.state) {
  const journey = journeyBadgeState(state).map((b) => ({
    id: b.id, name: b.name, desc: b.desc, icon: b.icon, value: b.value, goal: b.goal, earned: b.earned, pct: b.pct, note: b.note,
  }));
  const profile = profileBadgeState(state).badges.map((b) => ({
    id: b.id, name: b.name, desc: b.hint, icon: b.icon, value: Math.min(b.value, b.goal), goal: b.goal, earned: b.earned,
    pct: Math.min(100, Math.round((b.value / b.goal) * 100)), note: `${Math.min(b.value, b.goal)} of ${b.goal}`,
  }));
  const seen = new Set();
  return [...journey, ...profile].filter((b) => (seen.has(b.id) ? false : (seen.add(b.id), true)));
}

/* The earned badges and the next badge, with the numbers for the progress bar. */
export function showcaseState(state = store.state) {
  const all = showcaseBadges(state);
  const earned = all.filter((b) => b.earned);
  const locked = all.filter((b) => !b.earned).sort((a, b) => (b.pct - a.pct) || (b.value - a.value));
  const next = locked[0] || null;
  return { earned, total: all.length, next, left: next ? Math.max(0, next.goal - next.value) : 0 };
}

export function badgeShowcaseHTML(state = store.state) {
  const { earned, total, next, left } = showcaseState(state);
  const row = earned.length
    ? `<ul class="bs-row" data-showcase-row>${earned.map((b) => `<li class="bs-badge" data-achievement="${esc(b.id)}" title="${esc(b.desc)}"><span class="bs-badge-icon">${icon(b.icon)}</span><strong>${esc(b.name)}</strong></li>`).join('')}</ul>`
    : `<div class="bs-empty" data-showcase-empty>${icon('trophy')} <span>No badges earned yet. The first badges show up here as soon as you earn them.</span></div>`;
  const pct = next ? next.pct : 100;
  const nextHTML = next
    ? `<div class="bs-next" data-showcase-next="${esc(next.id)}">
        <div class="bs-next-copy">
          <span class="bs-next-icon" aria-hidden="true">${icon(next.icon)}</span>
          <div><strong>Next badge: ${esc(next.name)}</strong><small>${esc(next.desc)} · ${left} to go (${next.note})</small></div>
        </div>
        <div class="bs-bar" role="progressbar" aria-label="Progress to ${esc(next.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" data-showcase-bar><span class="bs-bar-fill" style="width:${pct}%"></span></div>
        <small class="bs-bar-label">${esc(next.note)}</small>
      </div>`
    : `<div class="bs-next bs-next--done" data-showcase-next=""><div class="bs-next-copy"><span class="bs-next-icon" aria-hidden="true">${icon('check')}</span><div><strong>All badges earned</strong><small>You have every badge on your profile.</small></div></div><div class="bs-bar" role="progressbar" aria-label="All badges earned" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" data-showcase-bar><span class="bs-bar-fill" style="width:100%"></span></div></div>`;
  return `
    <section class="panel profile-panel bs-panel" data-badge-showcase data-showcase-earned="${earned.length}" data-showcase-total="${total}" aria-labelledby="profile-showcase-title">
      <div class="panel-title-row">
        <h2 id="profile-showcase-title">${icon('trophy')} Badge showcase <span class="bs-count">${earned.length} of ${total}</span></h2>
        <a class="see-all" href="#/achievements">All achievements ${icon('arrow-right')}</a>
      </div>
      ${row}
      ${nextHTML}
      <p class="section-fineprint">${icon('info')} Earned badges sit in the row. The bar shows how close you are to your next badge.</p>
    </section>`;
}
