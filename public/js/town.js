import { THREE, box, cyl, ball, cone, pill, dome, ring, group, put, spot, bake, hip } from './kit.js';
import { PLACES, town as plan } from './places.js';
import { BUILD, dressing } from './buildings.js';

const STONE = '#ead9b8', PALE = '#f8efdb', CYPRESS = '#3f5a3a', HEDGE = '#56743f', GOLD = '#dcae3e';
const cypress = (h = 4) => group(cyl(.12, .16, .7, '#6b4326', [0, .35, 0], 8), put(ball(.62, CYPRESS, [0, h * .55, 0]), { scale: [1, h * .72, 1] }), put(ball(.4, '#4a6843', [.12, h * .5, .2]), { scale: [1, h * .8, 1] }));
const pine = () => group(put(cyl(.13, .2, 3.2, '#7a5636', [0, 1.6, 0], 8), { rot: [0, 0, .05] }), put(ball(1.5, '#54713f', [0, 3.5, 0]), { scale: [1, .42, 1] }), put(ball(1, '#64834a', [.4, 3.85, .2]), { scale: [1, .42, 1] }));
const lemon = () => group(cyl(.42, .32, .6, '#bf6a43', [0, .3, 0], 12), cyl(.46, .46, .1, '#cf7d54', [0, .6, 0], 12), cyl(.06, .06, .7, '#6b4326', [0, .95, 0], 6), ball(.6, HEDGE, [0, 1.65, 0]), ...[[.3, 1.9, .42], [-.35, 1.6, .42], [.1, 1.35, .55], [.5, 1.5, .1]].map(p => ball(.11, '#f0c02e', p)));
const statue = () => group(box(.95, 1.1, .95, STONE, [0, .55, 0]), box(1.15, .14, 1.15, PALE, [0, 1.15, 0]), cyl(.09, .11, .8, PALE, [-.12, 1.6, 0], 8), put(cyl(.09, .11, .8, PALE, [.16, 1.6, .05], 8), { rot: [.1, 0, .12] }), pill(.2, .5, PALE, [0, 2.3, 0]), ball(.19, PALE, [0, 2.95, .03]), put(pill(.07, .5, PALE), { at: [.27, 2.35, .06], rot: [0, 0, .12] }), put(pill(.07, .4, PALE), { at: [-.27, 2.62, .12], rot: [.5, 0, -.9] }));
const parterre = c => group(...[[0, 1.1, 2.4, .3], [0, -1.1, 2.4, .3], [1.1, 0, .3, 1.9], [-1.1, 0, .3, 1.9]].map(([x, z, w, d]) => box(w, .42, d, HEDGE, [x, .21, z])), ...Array.from({ length: 9 }, (_, i) => ball(.2, i % 2 ? PALE : c, [(i % 3 - 1) * .5, .22, (Math.floor(i / 3) - 1) * .5])), ball(.36, HEDGE, [0, .55, 0]));
const obelisk = () => group(box(.9, .5, .9, STONE, [0, .25, 0]), put(cone(.36, 3.6, '#e3c9a6', [0, 2.3, 0], 4), { rot: [0, Math.PI / 4, 0] }), ball(.15, GOLD, [0, 4.15, 0]));

const ORNAMENTS = [
  ['Rose parterre', () => parterre('#d8456a'), -11.2, 7.5], ['Lemon tree', lemon, -7.6, -7.2], ['Marble statue', statue, 11.6, 8], ['Lemon tree', lemon, 7.6, -7.2],
  ['Cypress', () => cypress(5), -12.4, 14], ['Rose parterre', () => parterre('#e8b93a'), 10.5, -12.8], ['Obelisk', obelisk, -10, -12.4], ['Cypress', () => cypress(5), 12.4, 14],
  ['Marble statue', statue, -7.6, -18.5], ['Umbrella pine', pine, 14.6, -20.5], ['Rose parterre', () => parterre('#8a4b86'), 0, 13.2], ['Umbrella pine', pine, -14.8, -20.5],
];
export const LETTERS_PER_ORNAMENT = 5;
export const ornamentName = i => ORNAMENTS[i]?.[0] ?? null;

/** Pavement after Michelangelo's Campidoglio: an interlaced twelve-point star. */
function pavement() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), m = S / 2;
  g.fillStyle = '#d9b48c'; g.fillRect(0, 0, S, S);
  const petal = (n, R, bow, off) => { for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n + off, b = a + Math.PI * 2 / n * 3, mid = (a + b) / 2; g.beginPath(); g.moveTo(m + Math.cos(a) * R, m + Math.sin(a) * R); g.quadraticCurveTo(m + Math.cos(mid) * R * bow, m + Math.sin(mid) * R * bow, m + Math.cos(b) * R, m + Math.sin(b) * R); g.stroke(); } };
  g.fillStyle = '#c99c76'; g.beginPath(); g.arc(m, m, S * .43, 0, 7); g.fill();
  g.strokeStyle = '#f6ead0'; g.lineWidth = 11; petal(12, S * .43, -.12, 0); petal(12, S * .43, .32, Math.PI / 12);
  g.lineWidth = 16; for (const r of [.465, .43, .13]) { g.beginPath(); g.arc(m, m, S * r, 0, 7); g.stroke(); }
  g.fillStyle = '#d9b48c'; g.beginPath(); g.arc(m, m, S * .12, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function sky() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 256);
  [[0, '#7fa8b5'], [.5, '#a9c4bd'], [1, '#6f9f9c']].forEach(([p, k]) => f.addColorStop(p, k));
  g.fillStyle = f; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const facing = p => Math.PI / 4 - (p.front || !p.r ? -p.r * .012 : -Math.sign(p.r) * .38);
