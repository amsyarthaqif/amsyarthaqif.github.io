// While a note is open, the parts of the app it talks about glow. Each entry finds those parts on one screen.
const GLOWS = {
  'Today': (f) => [f.card(/^(On your wrist|Double wristing)$/), f.label(/day streak/)],
  'Collection': (f) => [f.button(/\d+ wears?\b/), f.button(/^Wishlist/), f.label(/^Add a watch$/)],
  'History': (f) => [f.cardAfter(/^(January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/)],
  'Stats': (f) => [f.button(/\d+ of \d+ badges/), f.next(/^Wrist time heatmap$/), f.next(/^Most worn this month$/), f.next(/^Patterns$/), f.button(/^See your year in review$/)],
  'One watch': (f) => [f.around(/^Per wear$/, 2), f.next(/^Service and care$/), f.next(/^Recent wears$/)],
  'Watch details': (f) => [f.button(/^(Add a photo|Change photo)$/), f.input(/^(Brand|Model|Notes)$/), f.around(/^Movement$/, 1)],
  'Wear details': (f) => [f.around(/^(Started|Ended|Occasion|Mood|Weather|Strap|Photo|Note)$/, 1)],
  'Share card': (f) => [f.around(/^Style$/, 1), f.button(/^Share picture$/)],
  'Badges': (f) => [f.label(/Unlocked\. Share$/)],
  'Your year': (f) => [f.button(/^Share this year$/)],
  'Wishlist': (f) => [f.button(/^(Got it: move to my collection|Add to wishlist|Save changes)$/)],
  'Service log': (f) => [f.around(/^(What was done|Done on|Next due)$/, 1)],
  'Settings': (f) => [f.around(/^System$/, 3), f.button(/^(Export backup|Send a test reminder)$/)],
};

function finders(doc) {
  const words = (e) => (e.innerText || '').replace(/[-]/g, '').trim();
  const onScreen = (e) => e.getBoundingClientRect().width > 0 && !e.closest('[aria-hidden="true"]');
  const all = (selector) => [...doc.querySelectorAll(selector)].filter(onScreen);
  const titles = (re) => all('div,span,h1,h2,h3').filter((e) => !e.firstElementChild && re.test(words(e)));
  const up = (e, levels) => { while (levels-- && e?.parentElement) e = e.parentElement; return e; };
  const round = (e) => parseFloat(doc.defaultView.getComputedStyle(e).borderTopLeftRadius);
  return {
    label: (re) => all('[aria-label]').filter((e) => re.test(e.getAttribute('aria-label'))),
    button: (re) => all('[role=button],button').filter((e) => re.test(words(e)) || re.test(e.getAttribute('aria-label') || '')),
    // the rounded card a piece of text sits in
    card: (re) => titles(re).map((e) => { while (e && !(round(e) >= 16)) e = e.parentElement; return e; }),
    // the block that follows a heading
    next: (re) => titles(re).map((e) => { while (e && !e.nextElementSibling) e = e.parentElement; return e?.nextElementSibling; }),
    // the first rounded card after a heading, where the heading shares its row with other text
    cardAfter: (re) => titles(re).map((e) => { while (e && !(e.nextElementSibling && round(e.nextElementSibling) >= 16)) e = e.parentElement; return e?.nextElementSibling; }),
    around: (re, levels) => titles(re).map((e) => up(e, levels)),
    input: (re) => all('input,textarea').filter((e) => re.test(e.getAttribute('aria-label') || '')),
  };
}

const STYLE = `
@keyframes demo-glow { 0%, 100% { box-shadow: 0 0 0 2px #ffcd46, 0 0 8px 2px rgba(255,205,70,.45); } 50% { box-shadow: 0 0 0 3px #ffcd46, 0 0 20px 6px rgba(255,205,70,.75); } }
[data-glow] { animation: demo-glow 1.6s ease-in-out infinite !important; }
[data-glow="soft"] { border-radius: 14px; }
@media (prefers-reduced-motion: reduce) { [data-glow] { animation: none !important; box-shadow: 0 0 0 3px #ffcd46, 0 0 12px 3px rgba(255,205,70,.6) !important; } }`;

// Lights up the parts for `name` inside the demo page, and switches off any others. No name: nothing glows.
export function glow(doc, name) {
  if (!doc.getElementById('demo-glow-style')) {
    const style = doc.createElement('style');
    style.id = 'demo-glow-style';
    style.textContent = STYLE;
    doc.head.appendChild(style);
  }
  const wanted = new Set(GLOWS[name] ? GLOWS[name](finders(doc)).flat().filter(Boolean) : []);
  doc.querySelectorAll('[data-glow]').forEach((e) => { if (!wanted.has(e)) e.removeAttribute('data-glow'); });
  for (const e of wanted) {
    if (!e.hasAttribute('data-glow')) e.setAttribute('data-glow', parseFloat(doc.defaultView.getComputedStyle(e).borderTopLeftRadius) ? '' : 'soft');
  }
}
