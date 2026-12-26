// FlipPlayd — Achievements page (#/achievements).
// Reuses the existing Player Journey badges (ACHIEVEMENTS in data/social.js) and the
// badge list from the profile card (profile-achievements.js). Every badge comes from
// data saved in this browser: library, play history, favorites, ratings, reviews,
// outfits, friends and party.

import { icon, esc, pageHead, fmtInt, fmtDate } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { ACHIEVEMENTS } from '../data/social.js';
import { store } from '../store.js';
import { profileBadgeState } from './profile-achievements.js';
import { realBadgeState, progressCounts } from './badge-engine.js';
import { todayMinutes, readDailyGoal } from './home-daily-goal.js';

/* The latest saved date (YYYY-MM-DD) among a list of ISO times, or '' when there is none. */
function latestDate(values) {
  let best = 0;
  (values || []).forEach((value) => {
    const t = Date.parse(value || '');
    if (Number.isFinite(t) && t > best) best = t;
  });
  return best ? new Date(best).toISOString().slice(0, 10) : '';
}

/* Player Journey badges (ACHIEVEMENTS) with their progress, earned state and date.
   The date is the newest saved date behind the badge. */
export function journeyBadgeState(state = store.state) {
  const library = Array.isArray(state.library) ? state.library : [];
  const libraryGames = library.map((e) => GAME_MAP[e && e.gameId]).filter(Boolean);
  const favGames = (state.favorites || []).map((id) => GAME_MAP[id]).filter(Boolean);
  const gems = new Set([...libraryGames, ...favGames].filter((g) => g.hiddenGem).map((g) => g.id));
  const outfits = Array.isArray(state.outfits) ? state.outfits : [];
  const friends = Array.isArray(state.friends) ? state.friends : [];
  const libraryDates = library.map((e) => e && e.lastPlayed);
  const outfitDates = outfits.map((o) => o && (o.updatedAt || o.createdAt || o.savedAt));
  const rows = [
    { value: libraryGames.length, goal: 1, dates: libraryDates, earnedDate: latestDate(libraryDates), note: `${libraryGames.length} of 1 experience opened` },
    { value: friends.length, goal: 3, dates: [], earnedDate: '', note: `${friends.length} of 3 friends added` },
    { value: gems.size, goal: 3, dates: [...libraryDates, ...favGames.map(() => '')], note: `${gems.size} of 3 Hidden Gems tried` },
    { value: state.party ? 1 : 0, goal: 1, dates: [], note: state.party ? 'You are in a party' : 'No party yet' },
    { value: outfits.length, goal: 2, dates: outfitDates, earnedDate: latestDate(outfitDates), note: `${outfits.length} of 2 outfits saved` },
  ];
  return ACHIEVEMENTS.map((ach, i) => {
    const row = rows[i] || { value: 0, goal: 1, dates: [], note: '' };
    const earned = row.value >= row.goal;
    const pct = Math.min(100, Math.round((row.value / row.goal) * 100));
    return {
      id: ach.id, name: ach.name, desc: ach.desc, icon: ach.icon, xp: ach.xp,
      value: row.value, goal: row.goal, note: row.note, pct, earned,
      date: earned ? (row.earnedDate || latestDate(row.dates)) : '',
    };
  });
}

/* Every badge on the page: the Player Journey badges first, then the profile badges. */
export function allAchievements(state = store.state) {
  const journey = journeyBadgeState(state);
  const profile = profileBadgeState(state).badges;
  return { journey, profile };
}

/* Numbers behind each real badge, from saved data. null means this badge has no number target. */
function realProgress(state) {
  let c;
  try { c = progressCounts(state); } catch (err) { c = {}; }
  let goalMinutes = 30;
  let minutes = 0;
  try { goalMinutes = readDailyGoal(state); minutes = todayMinutes(); } catch (err) { /* keep defaults */ }
  return {
    'first-play': { value: c.plays || 0, goal: 1, unit: 'play' },
    'five-plays': { value: c.plays || 0, goal: 5, unit: 'plays' },
    'plays-25': { value: c.plays || 0, goal: 25, unit: 'plays' },
    'three-favorites': { value: c.favorites || 0, goal: 3, unit: 'favorites' },
    'first-collection': { value: c.collections || 0, goal: 1, unit: 'collection' },
    'queue-five': { value: c.queue || 0, goal: 5, unit: 'in queue' },
    'first-review': { value: c.reviews || 0, goal: 1, unit: 'review' },
    'first-tip': { value: c.tips || 0, goal: 1, unit: 'tip' },
    'daily-goal': { value: minutes, goal: goalMinutes, unit: 'min' },
    'streak-3': { value: c.streak || 0, goal: 3, unit: 'days' },
    'first-note': { value: c.notes || 0, goal: 1, unit: 'note' },
    'first-reply': { value: c.replies || 0, goal: 1, unit: 'reply' },
    'queue-three': { value: c.queue || 0, goal: 3, unit: 'in queue' },
    'five-tags': { value: c.tagsTried || 0, goal: 5, unit: 'tags or genres' },
  };
}

