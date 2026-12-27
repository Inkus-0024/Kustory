// L'accueil : le logo de Kustory en 3D goutte dans une mer d'encre.
import * as THREE from 'three';

const hero = document.getElementById('hero'), canvas = document.getElementById('ink');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = 3.2 / 717, CX = 502, CY = 535, SEA = -1.1, HORIZON = .73;

/** Le tracé du logo, échantillonné par le navigateur : la silhouette et ses trous (croix et deux boutons). */
function outline() {
  const parts = document.querySelector('#k path').getAttribute('d').match(/M[^M]*/g).map((d) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d);
    const n = p.getTotalLength(), count = Math.max(48, Math.min(420, Math.round(n / 9)));
    return Array.from({ length: count }, (_, i) => { const q = p.getPointAtLength(n * i / count); return new THREE.Vector2((q.x - CX) * S, (CY - q.y) * S); });
  });
  const area = (a) => Math.abs(THREE.ShapeUtils.area(a));
  parts.sort((a, b) => area(b) - area(a));
  return parts;
}

function studio(renderer) {
  const s = new THREE.Scene(), box = (w, h, x, y, z, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c, c, c), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color(.09, .09, .1);
  box(5, 9, -9, 3, 4, 7); box(2, 9, 9, 2, 3, 9); box(12, 3, 0, 9, 2, 5); box(1, 8, 4, 0, 9, 3); box(3, 7, -4.5, 2.5, 8, .8);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}

