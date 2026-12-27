{
const $ = (i) => document.getElementById(i);
const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k); return e; };
const NS = 'http://www.w3.org/2000/svg';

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

// Coulures entre les parties : dessinées une fois, puis déplacées par le CSS au fil du défilement
const LEN = [.5, .92, .3, .7, 1, .42, .8, .25, .62, .95, .36, .74, .5, .88, .3, .66];
const svg = (w, h, d) => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('width', w); s.setAttribute('height', h); p.setAttribute('d', d); s.append(p); return s; };
let width = 0;
function drips() {
  if (innerWidth === width) return; width = innerWidth;
  document.querySelectorAll('.drip').forEach((box, i) => {
    const W = box.clientWidth, H = box.clientHeight, n = Math.max(5, Math.round(W / 105)), w = W / n, base = H * .2, falls = ['', '', '']; let s = `M${-w} 0V${base}`, end = -w;
    for (let k = 0; k < n; k++) {
      const r = w * (.2 + .09 * ((k * 7 + i) % 3)), x = k * w + w / 2 - r, gap = (x - end) / 2, L = (H - base - r - 8) * LEN[(k * 5 + i * 3) % 16];
      falls[(k * 2 + i) % 3] += `M${x} 0V${base + L}a${r} ${r} 0 0 0 ${2 * r} 0V0Z`; s += `A${gap} ${gap * .8} 0 0 1 ${x} ${base}a${r} ${r * .55} 0 0 0 ${2 * r} 0`; end = x + 2 * r;
    }
    box.replaceChildren(...falls.map((d) => svg(W, H, d)), svg(W, H, s + `A${w} ${w * .5} 0 0 1 ${W + w} ${base}V0Z`));
  });
}
drips(); addEventListener('resize', drips);
let crest = 'M0 240'; for (let x = 0; x <= 2000; x += 20) { const a = x / 1000 * Math.PI * 2; crest += `L${x} ${18 + Math.sin(a * 2) * 11 + Math.sin(a * 5) * 4}`; }
document.querySelector('.tide path').setAttribute('d', crest + 'L2000 240Z');

// Vidéos officielles : un seul lecteur, chargé au clic
const player = $('player'), close = () => player.close();
document.addEventListener('click', (e) => {
  const a = e.target.closest('.film'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || !player.showModal) return; e.preventDefault();
  const f = el('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.v}?autoplay=1&rel=0&hl=fr`; f.title = a.dataset.title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin';
  $('film-name').textContent = a.dataset.title; $('film-out').href = a.href; player.querySelector('.screen').replaceChildren(f); player.showModal();
});
$('film-close').onclick = close; player.addEventListener('click', (e) => { if (e.target === player) close(); });
player.addEventListener('close', () => player.querySelector('.screen').replaceChildren());
}
