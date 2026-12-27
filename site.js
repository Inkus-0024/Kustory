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
  $('sha').textContent = d.sha256; $('print').hidden = false;
}).catch(() => { $('list').textContent = 'Le patch note n’a pas pu se charger. Recharge la page pour réessayer.'; });

// Le coffre
$('chest').onclick = () => {
  const d = $('d-chest'), open = d.classList.contains('open');
  const go = () => { d.classList.toggle('open', !open); $('chest').firstChild.textContent = open ? 'Ouvrir le coffre' : 'Refermer'; };
  if (open || calm) return go();
  d.classList.add('shake'); setTimeout(() => { d.classList.remove('shake'); go(); }, 420);
};

// La manette : deux boutons touchés échangent leur rôle.
const role = { A: 'A', B: 'B', X: 'X', Y: 'Y' }; let first = null;
const keys = Object.entries({ Y: [254, 92], B: [280, 118], A: [254, 144], X: [228, 118] }).map(([id, [x, y]]) => {
  const g = document.createElementNS(NS, 'g'), c = document.createElementNS(NS, 'circle'), t = document.createElementNS(NS, 'text');
  g.setAttribute('role', 'button'); g.setAttribute('tabindex', 0);
  for (const [k, v] of [['cx', x], ['cy', y], ['r', 17]]) c.setAttribute(k, v);
  t.setAttribute('x', x); t.setAttribute('y', y + 7); g.append(c, t); $('keys').append(g);
  const press = () => {
    if (!first) first = id; else { [role[first], role[id]] = [role[id], role[first]]; first = null; }
    draw();
  };
  g.addEventListener('click', press); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } });
  return { id, g, c, t };
});
function draw() {
  for (const { id, g, c, t } of keys) {
    t.textContent = role[id]; g.setAttribute('aria-label', `Bouton ${id}, rôle ${role[id]}`);
    c.setAttribute('fill', first === id ? '#e0245e' : role[id] === id ? '#1b4fe0' : '#000'); c.setAttribute('r', first === id ? 20 : 17);
  }
  $('say').textContent = first ? `Bouton ${first} choisi. Touche celui avec qui échanger.` : 'ABXY'.split('').map((k) => `${k} fait ${role[k]}`).join(', ') + '.';
}
draw();

// Deux écrans qui montrent la même partie
const duo = $('duo'), g = duo.getContext('2d'), ball = { x: 200, y: 120, vx: 210, vy: 165 }, pad = [130, 130];
function screen(x, y, name) {
  g.fillStyle = '#121213'; g.beginPath(); g.roundRect(x, y, 470, 330, 26); g.fill(); g.fillRect(x + 175, y + 330, 120, 40); g.beginPath(); g.roundRect(x + 115, y + 366, 240, 16, 8); g.fill();
  g.save(); g.beginPath(); g.roundRect(x + 16, y + 16, 438, 298, 14); g.clip(); g.fillStyle = '#1b4fe0'; g.fillRect(x, y, 470, 330); g.translate(x + 16, y + 16);
  g.fillStyle = '#ffffff55'; for (let i = 8; i < 298; i += 32) g.fillRect(216, i, 6, 16);
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(14, pad[0] - 38, 14, 76, 7); g.roundRect(410, pad[1] - 38, 14, 76, 7); g.fill(); g.beginPath(); g.arc(ball.x, ball.y, 13, 0, 7); g.fill(); g.restore();
  g.fillStyle = '#000'; g.font = '750 34px Archivo, Arial'; g.textAlign = 'center'; g.fillText(name, x + 235, y + 436);
}
function play(dt, t) {
  ball.x += ball.vx * dt; ball.y += ball.vy * dt;
  if (ball.y < 13 || ball.y > 285) { ball.vy *= -1; ball.y = Math.min(285, Math.max(13, ball.y)); }
  if (ball.x < 41 || ball.x > 397) { ball.vx *= -1; ball.x = Math.min(397, Math.max(41, ball.x)); }
  pad.forEach((p, i) => { const near = i ? ball.vx > 0 : ball.vx < 0; pad[i] += ((near ? ball.y : 149) - p) * Math.min(1, dt * (near ? 9 : 2)); pad[i] = Math.min(258, Math.max(40, pad[i])); });
  g.clearRect(0, 0, 1120, 600); screen(20, 50, 'Toi'); screen(630, 50, 'Ton ami');
  g.fillStyle = '#1b4fe0'; for (let i = 0; i < 5; i++) { const k = (t * .6 + i / 5) % 1; g.beginPath(); g.arc(498 + k * 124, 215 + Math.sin(k * 9 + t * 3) * 14, 5 + 5 * Math.sin(k * 3.14), 0, 7); g.fill(); }
}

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
let last = 0, shown = 1;
function frame(now) {
  const t = now / 1000, dt = Math.min(.04, t - last); last = t;
  drips.forEach((d) => drip(d, t)); sea(t);
  const b = log.getBoundingClientRect(); if (b.top < innerHeight && b.bottom > 0) flow.style.setProperty('--f', Math.min(b.height - 24, Math.max(0, innerHeight * .6 - b.top)) + 'px');
  const v = duo.getBoundingClientRect(); if (v.top < innerHeight && v.bottom > 0) play(calm ? 0 : dt, calm ? 1 : t);
  if (!calm) { const n = (t % 4 > 1.25 && t % 4 < 3.5) ? Math.min(15, 1 + Math.floor((t % 4 - 1.25) * 14)) : 1; if (n !== shown) $('lvl').textContent = shown = n; requestAnimationFrame(frame); }
}
// La figurine et le compteur de niveau partagent la même horloge.
if (!calm) document.querySelectorAll('.pawn,.lit').forEach((e) => { e.style.animationDelay = `${-(performance.now() / 1000 % 4)}s`; });
requestAnimationFrame(frame);
if (calm) { $('lvl').textContent = 15; addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true }); addEventListener('resize', () => requestAnimationFrame(frame)); }
}
