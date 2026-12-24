// FlipPlayd — Settings: account summary, privacy, notifications, appearance, theme,
// local data, export / import progress, tour and safety.

import {
  icon, esc, avatarHTML, pageHead, getPerson, getCreator, fmtInt, fmtDate,
} from '../ui.js';
import { store, applyThemeFlags } from '../store.js';
import { toast } from '../toast.js';
import { getTheme } from '../theme.js';
import { ACCENTS, readAccent } from '../theme-accent.js';
import { readSavedData, copyToClipboard } from './saved.js';
import { makeProgressCode, parseProgressCode, applyProgressData } from './progress-code.js';
import { readLocalEvents, unreadLocalEvents } from './notifications-local.js';
import { openTour } from './tour.js';
import { soundEffectsRowHTML } from './settings-sound.js';
import { resetDataRowHTML } from './settings-reset.js';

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

function shortcutsRow() {
  return `
  <div class="setting-row">
    <div class="setting-copy"><strong id="set-label-shortcuts">Keyboard shortcuts</strong><p>See every shortcut: Ctrl+K for the command palette, “?” for this list and more.</p></div>
    <button class="btn btn-ghost btn-sm" type="button" data-action="open-shortcuts" aria-labelledby="set-label-shortcuts" aria-haspopup="dialog">${icon('zap')} Keyboard shortcuts</button>
  </div>`;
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
    actions: `<a class="btn btn-ghost" href="#/profile/me">${icon('user')} View my profile</a><button class="btn btn-ghost" type="button" data-action="reset-demo">${icon('refresh')} Reset demo data</button>`,
  })}

    <div class="settings-layout">
      <nav class="settings-nav panel" aria-label="Settings sections">
        <a href="#/settings" data-scroll-to="settings-appearance" class="settings-nav-link is-active" aria-current="true">${icon('palette')} Theme &amp; motion</a>
        <a href="#/settings" data-scroll-to="settings-data" class="settings-nav-link">${icon('download')} Progress &amp; data</a>
        <a href="#/settings" data-scroll-to="settings-tour" class="settings-nav-link">${icon('compass')} Tour</a>
        <a href="#/settings" data-scroll-to="settings-account" class="settings-nav-link">${icon('user')} Account</a>
        <a href="#/settings" data-scroll-to="settings-privacy" class="settings-nav-link">${icon('shield')} Privacy</a>
        <a href="#/settings" data-scroll-to="settings-notifications" class="settings-nav-link">${icon('bell')} Notifications</a>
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
          ${switchRow('reduceMotion', s.reduceMotion, 'Reduce motion', 'Turns off playful bounces, floating badges and animated transitions across the site.')}
          ${switchRow('biggerText', s.biggerText, 'Bigger text', 'Makes text a little larger across every page. Saved on this device.')}
          ${soundEffectsRowHTML(state)}
          <div class="setting-row">
            <div class="setting-copy"><strong>Signature palette</strong><p>FlipPlayd uses these five colours across the site.</p></div>
            <div class="palette-row">
              ${palette.map((c) => `<span class="palette-swatch"><i style="background:${c.hex}"></i><span>${esc(c.name)}</span><small>${c.hex}</small></span>`).join('')}
            </div>
          </div>
          ${shortcutsRow()}
        </section>

        <section class="panel settings-panel" id="settings-data">
          <div class="panel-title-row">
            <div><h2>${icon('download')} Export &amp; import progress</h2><p class="panel-sub">Save your progress as a code, or load a code from another device. Nothing leaves this browser unless you copy or paste it.</p></div>
            <a class="btn btn-ghost btn-sm" href="#/profile/me?tab=overview">${icon('external')} Open the code tool on your profile</a>
          </div>
          <div class="progress-box pconf" data-pconf-box>
            <div class="pconf-actions">
              <button class="btn btn-ghost btn-sm" type="button" data-pconf-save>${icon('copy')} Export progress</button>
              <button class="btn btn-ghost btn-sm" type="button" data-pconf-load>${icon('upload')} Import progress</button>
            </div>
            <label for="pconf-input">Progress code</label>
            <textarea id="pconf-input" class="progress-input" data-pconf-input rows="3" spellcheck="false" placeholder="Press Export progress to make a code, or paste a code here and press Import this code."></textarea>
            <div class="progress-box-row">
              <button class="btn btn-primary btn-sm" type="button" data-pconf-apply hidden>${icon('check')} Import this code</button>
              <button class="btn btn-ghost btn-sm" type="button" data-pconf-clear>Clear box</button>
              <span class="progress-note" data-pconf-note role="status"></span>
            </div>
          </div>
          <div class="setting-row">
            <div class="setting-copy"><strong>Local data</strong><p>${store.storageOk ? 'Favorites, play history, messages, avatar items and settings are saved in this browser. This clears all of it on this device.' : 'Browser storage is unavailable, so changes last only until you close this tab.'}</p></div>
            <button class="btn btn-danger-ghost btn-sm" type="button" data-action="clear-local-data">${icon('trash')} Clear my local data</button>
          </div>
          ${resetDataRowHTML()}
          <div class="setting-row">
            <div class="setting-copy"><strong>Demo data</strong><p>Reset the demo data back to its starting state. Your theme choice stays.</p></div>
            <button class="btn btn-danger-ghost btn-sm" type="button" data-action="reset-demo">${icon('refresh')} Reset demo data</button>
          </div>
          <div class="setting-row">
            <div class="setting-copy"><strong>Saved local updates</strong><p>${localEvents} ${localEvents === 1 ? 'update' : 'updates'} from this device are saved, ${localUnread} unread.</p></div>
            <a class="btn btn-ghost btn-sm" href="#/notifications">${icon('bell')} Open notifications</a>
          </div>
          <div class="setting-row">
            <div class="setting-copy"><strong>What works today?</strong><p>See which features are real local interfaces and which need a backend or the Studio engine.</p></div>
            <button class="btn btn-ghost btn-sm" type="button" data-action="open-info" data-topic="data">${icon('info')} Data &amp; backend status</button>
          </div>
        </section>

        <section class="panel settings-panel" id="settings-tour">
          <div class="panel-title-row">
            <div><h2>${icon('compass')} First-visit tour</h2><p class="panel-sub">The short three-step tour: play a game, save to Play Later and earn coins. It shows once on a new device. You can open it again here any time.</p></div>
            <button class="btn btn-primary btn-sm" type="button" data-action="open-tour">${icon('play')} Open the tour again</button>
          </div>
        </section>

        <section class="panel settings-panel" id="settings-account">
          <div class="panel-title-row">
            <div><h2>${icon('user')} Account</h2><p class="panel-sub">Your player profile as it appears across this demo.</p></div>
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
            <div><dt>Creator followers (demo)</dt><dd>${fmtInt(creator.followers + state.follows.length * 3)}</dd></div>
            <div><dt>Flip Coins (demo)</dt><dd>${icon('coin')} ${fmtInt(state.coins)}</dd></div>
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
            <div><h2>${icon('bell')} Notifications</h2><p class="panel-sub">Pick which updates you care about. Your choices are saved here; the in-site inbox is demo data, so live delivery is not connected yet.</p></div>
            <a class="btn btn-ghost btn-sm" href="#/notifications">${icon('bell')} Open notifications</a>
          </div>
          ${switchRow('eventReminders', s.eventReminders, 'Event reminders', 'Planned: an inbox reminder for events you save. Your choice is saved here now.')}
          ${switchRow('creatorUpdates', s.creatorUpdates, 'Creator updates', 'Planned: hear when creators you follow post updates. Your choice is saved here now.')}
          ${switchRow('groupActivity', s.groupActivity, 'Group activity highlights', 'Planned: occasional highlights from groups you joined. Your choice is saved here now.')}
          <div class="inline-note">${icon('info')}<div><strong>Saved preference only.</strong> Push notifications, email digests and parental summaries need notification delivery services. The updates on the Notifications page are made on this device only.</div></div>
        </section>

        <section class="panel settings-panel" id="settings-safety">
          <div class="panel-title-row">
            <div><h2>${icon('shield-check')} Safety &amp; support</h2><p class="panel-sub">Blocked players, reporting and the rules that keep FlipPlayd friendly.</p></div>
          </div>
          <div class="blocked-head"><h3>Blocked players <span class="tab-count">${blockedCount}</span></h3><p>Blocked players are removed from friends and party invites. Block data stays in this browser for the demo.</p></div>
          ${blockedPeople.length
    ? `<ul class="blocked-list">${blockedPeople.map((p) => `<li>${avatarHTML(p, 'sm')}<div><strong>${esc(p.name)}</strong><small>@${esc(p.handle)} · Blocked in this demo</small></div><button class="btn btn-ghost btn-sm" type="button" data-action="unblock-user" data-id="${esc(p.id)}">${icon('unlock')} Unblock</button></li>`).join('')}</ul>`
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
        const value = input.type === 'checkbox' ? input.checked : input.value;
        /* Storage may be empty after "Clear my local data": make sure the save works again. */
        store.save();
        store.update((draft) => { draft.settings[key] = value; });
        if (key === 'reduceMotion') {
          applyThemeFlags(store.state);
          toast(value ? 'Reduced motion is on.' : 'Reduced motion is off.', { icon: 'sparkles' });
        } else if (key === 'biggerText') {
          applyThemeFlags(store.state);
          toast(value ? 'Bigger text is on.' : 'Bigger text is off.', { icon: 'sparkles' });
        } else if (key === 'sfx') {
          toast(value ? 'Sound effects are on.' : 'Sound effects are off.', { icon: value ? 'volume-on' : 'volume-off' });
        } else {
          toast('Preference saved in this browser.', { icon: 'check' });
        }
      };
      inputs.forEach((input) => input.addEventListener('change', () => onSettingChange(input)));

      /* ---- Export / import progress box: same code format as the profile code tool ---- */
      const box = root.querySelector('[data-pconf-box]');
      const area = root.querySelector('[data-pconf-input]');
      const note = root.querySelector('[data-pconf-note]');
      const applyBtn = root.querySelector('[data-pconf-apply]');
      const say = (text, bad = false) => {
        if (!note) return;
        note.textContent = text;
        note.classList.toggle('is-bad', Boolean(bad));
      };
      const onBoxClick = async (event) => {
        const t = event.target.closest ? event.target.closest('[data-pconf-save], [data-pconf-load], [data-pconf-apply], [data-pconf-clear]') : null;
        if (!t) return;
        event.preventDefault();
        if (t.hasAttribute('data-pconf-save')) {
          const code = makeProgressCode();
          if (!code) { say('The progress code could not be made.', true); return; }
          if (area) { area.value = code; area.readOnly = true; }
          if (applyBtn) applyBtn.hidden = true;
          if (box) box.dataset.mode = 'save';
          say('Progress code ready. Press Export progress again to copy it, or select the code in the box and copy it.');
          /* Copy from the click itself (before any wait), so the browser still allows the copy. */
          const ok = await copyToClipboard(code);
          say(ok ? 'Progress code copied. Keep it safe. Paste it under Import progress on another device.' : 'Progress code ready in the box. Select the code and copy it, or press Export progress again.');
          /* The copy fallback moves the keyboard focus: keep it in the box. */
          if (area && document.activeElement !== area) { try { area.focus({ preventScroll: true }); area.setSelectionRange(0, 0); } catch (err) { /* ignore */ } }
          toast(ok ? 'Progress code copied.' : 'Progress code ready in the box.', { icon: 'copy' });
          return;
        }
        if (t.hasAttribute('data-pconf-load')) {
          if (area) { area.readOnly = false; area.value = ''; area.focus(); }
          if (applyBtn) applyBtn.hidden = false;
          if (box) box.dataset.mode = 'load';
          say('Paste your progress code in the box, then press Import this code.');
          return;
        }
        if (t.hasAttribute('data-pconf-apply')) {
          const data = parseProgressCode(area ? area.value : '');
          if (!data) { say('That code is not valid. Check the whole code and try again. Nothing was changed.', true); return; }
          if (!applyProgressData(data)) { say('The progress could not be saved in this browser.', true); return; }
          say('Progress imported. Your saved data is now the data from that code.');
          toast('Progress imported.', { icon: 'check' });
          return;
        }
        if (t.hasAttribute('data-pconf-clear')) {
          if (area) { area.value = ''; area.readOnly = false; }
          if (applyBtn) applyBtn.hidden = true;
          say('');
        }
      };
      if (box) box.addEventListener('click', onBoxClick);

      /* ---- Tour button: open the 3-step tour again ---- */
      const onTourClick = (event) => {
        if (event.target.closest && event.target.closest('[data-action="open-tour"]')) openTour(0);
      };
      root.addEventListener('click', onTourClick);
      return () => {
        if (box) box.removeEventListener('click', onBoxClick);
        root.removeEventListener('click', onTourClick);
      };
    },
  };
}

/* Every local key this site uses. Clear my local data removes all of them. */
export const LOCAL_KEYS = [
  'flipplayd:site:v1', 'flipplayd:recent:v1', 'flipplayd:theme', 'flipplayd:tour:v1', 'flipplayd:local-events:v1',
  'flipplayd:home-hidden:v1', 'flipplayd:scores:v1', 'flipplayd:accent:v1',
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
