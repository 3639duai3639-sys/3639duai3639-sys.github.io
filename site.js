'use strict';

const root = document.documentElement;
const one = s => document.querySelector(s);
const many = s => [...document.querySelectorAll(s)];
const copy = one('#copy');
const toast = one('#copied');
const nav = many('nav a');

let timer;
copy.addEventListener('click', async () => {
  const anchor = one('.mail a');
  const mail = anchor.href.slice(7);
  let ok = false;
  try {
    await navigator.clipboard.writeText(mail);
    ok = true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(anchor);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try { ok = document.execCommand('copy'); } catch {}
    if (ok) selection.removeAllRanges();
  }
  toast.textContent = ok ? 'Email copied' : 'Select and copy the address';
  clearTimeout(timer);
  timer = setTimeout(() => { toast.textContent = ''; }, 2300);
});

many('.more').forEach(btn => {
  btn.addEventListener('click', () => {
    const list = document.getElementById(btn.getAttribute('aria-controls'));
    list.hidden = !list.hidden;
    btn.setAttribute('aria-expanded', String(!list.hidden));
    updateNav();
  });
});
const filters = many('[data-filter]');
const entries = many('[data-type]');
function applyFilter(key) {
  filters.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.filter === key)));
  entries.forEach(item => {
    item.hidden = key !== 'all' && !item.dataset.type.split(' ').includes(key);
  });
  one('.extras').hidden = !one('.extras [data-type]:not([hidden])');
  updateNav();
}
filters.forEach(btn => btn.addEventListener('click', () => applyFilter(btn.dataset.filter)));

function reveal(hash) {
  if (!hash) return;
  const target = document.getElementById(hash.slice(1));
  if (!target) return;
  if (target.hidden || target.closest('[hidden]')) applyFilter('all');
  if (target.matches('details')) target.open = true;
  if (target.id === 'articles') target.querySelector('details').open = true;
}
many('a[href^="#"]').forEach(a => a.addEventListener('click', () => reveal(a.hash)));
window.addEventListener('hashchange', () => reveal(location.hash));
reveal(location.hash);

function updateNav() {
  let active = nav[0];
  const nearEnd = window.innerHeight + scrollY >= root.scrollHeight - 3;
  for (const link of nav) {
    if (one(link.hash).getBoundingClientRect().top <= one('header').offsetHeight + 38) active = link;
  }
  if (nearEnd) active = nav[nav.length-1];
  nav.forEach(link => {
    if (active === link) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
let queued = false;
function scheduleNav() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { updateNav(); queued = false; });
}
window.addEventListener('scroll', scheduleNav, {passive:true});
window.addEventListener('resize', scheduleNav);
many('details').forEach(d => d.addEventListener('toggle', scheduleNav));
updateNav();

many('[data-detail]').forEach(btn => {
  btn.addEventListener('click', () => {
    const dialog = document.getElementById('dlg-' + btn.dataset.detail);
    dialog.showModal();
    dialog.scrollTop = 0;
  });
});
many('dialog').forEach(d => {
  d.querySelector('[data-close]').addEventListener('click', () => d.close());
  d.addEventListener('click', event => { if (event.target === d) d.close(); });
});

// Read captions and file URLs from the project gallery itself.
const viewer = one('#viewer');
const stage = one('#large-shot');
let photos = [];
let index = 0;
function displayPhoto(position) {
  index = (position + photos.length) % photos.length;
  const img = photos[index];
  stage.alt = img.alt;
  stage.src = img.src;
  viewer.classList.toggle('tall', img.height > img.width || Number(img.getAttribute('height')) > Number(img.getAttribute('width')));
  one('#gallery-caption').textContent = img.alt;
  one('#position').textContent = (index + 1) + ' / ' + photos.length;
  one('#full-shot').href = img.src;
  one('#viewer .pager').hidden = photos.length < 2;
}
many('[data-view]').forEach(button => {
  button.addEventListener('click', () => {
    const collection = one('[data-collection="' + button.dataset.view + '"]');
    photos = Array.from(collection.querySelectorAll('img'));
    one('#gallery-title').textContent = collection.dataset.title;
    displayPhoto(Number(button.dataset.index || 0));
    viewer.showModal();
    viewer.scrollTop = 0;
  });
});
one('#previous').addEventListener('click', () => displayPhoto(index - 1));
one('#next').addEventListener('click', () => displayPhoto(index + 1));
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    displayPhoto(index + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});
let startTouch = null;
const frame = one('#viewer .stage');
frame.addEventListener('touchstart', event => {
  startTouch = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
frame.addEventListener('touchend', event => {
  if (!startTouch || event.touches.length || !event.changedTouches.length) return;
  const dx = event.changedTouches[0].clientX - startTouch.clientX;
  const dy = event.changedTouches[0].clientY - startTouch.clientY;
  startTouch = null;
  if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(dy)) displayPhoto(index + (dx < 0 ? 1 : -1));
}, {passive:true});
frame.addEventListener('touchcancel', () => { startTouch = null; });

const bore = one('#diameter');
const slot = one('#slot');
function drawDimensions() {
  const r = Number(bore.value), x = Number(slot.value);
  // Two SVG units per mm. The slot endpoints are shared by both contours.
  one('#demo-bore').setAttribute('r',r);
  one('#demo-dia').setAttribute('d','M-'+r+' 0H'+r);
  one('#demo-dia-label').textContent = 'Ø'+r;
  one('#out-diameter').textContent = r+' mm';
  bore.setAttribute('aria-valuetext',r+' mm');
  const segment = 'M-'+x+' -70V-5H'+x+'V-70';
  one('#outline').setAttribute('d','M-105 87V-70H-'+x+'V-5H'+x+'V-70H105V87Z');
  one('#slot-line').setAttribute('d',segment);
  one('#slot-ext').setAttribute('d','M-'+x+' -70V-100M'+x+' -70V-100');
  one('#slot-dim').setAttribute('d','M-'+x+' -92H'+x);
  one('#slot-label').textContent = x;
  one('#out-slot').textContent = x+' mm';
  slot.setAttribute('aria-valuetext',x+' mm');
  many('#joint-set circle').forEach((point,i) => point.setAttribute('cx',i<2 ? -x : x));
}
[bore,slot].forEach(input => input.addEventListener('input',drawDimensions));
one('#reset').addEventListener('click', () => {
  bore.value=bore.defaultValue;
  slot.value=slot.defaultValue;
  drawDimensions();
});
drawDimensions();
