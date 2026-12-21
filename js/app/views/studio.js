// FlipPlayd Studio — entry page. The full 3D engine is a later development phase;
// this page is honest about what works today (templates, tutorials, drafts) and what does not.

import {
  icon, esc, sectionHead, emptyState, demoTag, fmtInt, compact, timeAgo,
} from '../ui.js';
import {
  TEMPLATES, TUTORIALS, STUDIO_ASSETS, STUDIO_ASSET_MAP, ASSET_CATEGORIES, STUDIO_ROADMAP,
} from '../data/creator.js';
import { store } from '../store.js';
import { projectCardHTML, assetArtHTML, rarityTag } from '../components.js';

const ROADMAP_COLORS = {
  'Ready now': 'green',
  'In development': 'orange',
  'Later phase': 'purple',
};

export function studioView(ctx) {
  const state = ctx.state;
  const projects = state.projects;
  const recent = [...projects].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 3);
  const published = projects.filter((p) => p.status === 'published').length;
  const drafts = projects.filter((p) => p.status === 'draft').length;
  const tutorialDone = TUTORIALS.filter((t) => state.tutorialsDone.includes(t.id)).length;
  const savedAssets = state.savedAssets.length;

  const tiles = [
    { href: '#/creator/projects', icon: 'folder', color: 'green', title: 'My Projects', text: 'Open drafts, published previews and project details.', meta: `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}` },
    { href: '#/studio', scrollTo: 'studio-templates', icon: 'layers', color: 'purple', title: 'Templates', text: 'Start from a ready-made starting point for your genre.', meta: `${TEMPLATES.length} templates` },
    { href: '#/studio', scrollTo: 'studio-tutorials', icon: 'book', color: 'cyan', title: 'Tutorials', text: 'Short lessons on building, testing and sharing safely.', meta: `${tutorialDone} of ${TUTORIALS.length} completed` },
    { href: '#/studio', scrollTo: 'studio-assets', icon: 'box', color: 'orange', title: 'Asset Library', text: 'Your saved building blocks and creator-made packs.', meta: `${savedAssets} saved ${savedAssets === 1 ? 'asset' : 'assets'}` },
  ];

  const html = `
  <div class="page page--studio">
    <section class="studio-hero">
      <div class="studio-hero-copy">
        <span class="eyebrow">${icon('wand')} FLIPPLAYD STUDIO · ENTRY PREVIEW</span>
        <h1>Make your first world.<br><span class="grad-text">The editor engine comes next.</span></h1>
        <p>FlipPlayd Studio is where players become creators. This entry page lets you explore templates, follow tutorials, save an asset library and manage draft projects today. The full 3D editor, playtesting and multiplayer runtime are a separate development phase — and we will not pretend they are here yet.</p>
        <div class="studio-hero-actions">
          <button class="btn btn-primary btn-lg" type="button" data-action="new-project">${icon('plus')} Create New Game</button>
          <button class="btn btn-hero-ghost btn-lg" type="button" data-action="open-projects-picker">${icon('folder')} Open Project</button>
        </div>
        <ul class="studio-hero-points">
          <li>${icon('check')} Works now: templates, tutorials, drafts, updates</li>
          <li>${icon('clock')} In development: 3D world editor &amp; live publishing</li>
        </ul>
      </div>
      <div class="studio-hero-art">
        <div class="studio-canvas-frame">
          <img src="assets/images/studio-canvas.webp" alt="Illustration of a FlipPlayd Studio canvas with floating platforms and build blocks" width="720" height="520" loading="eager" decoding="async" data-fallback="icon:wand">
          <span class="studio-frame-glow"></span>
          <div class="studio-float-badge studio-float-badge--top">${icon('layers')} <span><strong>Template:</strong> Quest World</span></div>
          <div class="studio-float-badge studio-float-badge--bottom">${icon('info')} <span><strong>Preview only:</strong> editor engine in development</span></div>
        </div>
      </div>
    </section>

    <section class="studio-roadmap">
      ${sectionHead('Studio development roadmap', { iconName: 'map', color: '#b9ff4b', subtitle: 'An honest look at what is ready in this preview and what comes in later phases.' })}
      <div class="roadmap-grid">
        ${STUDIO_ROADMAP.map((step, i) => `<div class="panel roadmap-card roadmap-card--${ROADMAP_COLORS[step.status] || 'purple'}">
          <div class="roadmap-card-top"><span class="roadmap-icon">${icon(step.icon)}</span><span class="status-chip status-${step.status === 'Ready now' ? 'published' : (step.status === 'In development' ? 'draft' : 'default')}">${esc(step.status)}</span></div>
          <h3><span>${i + 1}.</span> ${esc(step.title)}</h3>
          <p>${esc(step.desc)}</p>
        </div>`).join('')}
      </div>
    </section>

    <section class="studio-tiles" aria-label="Studio quick links">
      ${tiles.map((t) => `<a class="studio-tile studio-tile--${t.color}" href="${t.href}"${t.scrollTo ? ` data-scroll-to="${t.scrollTo}"` : ''}>
        <span class="studio-tile-icon">${icon(t.icon)}</span>
        <span class="studio-tile-copy"><strong>${esc(t.title)}</strong><small>${esc(t.text)}</small><em>${esc(t.meta)}</em></span>
        <span class="studio-tile-arrow">${icon('arrow-right')}</span>
      </a>`).join('')}
    </section>

    <section class="studio-section" id="studio-recent">
      ${sectionHead('Recent projects', { iconName: 'clock', color: '#2fd8ff', count: projects.length, subtitle: 'Jump back into your latest drafts and published previews.', href: '#/creator/projects', linkLabel: 'All projects' })}
      ${recent.length
    ? `<div class="project-grid">${recent.map((p) => projectCardHTML(p, state, { context: 'studio' })).join('')}</div>`
    : emptyState({ iconName: 'folder', title: 'No projects yet', desc: 'Start from a template below or create a blank project. Your drafts are saved in this browser.', actions: '<button class="btn btn-primary" type="button" data-action="new-project">Create new game</button>' })}
    </section>

    <section class="studio-section" id="studio-templates">
      ${sectionHead('Templates', { iconName: 'layers', color: '#b9ff4b', count: TEMPLATES.length, subtitle: 'Pick a starting point. Templates create a draft project with a fitting structure and tags.' })}
      <div class="template-grid">
        ${TEMPLATES.map((t) => `<article class="template-card">
          <div class="template-cover" style="--ta:${esc(t.colors[0])};--tb:${esc(t.colors[1])}">
            <span class="template-cover-glow"></span>
            <span class="template-cover-icon">${icon(t.icon)}</span>
            <span class="template-difficulty">${esc(t.difficulty)}</span>
            <span class="template-category">${esc(t.category)}</span>
          </div>
          <div class="template-body">
            <h3>${esc(t.name)}</h3>
            <p>${esc(t.desc)}</p>
            <div class="template-foot">
              <span class="template-structured">${icon('layers')} Structured starter</span>
              <button class="btn btn-primary btn-sm" type="button" data-action="new-project" data-template="${esc(t.id)}">${icon('plus')} Use template</button>
            </div>
          </div>
        </article>`).join('')}
      </div>
      <p class="section-fineprint">${icon('info')} Templates create demo draft metadata only. A template does not include a playable world or code until the Studio engine is built.</p>
    </section>

    <section class="studio-section" id="studio-tutorials">
      ${sectionHead('Tutorials', { iconName: 'book', color: '#ff7a3d', count: TUTORIALS.length, subtitle: 'Bite-sized lessons to prepare for the Studio editor. Open a lesson to see its outline.', href: '#/creator/challenges', linkLabel: 'Creator Challenges' })}
      <div class="tutorial-grid">
        ${TUTORIALS.map((t) => {
    const done = state.tutorialsDone.includes(t.id);
    return `<button class="tutorial-card${done ? ' is-done' : ''}" type="button" data-action="open-tutorial" data-id="${esc(t.id)}">
            <span class="tutorial-art" style="--ta:${esc(t.colors[0])};--tb:${esc(t.colors[1])}"><span class="tutorial-art-glow"></span>${icon(t.icon)}</span>
            <span class="tutorial-copy">
              <span class="tutorial-tags"><em>${esc(t.category)}</em><i>${esc(t.level)}</i><i>${icon('clock')} ${t.minutes} min</i></span>
              <strong>${esc(t.title)}</strong>
              <small>${esc(t.desc)}</small>
              <span class="tutorial-foot">${done ? `${icon('check')} Lesson completed (demo)` : `Open lesson ${icon('arrow-right')}`}</span>
            </span>
          </button>`;
  }).join('')}
      </div>
    </section>

    <section class="studio-section" id="studio-assets">
      ${sectionHead('Asset Library', { iconName: 'box', color: '#2fd8ff', count: STUDIO_ASSETS.length, subtitle: 'Preview building blocks for future worlds. Saved assets appear here and stay in this browser.', href: '#/marketplace?tab=assets', linkLabel: 'Asset Marketplace' })}
      <div class="studio-assets-toolbar panel panel--flat" data-tab-scope>
        <div class="filter-chips" role="group" aria-label="Filter assets by category">
          ${ASSET_CATEGORIES.map((cat, i) => `<button class="chip${i === 0 ? ' is-active' : ''}" type="button" data-asset-cat="${esc(cat)}" aria-pressed="${i === 0}">${esc(cat)}</button>`).join('')}
        </div>
        <label class="search-field search-field--sm">
          <span class="sr-only">Search asset library</span>
          ${icon('search')}
          <input class="input" type="search" id="studio-asset-search" placeholder="Search assets…" autocomplete="off">
        </label>
      </div>
      <div class="asset-lib-grid" id="studio-asset-grid">
        ${STUDIO_ASSETS.map((a) => {
    const saved = state.savedAssets.includes(a.id);
    return `<article class="asset-lib-card${saved ? ' is-saved' : ''}" data-asset-card="${esc(a.id)}" data-category="${esc(a.category)}" data-name="${esc(a.name.toLowerCase())} ${esc(a.category.toLowerCase())}">
            <div class="asset-lib-art">${assetArtHTML(a, 'lg')}${saved ? `<span class="asset-saved-badge">${icon('check')} In library</span>` : ''}</div>
            <div class="asset-lib-body">
              <div class="asset-lib-head"><h3>${esc(a.name)}</h3>${a.price === 0 ? '<span class="rarity-chip rarity-free">Free</span>' : `<span class="rarity-chip rarity-rare">${icon('coin')} ${fmtInt(a.price)}</span>`}</div>
              <p>${esc(a.desc)}</p>
              <div class="asset-lib-meta"><span>${icon('box')} ${esc(a.category)}</span><span>${icon('download')} ${compact(a.downloads)} (demo)</span><span>${esc(a.size)}</span></div>
              <div class="asset-lib-foot">
                ${saved
    ? `<span class="status-chip status-published">${icon('check')} Saved in library</span>`
    : `<button class="btn btn-primary btn-sm" type="button" data-action="get-asset" data-id="${esc(a.id)}">${icon(a.price === 0 ? 'download' : 'coin')} ${a.price === 0 ? 'Add to library' : `Get for ${fmtInt(a.price)}`}</button>`}
                <button class="btn btn-ghost btn-sm" type="button" data-action="open-info" data-topic="data" aria-label="About asset compatibility">${icon('info')} Info</button>
              </div>
            </div>
          </article>`;
  }).join('')}
      </div>
      <div class="empty-state" id="studio-asset-empty" hidden>
        <span class="empty-icon">${icon('search')}</span>
        <h3>No assets match those filters</h3>
        <p>Try another category or a shorter search word.</p>
        <button class="btn btn-ghost btn-sm" type="button" id="studio-asset-reset">${icon('refresh')} Clear filters</button>
      </div>
    </section>

    <section class="studio-cta">
      <div>
        <span class="eyebrow">${icon('rocket')} READY TO START?</span>
        <h2>Turn an idea into a draft project today.</h2>
        <p>Pick a template, name your world and save it to your workspace. When the Studio editor phase arrives, your project list will be ready for it.</p>
      </div>
      <div class="studio-cta-actions">
        <button class="btn btn-primary btn-lg" type="button" data-action="new-project">${icon('plus')} Create New Game</button>
        <a class="btn btn-hero-ghost btn-lg" href="#/creator">${icon('chart')} Creator Dashboard</a>
      </div>
    </section>
  </div>`;

  return {
    title: 'FlipPlayd Studio', html,
    mount(root) {
      const grid = root.querySelector('#studio-asset-grid');
      if (!grid) return;
      const empty = root.querySelector('#studio-asset-empty');
      const search = root.querySelector('#studio-asset-search');
      const chips = Array.from(root.querySelectorAll('[data-asset-cat]'));
      const reset = root.querySelector('#studio-asset-reset');
      const cards = Array.from(grid.querySelectorAll('[data-asset-card]'));
      let activeCat = 'All';
      let query = '';

      const apply = () => {
        let visible = 0;
        cards.forEach((card) => {
          const matchCat = activeCat === 'All' || card.dataset.category === activeCat;
          const matchQuery = !query || (card.dataset.name || '').includes(query);
          const show = matchCat && matchQuery;
          card.hidden = !show;
          if (show) visible += 1;
        });
        if (empty) empty.hidden = visible !== 0;
        grid.hidden = visible === 0;
      };
      chips.forEach((chip) => chip.addEventListener('click', () => {
        activeCat = chip.dataset.assetCat || 'All';
        chips.forEach((c) => { c.classList.toggle('is-active', c === chip); c.setAttribute('aria-pressed', String(c === chip)); });
        apply();
      }));
      if (search) search.addEventListener('input', () => { query = search.value.trim().toLowerCase(); apply(); });
      if (reset) reset.addEventListener('click', () => {
        activeCat = 'All'; query = '';
        if (search) search.value = '';
        chips.forEach((c, i) => { c.classList.toggle('is-active', i === 0); c.setAttribute('aria-pressed', String(i === 0)); });
        apply();
        if (search) search.focus();
      });
    },
  };
}
