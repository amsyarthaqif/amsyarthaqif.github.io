// Lets the app demo run on GitHub Pages: starts coi-sw.js, then reloads once so it takes effect.
(() => {
  if (window.crossOriginIsolated || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/coi-sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    if (sessionStorage.getItem('coi-reloaded')) return; // never reload twice
    sessionStorage.setItem('coi-reloaded', '1');
    location.reload();
  }).catch(() => {});
})();
