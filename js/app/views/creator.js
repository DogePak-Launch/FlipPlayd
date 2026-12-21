// FlipPlayd — Creator Dashboard, project management, analytics preview and challenges.

import {
  icon, esc, getPerson, getCreator, avatarHTML, sectionHead, pageHead, emptyState, demoTag, compact, fmtInt, fmtDate, timeAgo, shiftDays,
} from '../ui.js';
import { CHALLENGES, CREATOR_ACTIVITY, TEMPLATES } from '../data/creator.js';
import { GAMES } from '../data/games.js';
import { store } from '../store.js';
import { navigate } from '../router.js';
import {
  creatorNavHTML, projectCardHTML, challengeCardHTML, creatorCardHTML,
} from '../components.js';

/* ------------------------------------------------------------------ Dashboard */

export function creatorDashboardView(ctx) {
  const state = ctx.state;
  const me = getCreator('me', state);
  const projects = state.projects;
  const published = projects.filter((p) => p.status === 'published');
  const drafts = projects.filter((p) => p.status !== 'published');
  const totalPlays = published.reduce((sum, p) => sum + ((p.analytics && p.analytics.plays) || 0), 0);
  const totalFavs = published.reduce((sum, p) => sum + ((p.analytics && p.analytics.favorites) || 0), 0);
  const rated = published.filter((p) => p.analytics && p.analytics.rating != null);
  const avgRating = rated.length ? rated.reduce((sum, p) => sum + p.analytics.rating, 0) / rated.length : null;
  const followers = me.followers + state.follows.length * 3;
  const spotlight = CHALLENGES.find((c) => c.featured) || CHALLENGES[0];
  const joinedCount = state.joinedChallenges.length;

  const stats = [
    { icon: 'play', color: 'green', value: compact(totalPlays), label: 'Demo plays', sub: `${published.length} published ${published.length === 1 ? 'project' : 'projects'} · sample data` },
    { icon: 'star', color: 'orange', value: avgRating != null ? avgRating.toFixed(1) : '—', label: 'Average rating', sub: avgRating != null ? 'From demo player ratings' : 'No rated projects yet' },
    { icon: 'heart', color: 'pink', value: compact(totalFavs), label: 'Favorites', sub: 'Sample player favorites' },
    { icon: 'globe', color: 'cyan', value: `${published.length} / ${projects.length}`, label: 'Published previews', sub: `${drafts.length} draft ${drafts.length === 1 ? 'project' : 'projects'} in progress` },
    { icon: 'users', color: 'purple', value: fmtInt(followers), label: 'Followers', sub: 'Demo creator profile' },
  ];

  const html = `
  <div class="page page--creator">
    ${pageHead({
    eyebrow: 'CREATOR DASHBOARD',
    title: `Welcome back, ${esc(state.user.displayName)}.`,
    desc: 'Your workspace for projects, updates, challenges and analytics. Figures on this page are sample data until the creator backend and game runtime are connected.',
    actions: `<a class="btn btn-ghost" href="#/studio">${icon('wand')} Open Studio</a><button class="btn btn-primary" type="button" data-action="new-project">${icon('plus')} New project</button>`,
  })}
    ${creatorNavHTML('dashboard')}

    <div class="creator-stats">
      ${stats.map((s) => `<div class="panel creator-stat"><span class="creator-stat-icon creator-stat-icon--${s.color}">${icon(s.icon)}</span><div><small>${esc(s.label)}</small><strong>${esc(s.value)}</strong><span>${esc(s.sub)}</span></div></div>`).join('')}
    </div>

    <div class="creator-layout">
      <div class="creator-main">
        <section class="creator-section">
          ${sectionHead('My Creations', { iconName: 'folder', color: '#b9ff4b', count: projects.length, subtitle: 'Drafts and published previews in your local workspace.', href: '#/creator/projects', linkLabel: 'Manage projects' })}
          ${projects.length
    ? `<div class="project-grid">${projects.map((p) => projectCardHTML(p, state, { context: 'dashboard' })).join('')}</div>`
    : emptyState({ iconName: 'folder', title: 'No projects yet', desc: 'Start from a template in FlipPlayd Studio. Your draft will appear here with tools for updates and publishing previews.', actions: '<a class="btn btn-primary" href="#/studio">Explore Studio templates</a><button class="btn btn-ghost" type="button" data-action="new-project">Create new game</button>' })}
        </section>

        <section class="creator-section">
          ${sectionHead('Publishing pipeline preview', { iconName: 'upload', color: '#2fd8ff', subtitle: 'What happens between a draft idea and a live experience.' })}
          <div class="pipeline-steps">
            <div class="pipeline-step is-ready"><span>1</span><div><strong>Draft in workspace</strong><small>Ready now · saved in this browser</small></div></div>
            <div class="pipeline-step is-ready"><span>2</span><div><strong>Post updates</strong><small>Ready now · demo update notes</small></div></div>
            <div class="pipeline-step is-ready"><span>3</span><div><strong>Publish preview</strong><small>Ready now · local demo status</small></div></div>
            <div class="pipeline-step"><span>4</span><div><strong>Live catalog listing</strong><small>Needs Studio engine, hosting &amp; review</small></div></div>
          </div>
        </section>
      </div>

      <aside class="creator-side">
        <section class="panel creator-mini-profile">
          <div class="creator-mini-head">
            ${avatarHTML(me, 'lg')}
            <div><strong>${esc(me.name)}</strong><small>@${esc(me.handle)} · Rising creator</small><span class="status-chip status-soft">${icon('sparkles')} Preview workspace</span></div>
          </div>
          <p>${esc(me.bio)}</p>
          <div class="creator-side-stats">
            <span><strong>${fmtInt(followers)}</strong><small>followers (demo)</small></span>
            <span><strong>${projects.length}</strong><small>projects</small></span>
            <span><strong>${joinedCount}</strong><small>challenges joined</small></span>
          </div>
          <div class="side-btn-row">
            <a class="btn btn-ghost btn-sm" href="#/creators/me">${icon('user')} Creator profile</a>
            <button class="btn btn-ghost btn-sm" type="button" data-action="share-page">${icon('share')} Share</button>
          </div>
        </section>

        <section class="panel creator-side-panel">
          <div class="panel-title-row"><h2>${icon('zap')} Quick actions</h2></div>
          <div class="quick-links">
            <button class="quick-link" type="button" data-action="new-project"><span class="quick-link-icon">${icon('plus')}</span><span><strong>Create new game</strong><small>Start from a template</small></span>${icon('chevron-right')}</button>
            <a class="quick-link" href="#/creator/projects"><span class="quick-link-icon">${icon('folder')}</span><span><strong>My Creations</strong><small>Drafts &amp; published previews</small></span>${icon('chevron-right')}</a>
            <a class="quick-link" href="#/creator/analytics"><span class="quick-link-icon">${icon('chart')}</span><span><strong>Game Analytics</strong><small>Sample charts &amp; insights</small></span>${icon('chevron-right')}</a>
            <a class="quick-link" href="#/marketplace?tab=assets"><span class="quick-link-icon">${icon('box')}</span><span><strong>Asset Marketplace</strong><small>Creator-made building blocks</small></span>${icon('chevron-right')}</a>
            <button class="quick-link" type="button" data-action="open-info" data-topic="data"><span class="quick-link-icon">${icon('info')}</span><span><strong>Publishing guide</strong><small>What live publishing needs</small></span>${icon('chevron-right')}</button>
          </div>
        </section>

        <section class="panel creator-side-panel challenge-spotlight">
          <div class="panel-title-row"><h2>${icon('trophy')} Creator Challenge</h2><a class="see-all" href="#/creator/challenges">All ${icon('arrow-right')}</a></div>
          <div class="challenge-spotlight-banner" style="--ch-a:${esc(spotlight.colors[0])};--ch-b:${esc(spotlight.colors[1])}">
            <span class="challenge-spotlight-icon">${icon(spotlight.icon)}</span>
            <div><small>${icon('calendar')} ${esc(spotlight.dates)}</small><strong>${esc(spotlight.title)}</strong></div>
          </div>
          <p>${esc(spotlight.theme)}</p>
          <div class="challenge-spotlight-meta">${icon('trophy')} <span>${esc(spotlight.prize)}</span></div>
          <div class="side-btn-row">
            <button class="btn btn-primary btn-sm" type="button" data-action="open-challenge" data-id="${esc(spotlight.id)}">View challenge</button>
            <a class="btn btn-ghost btn-sm" href="#/creator/challenges">Open challenges</a>
          </div>
        </section>

        <section class="panel creator-side-panel">
          <div class="panel-title-row"><h2>${icon('chart')} Recent activity</h2><span class="demo-tag">Sample</span></div>
          <ul class="activity-list">
            ${CREATOR_ACTIVITY.map((a) => `<li><span class="activity-icon" style="--ac:#b9ff4b">${icon(a.icon)}</span><div><strong>${esc(a.text)}</strong><small>${esc(timeAgo(a.at))} · demo activity</small></div></li>`).join('')}
          </ul>
        </section>
      </aside>
    </div>
  </div>`;

  return { title: 'Creator Dashboard', html };
}

