// FlipPlayd — Settings: account summary, privacy, notifications, appearance, theme,
// local data, export / import progress, tour and safety.

import {
  icon, esc, avatarHTML, pageHead, getPerson, getCreator, fmtInt, fmtDate,
} from '../ui.js';
import { store, applyThemeFlags } from '../store.js';
import { toast } from '../toast.js';
import { confirmDialog } from '../modals.js';
import { refresh } from '../router.js';
import { getTheme } from '../theme.js';
import { ACCENTS, readAccent } from '../theme-accent.js';
import { readSavedData, copyToClipboard } from './saved.js';
import { makeProgressCode, parseProgressCode, applyProgressData } from './progress-code.js';
import { readLocalEvents, unreadLocalEvents, readNotifPrefs, setNotifPref, NOTIF_PREFS } from './notifications-local.js';
import { openTour } from './tour.js';
import { soundEffectsRowHTML } from './settings-sound.js';
import { backupPanelHTML, mountBackup } from './backup.js';
import { resetDataRowHTML, resetSettingsRowHTML, openResetSettingsDialog } from './settings-reset.js';
import { readReportEntries } from './game-reviews-panel.js';
import { readReviews } from './game-review.js';
import { readPlays } from './home-most-played.js';
import { readNotes } from './game-notes.js';
import { readCustomCollections } from './custom-collections.js';
import { readUnlocked } from './badge-engine.js';
import { displayAuthor } from './profile-name.js';
import { OFFLINE_PAGES, offlinePageUrl, offlinePageUrls } from './offline.js';
import { GAME_MAP } from '../data/games.js';

function reportDateText(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const day = d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    return `${day}, ${time}`;
  } catch (err) {
    return '';
  }
}

/* The "Reported reviews" list: every review you reported, with the reason, the date and Undo. */
function reportedReviewsHTML() {
  const entries = readReportEntries();
  if (!entries.length) {
    return `<div class="blocked-empty" data-reports-empty>${icon('flag')}<div><strong>No reported reviews.</strong><span>Press “Report” on a review on any game page. It moves here so you can undo the report.</span></div></div>`;
  }
  const reviews = readReviews();
  return `<ul class="set-reports-list" data-reports-list>${entries.map((entry) => {
    const cut = entry.key.indexOf('::');
    const gameId = cut >= 0 ? entry.key.slice(0, cut) : entry.key;
    const author = cut >= 0 ? entry.key.slice(cut + 2) : '';
    const game = GAME_MAP[gameId] || null;
    const record = reviews[gameId] && String(reviews[gameId].author || '') === author ? reviews[gameId] : null;
    const date = reportDateText(entry.at);
    return `
      <li class="set-report-row" data-report-row data-report-key="${esc(entry.key)}">
        <div class="set-report-copy">
          <strong class="set-report-game">${game ? `<a href="#/game/${esc(game.id)}">${icon('gamepad')} ${esc(game.title)}</a>` : `${icon('gamepad')} ${esc(gameId || 'Unknown game')}`}</strong>
          <span class="set-report-author">Review by ${esc(displayAuthor(author) || 'Unknown author')}</span>
          ${record ? `<p class="set-report-text">${esc(record.text)}</p>` : ''}
          <small class="set-report-meta">${icon('flag')} Reason: <span data-report-reason>${esc(entry.reason || 'Not saved for this report')}</span></small>
          <small class="set-report-meta">${icon('clock')} <span data-report-date>${esc(date || 'Date not saved for this report')}</span></small>
        </div>
        <button class="btn btn-ghost btn-sm set-report-undo" type="button" data-action="undo-report" data-id="${esc(entry.key)}" data-focus-key="undo-report-${esc(entry.key)}">${icon('refresh')} Undo report</button>
      </li>`;
  }).join('')}</ul>`;
}

function switchRow(key, checked, title, desc) {
  return `
  <div class="setting-row">
    <div class="setting-copy"><strong id="set-label-${key}">${esc(title)}</strong><p>${esc(desc)}</p></div>
    <label class="switch">
      <input type="checkbox" data-setting="${key}" aria-labelledby="set-label-${key}" ${checked ? 'checked' : ''}>
      <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
      <span class="sr-only">${esc(title)}</span>
    </label>
  </div>`;
}

/* A notification switch saved in flipplayd:notifprefs:v1 (not in the site settings). */
function notifPrefRow(pref, checked) {
  return `
  <div class="setting-row">
    <div class="setting-copy"><strong id="set-label-np-${pref.id}">${esc(pref.label)}</strong><p>${esc(pref.desc)}</p></div>
    <label class="switch">
      <input type="checkbox" data-notifpref="${esc(pref.id)}" aria-labelledby="set-label-np-${pref.id}" ${checked ? 'checked' : ''}>
      <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
      <span class="sr-only">${esc(pref.label)}</span>
    </label>
  </div>`;
}

