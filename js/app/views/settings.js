// FlipPlayd — Settings: account summary, privacy, notifications, appearance, safety.

import {
  icon, esc, avatarHTML, pageHead, getPerson, getCreator, fmtInt, fmtDate,
} from '../ui.js';
import { store, applyThemeFlags } from '../store.js';
import { toast } from '../toast.js';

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

export function settingsView(ctx) {
  const state = ctx.state;
  const s = state.settings;
  const me = getPerson('me', state);
  const blockedPeople = (state.blocked || []).map((id) => getPerson(id, state)).filter(Boolean);
  // getPerson falls back to null for unknown IDs; keep raw list for blocked count honesty.
  const blockedCount = (state.blocked || []).length;
  const creator = getCreator('me', state);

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
    desc: 'Control your profile, privacy and notifications. Every setting on this page is saved in this browser only — account sync and message delivery need a backend.',
    actions: `<a class="btn btn-ghost" href="#/profile/me">${icon('user')} View my profile</a><button class="btn btn-ghost" type="button" data-action="reset-demo">${icon('refresh')} Reset demo data</button>`,
  })}

    <div class="settings-layout">
      <nav class="settings-nav panel" aria-label="Settings sections">
        <a href="#/settings" data-scroll-to="settings-account" class="settings-nav-link is-active" aria-current="true">${icon('user')} Account</a>
        <a href="#/settings" data-scroll-to="settings-privacy" class="settings-nav-link">${icon('shield')} Privacy</a>
        <a href="#/settings" data-scroll-to="settings-notifications" class="settings-nav-link">${icon('bell')} Notifications</a>
        <a href="#/settings" data-scroll-to="settings-appearance" class="settings-nav-link">${icon('palette')} Appearance &amp; demo</a>
        <a href="#/settings" data-scroll-to="settings-safety" class="settings-nav-link">${icon('shield-check')} Safety &amp; support</a>
        <div class="settings-nav-note">${icon('info')} <span>Settings are stored locally under <code>flipplayd:site:v1</code>.</span></div>
      </nav>

      <div class="settings-main">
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
          </div>
          ${switchRow('eventReminders', s.eventReminders, 'Event reminders', 'Planned: an inbox reminder for events you save. Your choice is saved here now.')}
          ${switchRow('creatorUpdates', s.creatorUpdates, 'Creator updates', 'Planned: hear when creators you follow post updates. Your choice is saved here now.')}
          ${switchRow('groupActivity', s.groupActivity, 'Group activity highlights', 'Planned: occasional highlights from groups you joined. Your choice is saved here now.')}
          <div class="inline-note">${icon('info')}<div><strong>Saved preference only.</strong> Push notifications, email digests and parental summaries need notification delivery services. Your notification inbox on this site is demo data and opens from the bell in the header.</div></div>
        </section>

        <section class="panel settings-panel" id="settings-appearance">
          <div class="panel-title-row">
            <div><h2>${icon('palette')} Appearance &amp; demo</h2><p class="panel-sub">FlipPlayd has one signature look: deep navy with fresh green, bright orange, electric blue and purplish blue.</p></div>
          </div>
          <div class="palette-row">
            ${palette.map((c) => `<span class="palette-swatch"><i style="background:${c.hex}"></i><span>${esc(c.name)}</span><small>${c.hex}</small></span>`).join('')}
          </div>
          ${switchRow('reduceMotion', s.reduceMotion, 'Reduce motion', 'Turns off playful bounces, floating badges and animated transitions across the site.')}
          <div class="setting-row">
            <div class="setting-copy"><strong>Local demo data</strong><p>${store.storageOk ? 'Favorites, messages, projects, avatar items and settings are saved in this browser.' : 'Browser storage is unavailable, so changes last only until you close this tab.'}</p></div>
            <button class="btn btn-danger-ghost btn-sm" type="button" data-action="reset-demo">${icon('refresh')} Reset demo data</button>
          </div>
          <div class="setting-row">
            <div class="setting-copy"><strong>What works today?</strong><p>See which features are real local interfaces and which need a backend or the Studio engine.</p></div>
            <button class="btn btn-ghost btn-sm" type="button" data-action="open-info" data-topic="data">${icon('info')} Data &amp; backend status</button>
          </div>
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
        store.update((draft) => { draft.settings[key] = value; });
        if (key === 'reduceMotion') {
          applyThemeFlags(store.state);
          toast(value ? 'Reduced motion is on.' : 'Reduced motion is off.', { icon: 'sparkles' });
        } else {
          toast('Preference saved in this browser.', { icon: 'check' });
        }
      };
      inputs.forEach((input) => input.addEventListener('change', () => onSettingChange(input)));
    },
  };
}