/* ------------------------------------------------------------------ My Creations / Projects */

function projectPanel(projectList, state, emptyTitle, emptyText) {
  if (!projectList.length) {
    return emptyState({
      iconName: 'folder', title: emptyTitle, desc: emptyText,
      actions: '<button class="btn btn-primary" type="button" data-action="new-project">Create a new project</button><a class="btn btn-ghost" href="#/studio">Explore templates</a>',
    });
  }
  return `<div class="project-grid">${projectList.map((p) => projectCardHTML(p, state, { context: 'projects' })).join('')}</div>`;
}

export function creatorProjectsView(ctx) {
  const state = ctx.state;
  const projects = state.projects;
  const published = projects.filter((p) => p.status === 'published');
  const drafts = projects.filter((p) => p.status !== 'published');
  const active = ['all', 'published', 'drafts'].includes(ctx.query.tab) ? ctx.query.tab : 'all';

  const html = `
  <div class="page page--creator">
    ${pageHead({
    eyebrow: 'CREATOR DASHBOARD · MY CREATIONS',
    title: 'Projects, drafts and published previews.',
    desc: 'Organise every idea in one workspace. Edit details, post demo updates, preview publishing and delete drafts — all saved in this browser.',
    actions: `<a class="btn btn-ghost" href="#/studio">${icon('wand')} Open Studio</a><button class="btn btn-primary" type="button" data-action="new-project">${icon('plus')} New project</button>`,
  })}
    ${creatorNavHTML('projects')}
    <div class="inline-note">${icon('info')}<div><strong>Demo workspace.</strong> Projects, updates and published previews live only in this browser. Uploading a real game, moderation review and live catalogs need the Studio engine and publishing backend.</div></div>

    <div data-tab-scope>
      <div class="tabs" role="tablist" aria-label="Project filters" data-tabs="projects">
        <button class="tab${active === 'all' ? ' is-active' : ''}" type="button" role="tab" id="prtab-all" aria-selected="${active === 'all'}" aria-controls="prpanel-all" data-tab="all" tabindex="${active === 'all' ? '0' : '-1'}">All projects <span class="tab-count">${projects.length}</span></button>
        <button class="tab${active === 'published' ? ' is-active' : ''}" type="button" role="tab" id="prtab-published" aria-selected="${active === 'published'}" aria-controls="prpanel-published" data-tab="published" tabindex="${active === 'published' ? '0' : '-1'}">Published <span class="tab-count">${published.length}</span></button>
        <button class="tab${active === 'drafts' ? ' is-active' : ''}" type="button" role="tab" id="prtab-drafts" aria-selected="${active === 'drafts'}" aria-controls="prpanel-drafts" data-tab="drafts" tabindex="${active === 'drafts' ? '0' : '-1'}">Draft projects <span class="tab-count">${drafts.length}</span></button>
      </div>
      <div class="tab-panels">
        <div class="tab-panel" id="prpanel-all" role="tabpanel" aria-labelledby="prtab-all" data-panel="all" data-panels="projects" ${active === 'all' ? '' : 'hidden'}>
          ${projectPanel(projects, state, 'No projects yet', 'Start with a template from FlipPlayd Studio and save your first draft project.')}
        </div>
        <div class="tab-panel" id="prpanel-published" role="tabpanel" aria-labelledby="prtab-published" data-panel="published" data-panels="projects" ${active === 'published' ? '' : 'hidden'}>
          ${projectPanel(published, state, 'No published previews yet', 'Publish a draft from the All projects tab to preview how published games appear in your workspace. Live catalog publishing is not connected yet.')}
        </div>
        <div class="tab-panel" id="prpanel-drafts" role="tabpanel" aria-labelledby="prtab-drafts" data-panel="drafts" data-panels="projects" ${active === 'drafts' ? '' : 'hidden'}>
          ${projectPanel(drafts, state, 'No draft projects', 'Drafts are works in progress. Create a new project from a template to get started.')}
        </div>
      </div>
    </div>
  </div>`;

  return { title: 'My Creations', html };
}