function realCard(b, p) {
  const hasBar = !b.earned && p && p.goal > 0;
  const now = hasBar ? Math.min(p.value, p.goal) : 0;
  const pct = hasBar ? Math.max(0, Math.min(100, Math.round((now / p.goal) * 100))) : 0;
  return `<li class="ach-card ach-card--real${b.earned ? ' is-earned' : ' is-locked'}" data-real-badge="${esc(b.id)}" data-earned="${b.earned ? 'true' : 'false'}"${b.earned ? ` data-date="${esc(b.date)}"` : ''}${hasBar ? ` data-badge-have="${now}" data-badge-goal="${p.goal}"` : ''}>
    <span class="ach-icon">${icon(b.icon)}${b.earned ? `<i class="ach-check" aria-hidden="true">${icon('check')}</i>` : ''}</span>
    <strong class="ach-name">${esc(b.name)}</strong>
    ${hasBar
    ? `<span class="ach-progress ach-progress--badge" role="progressbar" aria-label="${esc(b.name)} progress" aria-valuemin="0" aria-valuemax="${p.goal}" aria-valuenow="${now}"><i style="width:${pct}%"></i></span>`
    : ''}
    ${b.earned
    ? `<span class="ach-earned">${icon('trophy')} Earned${b.date ? ` · ${esc(fmtDate(b.date))}` : ''}</span>`
    : `<span class="ach-hint">${icon('lock')} ${hasBar ? `${now} / ${p.goal} ${esc(p.unit)} · ` : ''}How to earn: ${esc(b.how)}</span>`}
  </li>`;
}

function journeyCard(b) {
  return `<li class="ach-card${b.earned ? ' is-earned' : ' is-locked'}" data-achievement="${esc(b.id)}" data-earned="${b.earned ? 'true' : 'false'}">
    <span class="ach-icon">${icon(b.icon)}${b.earned ? `<i class="ach-check" aria-hidden="true">${icon('check')}</i>` : ''}</span>
    <strong class="ach-name">${esc(b.name)}</strong>
    <p class="ach-desc">${esc(b.desc)}</p>
    <span class="ach-progress" aria-hidden="true"><i style="width:${b.pct}%"></i></span>
    ${b.earned
    ? `<span class="ach-earned">${icon('trophy')} Earned${b.date ? ` · ${esc(fmtDate(b.date))}` : ''}</span>`
    : `<span class="ach-hint">${icon('lock')} ${esc(b.note)} · +${b.xp} XP</span>`}
  </li>`;
}

function profileCard(b) {
  return `<li class="ach-card${b.earned ? ' is-earned' : ' is-locked'}" data-achievement="${esc(b.id)}" data-earned="${b.earned ? 'true' : 'false'}">
    <span class="ach-icon">${icon(b.icon)}${b.earned ? `<i class="ach-check" aria-hidden="true">${icon('check')}</i>` : ''}</span>
    <strong class="ach-name">${esc(b.name)}</strong>
    <p class="ach-desc">${esc(b.hint)}</p>
    <span class="ach-progress" aria-hidden="true"><i style="width:${Math.min(100, Math.round((b.value / b.goal) * 100))}%"></i></span>
    ${b.earned
    ? '<span class="ach-earned">' + icon('trophy') + ' Earned</span>'
    : `<span class="ach-hint">${icon('lock')} ${Math.min(b.value, b.goal)} / ${b.goal} · ${esc(b.hint)}</span>`}
  </li>`;
}

/* Filter chips for the Achievements list. */
export const ACH_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'earned', label: 'Earned' },
  { id: 'locked', label: 'Not yet' },
];

/* The unearned badge closest to done, with how to get it. Null when every badge is earned. */
function nextBadge(real, realProg, journey, profile) {
  const rows = [
    ...real.filter((b) => !b.earned).map((b) => {
      const p = realProg[b.id];
      const value = p ? Math.min(p.value, p.goal) : 0;
      const goal = p && p.goal > 0 ? p.goal : 1;
      return { name: b.name, how: b.how || '', pct: Math.round((value / goal) * 100), note: p ? `${value} / ${p.goal} ${p.unit}` : '' };
    }),
    ...journey.filter((b) => !b.earned).map((b) => ({ name: b.name, how: b.desc || '', pct: b.pct || 0, note: b.note || '' })),
    ...profile.filter((b) => !b.earned).map((b) => ({ name: b.name, how: b.hint || '', pct: Math.min(100, Math.round(((Number(b.value) || 0) / (Number(b.goal) || 1)) * 100)), note: `${Math.min(b.value, b.goal)} / ${b.goal}` })),
  ];
  if (!rows.length) return null;
  return rows.reduce((best, row) => (row.pct > best.pct ? row : best), rows[0]);
}

