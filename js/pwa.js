/* FlipPlayd — install helper and service worker registration.
   Used by both the landing page (plain script) and the web app (module scripts).
   Exposes window.FlipPlaydPWA. */

(function () {
  'use strict';
  if (window.FlipPlaydPWA) return;

  var deferredPrompt = null;
  var installedThisSession = false;
  var subscribers = [];
  var buttonSyncQueued = false;

  function isStandalone() {
    try {
      if (window.matchMedia) {
        if (window.matchMedia('(display-mode: standalone)').matches) return true;
        if (window.matchMedia('(display-mode: window-controls-overlay)').matches) return true;
      }
      return window.navigator.standalone === true;
    } catch (error) {
      return false;
    }
  }

  function state() {
    var standalone = isStandalone();
    return {
      canInstall: Boolean(deferredPrompt),
      installed: installedThisSession || standalone,
      standalone: standalone,
      supported: 'serviceWorker' in navigator
    };
  }

  function platform() {
    var ua = navigator.userAgent || '';
    var touchMac = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    if (/iPad|iPhone|iPod/.test(ua) || touchMac) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
  }

  function isFirefoxDesktop() {
    return platform() === 'desktop' && /Firefox\//.test(navigator.userAgent || '');
  }

  function isSafariMac() {
    var ua = navigator.userAgent || '';
    return platform() === 'desktop' && /Macintosh/.test(ua) && /Safari\//.test(ua) &&
      !/Chrome|Chromium|CriOS|Edg|OPR|Firefox/.test(ua);
  }

  function instructions() {
    var current = platform();
    if (current === 'ios') {
      return {
        label: 'iPhone or iPad',
        steps: [
          'Open this page in Safari.',
          'Tap the Share button (the square with an arrow).',
          'Scroll down, choose Add to Home Screen, then tap Add.'
        ],
        note: 'FlipPlayd then opens from your home screen like an app and works offline. Other browsers on iPhone and iPad also add it from their Share menu.'
      };
    }
    if (current === 'android') {
      return {
        label: 'Android',
        steps: [
          'Open the browser menu (three dots).',
          'Choose Install app or Add to Home screen.',
          'Confirm Install. FlipPlayd appears on your home screen.'
        ],
        note: 'If you do not see that option, open this page in Chrome or Edge. The app then opens from your home screen and works offline.'
      };
    }
    if (isFirefoxDesktop()) {
      return {
        label: 'this browser',
        steps: [
          'Firefox on a computer cannot install web apps.',
          'Open this page in Chrome, Edge or Safari to install FlipPlayd.',
          'You can keep playing in Firefox. Every feature works here too.'
        ],
        note: 'On Android phones, Firefox can install the app from its menu.'
      };
    }
    if (isSafariMac()) {
      return {
        label: 'Mac',
        steps: [
          'Open the Share menu in Safari.',
          'Choose Add to Dock.',
          'Click Add. FlipPlayd opens from your Dock like an app.'
        ],
        note: 'If you do not see Add to Dock, update Safari or open this page in Chrome or Edge.'
      };
    }
    return {
      label: 'your computer',
      steps: [
        'Look for the install icon in the address bar and click it.',
        'Or open the browser menu and choose Install FlipPlayd or Install page as app.',
        'Click Install. FlipPlayd opens in its own window like an app.'
      ],
      note: 'If you do not see an install option, use Chrome, Edge or Safari. Some browsers cannot install web apps.'
    };
  }

  function syncButtons() {
    var st = state();
    var active = st.installed;
    var buttons = document.querySelectorAll('[data-download-app], [data-action="download-app"]');
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var label = btn.querySelector('.dl-label');
      if (label) {
        if (!btn.dataset.defaultLabel) btn.dataset.defaultLabel = label.textContent.trim();
        var next = active ? (btn.dataset.installedLabel || 'App installed') : btn.dataset.defaultLabel;
        if (label.textContent !== next) label.textContent = next;
      }
      btn.classList.toggle('is-installed', active);
      if (active) btn.setAttribute('aria-label', (btn.dataset.defaultLabel || 'FlipPlayd app') + ' — installed');
      else btn.removeAttribute('aria-label');
    }
  }

  function notify() {
    syncButtons();
    var st = state();
    subscribers.slice().forEach(function (fn) {
      try { fn(st); } catch (error) { /* keep other listeners running */ }
    });
    try {
      document.dispatchEvent(new CustomEvent('flipplayd:installchange', { detail: st }));
    } catch (error) { /* old browsers without CustomEvent constructor */ }
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return function () {};
    subscribers.push(fn);
    try { fn(state()); } catch (error) { /* ignore listener errors */ }
    return function () {
      subscribers = subscribers.filter(function (item) { return item !== fn; });
    };
  }

  function promptInstall() {
    if (!deferredPrompt) return Promise.resolve({ outcome: 'unavailable' });
    var event = deferredPrompt;
    deferredPrompt = null;
    notify();
    try {
      event.prompt();
      return Promise.resolve(event.userChoice).then(function (choice) {
        if (choice && choice.outcome === 'accepted') {
          installedThisSession = true;
          notify();
          return { outcome: 'accepted' };
        }
        return { outcome: choice && choice.outcome === 'dismissed' ? 'dismissed' : 'unavailable' };
      }).catch(function () {
        return { outcome: 'unavailable' };
      });
    } catch (error) {
      return Promise.resolve({ outcome: 'unavailable' });
    }
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredPrompt = event;
    notify();
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    installedThisSession = true;
    notify();
  });

  if (window.matchMedia) {
    try {
      var standaloneQuery = window.matchMedia('(display-mode: standalone)');
      if (standaloneQuery.addEventListener) standaloneQuery.addEventListener('change', notify);
      else if (standaloneQuery.addListener) standaloneQuery.addListener(notify);
    } catch (error) { /* ignore */ }
  }

  function boot() {
    syncButtons();
    if (typeof MutationObserver === 'function' && document.body) {
      var observer = new MutationObserver(function () {
        if (buttonSyncQueued) return;
        buttonSyncQueued = true;
        window.setTimeout(function () {
          buttonSyncQueued = false;
          syncButtons();
        }, 30);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* Save the time the offline copy was written. The Offline page shows it as
     "Page list last saved". It is set only when this site has a saved cache. */
  var OFFLINE_SAVED_KEY = 'flipplayd:offlinesaved:v1';
  function markOfflineSaved() {
    try {
      if (!('caches' in window) || !window.caches || typeof window.caches.keys !== 'function') return;
      window.caches.keys().then(function (keys) {
        var hasMine = (keys || []).some(function (key) { return String(key).indexOf('flipplayd-offline-') === 0; });
        if (!hasMine) return;
        try { window.localStorage.setItem(OFFLINE_SAVED_KEY, new Date().toISOString()); } catch (e) { /* ignore */ }
      }).catch(function () { /* ignore */ });
    } catch (error) { /* ignore */ }
  }

  var swRequested = false;
  function registerServiceWorker() {
    if (swRequested || !('serviceWorker' in navigator)) return;
    swRequested = true;
    // updateViaCache 'none': always look for a new sw.js on the network, never from the HTTP cache.
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (registration) {
      markOfflineSaved();
      // Ask for a fresh sw.js now, on every load, so a new release shows on the next visit.
      if (registration && registration.update) { try { registration.update(); } catch (e) { /* ignore */ } }
      // When a new service worker installs, tell it to take over at once (skipWaiting + clients.claim).
      if (registration) {
        var poke = function (worker) { if (worker) { try { worker.postMessage({ type: 'SKIP_WAITING' }); } catch (e) { /* ignore */ } } };
        if (registration.waiting) poke(registration.waiting);
        registration.addEventListener('updatefound', function () {
          var installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', function () {
            if (installing.state === 'installed' || installing.state === 'activated') poke(installing);
          });
        });
      }
    }).catch(function (error) {
      // Offline support is optional. The site keeps working when service workers are blocked.
      if (window.console && console.warn) {
        console.warn('FlipPlayd offline support is not available:', error && error.message ? error.message : error);
      }
    });
  }

  if ('serviceWorker' in navigator) {
    if (document.readyState === 'complete') registerServiceWorker();
    else window.addEventListener('load', registerServiceWorker, { once: true });
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then(markOfflineSaved).catch(function () { /* ignore */ });
    }
  }

  window.FlipPlaydPWA = {
    state: state,
    prompt: promptInstall,
    subscribe: subscribe,
    syncButtons: syncButtons,
    instructions: instructions,
    isStandalone: isStandalone
  };
})();