/* ------------------------------------------------------------------ Analytics preview */

function buildSeries(base, points, seed, spanDays) {
  const out = [];
  for (let i = 0; i < points; i += 1) {
    const t = points === 1 ? 1 : i / (points - 1);
    const wave = 0.68 + 0.18 * Math.sin(i * 1.07 + seed) + 0.1 * Math.sin(i * 2.31 + seed * 0.6) + 0.34 * t;
    const value = Math.max(1, Math.round((base / points) * (0.55 + wave * 0.7)));
    const daysBack = Math.round(spanDays - t * spanDays);
    const date = new Date(Date.now() - daysBack * 86400000);
    const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    out.push({ value, label });
  }
  return out;
}

function smoothLine(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M${points[0].x} ${points[0].y}`;
  let d = `M${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x} ${p2.y}`;
  }
  return d;
}

const RANGE_META = {
  '7d': { label: 'Last 7 days', points: 7, span: 7, factor: 0.22, visitsFactor: 0.24, session: 0.9, followers: 0.15 },
  '30d': { label: 'Last 30 days', points: 12, span: 30, factor: 1, visitsFactor: 1.05, session: 1, followers: 0.55 },
  '90d': { label: 'Last 90 days', points: 12, span: 90, factor: 2.65, visitsFactor: 2.8, session: 1.08, followers: 1 },
};

function analyticsBodyHTML(project, range, seed) {
  const meta = RANGE_META[range] || RANGE_META['30d'];
  const a = project.analytics || {};
  const published = project.status === 'published';
  const basePlays = Math.max(60, Math.round(((a.plays && a.plays > 0) ? a.plays : 420) * meta.factor));
  const series = buildSeries(basePlays, meta.points, seed, meta.span);
  const totalPlays = series.reduce((sum, p) => sum + p.value, 0);
  const maxVal = Math.max(...series.map((p) => p.value));
  const yMaxRaw = maxVal * 1.2;
  const magnitude = Math.pow(10, Math.floor(Math.log10(Math.max(10, yMaxRaw))));
  const step = Math.ceil(yMaxRaw / 4 / (magnitude / 2 || 1)) * (magnitude / 2 || 1);
  const yMax = Math.max(step * 4, 10);
  const W = 760; const H = 270; const padL = 50; const padR = 18; const padT = 22; const padB = 36;
  const innerW = W - padL - padR; const innerH = H - padT - padB;
  const points = series.map((p, i) => ({ x: padL + (series.length === 1 ? innerW / 2 : (i / (series.length - 1)) * innerW), y: padT + innerH - (p.value / yMax) * innerH, ...p }));
  const linePath = smoothLine(points);
  const areaPath = `${linePath} L${points[points.length - 1].x} ${padT + innerH} L${points[0].x} ${padT + innerH} Z`;
  const ticks = [0, 1, 2, 3, 4].map((i) => Math.round((yMax / 4) * i));
  const visits = Math.round(totalPlays * (1.7 + (meta.visitsFactor - 1)));
  const favs = Math.round(Math.max(1, (a.favorites || 12) * meta.factor * 0.52));
  const avgSession = (a.avgSession ? a.avgSession * meta.session : (published ? 9.8 * meta.session : 7.4 * meta.session));
  const completion = Math.round(Math.min(96, (a.completion || (published ? 62 : 48)) + (range === '7d' ? 3 : 0)));
  const followersGained = Math.max(1, Math.round(Math.max(4, (a.followersGained || 9)) * meta.followers));
  const rating = a.rating != null ? Number(a.rating).toFixed(1) : '—';
  const change = (8 + (seed % 9) + (range === '90d' ? 7 : 0)).toFixed(1);

  const sources = [
    { label: 'Browse & Discover', pct: 38 + (seed % 4), color: '#b9ff4b' },
    { label: 'Search', pct: 24, color: '#2fd8ff' },
    { label: 'Friends & Parties', pct: 19 - (seed % 3), color: '#ff7a3d' },
    { label: 'Creator profile', pct: 11, color: '#7c6cff' },
    { label: 'Collections & Events', pct: 8, color: '#ff5fa2' },
  ];
  const regions = [
    { label: 'Europe West', pct: 44, color: '#2fd8ff' },
    { label: 'US East', pct: 31, color: '#b9ff4b' },
    { label: 'Asia East', pct: 18, color: '#7c6cff' },
    { label: 'Other regions', pct: 7, color: '#ff7a3d' },
  ];
  const devices = [
    { label: 'Web browser', pct: 46, color: '#2fd8ff' },
    { label: 'Chromebook', pct: 22, color: '#b9ff4b' },
    { label: 'Tablet', pct: 18, color: '#7c6cff' },
    { label: 'Mobile', pct: 14, color: '#ff7a3d' },
  ];

  const kpis = [
    { icon: 'play', color: 'green', label: 'Demo plays', value: compact(totalPlays), note: `${change}% vs previous period · sample` },
    { icon: 'eye', color: 'cyan', label: 'Visits', value: compact(visits), note: 'Project page views · sample' },
    { icon: 'clock', color: 'purple', label: 'Avg. session', value: `${avgSession.toFixed(1)}m`, note: 'Sample engagement metric' },
    { icon: 'heart', color: 'pink', label: 'Favorites', value: compact(favs), note: 'Added in this period · sample' },
    { icon: 'check', color: 'orange', label: 'Completion', value: `${completion}%`, note: 'Players reaching the end · sample' },
    { icon: 'users', color: 'green', label: 'Followers gained', value: `+${fmtInt(followersGained)}`, note: 'Creator profile follows · sample' },
    { icon: 'star', color: 'orange', label: 'Rating', value: rating, note: rating === '—' ? 'No ratings in demo data' : 'Average demo rating' },
  ];

  return `
  <div class="creator-stats creator-stats--kpis">
    ${kpis.map((k) => `<div class="panel creator-stat"><span class="creator-stat-icon creator-stat-icon--${k.color}">${icon(k.icon)}</span><div><small>${esc(k.label)}</small><strong>${esc(k.value)}</strong><span>${esc(k.note)}</span></div></div>`).join('')}
  </div>

  <section class="panel analytics-chart-panel">
    <div class="panel-title-row">
      <div><h2>${icon('chart')} Demo plays over time</h2><p class="panel-sub">${esc(meta.label)} · ${published ? 'sample analytics for a published preview' : 'simulated preview data for a draft project'}</p></div>
      <span class="demo-tag">Sample analytics</span>
    </div>
    <div class="chart-wrap">
      <svg class="analytics-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart of sample demo plays: ${series.map((p) => `${p.label}: ${p.value}`).join(', ')}">
        <defs>
          <linearGradient id="analytics-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#b9ff4b" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#b9ff4b" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="analytics-line" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#2fd8ff"/>
            <stop offset="55%" stop-color="#b9ff4b"/>
            <stop offset="100%" stop-color="#ffb84d"/>
          </linearGradient>
        </defs>
        ${ticks.map((tick) => {
    const y = padT + innerH - (tick / yMax) * innerH;
    return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="rgba(166,176,212,0.14)" stroke-dasharray="4 6"/><text x="${padL - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="chart-axis-text">${compact(tick)}</text>`;
  }).join('')}
        <line x1="${padL}" y1="${padT + innerH}" x2="${W - padR}" y2="${padT + innerH}" stroke="rgba(166,176,212,0.28)"/>
        <path d="${areaPath}" fill="url(#analytics-area)"/>
        <path d="${linePath}" fill="none" stroke="url(#analytics-line)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
        ${points.map((p, i) => `<g><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${i === points.length - 1 ? 6 : 4.2}" fill="#0b1230" stroke="${i === points.length - 1 ? '#ffb84d' : '#b9ff4b'}" stroke-width="3"><title>${esc(p.label)}: ${fmtInt(p.value)} demo plays (sample)</title></circle>${i % 2 === 0 || i === points.length - 1 ? `<text x="${p.x.toFixed(1)}" y="${H - 10}" text-anchor="middle" class="chart-axis-text">${esc(p.label)}</text>` : ''}</g>`).join('')}
      </svg>
    </div>
    <p class="section-fineprint">${icon('info')} Charts, totals and percentages are generated sample values for interface preview. They are not measured from live players.</p>
  </section>

  <div class="analytics-lower">
    <section class="panel analytics-breakdown">
      <h3>${icon('compass')} Traffic sources</h3>
      ${sources.map((s) => `<div class="breakdown-row"><span>${esc(s.label)}</span><div class="bar"><i style="width:${s.pct}%;background:${s.color}"></i></div><strong>${s.pct}%</strong></div>`).join('')}
      <p class="section-fineprint">Sample attribution data.</p>
    </section>
    <section class="panel analytics-breakdown">
      <h3>${icon('globe')} Top regions</h3>
      ${regions.map((s) => `<div class="breakdown-row"><span>${esc(s.label)}</span><div class="bar"><i style="width:${s.pct}%;background:${s.color}"></i></div><strong>${s.pct}%</strong></div>`).join('')}
      <p class="section-fineprint">Sample regional data. Real regions come from server connections.</p>
    </section>
    <section class="panel analytics-breakdown">
      <h3>${icon('browser')} Devices</h3>
      <div class="device-stack" role="img" aria-label="Sample device split: ${devices.map((d) => `${d.label} ${d.pct}%`).join(', ')}">
        ${devices.map((d) => `<i style="width:${d.pct}%;background:${d.color}" title="${esc(d.label)} ${d.pct}%"></i>`).join('')}
      </div>
      <ul class="device-legend">${devices.map((d) => `<li><i style="background:${d.color}"></i><span>${esc(d.label)}</span><strong>${d.pct}%</strong></li>`).join('')}</ul>
      <p class="section-fineprint">Sample device mix across web, Chromebook, tablet and mobile.</p>
    </section>
  </div>`;
}

export function analyticsView(ctx) {
  const state = ctx.state;
  const projects = state.projects;
  if (!projects.length) {
    return {
      title: 'Game Analytics',
      html: `<div class="page page--creator">
        ${pageHead({ eyebrow: 'CREATOR DASHBOARD · GAME ANALYTICS', title: 'Game Analytics', desc: 'Understand how players find and enjoy your worlds. This preview uses sample data.' })}
        ${creatorNavHTML('analytics')}
        ${emptyState({ iconName: 'chart', title: 'No projects to analyse yet', desc: 'Create a demo project first, then open Analytics to explore the sample charts and metrics.', actions: '<button class="btn btn-primary" type="button" data-action="new-project">Create a project</button><a class="btn btn-ghost" href="#/studio">Open Studio</a>' })}
      </div>`,
    };
  }
  const selected = projects.find((p) => p.id === ctx.query.project) || projects[0];
  const range = ['7d', '30d', '90d'].includes(ctx.query.range) ? ctx.query.range : '30d';
  const seed = (selected.title.length + selected.version.length) % 11;

  const html = `
  <div class="page page--creator">
    ${pageHead({
    eyebrow: 'CREATOR DASHBOARD · GAME ANALYTICS',
    title: 'Game Analytics',
    desc: 'See how players find, play and enjoy your worlds. Every number and chart here is sample data for interface preview until the game runtime and analytics pipeline are connected.',
    actions: `<a class="btn btn-ghost" href="#/creator/projects">${icon('folder')} My Creations</a><button class="btn btn-primary" type="button" data-action="update-project" data-id="${esc(selected.id)}">${icon('megaphone')} Post an update</button>`,
  })}
    ${creatorNavHTML('analytics')}
    <div class="analytics-toolbar panel panel--flat">
      <label class="analytics-select"><span>${icon('folder')} Project</span>
        <select class="input input-select" id="analytics-project" aria-label="Choose project to analyse">
          ${projects.map((p) => `<option value="${esc(p.id)}" ${p.id === selected.id ? 'selected' : ''}>${esc(p.title)} ${p.status === 'published' ? '· Published demo' : '· Draft'}</option>`).join('')}
        </select>
      </label>
      <div class="range-group" role="group" aria-label="Time range">
        ${Object.entries(RANGE_META).map(([key, m]) => `<button class="range-btn${key === range ? ' is-active' : ''}" type="button" data-range="${key}" aria-pressed="${key === range}">${key === '7d' ? '7 days' : (key === '30d' ? '30 days' : '90 days')}</button>`).join('')}
      </div>
      <span class="status-chip ${selected.status === 'published' ? 'status-published' : 'status-draft'}">${selected.status === 'published' ? `${icon('globe')} Published demo` : `${icon('lock')} Draft project`}</span>
    </div>
    <div class="inline-note">${icon('info')}<div><strong>${selected.status === 'published' ? 'Sample analytics.' : 'Simulated draft preview.'}</strong> ${selected.status === 'published' ? `This project has ${fmtInt((selected.analytics && selected.analytics.plays) || 0)} recorded demo plays in this browser. The charts below expand that into a realistic sample trend.` : 'Draft projects have no live runtime data yet, so the dashboard below uses simulated sample numbers to show what analytics will look like.'}</div></div>
    <div id="analytics-body">${analyticsBodyHTML(selected, range, seed)}</div>
  </div>`;

  return {
    title: 'Game Analytics', html,
    mount(root) {
      const bodyEl = root.querySelector('#analytics-body');
      const select = root.querySelector('#analytics-project');
      const rangeBtns = Array.from(root.querySelectorAll('[data-range]'));
      if (select) select.addEventListener('change', () => {
        navigate(`/creator/analytics?project=${encodeURIComponent(select.value)}`);
      });
      rangeBtns.forEach((btn) => btn.addEventListener('click', () => {
        const nextRange = btn.dataset.range || '30d';
        rangeBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        if (bodyEl) bodyEl.innerHTML = analyticsBodyHTML(selected, nextRange, seed);
        try { window.history.replaceState(null, '', `#/creator/analytics?project=${encodeURIComponent(selected.id)}&range=${nextRange}`); } catch (err) { /* ignore */ }
      }));
    },
  };
}