export function achievementsView() {
  const state = store.state;
  const real = realBadgeState(state);
  const realProg = realProgress(state);
  const realEarned = real.filter((b) => b.earned).length;
  const { journey, profile } = allAchievements(state);
  const all = [...journey, ...profile];
  const earned = all.filter((b) => b.earned).length;
  const total = all.length;
  const pct = total ? Math.round((earned / total) * 100) : 0;
  const xp = journey.filter((b) => b.earned).reduce((sum, b) => sum + (b.xp || 0), 0);
  const next = nextBadge(real, realProg, journey, profile);
  const nextPct = next ? Math.max(0, Math.min(100, Math.round(next.pct))) : 100;
  const chips = ACH_FILTERS.map((f) => `<button class="nf-chip ach-filter-chip${f.id === 'all' ? ' is-active' : ''}" type="button" data-ach-filter="${f.id}" aria-pressed="${f.id === 'all'}">${esc(f.label)}</button>`).join('');
  const html = `
  <div class="page page--achievements">
    ${pageHead({
      eyebrow: `${icon('trophy')} ACHIEVEMENTS`,
      title: 'Badges you have earned.',
      desc: 'Every badge comes from data saved in this browser. Locked badges show what to do to earn them.',
      actions: `<a class="btn btn-ghost" href="#/profile/me">${icon('user')} My profile</a><a class="btn btn-primary" href="#/discover">${icon('compass')} Play to earn more</a>`,
    })}
    <section class="ach-summary panel" aria-label="Achievement progress">
      <div class="ach-summary-copy">
        <strong data-ach-earned>${earned} of ${total} badges earned</strong>
      </div>
      <div class="ach-summary-barwrap">
        <span class="ach-progress ach-progress--lg" role="progressbar" aria-label="Achievements earned" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${earned}"><i style="width:${pct}%"></i></span>
        <small>${pct}% complete · ${fmtInt(xp)} XP from Player Journey badges</small>
      </div>
    </section>
    ${next ? `
    <section class="panel ach-next" data-ach-next aria-label="Next badge">
      <div class="ach-next-copy">
        <small>${icon('trophy')} NEXT BADGE</small>
        <strong data-ach-next-name>${esc(next.name)}</strong>
        <p data-ach-next-how>How to get it: ${esc(next.how)}${next.note ? ` · ${esc(next.note)}` : ''}</p>
      </div>
      <div class="ach-next-barwrap">
        <span class="ach-progress ach-progress--lg" role="progressbar" aria-label="Next badge progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${nextPct}"><i style="width:${nextPct}%"></i></span>
        <small>${nextPct}% there</small>
      </div>
    </section>` : ''}
    <div class="ach-filters" role="group" aria-label="Filter badges" data-ach-filters>${chips}</div>

    <section class="ach-section" aria-labelledby="ach-real-title" data-real-achievements>
      <div class="panel-title-row"><h2 id="ach-real-title">${icon('trophy')} Your badges</h2><span class="pach-count">${realEarned} of ${real.length} earned</span></div>
      <ul class="ach-grid">${real.map((b) => realCard(b, realProg[b.id])).join('')}</ul>
    </section>

    <section class="ach-section" aria-labelledby="ach-journey-title">
      <div class="panel-title-row"><h2 id="ach-journey-title">${icon('trophy')} Player Journey</h2><span class="pach-count">${journey.filter((b) => b.earned).length} of ${journey.length} earned</span></div>
      <ul class="ach-grid">${journey.map(journeyCard).join('')}</ul>
    </section>

    <section class="ach-section" aria-labelledby="ach-profile-title">
      <div class="panel-title-row"><h2 id="ach-profile-title">${icon('star-fill')} Player badges</h2><span class="pach-count">${profile.filter((b) => b.earned).length} of ${profile.length} earned</span></div>
      <ul class="ach-grid">${profile.map(profileCard).join('')}</ul>
    </section>
    <p class="section-fineprint">${icon('info')} Your badge progress is on your profile too. Play games, save favorites, rate and review to earn more.</p>
  </div>`;
  return {
    title: 'Achievements', html,
    mount(root) {
      const scope = root && root.querySelector ? root : document;
      const onFilter = (event) => {
        const btn = event.target.closest ? event.target.closest('[data-ach-filter]') : null;
        if (!btn) return;
        const mode = btn.dataset.achFilter;
        scope.querySelectorAll('[data-ach-filter]').forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        scope.querySelectorAll('.ach-card[data-earned]').forEach((card) => {
          const earnedCard = card.dataset.earned === 'true';
          card.hidden = mode === 'earned' ? !earnedCard : mode === 'locked' ? earnedCard : false;
        });
      };
      scope.addEventListener('click', onFilter);
      return () => scope.removeEventListener('click', onFilter);
    },
  };
}
