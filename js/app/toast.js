// FlipPlayd — lightweight toast notifications.

import { icon } from './icons.js';

function escapeToast(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function toast(message, opts = {}) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const type = opts.type || 'success';
  const iconName = opts.icon || (type === 'error' ? 'alert' : (type === 'info' ? 'info' : 'check'));
  const el = document.createElement('div');
  el.className = `toast-item toast-${type}`;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = `<span class="toast-icon">${icon(iconName)}</span><span class="toast-text">${escapeToast(message)}</span>`;
  root.appendChild(el);
  window.requestAnimationFrame(() => el.classList.add('is-visible'));
  window.setTimeout(() => {
    el.classList.remove('is-visible');
    window.setTimeout(() => el.remove(), 260);
  }, opts.duration || 3400);
  while (root.children.length > 3) root.firstElementChild.remove();
}