/* ------------------------------------------------------------------ Challenges */

export function challengesView(ctx) {
  const state = ctx.state;
  const active = CHALLENGES.filter((c) => c.status === 'active');
  const past = CHALLENGES.filter((c) => c.status === 'past');
  const featured = active.find((c) => c.featured) || active[0];
  const others = active.filter((c) => c.id !== featured.id);
  const joinedCount = active.filter((c) => state.joinedChallenges.includes(c.id) || state.challengeEntries.some((e) => e.challengeId === c.id)).length;
  const drafts = state.projects.filter((p) => p.status === 'draft');
  const joinedFeatured = featured && (state.joinedChallenges.includes(featured.id) || state.challengeEntries.some((e) => e.challengeId === featured.id));

  const html = `
  <div class="page page--challenges">
    ${pageHead({
    eyebrow: 'CREATOR DASHBOARD · CREATOR CHALLENGES',
    title: 'Creator Challenges',
    desc: 'Community creation competitions with a new theme every few weeks. Join a challenge, register a draft project from your workspace and show what you can imagine.',
    actions: `<a class="btn btn-ghost" href="#/creator/projects">${icon('folder')} My Creations</a><button class="btn btn-primary" type="button" data-action="new-project">${icon('plus')} New project</button>`,
  })}
    ${creatorNavHTML('challenges')}
    <div class="stat-pills">
      <span class="stat-pill">${icon('trophy')} <strong>${active.length}</strong> active challenges</span>
      <span class="stat-pill">${icon('check')} <strong>${joinedCount}</strong> joined</span>
      <span class="stat-pill">${icon('folder')} <strong>${drafts.length}</strong> draft ${drafts.length === 1 ? 'project' : 'projects'} ready to enter</span>
      <span class="stat-pill">${icon('send')} <strong>${state.challengeEntries.length}</strong> registered entries</span>
      ${demoTag('Demo competitions')}
    </div>
    <div class="inline-note">${icon('info')}<div><strong>How demo entries work.</strong> Join a challenge, then register one of your draft projects. Entries, badges and winners are local demo data. Real judging, prizes and public voting need the creator backend.</div></div>

    ${featured ? `
    <section class="creator-section">
      ${sectionHead('Featured challenge', { iconName: 'sparkles', color: '#ffb84d', subtitle: 'The challenge everyone is talking about right now.' })}
      ${challengeCardHTML(featured, state, { featured: true })}
    </section>` : ''}

    <section class="creator-section">
      ${sectionHead('Active challenges', { iconName: 'trophy', color: '#b9ff4b', count: others.length, subtitle: 'Open for entries now. Every active challenge can be joined from this page.' })}
      ${others.length ? `<div class="challenge-grid">${others.map((c) => challengeCardHTML(c, state)).join('')}</div>` : emptyState({ iconName: 'trophy', title: 'No other active challenges', desc: 'New challenges are announced regularly. Check back soon or explore past winners below.' })}
    </section>

    <section class="creator-section">
      ${sectionHead('Past challenges', { iconName: 'crown', color: '#ff7a3d', count: past.length, subtitle: 'Past prompts and their demo winners.' })}
      <div class="challenge-grid">${past.map((c) => challengeCardHTML(c, state)).join('')}</div>
    </section>

    <div class="info-cards-3">
      <div class="panel info-card"><span class="info-card-icon info-card-icon--green">${icon('sparkles')}</span><h3>New themes</h3><p>Challenges explore different skills: cosy building, racing corners, tiny mysteries, fast arcade twists and more.</p></div>
      <div class="panel info-card"><span class="info-card-icon info-card-icon--orange">${icon('trophy')}</span><h3>Friendly competition</h3><p>Prizes are recognition: badges, spotlights and featured spots. No entry fees, and your ideas stay yours.</p></div>
      <div class="panel info-card"><span class="info-card-icon info-card-icon--purple">${icon('users')}</span><h3>Community spirit</h3><p>Feedback and kindness count. Judging criteria are always shared up front so everyone knows what to aim for.</p></div>
    </div>
  </div>`;

  return { title: 'Creator Challenges', html };
}
