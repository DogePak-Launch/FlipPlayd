// FlipPlayd — display name saved in flipplayd:site:v1 under profile.name.
// Default name is "You". The profile heading, avatar menu, new reviews and new tips
// read this value. The old user.displayName field stays in step for older pages.

import { store } from '../store.js';

export const PROFILE_NAME_MAX = 24;

export function cleanProfileName(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, PROFILE_NAME_MAX);
}

/* The saved display name. Missing or bad data gives "You". */
export function readProfileName(state = store.state) {
  const profile = state && state.profile;
  const name = profile && typeof profile.name === 'string' ? cleanProfileName(profile.name) : '';
  return name || 'You';
}

/* Save a new display name. Returns the clean name, or '' when it was empty. */
export function saveProfileName(value) {
  const name = cleanProfileName(value);
  if (!name) return '';
  store.update((draft) => {
    if (!draft.profile || typeof draft.profile !== 'object' || Array.isArray(draft.profile)) draft.profile = {};
    draft.profile.name = name;
    if (draft.user && typeof draft.user === 'object') draft.user.displayName = name;
  });
  return name;
}