function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 400);
  scene.environment = studio(renderer);

  const ink = new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: .16, metalness: .1, clearcoat: 1, clearcoatRoughness: .04 });
  const lit = new THREE.MeshPhysicalMaterial({ color: 0x1b4fe0, roughness: .25, clearcoat: 1, emissive: 0x1b4fe0, emissiveIntensity: .35 });
  const [body, ...holes] = outline(), shape = new THREE.Shape(body);
  shape.holes = holes.map((h) => new THREE.Path(h));
  const bevel = { bevelEnabled: true, bevelThickness: .1, bevelSize: .045, bevelOffset: -.045, bevelSegments: 5 };
  const logo = new THREE.Group();
  const main = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .5, ...bevel }), ink); main.position.z = -.25; logo.add(main);
  const buttons = holes.map((h) => {
    const c = h.reduce((a, p) => a.add(p), new THREE.Vector2()).divideScalar(h.length);
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(h.map((p) => p.clone().sub(c).multiplyScalar(.84))), { depth: .5, ...bevel, bevelSize: .03, bevelOffset: -.03 });
    const m = new THREE.Mesh(geo, lit); m.position.set(c.x, c.y, -.18); logo.add(m); return m;
  });
  const rig = new THREE.Group(); rig.add(logo); scene.add(rig);

  // Le reflet : la même forme, retournée sous la surface.
  const mirror = new THREE.Group(); mirror.scale.y = -1; const twin = logo.clone(); mirror.add(twin); scene.add(mirror);

  const N = 14, rings = Array.from({ length: N }, () => new THREE.Vector4(0, 0, -99, 0)); let ring = 0;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 220).rotateX(-Math.PI / 2).translate(0, 0, -95), new THREE.ShaderMaterial({
    transparent: true, uniforms: { t: { value: 0 }, r: { value: rings } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform float t;uniform vec4 r[${N}];
void main(){vec2 g=vec2(0.);float d=length(w.xz-cameraPosition.xz),far=1./(1.+d*d*.006);
for(int i=0;i<${N};i++){vec2 v=w.xz-r[i].xy;float l=length(v)+.001,a=t-r[i].z,f=l-a*1.7;
float e=r[i].w*exp(-f*f*3.5)*exp(-a*.75)*step(0.,a);g+=v/l*cos(f*11.)*e;}
g+=vec2(cos(w.x*1.1+t*.7+w.z*.5),sin(w.z*1.6-t*.9+w.x*.4))*.035;g*=far;
vec3 n=normalize(vec3(-g.x,1.,-g.y)),v=normalize(cameraPosition-w),q=reflect(-v,n);
float fr=pow(1.-max(dot(n,v),0.),5.);
float strip=smoothstep(.10,.16,q.y)*smoothstep(.46,.3,q.y)*smoothstep(.75,.2,abs(q.x+.15));
float crest=clamp(length(g)*1.5-.12,0.,1.);
vec3 c=vec3(.0055,.0055,.006)+vec3(.5)*crest*crest+vec3(.6)*strip*crest;
gl_FragColor=vec4(c,mix(.985,.84,clamp(far*2.,0.,1.)*(1.-crest)));
#include <colorspace_fragment>
}` }));
  sea.position.y = SEA; scene.add(sea);
  const ripple = (x, z, a) => { rings[ring++ % N].set(x, z, clock, a); };

  // Gouttes au bout des coulures, et éclaboussures.
  const ball = new THREE.SphereGeometry(1, 20, 16), pos = ball.attributes.position;
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) { const y = pos.getY(i); pos.setXYZ(i, pos.getX(i) * (1 - y * .55), y * 1.7, pos.getZ(i) * (1 - y * .55)); }
  ball.computeVertexNormals();
  const tips = [[274, 884], [383, 775], [711, 858]].map(([x, y], i) => ({ at: new THREE.Vector3((x - CX) * S, (CY - y) * S, 0), size: [.115, .085, .095][i], wait: .5 + i * .8, grow: 0, m: null }));
  for (const d of tips) { d.m = new THREE.Mesh(ball, ink); d.vy = 0; d.fall = false; scene.add(d.m); }
  const M = 70, bits = new THREE.InstancedMesh(ball, ink, M), bit = Array.from({ length: M }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), s: 0 })); let nb = 0;
  bits.frustumCulled = false; scene.add(bits);
  const burst = (p, n, up) => { for (let i = 0; i < n; i++) { const b = bit[nb++ % M], a = Math.random() * 6.283, k = .4 + Math.random(); b.p.copy(p); b.v.set(Math.cos(a) * k * up * .45, up * (.5 + Math.random() * .7), Math.sin(a) * k * up * .45); b.s = .018 + Math.random() * .04; } };

  let clock = 0, last = 0, spin = 0, speed = 0, press = -9, small = false, home = 1.7;
  const aim = new THREE.Vector2(), at = new THREE.Vector2(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tmp = new THREE.Vector3(), mat = new THREE.Matrix4(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -SEA);

  function size() {
    const w = hero.clientWidth, h = hero.clientHeight; small = w < 900;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.setViewOffset(w, h, 0, -(HORIZON - .5) * h, w, h); camera.updateProjectionMatrix();
    const half = 9 * Math.tan(16 * Math.PI / 180) * camera.aspect;
    camera.position.set(0, 0, 9); home = w < 641 ? 0 : half * .46;
    const k = w < 641 ? .5 : Math.min(.86, half * .33); rig.userData.k = k; if (calm) step(0);
  }
  function shake() { speed += 7; press = clock; rig.updateMatrixWorld(true); burst(tmp.set(rig.position.x, rig.position.y, .5), 34, 3.6); for (let i = 0; i < 4; i++) ripple(rig.position.x + Math.random() * 2 - 1, Math.random() * 2 - 1, .8); }

  function step(dt) {
    clock += dt; sea.material.uniforms.t.value = clock;
    at.lerp(aim, 1 - Math.exp(-dt * 5)); speed *= Math.exp(-dt * 1.1); spin += speed * dt;
    if (speed < 1.2) { const full = Math.round(spin / 6.2832) * 6.2832; spin += (full - spin) * Math.min(1, dt * 2.5); }
    const k = rig.userData.k; rig.scale.setScalar(k);
    rig.position.set(home, SEA + (small ? .3 : .42) + 1.6 * k + Math.sin(clock * .9) * .05, 0);
    rig.rotation.set(-at.y * .16, -.34 + at.x * .5 + spin + Math.sin(clock * .5) * .1, Math.sin(clock * .7) * .02);
    mirror.position.set(rig.position.x, 2 * SEA - rig.position.y, 0); twin.scale.setScalar(k); twin.rotation.copy(rig.rotation);
    buttons.forEach((b, i) => { const a = clock - press - i * .12, dip = a > 0 && a < .5 ? Math.sin(a * 6.283) * .22 : 0; b.position.z = twin.children[i + 1].position.z = -.18 - dip; });
    lit.emissiveIntensity = .35 + Math.max(0, 1 - (clock - press)) * 1.6;
    rig.updateMatrixWorld(true);
    for (const d of tips) {
      if (!d.fall) {
        d.grow += dt / 1.6; rig.localToWorld(d.m.position.copy(d.at)); const g = Math.min(1, Math.max(0, d.grow - d.wait)); d.m.position.y -= g * d.size * k * .9; d.m.scale.setScalar(Math.max(.0001, d.size * k * g));
        if (g >= 1) { d.fall = true; d.vy = 0; }
      } else {
        d.vy -= 9 * dt; d.m.position.y += d.vy * dt;
        if (d.m.position.y < SEA) { ripple(d.m.position.x, d.m.position.z, .9); burst(tmp.copy(d.m.position).setY(SEA + .02), 5, 1.4); d.fall = false; d.grow = 0; d.wait = .3 + Math.random() * 1.8; d.m.scale.setScalar(.0001); }
      }
    }
    bit.forEach((b, i) => { if (b.s) { b.v.y -= 9 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < SEA) { if (Math.random() < .25) ripple(b.p.x, b.p.z, .3); b.s = 0; } } mat.makeScale(b.s, b.s, b.s).setPosition(b.p); bits.setMatrixAt(i, mat); });
    bits.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }

  const point = (e) => { const b = canvas.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); };
  let trail = 0;
  hero.addEventListener('pointermove', (e) => { point(e); aim.copy(ndc); if (clock - trail > .13) { ray.setFromCamera(ndc, camera); if (ray.ray.intersectPlane(plane, tmp) && tmp.z > -22) { trail = clock; ripple(tmp.x, tmp.z, .45); } } });
  canvas.addEventListener('click', (e) => { point(e); ray.setFromCamera(ndc, camera); if (ray.intersectObject(rig, true).length) shake(); else if (ray.ray.intersectPlane(plane, tmp) && tmp.z > -30) { ripple(tmp.x, tmp.z, 1.4); burst(tmp, 12, 2.4); } });
  document.getElementById('splash').addEventListener('click', shake);
  new ResizeObserver(size).observe(hero);

  let seen = true, id = 0;
  const loop = (now) => { id = requestAnimationFrame(loop); const dt = Math.min(.04, (now - last) / 1000); last = now; step(dt); };
  const run = () => { cancelAnimationFrame(id); if (seen && !document.hidden) { last = performance.now(); id = requestAnimationFrame(loop); } };
  size();
  if (calm) { document.getElementById('splash').hidden = true; clock = 1; step(0); } else { run(); new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; run(); }).observe(hero); document.addEventListener('visibilitychange', run); }
  hero.classList.add('gl');
}
try { start(); } catch (e) { console.warn('3D indisponible :', e); hero.classList.remove('gl'); document.getElementById('splash').hidden = true; }
