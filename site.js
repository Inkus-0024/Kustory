{
const $ = (i) => document.getElementById(i);
const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k); return e; };
const NS = 'http://www.w3.org/2000/svg';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Patch note et téléchargement : tout vient de versions.json.
const day = (s) => new Date(s + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const row = (r) => {
  const t = el('time', '', day(r.date)); t.dateTime = r.date;
  return el('article', 'rel', el('div', '', el('strong', '', r.v), t), el('div', '', el('h3', '', r.titre), el('ul', '', ...r.notes.map((n) => el('li', '', n)))));
};
fetch('versions.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((d) => {
  const show = (n) => $('list').replaceChildren(...d.versions.slice(0, n).map(row));
  show(6);
  if (d.skylanders) $('sky-v').textContent = d.skylanders;
  $('more').hidden = d.versions.length < 7;
  $('more').onclick = () => { show(d.versions.length); $('more').hidden = true; };
  const ready = /^https:\/\/|^[\w.-]+\.exe$/.test(d.telechargement);
  $('meta').textContent = `Version ${d.versions[0].v}, ${ready ? d.taille + ', ' : ''}pour Windows 64 bits`;
  if (!ready) return;
  $('dl').href = d.telechargement; $('dl').firstChild.textContent = 'Télécharger Kustory'; $('dl').removeAttribute('aria-disabled');
  for (const a of document.querySelectorAll('[data-dl]')) { a.href = d.telechargement; a.hidden = false; }
  $('sha').textContent = d.sha256; $('print').hidden = false;
}).catch(() => { $('list').textContent = 'Le patch note n’a pas pu se charger. Recharge la page pour réessayer.'; });

// Coulures entre les parties, vague dans « Bientôt », ligne du patch note
const LEN = [.5, .92, .3, .7, 1, .42, .8, .25, .62, .95, .36, .74, .5, .88, .3, .66];
const drips = [...document.querySelectorAll('.drip')].map((s, i) => ({ s, p: s.firstElementChild, i, on: true, v: 0 }));
function drip(d, t) {
  const W = innerWidth, H = d.s.clientHeight, box = d.s.getBoundingClientRect();
  if (box.bottom < -50 || box.top > innerHeight + 50) return;
  d.v = Math.min(1, Math.max(0, (innerHeight - box.top) / (innerHeight * .8)));
  const n = Math.max(5, Math.round(W / 105)), w = W / n, base = H * .2; let s = `M${-w} 0V${base}`, end = -w;
  for (let k = 0; k < n; k++) {
    const r = w * (.2 + .09 * ((k * 7 + d.i) % 3)), x = k * w + w / 2 - r, gap = (x - end) / 2;
    const L = Math.max(0, (H - base - r - 8) * LEN[(k * 5 + d.i * 3) % 16] * d.v + (calm ? 0 : Math.sin(t * 1.3 + k * 1.7) * 5 * d.v));
    s += `A${gap} ${gap * .8} 0 0 1 ${x} ${base}V${base + L}a${r} ${r} 0 0 0 ${2 * r} 0V${base}`; end = x + 2 * r;
  }
  d.p.setAttribute('d', s + `A${w} ${w * .5} 0 0 1 ${W + w} ${base}V0Z`);
}
const wave = $('fill').querySelector('g path'), log = $('log'), flow = $('flow');
function sea(t) {
  const b = $('fill').getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) return;
  const k = Math.min(1, Math.max(0, (innerHeight - b.top) / (innerHeight * .9))), y = 235 - 150 * k; let s = 'M0 240';
  for (let x = 0; x <= 1000; x += 25) s += `L${x} ${y + Math.sin(x / 75 + t * 2) * 11 + Math.sin(x / 31 - t * 1.4) * 4}`;
  wave.setAttribute('d', s + 'L1000 240Z');
}
function frame(now) {
  const t = now / 1000;
  drips.forEach((d) => drip(d, t)); sea(t);
  const b = log.getBoundingClientRect(); if (b.top < innerHeight && b.bottom > 0) flow.style.setProperty('--f', Math.min(b.height - 24, Math.max(0, innerHeight * .6 - b.top)) + 'px');
  if (!calm) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (calm) { addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true }); addEventListener('resize', () => requestAnimationFrame(frame)); }
}
