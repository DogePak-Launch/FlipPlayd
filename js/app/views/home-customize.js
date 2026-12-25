// FlipPlayd — Customize Home page (#/customize).
// Shows every Home row in its saved order. Move a row up or down, hide it or show it again,
// or reset all rows. The order and hidden list are saved in flipplayd:home:v1 (home-rows.js).

import { icon, esc, pageHead } from '../ui.js';
import { toast } from '../toast.js';
import { refresh } from '../router.js';
import {
  HOME_ROWS, readHomeConfig, moveRow, hideRow, showRow, resetHomeRows, labelForRow,
} from './home-rows.js';

export function customizeHomeView() {
  const cfg = readHomeConfig();
  const hiddenCount = cfg.hidden.length;
  const rows = cfg.order.map((id, index) => {
    const row = HOME_ROWS.find((r) => r.id === id) || { id, label: id };
    const hidden = cfg.hidden.includes(id);
    const first = index === 0;
    const last = index === cfg.order.length - 1;
    return `
      <li class="cz-row${hidden ? ' is-hidden' : ''}" data-cz-row="${esc(id)}" data-cz-index="${index}">
        <span class="cz-move">
          <button class="cz-btn" type="button" data-cz-up="${esc(id)}" aria-label="Move ${esc(row.label)} up" title="Move up"${first ? ' disabled aria-disabled="true"' : ''}>${icon('arrow-up')}</button>
          <button class="cz-btn" type="button" data-cz-down="${esc(id)}" aria-label="Move ${esc(row.label)} down" title="Move down"${last ? ' disabled aria-disabled="true"' : ''}>${icon('arrow-down')}</button>
        </span>
        <span class="cz-num" aria-hidden="true">${index + 1}</span>
        <span class="cz-name">${esc(row.label)}${hidden ? '<small class="cz-hidden-tag">Hidden</small>' : ''}</span>
        <span class="cz-actions">
          <button class="cz-hide${hidden ? ' is-hidden' : ''}" type="button" data-cz-hide="${esc(id)}" aria-pressed="${hidden}">${icon(hidden ? 'eye' : 'eye-off')}<span>${hidden ? 'Show' : 'Hide'}</span></button>
        </span>
      </li>`;
  }).join('');

  const html = `
  <div class="page page--customize">
    ${pageHead({
    eyebrow: `${icon('sliders')} CUSTOMIZE HOME`,
    title: 'Set up your Home rows.',
    desc: 'Move a row up or down, or hide it. Home shows your rows in this order and skips hidden rows. The order is saved in this browser.',
    actions: `<button class="btn btn-ghost" type="button" data-cz-reset>${icon('refresh')} Reset rows</button><a class="btn btn-primary" href="#/home">${icon('home')} Back to Home</a>`,
  })}
    <p class="cz-summary" data-cz-summary>${cfg.order.length} rows · ${hiddenCount} hidden</p>
    <ol class="panel cz-list" data-cz-list>${rows}</ol>
    <p class="section-fineprint">${icon('info')} Home keeps every row and your saved data. Hidden rows still work: press “Show hidden rows” on Home, or press Show here.</p>
  </div>`;

  return {
    title: 'Customize Home', html,
    mount(root) {
      const onClick = (event) => {
        const t = event.target && event.target.closest ? event.target.closest('[data-cz-up], [data-cz-down], [data-cz-hide], [data-cz-reset]') : null;
        if (!t || t.disabled) return;
        event.preventDefault();
        if (t.hasAttribute('data-cz-reset')) {
          resetHomeRows();
          toast('Home rows are back in the default order.', { icon: 'refresh' });
          refresh({ scroll: false, preserveFocus: false });
          return;
        }
        const id = t.dataset.czUp || t.dataset.czDown || t.dataset.czHide;
        if (t.dataset.czUp) moveRow(id, -1);
        else if (t.dataset.czDown) moveRow(id, 1);
        else {
          const cfg = readHomeConfig();
          if (cfg.hidden.includes(id)) { showRow(id); toast(`${labelForRow(id)} is shown on Home again.`, { icon: 'eye' }); }
          else { hideRow(id); toast(`${labelForRow(id)} is hidden on Home.`, { icon: 'eye-off' }); }
        }
        refresh({ scroll: false, preserveFocus: false });
      };
      if (root && root.addEventListener) root.addEventListener('click', onClick);
      return () => { if (root && root.removeEventListener) root.removeEventListener('click', onClick); };
    },
  };
}
