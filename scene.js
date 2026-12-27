// L'histoire en 3D : une mer d'encre que la caméra traverse au fil du défilement.
// T = position dans l'histoire : 0 accueil, 1 Skylanders, 2 vraie figurine, 3 partie à deux, 4 coffre, 5 progression.
// Les objets des chapitres 2 à 5 comptent en t = T - 1.
import * as THREE from 'three';

const story = document.getElementById('story'), stage = document.getElementById('stage'), canvas = document.getElementById('ink');
const chapters = [...document.querySelectorAll('.ch')], tags = [...document.querySelectorAll('.tag')];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = 3.2 / 717, CX = 502, CY = 535, SEA = -1.1, TAU = Math.PI * 2;
const mix = (a, b, k) => a + (b - a) * k, cut = (x) => Math.min(1, Math.max(0, x));
const ease = (x, a, b) => { const k = cut((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const bounce = (k) => { if (k < .55) return 1 - (k / .55) ** 2; const u = (k - .55) / .45; return Math.sin(u * Math.PI) * .16 * (1 - u); };
const SKIES = [['#f4f4f2', '#0b0b0c'], ['#ff5a26', '#e8420e'], ['#2558f0', '#1741c4'], ['#121216', '#08080a'], ['#ffd02e', '#f3b400'], ['#f4f4f2', '#d9dadf']].map((p) => p.map((c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace)));

function outline() {
  const parts = document.querySelector('#k path').getAttribute('d').match(/M[^M]*/g).map((d) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d);
    const n = p.getTotalLength(), count = Math.max(48, Math.min(380, Math.round(n / 9)));
    return Array.from({ length: count }, (_, i) => { const q = p.getPointAtLength(n * i / count); return new THREE.Vector2((q.x - CX) * S, (CY - q.y) * S); });
  });
  const area = (a) => Math.abs(THREE.ShapeUtils.area(a));
  return parts.sort((a, b) => area(b) - area(a));
}

function studio(renderer) {
  const s = new THREE.Scene(), box = (w, h, x, y, z, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c, c, c), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color(.16, .16, .18);
  box(5, 9, -9, 3, 4, 7); box(2, 9, 9, 2, 3, 9); box(12, 3, 0, 9, 2, 5); box(1, 8, 4, 0, 9, 3); box(3, 7, -4.5, 2.5, 8, .8);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}

const rounded = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
const slab = (w, h, d, r) => new THREE.ExtrudeGeometry(rounded(w, h, r), { depth: d, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelOffset: -.03, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -d / 2);

function start() {
  let started = false;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), world = new THREE.Group(), camera = new THREE.PerspectiveCamera(32, 1, .1, 500);
  scene.add(world); scene.environment = studio(renderer);
  const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 40 }); scene.add(sun, sun.target);

  const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .2, metalness: 0, clearcoat: 1, clearcoatRoughness: .06, ...o });
  // Tout ce qui est peint partage deux matières : la couleur est dans les sommets, et melt() soude chaque objet en un seul maillage.
  const dye = (c) => { const m = new THREE.MeshBasicMaterial(); m.userData.c = new THREE.Color(c); return m; };
  const M = { ink: dye(0x060607), white: dye(0xf2f2ef), blue: dye(0x1b4fe0), yellow: dye(0xffc21a), pink: dye(0xf0427a), grey: dye(0x2b2b2f), black: dye(0x050505), eye: dye(0xffffff) };
  const PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2 }), PAINT2 = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2, side: 2 });
  const gloss = phys(0x060607), lit = phys(0x1b4fe0, { emissive: 0x1b4fe0, emissiveIntensity: .35 });
  const mesh = (g, m, x = 0, y = 0, z = 0, on = null) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; on?.add(o); return o; };

  function melt(group, paint = PAINT) {
    const parts = []; group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(); group.traverse((o) => { if (o.isMesh && o.material.userData.c) parts.push(o); });
    let nv = 0, ni = 0; for (const { geometry: g } of parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint32Array(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3(), mx = new THREE.Matrix4(); let at = 0, k = 0;
    for (const o of parts) {
      const { position: P, normal: Q } = o.geometry.attributes, I = o.geometry.index, c = o.material.userData.c; mx.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mx);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mx).toArray(pos, (at + i) * 3); v.fromBufferAttribute(Q, i).applyMatrix3(nm).normalize().toArray(nor, (at + i) * 3); c.toArray(col, (at + i) * 3); }
      if (I) for (let i = 0; i < I.count; i++) idx[k++] = I.getX(i) + at; else for (let i = 0; i < P.count; i++) idx[k++] = at + i;
      at += P.count; o.removeFromParent();
    }
    const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(n, new THREE.BufferAttribute(a, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    return mesh(g, paint, 0, 0, 0, group);
  }

  // ---------- Le logo
  const [body, ...holes] = outline(), shape = new THREE.Shape(body), bevel = { bevelEnabled: true, bevelThickness: .1, bevelSize: .045, bevelOffset: -.045, bevelSegments: 4 };
  shape.holes = holes.map((h) => new THREE.Path(h));
  const logo = new THREE.Group(), rig = new THREE.Group(); rig.add(logo); world.add(rig);
  mesh(new THREE.ExtrudeGeometry(shape, { depth: .5, ...bevel }), gloss, 0, 0, -.25, logo);
  const buttons = holes.map((h) => {
    const c = h.reduce((a, p) => a.add(p), new THREE.Vector2()).divideScalar(h.length);
    return mesh(new THREE.ExtrudeGeometry(new THREE.Shape(h.map((p) => p.clone().sub(c).multiplyScalar(.84))), { depth: .5, ...bevel, bevelSize: .03, bevelOffset: -.03 }), lit, c.x, c.y, -.18, logo);
  });

  // ---------- Les figurines : des gouttes d'encre, chacune avec sa coiffe
  const curve = new THREE.SplineCurve([[.0, .1], [.24, .1], [.36, .24], [.385, .42], [.33, .61], [.215, .79], [.12, .94], [.05, 1.07], [0, 1.12]].map(([x, y]) => new THREE.Vector2(x, y)));
  const blob = new THREE.LatheGeometry(curve.getPoints(30).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 32), bp = blob.attributes.position;
  for (let i = 0; i < bp.count; i++) { const y = bp.getY(i); if (y > .6) bp.setX(i, bp.getX(i) + (y - .6) ** 2 * .75); } blob.computeVertexNormals();
  const G = { base: new THREE.CylinderGeometry(.44, .5, .12, 36), eye: new THREE.SphereGeometry(.095, 18, 14).scale(1, 1.3, .55), pupil: new THREE.SphereGeometry(.05, 14, 10).scale(1, 1.3, .6), cone: new THREE.ConeGeometry(.09, .34, 16), ball: new THREE.SphereGeometry(.1, 18, 14), ring: new THREE.TorusGeometry(.3, .045, 10, 32), foot: new THREE.SphereGeometry(.13, 16, 12).scale(1, .6, 1.35), arm: new THREE.CapsuleGeometry(.06, .18, 4, 10) };
  const molds = new Map();
  function mold(color, hat) {
    const b = new THREE.Group(), m = M[color], alt = M[color === 'white' ? 'blue' : 'white']; mesh(blob, m, 0, .02, 0, b);
    for (const s of [-1, 1]) {
      mesh(G.eye, M.eye, s * .13, .53, .3, b).rotation.set(-.12, s * .35, 0); mesh(G.pupil, M.black, s * .125 + .015, .53, .348, b);
      mesh(G.foot, m, s * .16, .17, .2, b); const a = mesh(G.arm, m, s * .42, .38, .06, b); a.rotation.z = s * .7;
      if (hat === 'cornes') { const c = mesh(G.cone, alt, s * .24, .82, .02, b); c.rotation.z = -s * .55; }
      if (hat === 'ailes') { const w = mesh(G.ball, alt, s * .42, .62, -.2, b); w.scale.set(2.6, 1.1, .35); w.rotation.z = s * .6; }
    }
    if (hat === 'halo') { const r = mesh(G.ring, M.yellow, .12, 1.28, 0, b); r.rotation.x = 1.45; }
    if (hat === 'antenne') mesh(G.ball, alt, .2, 1.18, 0, b);
    if (hat === 'ceinture') { const r = mesh(G.ring, alt, 0, .33, 0, b); r.rotation.x = Math.PI / 2; r.scale.set(1.24, 1.24, 1.6); }
    return melt(b).geometry;
  }
  const once = (key, make) => { if (!molds.has(key)) molds.set(key, make()); return molds.get(key); };
  function figure(color, hat = '', base = 'white') {
    const g = new THREE.Group(); mesh(once(base, () => { const h = new THREE.Group(); mesh(G.base, M[base], 0, .06, 0, h); return melt(h).geometry; }), PAINT, 0, 0, 0, g);
    g.userData = { body: mesh(once(color + hat, () => mold(color, hat)), PAINT, 0, 0, 0, g), hop: -9 }; return g;
  }

  // ---------- L'écran : un petit jeu, le même sur les deux ordinateurs
  const pic = document.createElement('canvas'); pic.width = 640; pic.height = 360; const g2 = pic.getContext('2d');
  const tex = new THREE.CanvasTexture(pic); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const drop2 = (x, y, r, c, eye = '#fff') => { g2.fillStyle = c; g2.beginPath(); g2.moveTo(x + r * .5, y - r * 2.3); g2.bezierCurveTo(x + r * .3, y - r * 1.3, x + r, y - r, x + r, y - r * .1); g2.arc(x, y - r * .1, r, 0, Math.PI); g2.bezierCurveTo(x - r, y - r, x - r * .2, y - r * 1.4, x + r * .5, y - r * 2.3); g2.fill(); g2.fillStyle = eye; g2.beginPath(); g2.ellipse(x + r * .15, y - r * .3, r * .2, r * .3, 0, 0, 7); g2.ellipse(x + r * .65, y - r * .3, r * .18, r * .3, 0, 0, 7); g2.fill(); };
  const ground = (x) => 262 + Math.sin(x * .006) * 26 + Math.sin(x * .017) * 8;
  function game(time, one, two, level) {
    const g = g2, sx = time * 95; g.fillStyle = '#8fd0ff'; g.fillRect(0, 0, 640, 360); g.fillStyle = '#fff'; g.beginPath(); g.arc(520, 82, 38, 0, 7); g.fill();
    for (const [c, k, h, a] of [['#6aa8f5', .2, 200, 46], ['#3c74e6', .45, 238, 30]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 360); for (let x = 0; x <= 640; x += 16) g.lineTo(x, h + Math.sin((x + sx * k) * .012) * a + Math.sin((x + sx * k) * .031) * a * .3); g.lineTo(640, 360); g.fill(); }
    g.fillStyle = '#121213'; g.beginPath(); g.moveTo(0, 360); for (let x = 0; x <= 640; x += 10) g.lineTo(x, ground(x + sx)); g.lineTo(640, 360); g.fill();
    g.fillStyle = '#ffc21a'; for (let i = 0; i < 6; i++) { const wx = Math.floor(sx / 130) * 130 + i * 130 + 60, x = wx - sx; if (one && x < 215) continue; g.beginPath(); g.ellipse(x, ground(wx) - 74 - 26 * Math.abs(Math.sin(wx)), 13 * Math.abs(Math.cos(time * 3 + i)), 14, 0, 0, 7); g.fill(); }
    const jump = (o) => Math.max(0, Math.sin(time * 3.1 + o)) * 58;
    if (two) drop2(150, ground(150 + sx) - 22 - jump(2) * two, 25, '#ffc21a', '#121213');
    if (one) drop2(236, ground(236 + sx) - 22 - jump(0) * one, 27, '#121213');
    g.textAlign = 'left'; g.font = '800 30px Archivo, Arial';
    if (one) { g.fillStyle = '#121213'; g.beginPath(); g.roundRect(20, 18, 182, 48, 24); g.fill(); g.fillStyle = '#fff'; g.fillText(`Niveau ${level}`, 40, 52); }
    if (two) { g.fillStyle = '#ffc21a'; g.beginPath(); g.roundRect(214, 18, 172, 48, 24); g.fill(); g.fillStyle = '#121213'; g.fillText('Joueur 2', 236, 52); }
    if (!one) { g.fillStyle = '#121213'; g.textAlign = 'center'; g.font = '850 44px Archivo, Arial'; g.fillText('Pose ta figurine', 320, 150); }
    tex.needsUpdate = true;
  }
  const saves = document.createElement('canvas'); saves.width = 640; saves.height = 360; const savesTex = new THREE.CanvasTexture(saves); savesTex.colorSpace = THREE.SRGBColorSpace;
  const drawSaves = () => {
    const g = saves.getContext('2d'); g.fillStyle = '#1b4fe0'; g.fillRect(0, 0, 640, 360); g.fillStyle = '#fff'; g.font = '850 50px Archivo, Arial'; g.fillText('Ta partie', 44, 82);
    ['Sauvegardes', 'Figurines', 'Succès'].forEach((n, i) => { const y = 122 + i * 72; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(44, y, 552, 56, 28); g.fill(); g.fillStyle = '#121213'; g.font = '750 30px Archivo, Arial'; g.fillText(n, 72, y + 39); g.strokeStyle = '#1b4fe0'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(536, y + 28); g.lineTo(548, y + 40); g.lineTo(570, y + 17); g.stroke(); });
    savesTex.needsUpdate = true;
  };
  drawSaves(); document.fonts?.ready.then(() => { drawSaves(); if (calm) step(0); });

  const PC = { case: slab(3.3, 1.95, .14, .13), glass: new THREE.PlaneGeometry(3.08, 1.73), neck: slab(.34, .6, .1, .05), foot: new THREE.CylinderGeometry(.62, .66, .07, 36) };
  function computer(map) { const g = new THREE.Group(); mesh(PC.case, M.ink, 0, 1.5, 0, g); const s = mesh(PC.glass, new THREE.MeshBasicMaterial({ map, toneMapped: false }), 0, 1.5, .105, g); s.castShadow = false; mesh(PC.neck, M.grey, 0, .36, -.05, g); mesh(PC.foot, M.grey, 0, .04, -.05, g); return g; }

  // ---------- La saga : six panneaux, un par jeu
  const saga = new THREE.Group(); saga.position.set(-20, SEA, 0); world.add(saga);
  // Les images sont les vignettes des bandes-annonces officielles, servies par YouTube ; un clic ouvre la vidéo.
  const boardGeo = slab(1.86, 1.38, .12, .16), faceGeo = new THREE.BoxGeometry(1.7, 1.22, .19);
  const boards = [...document.querySelectorAll('.games a')].map((film, i) => {
    const year = film.dataset.year, name = film.dataset.name, [bg, fg] = [['#1b4fe0', '#fff'], ['#121213', '#fff'], ['#ffd02e', '#000'], ['#f4f4f2', '#000'], ['#121213', '#fff'], ['#1b4fe0', '#fff']][i];
    const b = new THREE.Group(), c = document.createElement('canvas'), map = new THREE.CanvasTexture(c), pic = new Image(); c.width = 680; c.height = 488; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const paint = () => {
      const g = c.getContext('2d'), got = pic.naturalWidth > 200; g.fillStyle = bg; g.fillRect(0, 0, 680, 488); g.fillStyle = fg; try { g.fontStretch = 'expanded'; } catch { /* selon le navigateur */ }
      if (got) { const h = pic.naturalWidth * 9 / 16; g.drawImage(pic, 0, (pic.naturalHeight - h) / 2, pic.naturalWidth, h, 0, 0, 680, 383); g.font = '850 50px Archivo, Arial'; g.textAlign = 'left'; g.fillText(year, 28, 454); g.font = '750 40px Archivo, Arial'; g.textAlign = 'right'; g.fillText(name, 652, 451, 440); }
      else { g.textAlign = 'center'; g.font = '850 200px Archivo, Arial'; g.fillText(year, 340, 250, 620); g.font = '800 82px Archivo, Arial'; g.fillText(name, 340, 380, 600); }
      map.needsUpdate = true; if (calm && started) step(0);
    };
    pic.crossOrigin = 'anonymous'; pic.onload = paint; pic.src = `https://i.ytimg.com/vi/${film.dataset.v}/sddefault.jpg`; paint(); document.fonts?.load('850 40px Archivo').then(paint);
    mesh(boardGeo, dye(bg), 0, 0, 0, b); melt(b); const face = mesh(faceGeo, new THREE.MeshBasicMaterial({ map, toneMapped: false }), 0, 0, 0, b); face.castShadow = face.receiveShadow = false;
    b.userData = { film, face }; saga.add(b); return b;
  });

  // ---------- Un îlot : un ordinateur, un socle USB et une figurine
  const isle = new THREE.CylinderGeometry(2.55, 2.7, .7, 64), pad = slab(1.45, 1.45, .13, .32).rotateX(-Math.PI / 2), glowRing = new THREE.TorusGeometry(.6, .035, 10, 60).rotateX(Math.PI / 2);
  function island(x, color, hat) {
    const g = new THREE.Group(); g.position.set(x, SEA, 0); world.add(g); mesh(isle, M.white, 0, .08, 0, g);
    const pc = computer(tex); pc.position.set(.25, .43, -.75); pc.rotation.y = -.08; g.add(pc);
    mesh(pad, M.ink, -.95, .53, .95, g); const glow = new THREE.MeshBasicMaterial({ color: 0x5b8bff, toneMapped: false }); const r = mesh(glowRing, glow, -.95, .63, .95, g); r.castShadow = false;
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.25, .5, 1.1], [.35, .47, 1.35], [1.05, .47, .9], [.8, .47, .1], [.25, .5, -.6]].map((p) => new THREE.Vector3(...p))), 40, .035, 8), M.ink, 0, 0, 0, g);
    melt(g); const f = figure(color, hat, color === 'ink' ? 'blue' : 'white'); f.position.set(-.95, .6, .95); f.rotation.y = .15; g.add(f);
    const beam = mesh(new THREE.CylinderGeometry(.6, .6, 2.6, 40, 1, true).translate(0, 1.3, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: 'varying float y;void main(){y=position.y/2.6;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;uniform float a;void main(){float k=pow(1.-y,2.)*a;gl_FragColor=vec4(vec3(.45,.65,1.)*k,k);}' }), -.95, .62, .95, g); beam.castShadow = beam.receiveShadow = false;
    return { g, f, glow, beam, down: false };
  }
  const A = island(17, 'ink', ''), B = island(28, 'yellow', 'cornes');

  // ---------- Le lien entre les deux maisons
  const link = new THREE.Group(); world.add(link); let arc, tube; const N = 16;
  const cards = new THREE.InstancedMesh(slab(.46, .27, .04, .05), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), N), beads = new THREE.InstancedMesh(new THREE.SphereGeometry(.11, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffc21a, toneMapped: false }), N);
  cards.frustumCulled = beads.frustumCulled = false; link.add(cards, beads);
  function wire(gap) {
    B.g.position.x = 17 + gap; const h = gap > 9 ? 5.6 : 6.6, curveUp = (y, z) => new THREE.QuadraticBezierCurve3(new THREE.Vector3(17.25, SEA + 2.9 + y, z), new THREE.Vector3(17.25 + gap / 2, SEA + h + y * 2, z), new THREE.Vector3(17.25 + gap, SEA + 2.9 + y, z));
    arc = [curveUp(.05, -.7), curveUp(-.35, -.4)]; tube?.forEach((t) => { t.geometry.dispose(); link.remove(t); });
    tube = arc.map((c, i) => { const m = new THREE.Mesh(new THREE.TubeGeometry(c, 80, .022, 6), new THREE.MeshBasicMaterial({ color: i ? 0xffc21a : 0x6f97ff, toneMapped: false })); link.add(m); return m; });
  }

  // ---------- Le coffre
  const chest = new THREE.Group(); chest.position.set(50, SEA, 0); world.add(chest);
  const shell = [[2.7, .12, 1.7, 0, .06, 0], [2.7, 1.15, .12, 0, .6, .8], [2.7, 1.15, .12, 0, .6, -.8], [.12, 1.15, 1.7, 1.3, .6, 0], [.12, 1.15, 1.7, -1.3, .6, 0]];
  for (const [w, h, d, x, y, z] of shell) mesh(new THREE.BoxGeometry(w, h, d), M.ink, x, y, z, chest);
  for (const x of [-.85, .85]) mesh(new THREE.BoxGeometry(.24, 1.2, 1.8), M.white, x, .6, 0, chest);
  const inside = mesh(new THREE.PlaneGeometry(2.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 0, 1.0, 0, chest); inside.castShadow = false;
  melt(chest); const lid = new THREE.Group(); lid.position.set(0, 1.18, -.86);
  const vault = (r, len) => new THREE.CylinderGeometry(r, r, len, 40, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
  mesh(vault(.86, 2.7), M.ink, 0, 0, .86, lid); for (const x of [-.85, .85]) mesh(vault(.9, .24), M.white, x, 0, .86, lid); mesh(slab(.42, .5, .12, .1), M.blue, 0, .02, 1.78, lid); melt(lid, PAINT2); chest.add(lid);
  const POOL = [['blue', 'cornes'], ['pink', 'ailes'], ['white', 'antenne'], ['ink', 'halo'], ['pink', 'cornes'], ['blue', 'halo'], ['white', 'ceinture'], ['ink', 'ailes']];
  let prizes = [], draw = 0, reopened = -9;
  function deal() { prizes.forEach((p) => chest.remove(p)); prizes = [0, 1, 2].map((i) => { const f = figure(...POOL[(draw * 3 + i) % POOL.length], i % 2 ? 'blue' : 'white'); chest.add(f); return f; }); draw++; }
  deal();

  // ---------- Le compte : la partie passe d'un ordinateur à l'autre
  const cloud = new THREE.Group(); cloud.position.set(70, SEA, 0); world.add(cloud);
  for (const s of [-1, 1]) { mesh(isle, M.white, s * 3.5, .08, 0, cloud).scale.set(.74, 1, .74); const c = computer(savesTex); c.scale.setScalar(.95); c.position.set(s * 3.5, .43, -.1); c.rotation.y = -s * .3; cloud.add(c); }
  melt(cloud); const mark = logo.clone(); mark.scale.setScalar(.52); mark.position.set(0, 1.25, 0); cloud.add(mark);
  const riders = [['ink', ''], ['yellow', 'cornes'], ['blue', 'halo'], ['pink', 'ailes'], ['white', 'antenne'], ['ink', 'ceinture'], ['pink', 'cornes']].map((a, i) => { const f = figure(...a, i % 2 ? 'blue' : 'yellow'); cloud.add(f); return f; });

  // ---------- La mer et son reflet
  const R = 14, rings = Array.from({ length: R }, () => new THREE.Vector4(0, 0, -99, 0)); let ring = 0;
  const mirror = new THREE.WebGLRenderTarget(16, 16, { colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8', samples: 4 }); mirror.isXRRenderTarget = true; // mêmes réglages de couleur que l'écran : les matières gardent le même programme dans les deux passes
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 320).rotateX(-Math.PI / 2).translate(0, 0, -110), new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, r: { value: rings }, map: { value: mirror.texture }, size: { value: new THREE.Vector2(1, 1) }, ink: { value: new THREE.Color() }, sky: { value: new THREE.Color() }, on: { value: 1 } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform float t,on;uniform vec4 r[${R}];uniform sampler2D map;uniform vec2 size;uniform vec3 ink,sky;
void main(){vec2 g=vec2(0.);float d=length(w.xz-cameraPosition.xz),far=1./(1.+d*d*.0035);
for(int i=0;i<${R};i++){if(r[i].w==0.)continue;vec2 v=w.xz-r[i].xy;float l=length(v)+.001,a=t-r[i].z,f=l-a*1.7;
float e=r[i].w*exp(-f*f*3.5)*exp(-a*.75)*step(0.,a);g+=v/l*cos(f*11.)*e;}
g+=vec2(cos(w.x*1.1+t*.7+w.z*.5),sin(w.z*1.6-t*.9+w.x*.4))*.035;g*=far;
vec2 uv=gl_FragCoord.xy/size+vec2(g.x,g.y*1.6)*.09;vec4 m=texture2D(map,uv);
vec3 c=m.rgb;float crest=clamp(length(g)*1.5-.12,0.,1.),lum=dot(ink,vec3(.33));
vec3 o=mix(ink,c,m.a*on*mix(.5,.36,lum));o+=(lum>.75?-vec3(.35):vec3(.75))*crest*crest*.8;o+=vec3(.05)*g.x*4.;
gl_FragColor=vec4(o,1.);}` }));
  sea.position.y = SEA; scene.add(sea);
  let clock = 0; const ripple = (x, z, a) => rings[ring++ % R].set(x, z, clock, a);

  // ---------- Gouttes et éclaboussures
  const tear = new THREE.SphereGeometry(1, 20, 16), tp = tear.attributes.position;
  for (let i = 0; i < tp.count; i++) if (tp.getY(i) > 0) { const y = tp.getY(i); tp.setXYZ(i, tp.getX(i) * (1 - y * .55), y * 1.7, tp.getZ(i) * (1 - y * .55)); } tear.computeVertexNormals();
  const tips = [[274, 884], [383, 775], [711, 858]].map(([x, y], i) => ({ at: new THREE.Vector3((x - CX) * S, (CY - y) * S, 0), size: [.115, .085, .095][i], wait: .4 + i * .7, grow: 0, vy: 0, fall: false, m: mesh(tear, gloss, 0, -50, 0, world) }));
  const L = 80, bits = new THREE.InstancedMesh(tear, new THREE.MeshStandardMaterial({ roughness: .2 }), L), bit = Array.from({ length: L }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), s: 0 })); let nb = 0;
  for (let i = 0; i < L; i++) bits.setColorAt(i, new THREE.Color(0)); bits.frustumCulled = false; world.add(bits);
  const tint = new THREE.Color(), burst = (p, n, up, c) => { for (let i = 0; i < n; i++) { const j = nb++ % L, b = bit[j], a = Math.random() * TAU, k = .4 + Math.random(); b.p.copy(p); b.v.set(Math.cos(a) * k * up * .45, up * (.5 + Math.random() * .7), Math.sin(a) * k * up * .45); b.s = .02 + Math.random() * .045; bits.setColorAt(j, tint.set(c ?? 0x060607)); } bits.instanceColor.needsUpdate = true; alive = true; };

  // ---------- La caméra : une pose par chapitre, w × h = ce qui doit tenir dans l'image
  let W = 1, H = 1, small = false, wide = true, dpr = 1, home = 1.7, gap = 11, kLogo = .8;
  const pose = (t) => {
    const i = Math.min(5, Math.floor(t)), q = cut((t - i) / .5), mid = 17 + gap / 2;
    if (i === 0) return { at: [0, 0, 0], dir: [0, 0, 1], d: 9, s: [0, .23] };
    const side = wide ? .2 : 0, up = wide ? .02 : -.21;
    return [
      { at: [-20, SEA + 1.95, 0], a: mix(.34, -.24, q), e: mix(.14, .22, q), w: 6.3, h: 4.6, s: [side, wide ? up : -.26] },
      { at: [17, SEA + 1.5, 0], a: mix(-.5, .32, q), e: mix(.3, .16, q), w: 6, h: 4.2, s: [side, up] },
      { at: [mid + .1, SEA + (wide ? 1.2 : 2.4), 0], a: mix(-.16, .16, q), e: .13, w: gap + 6.8, h: wide ? 7.6 : 6.8, s: [0, wide ? .2 : -.2], full: true },
      { at: [50, SEA + 1.95, 0], a: mix(.42, -.22, q), e: mix(.32, .2, q), w: 6.4, h: 5.4, s: [-side, up] },
      { at: [70, SEA + 1.8, 0], a: mix(-.25, .2, q), e: .2, w: 11.6, h: 5.2, s: [side * 1.12, up] },
    ][i - 1];
  };
  const solve = (p) => {
    if (p.d) return { at: new THREE.Vector3(...p.at), pos: new THREE.Vector3(0, 0, p.d), s: p.s };
    const tan = Math.tan(16 * Math.PI / 180), asp = W / H, d = Math.max(p.w / (2 * tan * asp * (wide && !p.full ? .58 : .97)), p.h / (2 * tan * (wide ? (p.full ? .66 : .86) : .5)));
    return { at: new THREE.Vector3(...p.at), pos: new THREE.Vector3(p.at[0] + Math.sin(p.a) * Math.cos(p.e) * d, Math.max(SEA + .5, p.at[1] + Math.sin(p.e) * d), Math.cos(p.a) * Math.cos(p.e) * d), s: p.s };
  };
  const sky = new THREE.Color(), aim = new THREE.Vector2(), at2 = new THREE.Vector2(), look = new THREE.Vector3(), tmp = new THREE.Vector3();
  function shoot(t) {
    const i = Math.min(5, Math.floor(t)), hold = i === 0 ? 0 : .5, k = i === 5 ? 0 : ease(t, i + hold, i + 1), a = solve(pose(Math.min(t, i + hold))), b = k ? solve(pose(i + 1)) : a, s = [mix(a.s[0], b.s[0], k), mix(a.s[1], b.s[1], k)];
    look.lerpVectors(a.at, b.at, k); camera.position.lerpVectors(a.pos, b.pos, k); camera.position.y += Math.sin(k * Math.PI) * 1.2; camera.position.z += Math.sin(k * Math.PI) * 3;
    if (t > .02) { camera.position.x += at2.x * .5 * Math.min(1, t * 2); camera.position.y = Math.max(SEA + .4, camera.position.y + at2.y * .3 * Math.min(1, t * 2)); }
    camera.lookAt(look); camera.setViewOffset(W, H, -s[0] * W, -s[1] * H, W, H); sea.position.x = camera.position.x;
    sun.target.position.copy(look); sun.position.copy(look).add(tmp.set(-5, 11, 7));
    const turn = wide ? .75 : (i === 0 ? .5 : .88), c = i === 5 ? 0 : ease(t, i + (i ? turn : .55) - .06, i + (i ? turn : .55) + .06), n = Math.min(5, i + 1);
    sea.material.uniforms.ink.value.copy(SKIES[i][1]).lerp(SKIES[n][1], c); tint.copy(SKIES[i][0]).lerp(SKIES[n][0], c);
    sky.setRGB(tint.r, tint.g, tint.b, THREE.SRGBColorSpace);
  }

  function size() {
    W = stage.clientWidth; H = stage.clientHeight; wide = W > 900; small = W < 641; gap = wide ? 11 : 6.4;
    dpr = Math.min(dpr0, devicePixelRatio, Math.max(.75, Math.sqrt(2e6 / (W * H)))); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); renderer.getDrawingBufferSize(sea.material.uniforms.size.value);
    mirror.setSize(Math.ceil(W * dpr * .4), Math.ceil(H * dpr * .4)); camera.aspect = W / H; camera.updateProjectionMatrix();
    const half = 9 * Math.tan(16 * Math.PI / 180) * W / H; home = small ? 0 : half * .46; kLogo = small ? .5 : Math.min(.86, half * .33);
    sun.castShadow = wide; wire(gap); top0 = chapters[0].getBoundingClientRect().top + scrollY; spans = chapters.map((c) => [c.offsetTop - chapters[0].offsetTop, c.offsetHeight]); target(); if (calm) { T = goal; step(0); }
  }
  let dpr0 = 1.5, T = 0, goal = 0, top0 = 0, spans = [], tick = 0;
  function target() { const y = scrollY - top0; goal = 0; spans.forEach(([top, h], i) => { if (y >= top) goal = i + cut((y - top) / h); }); goal = Math.min(5.98, goal); }

  let spin = 0, speed = 0, press = -9;
  function shake() { speed += 7; press = clock; burst(tmp.set(rig.position.x, rig.position.y, .5), 34, 3.6); for (let i = 0; i < 4; i++) ripple(rig.position.x + Math.random() * 2 - 1, Math.random() * 2 - 1, .8); }
  const hop = (f) => { f.userData.hop = clock; };
  const pulse = (f, phase = 0) => { const b = f.userData.body, a = clock - f.userData.hop, j = a < .7 ? Math.sin(a / .7 * Math.PI) : 0, br = Math.sin(clock * 2.6 + phase) * .025; b.position.y = j * .55; b.rotation.y = a < .7 ? a / .7 * TAU : 0; b.scale.set(1 - br - j * .08, 1 + br + j * .14, 1 - br - j * .08); };
  function land(o, k, color) { o.f.position.y = .6 + bounce(k) * 6.5; const on = cut((k - .55) * 4), now = k > .55; if (now && !o.down && clock > .3) { ripple(o.g.position.x - .95, 2.9, 1); burst(tmp.set(o.g.position.x - .95, SEA + .8, .95), 14, 2.4, color); } o.down = now; o.glow.color.setRGB(mix(.25, 1, on), mix(.35, 1, on), mix(.75, 1.6, on)); o.beam.material.uniforms.a.value = on * (.55 + Math.sin(clock * 3) * .1); return on; }
  const mat = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v1 = new THREE.Vector3(), one = new THREE.Vector3();

  function step(dt) {
    clock += dt; sea.material.uniforms.t.value = clock; const raw = T, t = Math.max(0, raw - 1); tick++; at2.lerp(aim, 1 - Math.exp(-dt * 5));
    shoot(raw);
    // Accueil
    rig.visible = raw < 1; saga.visible = raw > .25 && raw < 1.9; link.visible = A.g.visible = B.g.visible = t > .55 && t < 3; chest.visible = t > 2.3 && t < 4.2; cloud.visible = t > 3.4;
    if (rig.visible) {
      speed *= Math.exp(-dt * 1.1); spin += speed * dt; if (speed < 1.2) spin += (Math.round(spin / TAU) * TAU - spin) * Math.min(1, dt * 2.5);
      rig.scale.setScalar(kLogo); rig.position.set(home, SEA + (small ? .3 : .42) + 1.6 * kLogo + Math.sin(clock * .9) * .05, 0);
      rig.rotation.set(-at2.y * .16, -.34 + at2.x * .5 + spin + Math.sin(clock * .5) * .1, Math.sin(clock * .7) * .02);
      buttons.forEach((b, i) => { const a = clock - press - i * .12; b.position.z = -.18 - (a > 0 && a < .5 ? Math.sin(a * TAU) * .22 : 0); });
      rig.updateMatrixWorld(true);
      for (const d of tips) {
        if (!d.fall) { d.grow += dt / 1.6; rig.localToWorld(d.m.position.copy(d.at)); const g = cut(d.grow - d.wait); d.m.position.y -= g * d.size * kLogo * .9; d.m.scale.setScalar(Math.max(1e-4, d.size * kLogo * g)); if (g >= 1) { d.fall = true; d.vy = 0; } }
        else { d.vy -= 9 * dt; d.m.position.y += d.vy * dt; if (d.m.position.y < SEA) { ripple(d.m.position.x, d.m.position.z, .9); burst(tmp.copy(d.m.position).setY(SEA + .02), 5, 1.4); d.fall = false; d.grow = 0; d.wait = .3 + Math.random() * 1.8; d.m.scale.setScalar(1e-4); } }
      }
    }
    lit.emissiveIntensity = .35 + Math.max(0, 1 - (clock - press)) * 1.6;
    if (saga.visible) boards.forEach((b, i) => { const k = 1 - (1 - cut((raw - .8 - i * .03) / .3)) ** 3, up = b === over ? .12 : 0; b.userData.up = mix(b.userData.up ?? 0, up, 1 - Math.exp(-dt * 10)); b.position.set((i % 3 - 1) * 2.02, (i < 3 ? 2.72 : 1.16) + Math.sin(clock * 1.1 + i * 1.3) * .05 - (1 - k) * 4.6, (i < 3 ? -.35 : .35) + b.userData.up * 2); b.rotation.set(-.03, (1 - k) * 4 + Math.sin(clock * .6 + i) * .06, 0); });
    // Figurines, écran et lien
    if (A.g.visible) {
      const a = land(A, cut((t - .7) / .36), 0x060607), b = land(B, cut((t - 1.72) / .34), 0xffc21a), level = Math.round(mix(1, 15, ease(t, 1.08, 1.5)));
      if (tick % 2 || calm) game(calm ? 2.6 : clock, a, b, level); pulse(A.f); pulse(B.f, 2);
      const grow = ease(t, 1.7, 2.02); tube.forEach((m, i) => { const n = m.geometry.index.count, c = Math.floor(n * grow / 36) * 36; m.geometry.setDrawRange(i ? n - c : 0, c); });
      for (let i = 0; i < N; i++) for (const [k, set] of [[0, cards], [1, beads]]) { const u = (i / N + (calm ? .03 : clock * .11)) % 1, z = grow > .98 ? Math.min(1, Math.sin(u * Math.PI) * 4) : 0; arc[k].getPoint(k ? 1 - u : u, v1); set.setMatrixAt(i, mat.compose(v1, q0, one.setScalar(z))); }
      cards.instanceMatrix.needsUpdate = beads.instanceMatrix.needsUpdate = true;
    }
    if (chest.visible) {
      chest.position.y = SEA - (1 - ease(t, 2.62, 2.98)) * 3; const again = cut((clock - reopened) / 1.5), o = again < 1 ? (again < .25 ? 1 - again * 4 : ease(again, .4, 1)) : ease(t, 2.98, 3.3), closed = 1 - o;
      if (again > .25 && reopened > 0 && again < 1 && !chest.userData.new) { deal(); chest.userData.new = true; }
      lid.rotation.x = -o * 1.85; chest.rotation.z = o < .05 && t > 2.95 ? Math.sin(clock * 34) * .018 : 0; inside.material.color.setScalar(1 + o * 1.5);
      prizes.forEach((p, i) => { const k = cut(o * 1.5 - i * .2), e = 1 - (1 - k) ** 3; p.visible = k > .02; p.position.set((i - 1) * 1.75 * e, .7 + e * (i === 1 ? 1.95 : 1.25) + Math.sin(clock * 1.6 + i * 2) * .07 * e, .35 * e); p.scale.setScalar(Math.max(.01, e) * 1.12); p.rotation.y = closed * 7 + Math.sin(clock * .8 + i) * .35; pulse(p, i); });
    }
    if (cloud.visible) {
      mark.rotation.y = Math.sin(clock * .7) * .45; mark.position.y = 1.35 + Math.sin(clock) * .07;
      riders.forEach((f, i) => { const u = (i / riders.length + (calm ? .07 : clock * .055)) % 1, h = Math.sin(u * Math.PI); f.position.set(mix(-3.3, 3.3, u), 2.75 + h * .95, h * .5); f.scale.setScalar(Math.max(.001, Math.min(1, h * 2.2)) * .82); f.rotation.set(0, .5 - u, -(u - .5) * .5); pulse(f, i); });
    }
    if (alive) { alive = false; bit.forEach((b, i) => { if (b.s) { alive = true; b.v.y -= 9 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < SEA) { if (Math.random() < .25) ripple(b.p.x, b.p.z, .3); b.s = 0; } } bits.setMatrixAt(i, mat.makeScale(b.s, b.s, b.s).setPosition(b.p)); }); bits.instanceMatrix.needsUpdate = true; }
    for (const w of rings) if (w.w && clock - w.z > 6) w.w = 0;
    paint();
    // Sur petit écran, le texte s'efface avant de remonter sur la scène.
    said.forEach((e, i) => { const o = wide ? '' : (1 - ease(raw, i + 1.5, i + 1.66)).toFixed(2); if (e.fade !== o) e.style.opacity = e.fade = o; });
    const show = t > 1.93 && t < 2.62; if (show !== shown) { shown = show; tags.forEach((e) => e.classList.toggle('on', show)); }
    if (!show) return;
    const spots = [[17.25, wide ? 3.15 : -.75, 0], [17.25 + gap, wide ? 3.15 : -.75, 0], [arc[0].getPoint(wide ? .33 : .5, v1).x, v1.y - SEA + (wide ? .35 : .55), 0], [arc[1].getPoint(wide ? .67 : .5, v1).x, v1.y - SEA + (wide ? .8 : -.6), 0]];
    tags.forEach((e, i) => { v1.set(spots[i][0], SEA + spots[i][1], spots[i][2]).project(camera); e.style.transform = `translate(${(v1.x + 1) / 2 * W}px,${(1 - v1.y) / 2 * H}px) translate(-50%,-50%)`; });
  }
  // Deux passes : le reflet (le monde retourné sous la surface, en petit), puis l'image. Un plan de coupe dans les deux, pour ne pas changer de programme.
  function paint() {
    const sh = renderer.shadowMap;
    sea.material.uniforms.on.value = !reflect ? 0 : wide ? 1 : 1 - .75 * ease(T, .6, .9) * (1 - ease(T, 1.7, 1.95)); // sur téléphone, le reflet des panneaux passe sous le titre
    if (reflect) {
      world.scale.y = -1; world.position.y = 2 * SEA; sea.visible = false; renderer.clippingPlanes = below; renderer.setRenderTarget(mirror); renderer.setClearColor(0, 0); renderer.render(scene, camera);
      renderer.setRenderTarget(null); world.scale.y = 1; world.position.y = 0; sea.visible = true;
    }
    renderer.clippingPlanes = all; renderer.setClearColor(sky, 1); sh.needsUpdate = calm || tick % 2 === 0; renderer.render(scene, camera);
  }
  let reflect = true, alive = true, shown = false, over = null;
  const up3 = new THREE.Vector3(0, -1, 0), below = [new THREE.Plane(up3, SEA)], all = [new THREE.Plane(up3, 1e4)];
  const said = document.querySelectorAll('.say');

  // ---------- Gestes
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), -SEA); let trail = 0;
  const point = (e) => { const b = canvas.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(ndc, camera); };
  const hit = (o) => o.visible && ray.intersectObject(o, true).length > 0;
  function reopen() { reopened = clock; chest.userData.new = false; }
  if (!calm) {
    story.addEventListener('pointermove', (e) => { point(e); aim.copy(ndc); const b = saga.visible && !e.target.closest('a,button') ? boards.find((b) => hit(b.userData.face)) ?? null : null; if (b !== over) { over = b; story.style.cursor = b ? 'pointer' : ''; } if (clock - trail > .13 && ray.ray.intersectPlane(flat, tmp) && tmp.distanceTo(camera.position) < 34) { trail = clock; ripple(tmp.x, tmp.z, .45); } });
    story.addEventListener('click', (e) => {
      if (e.target.closest('a,button')) return; point(e);
      if (rig.visible && hit(rig)) return shake(); if (saga.visible) for (const b of boards) if (hit(b.userData.face)) return b.userData.film.click(); if (A.g.visible) for (const o of [A, B]) if (hit(o.f)) return hop(o.f);
      if (chest.visible) { for (const p of prizes) if (hit(p)) return hop(p); if (hit(chest)) return reopen(); } if (cloud.visible) for (const f of riders) if (hit(f)) return hop(f);
      if (ray.ray.intersectPlane(flat, tmp) && tmp.distanceTo(camera.position) < 40) { ripple(tmp.x, tmp.z, 1.4); burst(tmp, 12, 2.4, tint.copy(sea.material.uniforms.ink.value).getHex()); }
    });
    document.getElementById('splash').addEventListener('click', shake); document.getElementById('again').addEventListener('click', reopen);
  } else for (const i of ['splash', 'again']) document.getElementById(i).hidden = true;

  // ---------- Boucle, avec allègement si l'ordinateur peine
  let seen = true, id = 0, last = 0, slow = 0, count = 0;
  const loop = (now) => {
    id = requestAnimationFrame(loop); if (player.open) { last = now; return; } const raw = (now - last) / 1000, dt = Math.min(.04, raw); last = now; target(); T += (goal - T) * (1 - Math.exp(-Math.min(.4, raw) * 8.5)); step(dt);
    if (raw < .5 && document.hasFocus()) { slow += raw; if (++count === 45) { if (slow / 45 > .026) { if (dpr > .8) { dpr0 = Math.max(.75, dpr - .25); size(); } else if (sun.castShadow) sun.castShadow = false; else reflect = false; } slow = count = 0; } }
  };
  const run = () => { cancelAnimationFrame(id); if (seen && !document.hidden) { last = performance.now(); id = requestAnimationFrame(loop); } };
  // Tout passe une fois par la carte graphique avant d'être montré : aucun chapitre ne saccade en arrivant.
  const warm = async () => {
    const acts = [saga, A.g, B.g, link, chest, cloud], sets = [[saga], [A.g, B.g, link], [chest], [cloud]]; try { await renderer.compileAsync(scene, camera); } catch { /* compilé au premier passage */ }
    for (const on of sets) {
      await new Promise((r) => setTimeout(r, 40)); const free = []; acts.forEach((o) => { o.visible = on.includes(o); }); prizes.forEach((p) => { p.visible = true; });
      on.forEach((o) => o.traverse((m) => { if (m.isMesh && m.frustumCulled) { m.frustumCulled = false; free.push(m); } })); paint(); free.forEach((m) => { m.frustumCulled = true; }); step(0);
    }
  };
  const player = document.getElementById('player');
  story.classList.add('gl'); new ResizeObserver(size).observe(stage); size(); T = goal; started = true;
  if (calm) { clock = 1; let q = 0; addEventListener('scroll', () => { cancelAnimationFrame(q); q = requestAnimationFrame(() => { target(); T = goal; step(0); }); }, { passive: true }); step(0); }
  else { run(); warm(); new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; run(); }).observe(story); document.addEventListener('visibilitychange', run); }
}
try { start(); } catch (e) { console.warn('3D indisponible :', e); story.classList.remove('gl'); for (const i of ['splash', 'again']) document.getElementById(i).hidden = true; }
