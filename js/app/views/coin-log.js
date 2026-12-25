// FlipPlayd — coin history for the Badge Shop (#/shop).
// Every coin gain or spend is saved in flipplayd:coinlog:v1 as
//   [{ amount, reason, label, at }, ...]  (newest first, at most 50 rows).
// reason is one of: spin, quest, purchase, reset. amount is positive for a gain
// and negative for a spend. Bad data is skipped. No other saved data is changed.

import { icon, esc, fmtInt, timeAgo } from '../ui.js';

export const COINLOG_KEY = 'flipplayd:coinlog:v1';
export const COINLOG_MAX = 50;
export const COIN_REASONS = {
  spin: 'Spin',
  quest: 'Quest',
  purchase: 'Purchase',
  reset: 'Reset',
};
const REASON_IDS = Object.keys(COIN_REASONS);

function cleanEntry(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  const amount = Number(item.amount);
  if (!Number.isFinite(amount)) return null;
  const reason = REASON_IDS.includes(item.reason) ? item.reason : 'reset';
  return {
    amount: Math.round(amount),
    reason,
    label: typeof item.label === 'string' ? item.label.slice(0, 80) : '',
    at: typeof item.at === 'string' ? item.at.slice(0, 40) : '',
  };
}

/* Saved coin history, newest first. Bad or missing data gives []. */
export function readCoinLog() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(COINLOG_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.map(cleanEntry).filter(Boolean).slice(0, COINLOG_MAX);
  } catch (err) {
    return [];
  }
}

/* Add one coin history row. Positive amount = gain, negative = spend. */
export function logCoins(amount, reason, label = '') {
  const n = Number(amount);
  if (!Number.isFinite(n)) return false;
  const entry = {
    amount: Math.round(n),
    reason: REASON_IDS.includes(reason) ? reason : 'reset',
    label: String(label || '').slice(0, 80),
    at: new Date().toISOString(),
  };
  const list = [entry, ...readCoinLog()].slice(0, COINLOG_MAX);
  try {
    window.localStorage.setItem(COINLOG_KEY, JSON.stringify(list));
  } catch (err) {
    return false;
  }
  try { window.dispatchEvent(new CustomEvent('flipplayd:coinlog-changed')); } catch (err) { /* ignore */ }
  return true;
}

/* The "My coin history" list for the Badge Shop page. */
export function coinHistoryHTML() {
  const rows = readCoinLog();
  return `
    <section class="shop-section coinlog" data-coinlog aria-labelledby="coinlog-title">
      <div class="panel-title-row"><h2 id="coinlog-title">${icon('clock')} My coin history</h2><span class="shop-section-note">Last ${COINLOG_MAX} coin changes · saved on this device</span></div>
      ${rows.length
    ? `<ul class="coinlog-list" data-coinlog-list>${rows.map((row) => {
      const plus = row.amount >= 0;
      const reason = COIN_REASONS[row.reason] || 'Reset';
      const text = row.label || reason;
      return `
        <li class="coinlog-row" data-coinlog-row data-coinlog-reason="${esc(row.reason)}" data-coinlog-amount="${row.amount}">
          <span class="coinlog-icon${plus ? ' is-plus' : ' is-minus'}" aria-hidden="true">${icon(row.reason === 'spin' ? 'gift' : row.reason === 'quest' ? 'trophy' : row.reason === 'purchase' ? 'coin' : 'refresh')}</span>
          <span class="coinlog-copy"><strong>${esc(text)}</strong><small>${esc(reason)}${row.at ? ` · ${esc(timeAgo(row.at))}` : ''}</small></span>
          <span class="coinlog-amt${plus ? ' is-plus' : ' is-minus'}">${plus ? '+' : '−'}${fmtInt(Math.abs(row.amount))} coins</span>
        </li>`;
    }).join('')}</ul>`
    : `<p class="coinlog-empty" data-coinlog-empty>${icon('coin')} No coin history yet. Spin the wheel, finish a quest or buy an item in the shop.</p>`}
    </section>`;
}
