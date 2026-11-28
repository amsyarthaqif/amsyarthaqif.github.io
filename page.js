// One live phone: the app takes the picture's place, and a short note pops up on each part of it.

// Notes, by the demo's address. Each pops up the first time that part is opened.
const NOTES = [
  [/^\/?$/, 'Today', 'The watch on your wrist and how long it has been there. End the wear, add details, or share it. Your streak sits at the top.'],
  [/^\/collection$/, 'Collection', 'Every watch you own, plus a wishlist for the next one. Tap a watch to open it, or the plus button to add one.'],
  [/^\/history$/, 'History', 'Each day you wore a watch, newest first. Tap a wear to change its times, occasion or note.'],
  [/^\/stats$/, 'Stats', 'Your wrist time added up: a heatmap, your most worn watch and patterns. Badges and your year in review open from here.'],
  [/^\/watch\/\d+$/, 'One watch', 'Its wears, hours and cost per wear, with service reminders and recent days.'],
  [/^\/watch\/edit/, 'Watch details', 'Add a photo, brand, model, movement and notes. This demo forgets it when you reset.'],
  [/^\/entry\/edit/, 'Wear details', 'Set when you put it on and took it off, then add the occasion, mood, weather, strap, a wrist shot and a note.'],
  [/^\/share/, 'Share card', 'A picture of your wear in dark, light or blue. In this demo it downloads instead of opening the share sheet.'],
  [/^\/badges/, 'Badges', '23 badges for streaks, wears and your collection. Tap one you have earned to share it.'],
  [/^\/wrapped/, 'Your year', 'Your most worn watch, longest streak and habits for the year.'],
  [/^\/wishlist\/edit/, 'Wishlist', 'Note a watch you want. When you get it, move it into your collection.'],
  [/^\/service\/edit/, 'Service log', 'Record a service or water test and choose when to be reminded.'],
  [/^\/settings/, 'Settings', 'Appearance, reminders, vibration, currency, and a text backup of your log.'],
];

const view = document.querySelector('[data-demo]');
const tip = document.querySelector('[data-tip]');
const button = view.querySelector('.tap');
const label = button.querySelector('span');
const narrow = window.matchMedia('(max-width: 639px)');

let frame = null;
let current = null;           // the note for the screen that is open
let waited = 0;
const seen = new Set();

function showNote(note) {
  tip.hidden = true;
  tip.querySelector('[data-tip-title]').textContent = note[1];
  tip.querySelector('[data-tip-text]').textContent = note[2];
  void tip.offsetWidth;       // lets the pop animation play again
  tip.hidden = false;
}

const fit = () => { if (frame) frame.style.transform = `scale(${view.clientWidth / 393})`; };
new ResizeObserver(fit).observe(view);

function load() {
  frame?.remove();
  current = null;
  waited = 0;
  seen.clear();
  tip.hidden = true;
  view.classList.remove('is-live');
  view.classList.add('is-loading');
  label.textContent = 'Opening';
  frame = document.createElement('iframe');
  frame.title = 'DIALry demo';
  frame.allow = 'web-share; clipboard-write; camera';
  view.appendChild(frame);
  fit();
  frame.src = 'demo/';
}

// The strips above and below the app take the colour the app is showing there.
const phone = view.closest('.phone');
const colourAt = (doc, y) => {
  for (let e = doc.elementFromPoint(4, y); e; e = e.parentElement) {
    const c = frame.contentWindow.getComputedStyle(e).backgroundColor;
    if (/^rgb\(/.test(c)) return c; // solid colours only
  }
  return null;
};
function matchEdges(doc) {
  const top = colourAt(doc, 4), bottom = colourAt(doc, 767);
  if (top) phone.style.setProperty('--app-top', top);
  if (!bottom) return;
  phone.style.setProperty('--app-bottom', bottom);
  const [r, g, b] = bottom.match(/\d+/g).map(Number);
  phone.style.setProperty('--app-handle', r * 0.3 + g * 0.6 + b * 0.1 > 150 ? '#0b0c0e' : '#fff'); // dark bar on light, white on dark
}

// While a note is open, the parts it talks about glow inside the app (see glow.js).
let glowParts = null;
import('./glow.js').then((m) => { glowParts = m.glow; });
const glowNow = (doc = frame?.contentDocument) => { if (doc?.head) glowParts?.(doc, tip.hidden ? null : current?.[1]); };

// Twice a second: reveal the app once it has drawn, then watch which screen is open.
setInterval(() => {
  const doc = frame?.contentDocument;
  if (!doc?.body) return;
  if (!frame.classList.contains('is-ready')) {
    if (!doc.body.innerText.includes('Today')) {
      if (++waited === 150) { frame.remove(); frame = null; view.classList.remove('is-loading'); label.textContent = 'Try again'; }
      return;
    }
    frame.classList.add('is-ready');
    view.classList.remove('is-loading');
    view.classList.add('is-live');
  }
  matchEdges(doc);
  const path = frame.contentWindow.location.pathname.replace(/^\/demo/, '').replace(/\/$/, '');
  const note = NOTES.find(([address]) => address.test(path)) || null;
  if (note !== current) {
    current = note;
    if (note && !seen.has(note)) { seen.add(note); showNote(note); }
    else tip.hidden = true;
  }
  glowNow(doc); // every time, because the app may redraw a part
}, 400);

button.addEventListener('click', () => { if (!view.classList.contains('is-loading')) load(); });
document.querySelector('[data-tip-close]').addEventListener('click', () => { tip.hidden = true; glowNow(); });
document.querySelector('[data-help]').addEventListener('click', () => { if (current) showNote(current); else if (!frame) load(); });
// The demo's data lives in memory, so loading it again puts the sample entries back. The old page is removed first.
document.querySelector('[data-demo-reset]').addEventListener('click', () => { frame?.remove(); frame = null; setTimeout(load, 300); });
document.querySelector('[data-open-demo]')?.addEventListener('click', () => { if (!frame) load(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { tip.hidden = true; glowNow(); } });

// A floating note belongs to the demo: it steps aside when the demo is scrolled out of view.
new IntersectionObserver(([entry]) => tip.classList.toggle('is-away', !entry.isIntersecting), { threshold: 0.15 }).observe(view);

// On a wide screen the demo starts by itself when it comes into view; on a phone it waits for a tap.
const watch = new IntersectionObserver((entries) => {
  if (narrow.matches || !entries.some((e) => e.isIntersecting)) return;
  watch.disconnect();
  if (!frame) load();
}, { rootMargin: '200px' });
watch.observe(view);
