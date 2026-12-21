// FlipPlayd — experience details page.

import {
  icon, esc, getGame, getCreator, getPerson, avatarHTML, gameGrid, emptyState, demoTag, compact, fmtInt, fmtDate,
  starsHTML, getReviews, DEVICE_META, genreOf,
} from '../ui.js';
import { GAMES, GAME_MAP, ratingBreakdown, ORIGINAL_IDS } from '../data/games.js';
import { store } from '../store.js';
import { reviewCardHTML } from '../components.js';
import { openModal } from '../modals.js';
import { toast } from '../toast.js';
import { shiftDays } from '../ui.js';

function relatedGames(game) {
  const scored = GAMES.filter((g) => g.id !== game.id).map((g) => {
    let score = 0;
    if (g.genre === game.genre) score += 6;
    if (g.creatorId === game.creatorId) score += 3;
    const shared = g.collections.filter((c) => game.collections.includes(c)).length;
    score += shared * 2.5;
    if (g.hiddenGem) score += 0.3;
    score += (g.rating || 0) * 0.2;
    return { g, score };
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, 4).map((entry) => entry.g);
}

function priorVersion(version) {
  const parts = String(version || '1.0.0').split('.').map((n) => parseInt(n, 10) || 0);
  const [major, minor] = parts;
  if (minor > 0) return `${major}.${minor - 1}.0`;
  if (major > 1) return `${major - 1}.0.0`;
  return '1.0.0';
}

function gameUpdates(game) {
  const list = [
    {
      version: game.version, title: 'Latest polish update',
      notes: `Fresh improvements for ${game.tags[0].toLowerCase()} and ${game.tags[1] ? game.tags[1].toLowerCase() : 'play with friends'}, plus balance tweaks and stability fixes.`,
      at: game.updated,
    },
  ];
  const previous = priorVersion(game.version);
  if (previous !== game.version) {
    list.push({
      version: previous, title: 'Community favorites update',
      notes: `Added new ways to play with friends, extra rewards for ${game.tags[0].toLowerCase()} and quality-of-life improvements suggested by players.`,
      at: shiftDays(game.updated, 20),
    });
  }
  const initialVersion = game.version === '1.0.0' ? game.version : '1.0.0';
  if (!list.some((u) => u.version === initialVersion)) {
    list.push({
      version: initialVersion, title: 'Initial release',
      notes: `${game.title} opened to players. Thank you for exploring our world — we cannot wait to see what you build and discover.`,
      at: game.releaseDate,
    });
  }
  return list;
}

function reviewFormHTML() {
  return `
  <form class="review-form panel panel--flat" id="review-form" novalidate>
    <h3>Write a review</h3>
    <p class="form-hint">${icon('info')} Demo review: saved in this browser only.</p>
    <fieldset class="star-field">
      <legend class="field-label">Your rating</legend>
      <div class="star-input" id="star-input" role="radiogroup" aria-label="Your rating">
        ${[1, 2, 3, 4, 5].map((n) => `<label class="star-radio" title="${n} star${n > 1 ? 's' : ''}"><input type="radio" name="rating" value="${n}" aria-label="${n} star${n > 1 ? 's' : ''}"><span>${icon('star')}</span></label>`).join('')}
      </div>
    </fieldset>
    <div class="field-group">
      <label class="field-label" for="review-title">Review title <span class="field-count">optional</span></label>
      <input class="input" id="review-title" name="title" type="text" maxlength="60" placeholder="Sum it up in a few words">
    </div>
    <div class="field-group">
      <label class="field-label" for="review-body">Your review</label>
      <textarea class="input" id="review-body" name="body" rows="3" maxlength="500" placeholder="What did you enjoy? What should other players know?" required></textarea>
    </div>
    <p class="form-error" id="review-error" role="alert" hidden></p>
    <button class="btn btn-primary" type="submit">${icon('send')} Post demo review</button>
  </form>`;
}

export function gameView(ctx) {
  const state = ctx.state;
  const game = getGame(ctx.params.id);
  if (!game) {
    return {
      title: 'Experience not found',
      html: `<div class="page"><div class="error-state-wrap">${emptyState({
        heading: 'h1', iconName: 'alert', title: 'We could not find that experience',
        desc: `There is no demo experience with the id “${esc(ctx.params.id)}”. It may have been renamed, or the link may be broken.`,
        actions: '<a class="btn btn-primary" href="#/games">Browse all games</a><a class="btn btn-ghost" href="#/discover">Open Discover</a>',
      })}</div></div>`,
    };
  }
  const creator = getCreator(game.creatorId, state);
  const fav = state.favorites.includes(game.id);
  const genre = genreOf(game.genre);
  const banner = game.banner || game.heroImage || game.image;
  const friendsPlaying = state.friends.map((fid) => getPerson(fid, state)).filter((p) => p && p.playing === game.id);
  const { seeded, mine } = getReviews(game, state);
  const mineCard = mine ? { ...mine, id: `mine-${game.id}`, isMine: true, authorId: 'me', seeded: false, gameId: game.id } : null;
  const breakdown = ratingBreakdown(game);
  const related = relatedGames(game);
  const updates = gameUpdates(game);
  const isOriginal = ORIGINAL_IDS.includes(game.id);
  const reviewsCount = seeded.length + (mine ? 1 : 0);

  const html = `
  <div class="page page--game" style="--game-accent:${esc(game.accent)}">
    <section class="game-hero" aria-label="${esc(game.title)} hero">
      <img class="game-hero-bg" src="${esc(banner)}" alt="" fetchpriority="high" decoding="async">
      <span class="game-hero-shade" aria-hidden="true"></span>
      <div class="game-hero-inner">
        <nav class="breadcrumbs breadcrumbs--light" aria-label="Breadcrumb">
          <a href="#/home">Home</a>${icon('chevron-right')}<a href="#/games">Games</a>${icon('chevron-right')}<a href="#/category/${esc(game.genre)}">${esc(genre.label)}</a>${icon('chevron-right')}<span aria-current="page">${esc(game.title)}</span>
        </nav>
        <div class="game-hero-copy">
          <div class="hero-flags">
            <span class="badge" style="--badge-color:${esc(genre.color)}">${esc(genre.label)}</span>
            <span class="badge badge-age">${esc(game.ageRating)}</span>
            ${game.isNew ? '<span class="badge badge-new">New</span>' : ''}
            ${isOriginal ? '<span class="badge badge-original">FlipPlayd Original</span>' : ''}
            ${game.hiddenGem ? `<a class="badge badge-gem" href="#/collection/hidden-gems">${icon('sparkles')} Hidden Gem</a>` : ''}
            ${demoTag()}
          </div>
          <h1>${esc(game.title)}</h1>
          <p class="game-hero-tagline">${esc(game.tagline)}</p>
          <div class="game-hero-meta">
            <a class="hero-creator" href="#/creators/${esc(creator.id)}">
              ${avatarHTML(creator, 'sm')}
              <span><small>Created by</small><strong>${esc(creator.name)} ${creator.verified ? `<span class="verified">${icon('check')}</span>` : ''}</strong></span>
            </a>
            <span class="hero-meta-sep" aria-hidden="true"></span>
            <span class="hero-stat">${game.rating != null ? `${icon('star-fill')} <strong>${game.rating.toFixed(1)}</strong> <small>(${compact(game.ratingsCount)} ratings)</small>` : 'Not rated yet'}</span>
            <span class="hero-stat"><i class="dot dot-online"></i> <strong>${compact(game.players)}</strong> <small>playing · demo</small></span>
            <span class="hero-stat">${icon('heart')} <strong>${compact(game.favoritesCount)}</strong> <small>favorites · demo</small></span>
          </div>
          <div class="game-hero-actions">
            <button class="btn btn-primary btn-xl" type="button" data-action="play-game" data-id="${esc(game.id)}">${icon('play')} <span>Play now</span><span class="btn-sub">demo launcher</span></button>
            <button class="btn btn-hero-ghost btn-lg" type="button" data-action="toggle-favorite" data-id="${esc(game.id)}" data-focus-key="game-fav" aria-pressed="${fav}">${icon(fav ? 'heart-fill' : 'heart')} <span class="fav-text">${fav ? 'In favorites' : 'Add to favorites'}</span></button>
            <button class="btn btn-hero-ghost btn-lg" type="button" data-action="share-page">${icon('share')} Share</button>
          </div>
        </div>
      </div>
    </section>

    <div class="game-layout">
      <div class="game-main">
        <nav class="game-subnav" aria-label="On this page">
          <button class="game-subnav-link is-active" type="button" data-scroll-to="overview">Overview</button>
          <button class="game-subnav-link" type="button" data-scroll-to="screenshots">Screenshots</button>
          <button class="game-subnav-link" type="button" data-scroll-to="reviews">Reviews <span>${reviewsCount}</span></button>
          <button class="game-subnav-link" type="button" data-scroll-to="updates">Updates</button>
          <button class="game-subnav-link" type="button" data-scroll-to="servers">Servers</button>
        </nav>

        <section class="game-section" id="overview" aria-labelledby="overview-title">
          <h2 class="game-section-title" id="overview-title">About this experience</h2>
          <div class="panel game-panel">
            <p class="about-lead">${esc(game.description)}</p>
            <div class="chip-row">${game.tags.map((tag) => `<span class="chip chip-static">${icon('tag')} ${esc(tag)}</span>`).join('')}</div>
            <dl class="info-grid">
              <div><dt>Category</dt><dd>${icon(genre.icon)} ${esc(genre.label)}</dd></div>
              <div><dt>Age rating</dt><dd>${icon('shield-check')} ${esc(game.ageRating)} · Everyone${game.ageRating !== 'E' ? ' teen' : ''}</dd></div>
              <div><dt>Released</dt><dd>${icon('calendar')} ${esc(fmtDate(game.releaseDate))}</dd></div>
              <div><dt>Latest update</dt><dd>${icon('refresh')} ${esc(fmtDate(game.updated))} · v${esc(game.version)}</dd></div>
              <div><dt>Creator</dt><dd>${icon('user')} <a href="#/creators/${esc(creator.id)}">${esc(creator.name)}</a></dd></div>
              <div><dt>Visits</dt><dd>${icon('chart')} ${compact(game.visits)} demo visits</dd></div>
            </dl>
          </div>
        </section>

        <section class="game-section" id="screenshots" aria-labelledby="screenshots-title">
          <div class="game-section-head">
            <h2 class="game-section-title" id="screenshots-title">Screenshots</h2>
            <span class="demo-tag">Demo art gallery</span>
          </div>
          <div class="gallery">
            <button class="shot shot--wide" type="button" data-shot="0" aria-label="Open art preview 1 in a larger view"><img src="${esc(game.image)}" alt="${esc(game.title)} key art" loading="lazy" decoding="async"><span class="shot-zoom">${icon('search')} Preview</span></button>
            <button class="shot" type="button" data-shot="1" aria-label="Open art preview 2 in a larger view"><img src="${esc(banner)}" alt="${esc(game.title)} art detail view" loading="lazy" decoding="async" style="object-position:22% 42%;transform:scale(1.5)"><span class="shot-zoom">${icon('search')} Preview</span></button>
            <button class="shot" type="button" data-shot="2" aria-label="Open art preview 3 in a larger view"><img src="${esc(banner)}" alt="${esc(game.title)} art detail view" loading="lazy" decoding="async" style="object-position:80% 58%;transform:scale(1.65)"><span class="shot-zoom">${icon('search')} Preview</span></button>
          </div>
          <p class="section-fineprint">${icon('info')} Demo gallery: three cropped views of this world's key art. Live screenshots will appear when creators can upload media from Studio.</p>
        </section>

        <section class="game-section" id="reviews" aria-labelledby="reviews-title">
          <div class="game-section-head">
            <h2 class="game-section-title" id="reviews-title">Ratings &amp; reviews</h2>
            <span class="demo-tag">Sample reviews</span>
          </div>
          <div class="reviews-top">
            <div class="rating-summary panel panel--flat">
              <div class="rating-score">
                <strong>${game.rating != null ? game.rating.toFixed(1) : '—'}</strong>
                ${starsHTML(game.rating || 0)}
                <small>${compact(game.ratingsCount)} demo ratings</small>
              </div>
              <div class="rating-bars">
                ${breakdown.map((pct, i) => `<div class="rating-bar-row"><span>${5 - i} star</span><div class="bar"><i style="width:${pct}%"></i></div><small>${pct}%</small></div>`).join('')}
              </div>
            </div>
            ${mineCard ? `<div class="inline-note review-mine-note">${icon('check')}<div><strong>Thanks for reviewing ${esc(game.title)}!</strong> Your demo review is shown first below. Delete it if you want to write a new one.</div></div>` : reviewFormHTML()}
          </div>
          <div class="review-list">
            ${mineCard ? reviewCardHTML(mineCard, state, game.id) : ''}
            ${seeded.map((r) => reviewCardHTML(r, state, game.id)).join('')}
          </div>
          <p class="section-fineprint">${icon('info')} Reviews are demonstration content, except for the review you write, which stays in this browser. Live reviews need accounts and moderation.</p>
        </section>

        <section class="game-section" id="updates" aria-labelledby="updates-title">
          <div class="game-section-head">
            <h2 class="game-section-title" id="updates-title">Updates</h2>
            <span class="demo-tag">Demo update notes</span>
          </div>
          <ol class="timeline">
            ${updates.map((u, i) => `
            <li class="timeline-item">
              <span class="timeline-dot${i === 0 ? ' is-latest' : ''}" aria-hidden="true"></span>
              <div class="timeline-card panel panel--flat">
                <div class="timeline-head">
                  <span class="status-chip status-soft">v${esc(u.version)}</span>
                  <h3>${esc(u.title)}</h3>
                  <time datetime="${esc(u.at)}">${esc(fmtDate(u.at))}</time>
                </div>
                <p>${esc(u.notes)}</p>
              </div>
            </li>`).join('')}
          </ol>
        </section>

        <section class="game-section" id="related" aria-labelledby="related-title">
          <div class="game-section-head">
            <h2 class="game-section-title" id="related-title">Related experiences</h2>
            <a class="see-all" href="#/games">Browse all ${icon('arrow-right')}</a>
          </div>
          ${related.length ? gameGrid(related, state) : emptyState({ iconName: 'compass', title: 'No related worlds yet', desc: 'Try browsing the full catalog for more adventures.', actions: '<a class="btn btn-primary" href="#/games">Browse games</a>' })}
        </section>
      </div>

      <aside class="game-side" aria-label="Launch and details">
        <div class="panel side-card launch-card">
          <div class="launch-cover">
            <img src="${esc(game.image)}" alt="" loading="lazy" decoding="async">
            <span class="launch-cover-shade"></span>
            <span class="badge badge-new">Universal Game Launcher</span>
          </div>
          <button class="btn btn-primary btn-lg btn-wide" type="button" data-action="play-game" data-id="${esc(game.id)}">${icon('play')} Play now</button>
          <button class="btn btn-ghost btn-wide${fav ? ' is-fav' : ''}" type="button" data-action="toggle-favorite" data-id="${esc(game.id)}" aria-pressed="${fav}" data-focus-key="game-fav-side">${icon(fav ? 'heart-fill' : 'heart')} <span class="fav-text">${fav ? 'Saved to favorites' : 'Add to favorites'}</span></button>
          <p class="launch-note">${icon('info')} Demo launcher only: this saves ${esc(game.title)} to your library and Continue Playing list. No live game session starts yet.</p>
          <div class="launch-facts">
            <div><span class="launch-fact-icon">${icon('gamepad')}</span><small>Category</small><strong>${esc(genre.label)}</strong></div>
            <div><span class="launch-fact-icon">${icon('browser')}</span><small>Devices</small><strong>${game.devices.length} supported</strong></div>
            <div><span class="launch-fact-icon">${icon('users')}</span><small>Playing</small><strong>${compact(game.players)} (demo)</strong></div>
            <div><span class="launch-fact-icon">${icon('star')}</span><small>Rating</small><strong>${game.rating != null ? `${game.rating.toFixed(1)} / 5` : 'New'}</strong></div>
          </div>
        </div>

        <div class="panel side-card" id="servers">
          <h3 class="side-card-title">${icon('server')} Devices &amp; servers</h3>
          <p class="side-card-sub">Cross-platform play is planned across every device below.</p>
          <ul class="device-list">
            ${game.devices.map((key) => `<li>${icon(DEVICE_META[key].icon)}<span>${esc(DEVICE_META[key].label)}</span><span class="device-ready">${icon('check')} Planned</span></li>`).join('')}
          </ul>
          <h4 class="side-card-minihead">Available demo servers</h4>
          <ul class="server-list">
            ${game.servers.map((srv) => `<li><span class="server-name"><i class="dot ${srv.status === 'online' ? 'dot-online' : 'dot-busy'}"></i>${esc(srv.name)}</span><small>${srv.status === 'online' ? 'Online' : 'Busy'} · ${srv.ping} ms (demo)</small></li>`).join('')}
          </ul>
          <p class="section-fineprint">${icon('info')} Regions, ping and status are sample values. Real servers need multiplayer hosting.</p>
        </div>

        <div class="panel side-card creator-side-card">
          <h3 class="side-card-title">${icon('sparkles')} Creator</h3>
          <div class="creator-side-head">
            <a href="#/creators/${esc(creator.id)}">${avatarHTML(creator, 'lg')}</a>
            <div>
              <a class="creator-side-name" href="#/creators/${esc(creator.id)}">${esc(creator.name)} ${creator.verified ? `<span class="verified">${icon('check')}</span>` : ''}</a>
              <span class="creator-side-handle">@${esc(creator.handle)}</span>
              <span class="creator-side-tagline">${esc(creator.tagline)}</span>
            </div>
          </div>
          <div class="creator-side-stats">
            <span><strong>${compact(creator.followers)}</strong><small>followers (demo)</small></span>
            <span><strong>${GAMES.filter((g) => g.creatorId === creator.id).length}</strong><small>experiences</small></span>
          </div>
          <div class="side-btn-row">
            <a class="btn btn-ghost btn-sm" href="#/creators/${esc(creator.id)}">View profile</a>
            <button class="btn ${state.follows.includes(creator.id) ? 'btn-ghost' : 'btn-primary'} btn-sm" type="button" data-action="follow-creator" data-id="${esc(creator.id)}" aria-pressed="${state.follows.includes(creator.id)}">${icon(state.follows.includes(creator.id) ? 'check' : 'plus')} ${state.follows.includes(creator.id) ? 'Following' : 'Follow'}</button>
          </div>
        </div>

        <div class="panel side-card">
          <h3 class="side-card-title">${icon('users')} Players</h3>
          ${friendsPlaying.length
    ? `<div class="friends-playing-list">${friendsPlaying.map((p) => `<a class="friend-play-row" href="#/profile/${esc(p.id)}">${avatarHTML(p, 'sm', { status: true })}<span><strong>${esc(p.name)}</strong><small>${esc(p.presence)}</small></span><i class="dot dot-online"></i></a>`).join('')}</div>`
    : `<p class="side-card-sub">None of your friends are playing this right now. Friend presence here is demo data.</p>`}
          <div class="player-info-grid">
            <div><small>Age rating</small><strong>${esc(game.ageRating)}</strong></div>
            <div><small>Visits (demo)</small><strong>${compact(game.visits)}</strong></div>
            <div><small>Favorites (demo)</small><strong>${compact(game.favoritesCount)}</strong></div>
            <div><small>Version</small><strong>v${esc(game.version)}</strong></div>
          </div>
        </div>

        <div class="side-links">
          <button class="text-link-btn" type="button" data-action="open-report" data-context="game: ${esc(game.title)}">${icon('flag')} Report this experience</button>
          <button class="text-link-btn" type="button" data-action="open-info" data-topic="safety">${icon('shield')} Safety &amp; community guidelines</button>
          <button class="text-link-btn" type="button" data-action="open-info" data-topic="data">${icon('info')} What is real on this site?</button>
        </div>
      </aside>
    </div>
  </div>`;

  return {
    title: game.title, html,
    mount(root) {
      const shots = [
        { src: game.image, alt: `${game.title} key art` },
        { src: banner, alt: `${game.title} art detail` },
        { src: banner, alt: `${game.title} art detail` },
      ];
      root.querySelectorAll('[data-shot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const shot = shots[Number(btn.dataset.shot) || 0] || shots[0];
          openModal({
            eyebrow: 'ART PREVIEW · DEMO GALLERY', title: game.title, size: 'lg',
            html: `<div class="lightbox"><img src="${esc(shot.src)}" alt="${esc(shot.alt)}"></div>
              <p class="section-fineprint">${icon('info')} Demo gallery preview built from this world's key art. Live player screenshots are not available yet.</p>
              <div class="modal-actions"><button class="btn btn-primary" type="button" data-autofocus data-modal-close>Close preview</button></div>`,
          });
        });
      });

      const form = root.querySelector('#review-form');
      if (form) {
        const starInput = form.querySelector('#star-input');
        const radios = Array.from(form.querySelectorAll('input[name="rating"]'));
        const labels = Array.from(form.querySelectorAll('.star-radio'));
        const syncStars = () => {
          const checked = radios.find((r) => r.checked);
          const value = checked ? Number(checked.value) : 0;
          labels.forEach((label, i) => label.classList.toggle('is-on', i < value));
        };
        radios.forEach((radio) => radio.addEventListener('change', syncStars));
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const errorEl = form.querySelector('#review-error');
          const checked = radios.find((r) => r.checked);
          const title = form.querySelector('#review-title').value.trim();
          const body = form.querySelector('#review-body').value.trim();
          const showError = (msg) => { errorEl.textContent = msg; errorEl.hidden = false; };
          if (!checked) { showError('Choose a star rating from 1 to 5.'); return; }
          if (body.length < 8) { showError('Write at least 8 characters so other players know what you think.'); return; }
          store.update((draft) => {
            draft.reviews[game.id] = { rating: Number(checked.value), title: title || 'Player review', body: body.slice(0, 500), at: new Date().toISOString() };
          });
          toast(`Review posted for ${game.title} (demo). Saved in this browser.`, { icon: 'star' });
          syncStars();
          import('../router.js').then(({ refresh }) => refresh({ scroll: false, preserveFocus: false }));
        });
      }
    },
  };
}