const PILE = 90, BIG = 1.2;

export function buildTown(scene) {
  scene.background = sky();
  const still = m => { m.castShadow = false; return m; }, on = (o, r, b, y = 0) => { o.position.copy(spot(r, b, y)); return o; };
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9.4, 72), new THREE.MeshLambertMaterial({ map: pavement() }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = .1; floor.receiveShadow = true; scene.add(floor);
  scene.add(on(bake(group(cyl(2.1, 2.3, .5, STONE, [0, .25, 0], 8), cyl(1.8, 1.8, .06, '#79aeb0', [0, .5, 0], 8), cyl(.3, .45, 1.3, PALE, [0, 1, 0], 12), cyl(1.05, .4, .35, PALE, [0, 1.75, 0], 20), cyl(.92, .92, .05, '#8fc0c0', [0, 1.92, 0], 20), cyl(.16, .24, .8, PALE, [0, 2.2, 0], 10), cyl(.5, .2, .22, PALE, [0, 2.65, 0], 16), ball(.2, GOLD, [0, 2.95, 0]))), 0, 1.4, .1));

  /** Terrace, city wall, paths and gardens for the buildings that stand now. */
  function makeLand() {
    const R = plan.wall, land = group(still(cyl(R + 1.8, R + 1.8, .1, '#c6dbcf', [0, -1.75, 0], 96)), still(cyl(R + .7, R + 1.3, 1.7, '#cbb086', [0, -.95, 0], 96)), still(cyl(R + .7, R + .7, .16, '#a3ad63', [0, -.08, 0], 96)));
    const walls = group(), n = Math.round(R * 2.28 / 9) * 9;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R;
      if (Math.abs(a - Math.PI / 4) < 3.2 / R) continue;
      walls.add(put(box(2.8, .8, .5, '#dcc39a'), { at: [x, .4, z], rot: [0, Math.PI / 2 - a, 0] }), put(box(1.1, .3, .52, '#dcc39a'), { at: [x, .92, z], rot: [0, Math.PI / 2 - a, 0] }));
      if (i % 9 === 4) walls.add(cyl(.95, 1.05, 2, STONE, [x, 1, z], 14), cone(1.2, 1.1, '#b9542f', [x, 2.5, z], 14));
    }
    const roads = group(), road = (a, b, w) => { const f = spot(...a), t = spot(...b), d = t.clone().sub(f); roads.add(put(box(w, .06, d.length(), '#dcc094'), { at: f.clone().add(t).multiplyScalar(.5).setY(.02).toArray(), rot: [0, Math.atan2(d.x, d.z), 0] })); };
    const court = (r, b, w, d) => roads.add(put(cyl(1, 1, .05, '#e2c9a0', undefined, 40), { at: spot(r, b, .045).toArray(), rot: [0, Math.PI / 4, 0], scale: [w, 1, d] }));
    road([0, -R - .2], [0, 0], 4);
    for (const role of plan.built) {
      const p = PLACES[role]; if (!p.r && !p.front) continue;
      if (p.front) { road([p.r * .3, 4], [p.r, p.b - 5.6], 2.2); court(p.r, p.b - 4.6, 5.4, 3.6); }
      else { road([0, p.b * .4], [p.r - Math.sign(p.r) * 5, p.b - 2.6], 3); court(p.r - Math.sign(p.r) * 6.4, p.b - 1.7, 6.6, 3.4); }
    }
    bake(roads); roads.traverse(o => { o.castShadow = false; });
    const green = group(), k = R / 31.6;
    for (const [make, r, b] of [[() => cypress(5), -26.4, 14], [() => cypress(4.4), -28, 11.6], [() => cypress(5), 26.4, 14], [() => cypress(4.4), 28, 11.6], [pine, 0, 28.6], [() => cypress(4.6), 11.6, 27], [() => cypress(4.6), -12, 27], [pine, -27, -11.6], [pine, 27.4, -11.4], [() => cypress(3.6), -5, -27.6], [() => cypress(3.6), 5.4, -28.2]]) if (!(k > 1 && !r)) green.add(on(make(), r * k, b * k));
    // A plot nobody needs yet is a small garden
    plan.free.forEach(([r, b], i) => green.add(on(i % 2 ? pine() : cypress(4.4), r - 1.8, b + .8), on(i % 2 ? cypress(3.8) : pine(), r + 1.9, b), on(put(parterre(['#d8456a', '#e8b93a', '#8a4b86'][i % 3]), { rot: [0, Math.PI / 4, 0] }), r, b - 3)));
    land.add(bake(walls), roads, bake(green));
    return land;
  }
  let land = null;

  const ornaments = ORNAMENTS.map(([, make, r, b]) => { const o = on(bake(make()), r, b); o.userData.at = [r, b]; o.rotation.y = Math.PI / 4; o.scale.setScalar(.001); o.visible = false; scene.add(o); return o; });

  const places = {}, one = new THREE.Object3D(), clouds = [];
  for (const role of Object.keys(PLACES)) {
    const g = new THREE.Group(); g.userData.role = role; g.visible = false; g.scale.setScalar(BIG);
    const heap = new THREE.InstancedMesh(new THREE.BoxGeometry(.56, .06, .38), new THREE.MeshLambertMaterial(), PILE);
    for (let i = 0; i < PILE; i++) {
      const layer = Math.sqrt(1 - i / PILE), a = i * 2.39996, d = 1.15 * layer * Math.sqrt((i * .618) % 1);
      one.position.set(Math.cos(a) * d, .06 + (i / PILE) * 1.25 * (1.2 - d / 1.4), Math.sin(a) * d); one.rotation.set(Math.sin(i) * .25, i * 1.3, Math.cos(i * 1.7) * .25); one.updateMatrix();
      heap.setMatrixAt(i, one.matrix); heap.setColorAt(i, new THREE.Color(['#fffaf0', '#f3e2c0', '#fffaf0', '#ecd0b0', '#dfe6e0'][i % 5]));
    }
    heap.castShadow = heap.receiveShadow = true; heap.frustumCulled = false; heap.count = 0;
scene.add(g, heap); places[role] = { group: g, heap, level: 0, state: null };
  }
  for (const [x, y, z, s] of [[-34, 14, -20, 1.5], [14, 17, -44, 1.3]]) {
    const c = put(group(ball(1.1, '#fff8ea'), ball(.8, '#fff8ea', [1.1, -.2, 0]), ball(.75, '#fff8ea', [-1.1, -.25, 0])), { at: [x, y, z], scale: s });
    c.children.forEach(m => { m.castShadow = m.receiveShadow = false; }); scene.add(c); clouds.push(c);
  }

  let grown = 0;
  const swap = (p, key, made) => { if (p[key]) { p.group.remove(p[key]); p[key].traverse(o => o.userData.baked && o.geometry.dispose()); } p[key] = made && bake(made); if (made) p.group.add(p[key]); };
  return {
    places, clouds,
    /** Puts every standing building on its plot and lays the ground to match. */
    arrange() {
      if (land) { scene.remove(land); land.traverse(o => o.userData.baked && o.geometry.dispose()); }
      scene.add(land = makeLand());
      for (const [role, p] of Object.entries(places)) {
        const at = PLACES[role], stands = role === 'guard' || plan.built.includes(role);
        if (stands && !p.group.visible) p.pop = 1;
        p.group.visible = p.heap.visible = stands;
        if (!stands) continue;
        on(p.group, at.r, at.b); p.group.rotation.y = facing(at);
        const pile = (role === 'guard' ? [5.6, at.b + 1.6] : at.front ? [at.r + 4.6, at.b - 3.6] : [at.r - Math.sign(at.r) * 2.6, at.b - 6]), far = Math.hypot(...pile), most = plan.wall - 3.4;
        on(p.heap, ...pile.map(x => x * Math.min(1, most / far))); // inside the city wall
      }
      const k = plan.wall / 31.6; ornaments.forEach(o => { const [r, b] = o.userData.at; on(o, r * k, b * k); });
    },
    /** facts: per kind of mail { level: 1..3, pile: 0..1, state: 'urgent' | 'clear' | null } */
    setPlaces(facts) {
      for (const [role, p] of Object.entries(places)) {
        const { level = 1, pile = 0, state = null } = facts[role] ?? {};
        if (level !== p.level) { swap(p, 'building', BUILD[role](level)); if (p.level) p.pop = 1; p.level = level; p.top = new THREE.Box3().setFromObject(p.building).max.y; }
        if (state !== p.state) { swap(p, 'dress', dressing(role, state)); p.state = state; }
        p.heap.scale.setScalar(1 + pile * .75); p.heap.count = pile ? Math.max(4, Math.round(PILE * pile)) : 0;
      }
    },
    setGrowth(cleared, now = false) { grown = Math.min(ornaments.length, Math.floor(cleared / LETTERS_PER_ORNAMENT)); if (now) ornaments.forEach((o, i) => { o.scale.setScalar(i < grown ? 1 : .001); o.visible = i < grown; }); },
    tick(dt) {
      ornaments.forEach((o, i) => { const goal = i < grown ? 1 : .001, s = o.scale.x + (goal - o.scale.x) * Math.min(1, dt * 4); o.scale.setScalar(s); o.visible = s > .02; });
      for (const p of Object.values(places)) if (p.pop) { p.pop = Math.max(0, p.pop - dt * 1.6); const k = 1 - Math.sin(p.pop * Math.PI) * .12; p.group.scale.set(BIG / Math.sqrt(k), BIG * k, BIG / Math.sqrt(k)); if (!p.pop) p.group.scale.setScalar(BIG); }
    },
  };
}