function selectRow(key, value, title, desc, options) {
  return `
  <div class="setting-row setting-row--select">
    <div class="setting-copy"><label for="set-${key}"><strong>${esc(title)}</strong></label><p>${esc(desc)}</p></div>
    <select class="input input-select input-sm" id="set-${key}" data-setting="${key}">
      ${options.map((o) => `<option value="${esc(o.value)}" ${o.value === value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
    </select>
  </div>`;
}

function accentRow(accent) {
  return `
  <div class="setting-row setting-row--accent">
    <div class="setting-copy"><strong id="set-label-accent">Accent colour</strong><p>Pick the colour for buttons, links and highlights across the site. Saved on this device.</p></div>
    <div class="accent-choice" role="group" aria-labelledby="set-label-accent" data-accent-choice>
      ${ACCENTS.map((a) => `<button class="accent-choice-btn${a.id === accent ? ' is-active' : ''}" type="button" data-action="set-accent" data-accent-value="${esc(a.id)}" aria-pressed="${a.id === accent}" style="--ax:${esc(a.color)}"><span class="accent-dot" aria-hidden="true"></span><span class="accent-name">${esc(a.label)}</span><span class="accent-check" aria-hidden="true">${icon('check')}</span></button>`).join('')}
    </div>
  </div>`;
}

/* Keyboard shortcuts that really work on the site (see js/app/main.js and command-palette.js). */
const KEY_SHORTCUTS = [
  { keys: ['Ctrl', 'K'], also: 'Cmd K on Mac', action: 'Open or close the command palette' },
  { keys: ['/'], also: '', action: 'Open search' },
  { keys: ['Esc'], also: '', action: 'Close a dialog, menu or the command palette' },
  { keys: ['?'], also: '', action: 'Show the keyboard shortcuts list' },
  { keys: ['↑', '↓'], also: '', action: 'Move through the command palette results' },
  { keys: ['Enter'], also: '', action: 'Open the highlighted result' },
  { keys: ['H'], also: '', action: 'Go to Home' },
  { keys: ['Backspace'], also: '', action: 'Go back to the last page' },
];

function keyboardShortcutsHTML() {
  return `
  <ul class="set-keys" data-settings-shortcuts aria-label="Keyboard shortcuts that work on FlipPlayd">
    ${KEY_SHORTCUTS.map((s) => `<li class="set-key-row"><span class="set-key-keys">${s.keys.map((k) => `<kbd>${esc(k)}</kbd>`).join(' + ')}${s.also ? ` <small>or ${esc(s.also)}</small>` : ''}</span><span class="set-key-action">${esc(s.action)}</span></li>`).join('')}
  </ul>`;
}

function themeRow(theme) {
  const dark = theme === 'dark';
  return `
  <div class="setting-row">
    <div class="setting-copy"><strong id="set-label-theme">Theme</strong><p>Choose the light or the dark look. Your choice is saved in this browser.</p></div>
    <div class="theme-choice" role="group" aria-labelledby="set-label-theme">
      <button class="theme-choice-btn${dark ? '' : ' is-active'}" type="button" data-action="set-theme" data-theme-value="light" aria-pressed="${!dark}">${icon('sun')} Light</button>
      <button class="theme-choice-btn${dark ? ' is-active' : ''}" type="button" data-action="set-theme" data-theme-value="dark" aria-pressed="${dark}">${icon('moon')} Dark</button>
    </div>
  </div>`;
}

/* The "Your data" card: real counts from the data saved in this browser. Every card
   opens the page that holds that data. */
function yourDataHTML() {
  const plays = readPlays() || {};
  const totalPlays = Object.values(plays).reduce((sum, n) => sum + (Number.isFinite(n) && n > 0 ? n : 0), 0);
  const gamesPlayed = Object.keys(plays).filter((id) => GAME_MAP[id] && Number(plays[id]) > 0).length;
  const cards = [
    { key: 'plays', label: 'Plays', value: totalPlays, iconName: 'play', href: '#/playtime', link: 'Playtime Stats', note: 'Every game you started' },
    { key: 'games', label: 'Games played', value: gamesPlayed, iconName: 'gamepad', href: '#/playtime', link: 'Playtime Stats', note: 'Different games you played' },
    { key: 'notes', label: 'Notes', value: Object.keys(readNotes()).length, iconName: 'edit', href: '#/notes', link: 'Notes', note: 'Notes saved on game pages' },
    { key: 'reviews', label: 'Reviews', value: Object.keys(readReviews()).length, iconName: 'message', href: '#/reviews', link: 'My reviews', note: 'Reviews you wrote' },
    { key: 'collections', label: 'Collections', value: readCustomCollections().length, iconName: 'layers', href: '#/collections', link: 'Collections', note: 'Collections you made' },
    { key: 'badges', label: 'Badges', value: Object.keys(readUnlocked()).length, iconName: 'trophy', href: '#/achievements', link: 'Achievements', note: 'Badges you earned' },
  ];
  return `
        <section class="panel settings-panel" id="settings-yourdata">
          <div class="panel-title-row">
            <div><h2>${icon('chart')} Your data</h2><p class="panel-sub">Real counts from the data saved in this browser. Open a card to go to its page.</p></div>
            <a class="btn btn-ghost btn-sm" href="#/offline">${icon('download')} Saved on this device</a>
          </div>
          <div class="your-data-grid" data-your-data>
            ${cards.map((c) => `<a class="your-data-card" href="${c.href}" data-your-data-card="${c.key}"><span class="your-data-icon" aria-hidden="true">${icon(c.iconName)}</span><small>${esc(c.label)}</small><strong data-your-data-value="${c.key}">${c.value}</strong><span class="your-data-note">${esc(c.note)}</span><span class="your-data-link">Open ${esc(c.link)} ${icon('arrow-right')}</span></a>`).join('')}
          </div>
          <p class="section-fineprint">${icon('info')} Plays and games played come from your saved play counts. Notes, reviews and collections stay on this device. Badges are the ones you earned in Achievements.</p>
        </section>`;
}

/* The "Saved pages" card: the same offline page list as #/offline, with a copy button.
   Copy puts one full web address on each line. */
function savedPagesHTML() {
  const count = OFFLINE_PAGES.length;
  return `
        <section class="panel settings-panel" id="settings-savedpages" data-settings-savedpages>
          <div class="panel-title-row">
            <div><h2>${icon('download')} Saved pages</h2><p class="panel-sub">The ${count} ${count === 1 ? 'page' : 'pages'} FlipPlayd saves on this device for offline use. Copy the list, or open Saved on this device for details.</p></div>
            <a class="btn btn-ghost btn-sm" href="#/offline" data-settings-offline-link>${icon('external')} Saved on this device</a>
          </div>
          <ul class="set-pages-list" data-settings-pages>${OFFLINE_PAGES.map((p) => `<li class="set-pages-row" data-settings-page="${esc(p.id)}"><span class="set-pages-name">${icon(p.iconName)} ${esc(p.label)}</span><code class="set-pages-url">${esc(offlinePageUrl(p))}</code></li>`).join('')}</ul>
          <div class="set-pages-actions">
            <button class="btn btn-primary btn-sm" type="button" data-settings-copy-pages>${icon('copy')} Copy page list</button>
            <span class="set-pages-msg" data-settings-pages-msg role="status" aria-live="polite"></span>
          </div>
          <p class="section-fineprint">${icon('info')} The copied list holds one web address per line, in the order shown above.</p>
        </section>`;
}

export function settingsView() {
  const state = store.state;
  const s = state.settings;
  const me = getPerson('me', state);
  const blockedPeople = (state.blocked || []).map((id) => getPerson(id, state)).filter(Boolean);
  const blockedCount = (state.blocked || []).length;
  const creator = getCreator('me', state);
  const theme = getTheme();
  const localEvents = readLocalEvents().length;
  const localUnread = unreadLocalEvents();
  const notifPrefs = readNotifPrefs();

  const palette = [
    { name: 'Fresh Green', hex: '#b9ff4b' },
    { name: 'Deep Navy', hex: '#070b1f' },
    { name: 'Purplish Blue', hex: '#7c6cff' },
    { name: 'Bright Orange', hex: '#ff7a3d' },
    { name: 'Electric Blue', hex: '#2fd8ff' },
  ];

  const html = `
  <div class="page page--settings">
    ${pageHead({
    eyebrow: 'ACCOUNT & PREFERENCES',
    title: 'Settings',
    desc: 'Control your profile, privacy, theme and local data. Every setting on this page is saved in this browser only — account sync and message delivery need a backend.',
    actions: `<a class="btn btn-ghost" href="#/profile/me">${icon('user')} View my profile</a>`,
  })}

    <div class="settings-layout">
      <nav class="settings-nav panel" aria-label="Settings sections">
        <a href="#/settings" data-scroll-to="settings-appearance" class="settings-nav-link is-active" aria-current="true">${icon('palette')} Theme &amp; motion</a>
        <a href="#/settings" data-scroll-to="settings-shortcuts" class="settings-nav-link">${icon('zap')} Keyboard shortcuts</a>
        <a href="#/settings" data-scroll-to="settings-yourdata" class="settings-nav-link">${icon('chart')} Your data</a>
        <a href="#/settings" data-scroll-to="settings-savedpages" class="settings-nav-link">${icon('download')} Saved pages</a>
        <a href="#/settings" data-scroll-to="settings-data" class="settings-nav-link">${icon('download')} Progress &amp; data</a>
        <a href="#/settings" data-scroll-to="settings-backup" class="settings-nav-link">${icon('download')} Backup &amp; restore</a>
        <a href="#/settings" data-scroll-to="settings-tour" class="settings-nav-link">${icon('compass')} Tour</a>
        <a href="#/settings" data-scroll-to="settings-account" class="settings-nav-link">${icon('user')} Account</a>
        <a href="#/settings" data-scroll-to="settings-privacy" class="settings-nav-link">${icon('shield')} Privacy</a>
        <a href="#/settings" data-scroll-to="settings-notifications" class="settings-nav-link">${icon('bell')} Notifications</a>
        <a href="#/settings" data-scroll-to="settings-reports" class="settings-nav-link">${icon('flag')} Reported reviews</a>
        <a href="#/offline" class="settings-nav-link">${icon('download')} Saved on this device</a>
        <a href="#/settings" data-scroll-to="settings-safety" class="settings-nav-link">${icon('shield-check')} Safety &amp; support</a>
        <div class="settings-nav-note">${icon('info')} <span>Settings are stored locally under <code>flipplayd:site:v1</code>.</span></div>
      </nav>

      <div class="settings-main">
        <section class="panel settings-panel" id="settings-appearance">
          <div class="panel-title-row">
            <div><h2>${icon('palette')} Theme &amp; motion</h2><p class="panel-sub">Pick the light or dark theme, choose an accent colour, and turn off motion when you want a calmer page.</p></div>
          </div>
          ${themeRow(theme)}
          ${accentRow(readAccent())}
          ${selectRow('textSize', s.textSize || 'normal', 'Text size', 'Sets the text size for the whole site: Normal, Large or Extra large. Saved on this device.', [
    { value: 'normal', label: 'Normal' },
    { value: 'large', label: 'Large' },
    { value: 'xlarge', label: 'Extra large' },
  ])}
          ${switchRow('reduceMotion', s.reduceMotion, 'Reduce motion', 'Turns off playful bounces, floating badges and animated transitions across the site.')}
          ${switchRow('biggerText', s.biggerText, 'Bigger text', 'Makes text a little larger across every page. Saved on this device.')}
          ${switchRow('highContrast', s.highContrast, 'High contrast', 'Uses stronger text, borders and focus rings across every page. Saved on this device.')}
          ${soundEffectsRowHTML(state)}
          ${selectRow('dailyGoal', String(s.dailyGoal || 30), 'Daily goal', 'Pick a daily play goal. Home shows the minutes you played today against this goal. One play counts as about six minutes.', [
    { value: '15', label: '15 minutes' },
    { value: '30', label: '30 minutes' },
    { value: '60', label: '60 minutes' },
  ])}
          <div class="setting-row">
            <div class="setting-copy"><strong>Signature palette</strong><p>FlipPlayd uses these five colours across the site.</p></div>
            <div class="palette-row">
              ${palette.map((c) => `<span class="palette-swatch"><i style="background:${c.hex}"></i><span>${esc(c.name)}</span><small>${c.hex}</small></span>`).join('')}
            </div>
          </div>
          ${resetSettingsRowHTML()}
        </section>

        <section class="panel settings-panel" id="settings-shortcuts">
          <div class="panel-title-row">
            <div><h2>${icon('zap')} Keyboard shortcuts</h2><p class="panel-sub">These keys work on every page of FlipPlayd. Typing in a text box does not start them.</p></div>
          </div>
          ${keyboardShortcutsHTML()}
        </section>

        ${yourDataHTML()}

        ${savedPagesHTML()}

        <section class="panel settings-panel" id="settings-data">
          <div class="panel-title-row">
            <div><h2>${icon('download')} Export &amp; import progress</h2><p class="panel-sub">Save your progress as a code, or load a code from another device. Nothing leaves this browser unless you copy or paste it.</p></div>
            <a class="btn btn-ghost btn-sm" href="#/profile/me?tab=overview">${icon('external')} Open the code tool on your profile</a>
          </div>
          <div class="progress-box pconf" data-pconf-box>
            <div class="pconf-actions">
              <button class="btn btn-primary btn-sm" type="button" data-pconf-copy>${icon('copy')} Copy my code</button>
            </div>
            <p class="progress-note" data-pconf-note role="status">The code holds your favorites, collections, ratings, reviews, coins and settings. It stays on this device unless you paste it somewhere.</p>
            <label for="pconf-input">Paste a code to restore your progress</label>
            <textarea id="pconf-input" class="progress-input" data-pconf-input rows="3" spellcheck="false" placeholder="Paste your code here."></textarea>
            <div class="progress-box-row">
              <button class="btn btn-ghost btn-sm" type="button" data-pconf-apply>${icon('upload')} Restore from code</button>
              <button class="btn btn-ghost btn-sm" type="button" data-pconf-clear>Clear box</button>
            </div>
          </div>
          <div class="setting-row">
            <div class="setting-copy"><strong>Local data</strong><p>${store.storageOk ? 'Favorites, play history, messages, avatar items and settings are saved in this browser. This clears all of it on this device.' : 'Browser storage is unavailable, so changes last only until you close this tab.'}</p></div>
            <button class="btn btn-danger-ghost btn-sm" type="button" data-action="clear-local-data">${icon('trash')} Clear my local data</button>
          </div>
          ${resetDataRowHTML()}
          <div class="setting-row">
            <div class="setting-copy"><strong>Saved local updates</strong><p>${localEvents} ${localEvents === 1 ? 'update' : 'updates'} from this device are saved, ${localUnread} unread.</p></div>
            <a class="btn btn-ghost btn-sm" href="#/notifications">${icon('bell')} Open notifications</a>
          </div>
        </section>

        ${backupPanelHTML()}

        <section class="panel settings-panel" id="settings-tour">
          <div class="panel-title-row">
            <div><h2>${icon('compass')} First-visit tour</h2><p class="panel-sub">The short three-step tour: play a game, save to Play Later and earn coins. It shows once on a new device. You can open it again here any time.</p></div>
            <button class="btn btn-primary btn-sm" type="button" data-action="open-tour">${icon('play')} Open the tour again</button>
          </div>
        </section>

        <section class="panel settings-panel" id="settings-account">
          <div class="panel-title-row">
            <div><h2>${icon('user')} Account</h2><p class="panel-sub">Your player profile as it appears across FlipPlayd.</p></div>
            <button class="btn btn-ghost btn-sm" type="button" data-action="open-profile-edit">${icon('edit')} Edit profile</button>
          </div>
          <div class="account-summary">
            ${avatarHTML(me, 'lg')}
            <div class="account-summary-copy">
              <strong>${esc(state.user.displayName)} <span class="you-tag">Preview account</span></strong>
              <small>@${esc(state.user.handle)} · ${esc(state.user.country)}</small>
              <p>${esc(state.user.bio)}</p>
            </div>
          </div>
          <dl class="account-grid">
            <div><dt>Display name</dt><dd>${esc(state.user.displayName)}</dd></div>
            <div><dt>Handle</dt><dd>@${esc(state.user.handle)}</dd></div>
            <div><dt>Status</dt><dd>${esc(state.user.status)}</dd></div>
            <div><dt>Country</dt><dd>${esc(state.user.country)}</dd></div>
            <div><dt>Age band</dt><dd>${esc(state.user.ageBand)}</dd></div>
            <div><dt>Joined</dt><dd>${esc(fmtDate(state.user.joined))}</dd></div>
            <div><dt>Followers</dt><dd>${fmtInt(creator.followers + state.follows.length * 3)}</dd></div>
            <div><dt>Flip Coins</dt><dd>${icon('coin')} ${fmtInt(state.coins)}</dd></div>
          </dl>
          <div class="inline-note">${icon('info')}<div><strong>No real account is connected.</strong> Profiles, sign-in, email verification, parental controls and account recovery are not active in this preview. A real account backend is required before launch; see <button class="link-btn" type="button" data-action="open-info" data-topic="data">what works today</button>.</div></div>
        </section>

        <section class="panel settings-panel" id="settings-privacy">
          <div class="panel-title-row">
            <div><h2>${icon('shield')} Privacy</h2><p class="panel-sub">Safe defaults for a younger audience: only friends can message or invite you at the start.</p></div>
            <span class="status-chip status-soft">${icon('lock')} Friends-first</span>
          </div>
          ${switchRow('showOnline', s.showOnline, 'Show my online status', 'Friends can see when you are online. Turn this off to appear offline.')}
          ${switchRow('showActivity', s.showActivity, 'Share my game activity', 'Planned for live profiles: let friends see which experiences you have played recently. Your choice is saved in this browser now.')}
          ${selectRow('allowRequests', s.allowRequests, 'Who can send friend requests', 'Choose who may ask to connect once accounts are live. Saved here now; enforcement needs the social backend.', [
    { value: 'everyone', label: 'Everyone' },
    { value: 'friends-of-friends', label: 'Friends of friends (recommended)' },
    { value: 'nobody', label: 'Nobody' },
  ])}
          ${selectRow('allowMessages', s.allowMessages, 'Who can message me', 'Direct messages from people outside this list would go to a request inbox on a live platform. Saved here now.', [
    { value: 'friends', label: 'Friends only (recommended)' },
    { value: 'friends-of-friends', label: 'Friends of friends' },
    { value: 'nobody', label: 'Nobody' },
  ])}
          ${selectRow('allowInvites', s.allowInvites, 'Who can invite me to parties', 'Party invites follow this preference on a live platform. Saved here now.', [
    { value: 'friends', label: 'Friends only (recommended)' },
    { value: 'friends-of-friends', label: 'Friends of friends' },
    { value: 'nobody', label: 'Nobody' },
  ])}
          ${switchRow('matureFilter', s.matureFilter, 'Filter mature content', 'Planned for live age ratings: hide experiences marked for older players from discovery and search. Your choice is saved here now and recommended on.')}
          <p class="section-fineprint">${icon('info')} Preferences are saved in this browser now. On this site, “Show my online status” changes how friends see your profile and “Reduce motion” turns off animations. Enforcing the other choices across requests, messages, invites and catalog filters needs the social backend and moderation service.</p>
        </section>

        <section class="panel settings-panel" id="settings-notifications">
          <div class="panel-title-row">
            <div><h2>${icon('bell')} Notifications</h2><p class="panel-sub">Pick which updates you care about. Your choices are saved on this device. Updates from this device appear on the Notifications page.</p></div>
            <a class="btn btn-ghost btn-sm" href="#/notifications">${icon('bell')} Open notifications</a>
          </div>
          <div class="notifpref-group" role="group" aria-label="In-site notifications from this device" data-notifpref-group>
            <h3 class="notifpref-title">${icon('sparkles')} Notifications from this device</h3>
            <p class="notifpref-sub">Badges, streaks, daily goal and quests. A switch that is off stops new updates of that kind from being added to your notifications.</p>
            ${NOTIF_PREFS.map((p) => notifPrefRow(p, notifPrefs[p.id])).join('')}
          </div>
          ${switchRow('eventReminders', s.eventReminders, 'Event reminders', 'Planned: an inbox reminder for events you save. Your choice is saved here now.')}
          ${switchRow('creatorUpdates', s.creatorUpdates, 'Creator updates', 'Planned: hear when creators you follow post updates. Your choice is saved here now.')}
          ${switchRow('groupActivity', s.groupActivity, 'Group activity highlights', 'Planned: occasional highlights from groups you joined. Your choice is saved here now.')}
          <div class="inline-note">${icon('info')}<div><strong>Saved preference only.</strong> Push notifications, email digests and parental summaries need notification delivery services. The updates on the Notifications page are made on this device only.</div></div>
        </section>

        <section class="panel settings-panel" id="settings-reports">
          <div class="panel-title-row">
            <div><h2>${icon('flag')} Reported reviews</h2><p class="panel-sub">Reviews you reported on game pages. Each report stays in this browser with its reason and date. Press “Undo report” to show the review again.</p></div>
          </div>
          ${reportedReviewsHTML()}
        </section>

        <section class="panel settings-panel" id="settings-safety">
          <div class="panel-title-row">
            <div><h2>${icon('shield-check')} Safety &amp; support</h2><p class="panel-sub">Blocked players, reporting and the rules that keep FlipPlayd friendly.</p></div>
          </div>
          <div class="blocked-head"><h3>Blocked players <span class="tab-count">${blockedCount}</span></h3><p>Blocked players are removed from friends and party invites. Block data stays in this browser on this device.</p></div>
          ${blockedPeople.length
    ? `<ul class="blocked-list">${blockedPeople.map((p) => `<li>${avatarHTML(p, 'sm')}<div><strong>${esc(p.name)}</strong><small>@${esc(p.handle)} · Blocked on this device</small></div><button class="btn btn-ghost btn-sm" type="button" data-action="unblock-user" data-id="${esc(p.id)}">${icon('unlock')} Unblock</button></li>`).join('')}</ul>`
    : `<div class="blocked-empty">${icon('shield-check')}<div><strong>No blocked players.</strong><span>You can block someone from their profile or from a friend card. ${blockedCount > 0 ? 'Some blocked entries are sample profiles without a full card.' : ''}</span></div></div>`}
          <div class="safety-actions">
            <button class="btn btn-ghost" type="button" data-action="open-report" data-context="settings">${icon('flag')} Report a problem</button>
            <button class="btn btn-ghost" type="button" data-action="open-info" data-topic="safety">${icon('shield')} Safety centre</button>
            <button class="btn btn-ghost" type="button" data-action="open-info" data-topic="privacy">${icon('lock')} Privacy overview</button>
            <button class="btn btn-ghost" type="button" data-action="open-info" data-topic="terms">${icon('list')} Terms of use</button>
          </div>
          <div class="inline-note">${icon('shield')}<div><strong>Younger players.</strong> FlipPlayd is designed to be friendly for all ages. Default settings keep messages and party invites to friends only, and reporting is available on profiles, groups, reviews and this page. Full parental controls and moderation review require the safety backend.</div></div>
        </section>
      </div>
    </div>
  </div>`;

  return {
    title: 'Settings', html,
    mount(root) {
      const inputs = Array.from(root.querySelectorAll('[data-setting]'));
      const onSettingChange = (input) => {
        const key = input.dataset.setting;
        if (!key) return;
        const raw = input.type === 'checkbox' ? input.checked : input.value;
        const value = key === 'dailyGoal' ? (Number(raw) || 30) : raw;
        /* Storage may be empty after "Clear my local data": make sure the save works again. */
        store.save();
        store.update((draft) => { draft.settings[key] = value; });
        if (key === 'dailyGoal') {
          toast(`Daily goal set to ${value} minutes.`, { icon: 'check' });
        } else
        if (key === 'textSize') {
          applyThemeFlags(store.state);
          const label = value === 'xlarge' ? 'Extra large' : (value === 'large' ? 'Large' : 'Normal');
          toast(`Text size set to ${label}.`, { icon: 'check' });
        } else if (key === 'reduceMotion') {
          applyThemeFlags(store.state);
          toast(value ? 'Reduced motion is on.' : 'Reduced motion is off.', { icon: 'sparkles' });
        } else if (key === 'biggerText') {
          applyThemeFlags(store.state);
          toast(value ? 'Bigger text is on.' : 'Bigger text is off.', { icon: 'sparkles' });
        } else if (key === 'highContrast') {
          applyThemeFlags(store.state);
          toast(value ? 'High contrast is on.' : 'High contrast is off.', { icon: 'sparkles' });
        } else if (key === 'sfx') {
          toast(value ? 'Sound effects are on.' : 'Sound effects are off.', { icon: value ? 'volume-on' : 'volume-off' });
        } else {
          toast('Preference saved in this browser.', { icon: 'check' });
        }
      };
      inputs.forEach((input) => input.addEventListener('change', () => onSettingChange(input)));

      /* Notification switches saved in flipplayd:notifprefs:v1. */
      const prefInputs = Array.from(root.querySelectorAll('[data-notifpref]'));
      const onPrefChange = (input) => {
        const id = input.dataset.notifpref;
        if (!id) return;
        const on = setNotifPref(id, input.checked);
        const pref = NOTIF_PREFS.find((p) => p.id === id);
        toast(`${pref ? pref.label : 'Notification'} notifications ${on ? 'on' : 'off'}.`, { icon: on ? 'bell' : 'bell' });
      };
      prefInputs.forEach((input) => input.addEventListener('change', () => onPrefChange(input)));

      /* ---- Copy my code / restore from code: the same code format as the profile code tool ---- */
      const box = root.querySelector('[data-pconf-box]');
      const area = root.querySelector('[data-pconf-input]');
      const note = root.querySelector('[data-pconf-note]');
      const say = (text, bad = false) => {
        if (!note) return;
        note.textContent = text;
        note.classList.toggle('is-bad', Boolean(bad));
      };
      const onBoxClick = async (event) => {
        const t = event.target.closest ? event.target.closest('[data-pconf-copy], [data-pconf-apply], [data-pconf-clear]') : null;
        if (!t) return;
        event.preventDefault();
        if (t.hasAttribute('data-pconf-copy')) {
          const code = makeProgressCode();
          if (!code) { say('The progress code could not be made.', true); return; }
          const ok = await copyToClipboard(code);
          if (area) area.value = code;
          say(ok ? 'Code copied. Paste it in Settings on another browser to restore your progress.' : 'Your browser blocked the copy. The code is in the box below: select it and copy it.', !ok);
          toast(ok ? 'Code copied.' : 'Select the code in the box and copy it.', { icon: 'copy' });
          return;
        }
        if (t.hasAttribute('data-pconf-apply')) {
          const data = parseProgressCode(area ? area.value : '');
          if (!data) { say('That code is not valid. Check the whole code and try again. Nothing was changed.', true); return; }
          confirmDialog({
            eyebrow: 'RESTORE PROGRESS', title: 'Restore your progress from this code?',
            message: 'Your saved favorites, collections, ratings, reviews, coins and settings in this browser will be replaced by the data in the code. This cannot be undone.',
            confirmLabel: 'Restore progress', cancelLabel: 'Cancel', danger: true, iconName: 'upload',
            onConfirm: () => {
              if (!applyProgressData(data)) { say('The progress could not be saved in this browser.', true); return; }
              toast('Progress restored.', { icon: 'check' });
              refresh({ scroll: false, preserveFocus: false });
            },
          });
          return;
        }
        if (t.hasAttribute('data-pconf-clear')) {
          if (area) area.value = '';
          say('Box cleared.');
        }
      };
      if (box) box.addEventListener('click', onBoxClick);

      /* ---- Saved pages: copy the offline page URLs, one per line ---- */
      const onCopyPages = async (event) => {
        const btn = event.target.closest ? event.target.closest('[data-settings-copy-pages]') : null;
        if (!btn) return;
        event.preventDefault();
        const msg = root.querySelector('[data-settings-pages-msg]');
        const ok = await copyToClipboard(offlinePageUrls().join('\n'));
        if (msg) {
          msg.textContent = ok ? 'List copied' : 'The copy was blocked. Select the list and copy it.';
          msg.classList.toggle('is-bad', !ok);
        }
        toast(ok ? 'Page list copied.' : 'Select the list and copy it.', { icon: ok ? 'copy' : 'alert' });
      };
      root.addEventListener('click', onCopyPages);

      /* ---- Backup & restore: save code, .json download and restore from code ---- */
      const stopBackup = mountBackup(root);

      /* ---- Tour button: open the 3-step tour again ---- */
      const onTourClick = (event) => {
        if (event.target.closest && event.target.closest('[data-action="open-tour"]')) openTour(0);
      };
      const onResetClick = (event) => {
        if (event.target.closest && event.target.closest('[data-action="reset-settings"]')) {
          event.preventDefault();
          openResetSettingsDialog();
        }
      };
      root.addEventListener('click', onTourClick);
      root.addEventListener('click', onResetClick);
      return () => {
        if (box) box.removeEventListener('click', onBoxClick);
        if (typeof stopBackup === 'function') stopBackup();
        root.removeEventListener('click', onTourClick);
        root.removeEventListener('click', onResetClick);
        root.removeEventListener('click', onCopyPages);
      };
    },
  };
}

/* Every local key this site uses. Clear my local data removes all of them. */
export const LOCAL_KEYS = [
  'flipplayd:site:v1', 'flipplayd:recent:v1', 'flipplayd:theme', 'flipplayd:tour:v1', 'flipplayd:local-events:v1',
  'flipplayd:home-hidden:v1', 'flipplayd:scores:v1', 'flipplayd:accent:v1',
  'flipplayd:home:v1', 'flipplayd:following:v1', 'flipplayd:shop:v1', 'flipplayd:revsort:v1',
  'flipplayd:notifprefs:v1', 'flipplayd:weeklyquest:v1',
  'flipplayd:notes:v1', 'flipplayd:librarysort:v1',
  'flipplayd:homerows:v1', 'flipplayd:weeklygoal:v1', 'flipplayd:tagsort:v1', 'flipplayd:colcovers:v1',
  'flipplayd:librarygroup:v1', 'flipplayd:followtags:v1', 'flipplayd:reports:v1',
];

/* Remove all FlipPlayd local data from this browser. Returns the number of keys removed. */
export function clearLocalData() {
  let removed = 0;
  try {
    const keys = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.indexOf('flipplayd') === 0) keys.push(key);
    }
    LOCAL_KEYS.forEach((key) => { if (keys.indexOf(key) === -1 && window.localStorage.getItem(key) !== null) keys.push(key); });
    keys.forEach((key) => { window.localStorage.removeItem(key); removed += 1; });
  } catch (err) { /* storage unavailable */ }
  return removed;
}

/* True when there is saved data in this browser. */
export function hasLocalData() {
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.indexOf('flipplayd') === 0) return true;
    }
  } catch (err) { /* ignore */ }
  return false;
}

export { readSavedData };
