// FlipPlayd — "Daily quests" card on Home, under Play streak.
// Three quests for today: Play 1 game (+5 coins), Play 3 games (+10 coins), Rate 1 game (+5 coins).
// Saved fields in flipplayd:site:v1:
//   questsDay:      local date "YYYY-MM-DD" of the day the quests belong to
//   questsDone:     list of finished quest ids for that day
//   questsProgress: { plays, ratings } counts for that day (reset with the day)
// Coins go to the existing coins field. A new day resets the quests. Nothing else is touched.

import { esc, icon, fmtInt } from '../ui.js';
import { store } from '../store.js';
import { readSavedData, changeSaved, todayKey } from './saved.js';
import { rowMenuHTML } from './home-rows.js';
import { logCoins } from './coin-log.js';

export const QUESTS = [
  { id: 'play-1', label: 'Play 1 game', kind: 'plays', goal: 1, reward: 5 },
  { id: 'play-3', label: 'Play 3 games', kind: 'plays', goal: 3, reward: 10 },
  { id: 'rate-1', label: 'Rate 1 game', kind: 'ratings', goal: 1, reward: 5 },
];

const QUEST_IDS = QUESTS.map((q) => q.id);

function cleanDone(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  value.forEach((id) => { if (typeof id === 'string' && QUEST_IDS.includes(id) && !out.includes(id)) out.push(id); });
  return out;
}

function cleanProgress(value) {
  const raw = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const num = (n) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
  return { plays: num(raw.plays), ratings: num(raw.ratings) };
}

/* Today's quest state from saved data. A saved day that is not today gives a clean day. */
export function questState(saved = readSavedData() || {}) {
  const today = todayKey();
  const sameDay = saved.questsDay === today;
  return {
    today,
    sameDay,
    done: sameDay ? cleanDone(saved.questsDone) : [],
    progress: sameDay ? cleanProgress(saved.questsProgress) : { plays: 0, ratings: 0 },
  };
}

/* Count one quest action ("plays" or "ratings"). Finishes any quest that reaches its goal,
   adds its coins to coins, and saves. Returns the coins earned (0 when none). */
export function recordQuestEvent(kind, amount = 1) {
  if (kind !== 'plays' && kind !== 'ratings') return 0;
  const today = todayKey();
  let earned = 0;
  const saved = changeSaved((s) => {
    const sameDay = s.questsDay === today;
    const done = sameDay ? cleanDone(s.questsDone) : [];
    const progress = sameDay ? cleanProgress(s.questsProgress) : { plays: 0, ratings: 0 };
    progress[kind] += amount > 0 ? Math.floor(amount) : 0;
    QUESTS.forEach((q) => {
      if (q.kind !== kind || done.includes(q.id) || progress[q.kind] < q.goal) return;
      done.push(q.id);
      earned += q.reward;
    });
    s.questsDay = today;
    s.questsDone = done;
    s.questsProgress = progress;
    if (earned) s.coins = (Number.isFinite(s.coins) ? s.coins : 0) + earned;
    return true;
  });
  if (!saved) return 0;
  if (earned) {
    logCoins(earned, 'quest', 'Daily quest');
    /* Refresh the top bar coin count and tell the rest of the page. */
    try { store.update(() => {}); } catch (err) { /* the saved coins are already right */ }
  }
  return earned;
}

function questRowHTML(quest, state) {
  const done = state.done.includes(quest.id);
  const have = Math.min(quest.goal, state.progress[quest.kind] || 0);
  const pct = Math.round((have / quest.goal) * 100);
  return `
        <li class="dq-item${done ? ' is-done' : ''}" data-quest="${esc(quest.id)}" data-quest-done="${done}">
          <span class="dq-check" aria-hidden="true">${icon(done ? 'check' : 'box')}</span>
          <span class="dq-copy">
            <strong class="dq-name">${esc(quest.label)}</strong>
            <span class="dq-progress"><span class="dq-bar" aria-hidden="true"><i style="width:${pct}%"></i></span><small data-quest-count>${done ? 'Done' : `${have} / ${quest.goal}`}</small></span>
          </span>
          <span class="dq-reward" title="Coin reward">${icon('coin')} +${quest.reward}</span>
        </li>`;
}

/* The Daily quests card for Home. Sits under the Play streak card. */
export function questsHTML() {
  const saved = readSavedData() || {};
  const state = questState(saved);
  const coins = Number.isFinite(saved.coins) ? saved.coins : (Number.isFinite(store.state.coins) ? store.state.coins : 0);
  const doneCount = state.done.length;
  return `
    <section class="nh-section dq" data-daily-quests aria-labelledby="dq-title" data-quests-day="${esc(state.today)}" data-quests-done="${doneCount}">
      <div class="dq-head">
        <h2 id="dq-title">${icon('trophy')}Daily quests</h2>
        <div class="nh-head-tools"><span class="dq-meta">${doneCount} of ${QUESTS.length} done today · <span data-quests-coins>${icon('coin')} ${fmtInt(coins)}</span></span>${rowMenuHTML('quests', 'Daily quests')}</div>
      </div>
      <ul class="dq-list">${QUESTS.map((q) => questRowHTML(q, state)).join('')}</ul>
      <p class="dq-fine">${icon('info')} Quests reset each day. Coins are saved in this browser.</p>
    </section>`;
}
