{
const $ = (i) => document.getElementById(i), all = (s, r = document) => [...r.querySelectorAll(s)];
const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k); return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Patch note et téléchargement : tout vient de versions.json.
const day = (s) => new Date(s + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const row = (r) => {
  const t = el('time', '', day(r.date)); t.dateTime = r.date;
  return el('article', 'rel', el('div', '', el('strong', '', r.v), t), el('div', '', el('h3', '', r.titre), el('ul', '', ...r.notes.map((n) => el('li', '', n)))));
};
fetch('versions.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((d) => {
  const last = d.versions[0]; if ($('sky-v') && d.skylanders) $('sky-v').textContent = d.skylanders;
  const ready = /^https:\/\/|^[\w.-]+\.exe$/.test(d.telechargement);
  if (ready) for (const a of all('[data-dl]')) { a.href = d.telechargement; a.hidden = false; }
  // « amis » : lien Google Drive de la version complète, ouvert aux seules personnes invitées. Vide, rien ne s'affiche.
  if (/^https:\/\/drive\.google\.com\//.test(d.amis)) {
    for (const a of all('[data-amis]')) { a.href = d.amis; a.target = '_blank'; a.rel = 'noopener'; a.hidden = false; }
    for (const p of all('[data-si-amis]')) p.hidden = false;
  }
  if (!$('list')) return;
  const show = (n) => $('list').replaceChildren(...d.versions.slice(0, n).map(row));
  show(6);
  $('more').hidden = d.versions.length < 7;
  $('more').onclick = () => { show(d.versions.length); $('more').hidden = true; };
  const line = `Dernière version : ${last.v}, du ${day(last.date)}`;
  $('meta').textContent = line; document.querySelector('.last').textContent = `${line}. ${ready ? d.taille + ', ' : ''}Windows 64 bits, édition publique.`;
  if (!ready) return;
  $('dl').href = d.telechargement; $('dl').firstChild.textContent = 'Télécharger Kustory'; $('dl').removeAttribute('aria-disabled');
  $('sha').textContent = d.sha256; $('print').hidden = false;
}).catch(() => { if ($('list')) $('list').textContent = 'Le patch note n’a pas pu se charger. Recharge la page pour réessayer.'; });

// Skylanders : choisir un jeu change l'île, le ciel et l'image officielle. Les îles tournent seules jusqu'au premier clic.
const worlds = all('.world'), skies = all('.sky'), games = all('.pick button'), show = document.querySelector('.show');
const load = (w) => { const m = w.querySelector('.isle'); if (m.dataset.src) { m.src = m.dataset.src; delete m.dataset.src; } return m.decode().catch(() => {}); };
let now = 0, turn = 0, wanted = 0, seen = true;
async function world(i) {
  if (i === now) return; wanted = i; await load(worlds[i]); if (wanted !== i) return;
  now = i; [worlds, skies].forEach((g) => g.forEach((e, k) => e.classList.toggle('on', k === i))); games.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
}
const stop = () => { clearInterval(turn); turn = 0; };
games.forEach((b, i) => b.addEventListener('click', () => { stop(); world(i); }));
addEventListener('load', () => {
  let i = 1; const next = () => { if (i < worlds.length) load(worlds[i++]).then(() => setTimeout(next, 150)); }; next();
  if (!calm && worlds.length) turn = setInterval(() => { if (seen && !document.hidden && !$('player').open && !show.matches(':focus-within') && !show.querySelector('.worlds').matches(':hover')) world((now + 1) % worlds.length); }, 6500);
});
if (show) new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; show.classList.toggle('off', !seen); }).observe(show);

// Choix du personnage
const heroes = all('.stage article'), cast = all('.cast button');
cast.forEach((b, i) => b.addEventListener('click', () => { heroes.forEach((h, k) => h.classList.toggle('on', k === i)); cast.forEach((c, k) => c.setAttribute('aria-pressed', k === i)); }));

// Vidéos officielles : un seul lecteur, chargé au clic
const player = $('player'), close = () => player.close();
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-v]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || !player.showModal) return; e.preventDefault(); stop();
  const f = el('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.v}?autoplay=1&rel=0&hl=fr`; f.title = a.dataset.title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin';
  $('film-name').textContent = a.dataset.title; $('film-out').href = a.href; player.querySelector('.screen').replaceChildren(f); player.showModal();
});
$('film-close').onclick = close; player.addEventListener('click', (e) => { if (e.target === player) close(); });
player.addEventListener('close', () => player.querySelector('.screen').replaceChildren());
}
