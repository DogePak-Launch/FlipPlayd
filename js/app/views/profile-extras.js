// FlipPlayd — behaviour for the new buttons on your own profile:
// "Share profile" (copies the profile link), "Save progress" (copies a progress code)
// and "Load progress" (takes a code back in, with a short note when the code is bad).

import { toast } from '../toast.js';
import { refresh } from '../router.js';
import { copyToClipboard } from './saved.js';
import { makeProgressCode, parseProgressCode, applyProgressData } from './progress-code.js';

export function profileLink() {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/profile/me`;
}

export function mountProfileExtras(root) {
  const page = root.querySelector('.page--profile') || root;
  const note = page.querySelector('[data-profile-note]');
  const box = page.querySelector('[data-progress-box]');
  const input = page.querySelector('[data-progress-input]');
  const boxNote = page.querySelector('[data-progress-note]');
  let timer = null;

  const say = (text) => {
    if (!note) return;
    note.textContent = text;
    note.hidden = false;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => { note.hidden = true; }, 5000);
  };
  const sayBox = (text, bad = false) => {
    if (!boxNote) return;
    boxNote.textContent = text;
    boxNote.classList.toggle('is-bad', Boolean(bad));
  };

  const onClick = async (event) => {
    const share = event.target.closest('[data-share-profile]');
    if (share) {
      const url = share.dataset.profileUrl || profileLink();
      const ok = await copyToClipboard(url);
      say(ok ? 'Link copied' : 'Link copy failed. Copy it from the address bar.');
      toast(ok ? 'Profile link copied.' : 'Could not copy the link.', { icon: ok ? 'check' : 'alert' });
      return;
    }
    if (event.target.closest('[data-progress-save]')) {
      const code = makeProgressCode();
      if (!code) { say('The progress code could not be made.'); return; }
      const ok = await copyToClipboard(code);
      if (box && input) {
        box.hidden = false;
        box.dataset.mode = 'save';
        input.value = code;
        input.readOnly = true;
        const applyBtn = box.querySelector('[data-progress-apply]');
        if (applyBtn) applyBtn.hidden = true;
      }
      sayBox(ok
        ? 'Progress code copied. Keep it safe and paste it under Load progress to restore your data.'
        : 'Copy the code below and keep it safe.');
      say('Progress code ready');
      toast(ok ? 'Progress code copied.' : 'Progress code ready below.', { icon: 'copy' });
      return;
    }
    if (event.target.closest('[data-progress-load]')) {
      if (!box || !input) return;
      box.hidden = false;
      box.dataset.mode = 'load';
      input.readOnly = false;
      input.value = '';
      const applyBtn = box.querySelector('[data-progress-apply]');
      if (applyBtn) applyBtn.hidden = false;
      sayBox('');
      input.focus();
      return;
    }
    if (event.target.closest('[data-progress-apply]')) {
      const data = parseProgressCode(input ? input.value : '');
      if (!data) {
        sayBox('That code is not valid. Check the whole code and try again. Nothing was changed.', true);
        return;
      }
      if (!applyProgressData(data)) {
        sayBox('The progress could not be saved in this browser.', true);
        return;
      }
      toast('Progress loaded.', { icon: 'check' });
      refresh();
      const freshNote = (root.querySelector('.page--profile') || root).querySelector('[data-profile-note]');
      if (freshNote) { freshNote.textContent = 'Progress loaded'; freshNote.hidden = false; }
      return;
    }
    if (event.target.closest('[data-progress-close]')) {
      if (box) box.hidden = true;
    }
  };

  page.addEventListener('click', onClick);
  return () => {
    page.removeEventListener('click', onClick);
    window.clearTimeout(timer);
  };
}
