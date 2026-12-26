import { THREE, box, cyl, ball, cone, roof, dome, group, put, spot, bake } from './kit.js';
import { PLACES } from './places.js';

const TILE = '#b5472f', DARK = '#4a372c', GLASS = '#5f97a6', CREAM = '#f3e4c4';
const windows = (xs, y, z, c = GLASS) => xs.map(x => group(box(.72, .86, .06, '#fff8e6', [x, y, z]), box(.54, .68, .1, c, [x, y, z])));
const door = (x, z, c = DARK) => box(.95, 1.7, .12, c, [x, .85, z]);
function awning(w, a, b, at) {
  const n = Math.round(w / .5), g = group(...Array.from({ length: n }, (_, i) => box(w / n, .08, 1.2, i % 2 ? a : b, [(i + .5) * w / n - w / 2, 0, 0])));
  return put(g, { at, rot: [.38, 0, 0] });
}
function palm(h = 3.6, lean = .16) {
  const top = new THREE.Vector3(Math.sin(lean) * h, Math.cos(lean) * h, 0);
  const g = group(put(cyl(.13, .22, h, '#8a6a4a', undefined, 8), { at: [top.x / 2, top.y / 2, 0], rot: [0, 0, -lean] }));
  for (let i = 0; i < 8; i++) {
    const leaf = group(put(cone(.27, 1.75, i % 2 ? '#3f8a45' : '#56a04a', undefined, 4), { at: [0, -.12, .8], rot: [1.95, 0, 0], scale: [1, 1, .25] }));
    leaf.position.copy(top); leaf.rotation.y = i * Math.PI / 4; g.add(leaf);
  }
  g.add(ball(.16, '#7a5230', [top.x + .14, top.y - .16, .12]), ball(.16, '#7a5230', [top.x - .1, top.y - .18, -.12]));
  return g;
}
const tree = c => group(cyl(.16, .22, 1.1, '#7a5639', [0, .55, 0], 8), ball(.85, c, [0, 1.7, 0]), ball(.6, c, [.55, 1.35, .2]), ball(.55, c, [-.5, 1.4, -.1]));
const flowers = seed => group(...Array.from({ length: 9 }, (_, i) => {
  const a = i * 2.4 + seed, r = .22 * Math.sqrt(i) * 1.5;
  return group(cyl(.025, .025, .34, '#3f8a45', [Math.cos(a) * r, .17, Math.sin(a) * r], 5), ball(.12, ['#e84f6a', '#f7c13a', '#fff5e4', '#e07a3a'][(i + seed) % 4], [Math.cos(a) * r, .38, Math.sin(a) * r]));
}));
const lantern = c => group(cyl(.05, .08, 2.6, DARK, [0, 1.3, 0], 8), box(.7, .06, .06, DARK, [.3, 2.55, 0]), put(ball(.27, c, [.58, 2.2, 0]), { scale: [1, 1.2, 1] }), cyl(.02, .1, .3, '#f7c13a', [.58, 1.8, 0], 6));

const BUILD = {
  newspaper: () => group(box(3.4, 2.1, 1.7, '#2d7f86', [0, 1.05, -.3]), box(2.8, 1.1, .1, '#1c3f47', [0, 1.45, .56]), box(3.4, .16, .7, '#f3e4c4', [0, .92, .8]), awning(3.7, '#d8452e', '#fff5e4', [0, 2.35, .85]), box(3.7, .16, 2, '#1f5f66', [0, 2.6, -.3]),
    ...[-1.2, -.6, 0, .6, 1.2].map((x, i) => put(box(.46, .05, .4, ['#fffaf0', '#f7d9a0', '#fffaf0', '#e7c1b5', '#fffaf0'][i]), { at: [x, 1.03, .85] })), box(2.2, .62, .16, '#f7c13a', [0, 3.05, .3]), ...[-.7, -.2, .3, .75].map((x, i) => box([.35, .4, .4, .3][i], .12, .04, DARK, [x, 3.05, .4]))),
  courier: () => group(box(4.2, 4.4, 3, '#dfe6e3', [0, 2.2, 0]), box(4.5, .3, 3.3, '#2a6f7d', [0, 4.5, 0]), ...[1.5, 2.8, 3.9].flatMap((y, i) => i === 0 ? windows([-1.4, 1.4], y, 1.51) : windows([-1.4, 0, 1.4], y - .1, 1.51)), door(0, 1.52, '#2a6f7d'), box(1.7, .1, .9, '#2a6f7d', [0, 1.95, 1.85]), box(.9, .5, .9, '#9fb0ae', [-1, 4.85, -.4]), cyl(.03, .03, 1.5, DARK, [1.4, 5.3, 0], 6), box(.8, .45, .04, '#f7c13a', [1.8, 5.8, 0])),
  owl: () => group(box(5.4, .3, 3.8, '#d9c8a2', [0, .15, 0]), box(5, 2.9, 3, CREAM, [0, 1.7, -.2]), ...[-1.9, -.7, .7, 1.9].map(x => cyl(.19, .23, 2.7, '#fffaf0', [x, 1.65, 1.55], 12)), box(5.2, .3, .7, '#fffaf0', [0, 3.1, 1.5]), roof(5.6, 1.3, 4.2, TILE, [0, 3.15, 0]), door(0, 1.33), box(1.3, 2.1, 1.3, CREAM, [0, 4.8, -.2]), cyl(.42, .42, .06, '#fffaf0', [0, 5, .47]).rotateX(Math.PI / 2), box(.05, .3, .05, DARK, [0, 5.1, .53]), box(.22, .05, .05, DARK, [.1, 5, .53]), dome(.85, '#2d7f86', [0, 5.8, -.2]), cone(.08, .5, '#f7c13a', [0, 6.85, -.2])),
  banker: () => group(box(4.6, 3, 3, '#e8d3b0', [0, 1.5, 0]), box(5, .3, 3.4, '#c7a878', [0, 3.1, 0]), box(4.6, .7, 3, '#e8d3b0', [0, 3.5, 0]), ...[-1.9, -.95, .95, 1.9].map(x => box(.34, 2.9, .3, '#fffaf0', [x, 1.45, 1.6])), door(0, 1.55, '#2c3a52'), cyl(.62, .62, .14, '#e8b93a', [0, 4.35, 1.2]).rotateX(Math.PI / 2), cyl(.44, .44, .18, '#f6d56a', [0, 4.35, 1.2]).rotateX(Math.PI / 2), box(3, .22, 1, '#d9c8a2', [0, .11, 1.9])),
  shopkeeper: () => group(box(4.4, 2.5, 2.6, '#efb554', [0, 1.25, -.2]), roof(4.9, 1.25, 3.3, TILE, [0, 2.5, -.2]), awning(4.4, '#3f7f5f', '#fff5e4', [0, 2.25, 1.55]), box(4, .75, .8, '#9a6a3e', [0, .38, 1.6]), ...[-1.5, -.9, -.3].flatMap((x, i) => [ball(.2, ['#d8452e', '#f7c13a', '#e07a3a'][i], [x, .85, 1.5]), ball(.2, ['#d8452e', '#f7c13a', '#e07a3a'][i], [x + .22, .85, 1.75])]), box(.7, .5, .55, '#c08a4e', [.7, 1, 1.6]), box(.5, .36, .45, '#a9713a', [1.4, .93, 1.6])),
  friend: () => group(box(3.8, 2.4, 3, '#e98f73', [0, 1.2, 0]), roof(4.5, 1.6, 3.9, TILE, [0, 2.4, 0]), box(3.8, .16, 1.3, '#c99b68', [0, .1, 2]), ...[-1.7, 1.7].map(x => cyl(.08, .08, 2.1, '#fffaf0', [x, 1.05, 2.5], 8)), put(box(4.1, .1, 1.6, TILE), { at: [0, 2.2, 2.05], rot: [.22, 0, 0] }), door(0, 1.52, '#2d7f86'), ...windows([-1.25, 1.25], 1.35, 1.51, '#ffe59a'), box(.5, 1.2, .5, '#c96a50', [1.2, 3.7, -.5]), group(cyl(.05, .05, .9, DARK, [2.6, .45, 2.4], 6), box(.4, .36, .6, '#d8452e', [2.6, 1, 2.4]))),
  driver: () => group(box(3.8, 2.3, 2.8, '#7fb08a', [0, 1.15, -.2]), box(2.8, 1.75, .1, '#2f4a3b', [0, .88, 1.22]), ...[.35, .8, 1.25, 1.65].map(y => box(2.6, .05, .06, '#4d6e5a', [0, y, 1.28])), put(box(4.2, .16, 3.4, '#8a8f8c'), { at: [0, 2.5, -.1], rot: [.12, 0, 0] }), ...[0, 1, 2].map(i => cyl(.42, .42, .22, '#26262a', [2.35, .12 + i * .23, .9], 16)), box(1.6, .5, .1, '#f7c13a', [0, 2.35, 1.5])),
  gossip: () => group(box(3.8, 2.4, 2.6, '#c98bb0', [0, 1.2, -.3]), box(4.1, .25, 2.9, '#8a4b86', [0, 2.5, -.3]), box(2.2, 1.15, .1, '#ffe59a', [-.55, 1.35, 1.02]), door(1.25, 1.03, '#8a4b86'), awning(3.8, '#8a4b86', '#fff5e4', [0, 2.2, 1.45]), group(cyl(.42, .3, .5, '#fffaf0', [-.9, 2.95, -.2]), cyl(.38, .38, .04, '#7a4a2a', [-.9, 3.2, -.2])), ...[-1.3, .4].map(x => group(cyl(.5, .5, .08, '#fffaf0', [x, .8, 2.7]), cyl(.06, .06, .8, DARK, [x, .4, 2.7], 6), cyl(.22, .22, .45, '#d8452e', [x + .75, .22, 2.7]))) ),
  guard: () => group(...[-2.1, 2.1].map(x => group(box(1.1, 3.4, 1.1, '#e2cfa8', [x, 1.7, 0]), box(1.35, .25, 1.35, '#c7a878', [x, 3.4, 0]), cone(.9, 1, TILE, [x, 4, 0], 4).rotateY(Math.PI / 4))), box(3.2, .7, .7, '#e2cfa8', [0, 3.1, 0]), box(1.5, .5, .1, '#b8322a', [0, 3.1, .4])),
  hawker: () => group(...[[-1.7, '#e84f6a', 0], [1.5, '#3f8a9a', .5]].map(([x, c, z]) => group(box(2, .8, 1, '#a56c37', [x, .4, z]), ...[-.9, .9].map(dx => cyl(.05, .05, 2.2, DARK, [x + dx, 1.1, z - .4], 6)), awning(2.3, c, '#fff5e4', [x, 2.2, z + .1]), ...[-.6, 0, .6].map((dx, i) => ball(.2, ['#f7c13a', '#e07a3a', '#56a04a'][i], [x + dx, .95, z]))))),
  stranger: () => group(box(1.7, 3.6, 2.6, '#4b4658', [-1.35, 1.8, 0]), box(1.7, 2.9, 2.6, '#5a5268', [1.35, 1.45, 0]), box(1.05, 2.4, .2, '#1b1922', [0, 1.2, -.9]), put(box(1.9, .2, 2.8, '#35313f'), { at: [-1.35, 3.7, 0], rot: [0, 0, .1] }), put(box(1.9, .2, 2.8, '#35313f'), { at: [1.35, 3, 0], rot: [0, 0, -.12] }), ...windows([-1.35], 2.4, 1.31, '#d6b84a'), ...windows([1.35], 1.8, 1.31, '#2a2733'), cyl(.35, .3, .8, '#6d7470', [.45, .4, 1.7]), cyl(.4, .4, .08, '#565d59', [.45, .84, 1.7])),
};

const ORNAMENTS = [
  ['Flower bed', () => flowers(0), -4.9, 5.4], ['Palm tree', () => palm(3.4), 14.6, 3.6], ['Lantern', () => lantern('#e8563c'), 5.8, 5], ['Flower bed', () => flowers(2), 6, -6.6],
  ['Mango tree', () => tree('#4e9a47'), -14.8, 4.6], ['Lantern', () => lantern('#f2b13a'), -6.6, -4.6], ['Flower bed', () => flowers(1), 2.2, 8.6], ['Palm tree', () => palm(4, -.14), 7.6, -12],
  ['Blossom tree', () => tree('#ef9fb4'), -7.2, 12.4], ['Lantern', () => lantern('#e8563c'), 6.6, -3.4], ['Flower bed', () => flowers(3), -6.4, -12.4], ['Blossom tree', () => tree('#f2b6c5'), 9.4, 12.2],
];
export const LETTERS_PER_ORNAMENT = 5;
export const ornamentName = i => ORNAMENTS[i]?.[0] ?? null;

export function buildTown(scene) {
  const buildings = {}, clouds = [];
  const flat = (mesh, y) => { mesh.position.y = y; mesh.castShadow = false; return mesh; };
  scene.add(flat(cyl(19.4, 19.4, .1, '#dff0e4', undefined, 72), -1.72), flat(cyl(18.5, 17.6, 1.5, '#b9794c', undefined, 72), -.85), flat(cyl(18.6, 18.5, .3, '#8dba5c', undefined, 72), -.15));

  // Laterite paths
  const path = (a, b, w) => {
    const from = spot(...a), to = spot(...b), d = to.clone().sub(from), m = box(w, .06, +d.length().toFixed(2), '#d08a5c');
    m.position.copy(from.add(to).multiplyScalar(.5)); m.position.y = .02; m.rotation.y = Math.atan2(d.x, d.z); m.castShadow = false; scene.add(m);
  };
  path([0, -18.2], [0, 0], 3.4);
  for (const { r, b } of Object.values(PLACES)) if (r !== PLACES.guard.r) path([0, b * .15], [r * .9, b * .9], 1.5);
  scene.add(flat(cyl(7.4, 7.4, .1, '#e0a474', undefined, 48), .03), flat(cyl(6.9, 6.9, .1, '#ecc08f', undefined, 48), .05));

  for (const [role, p] of Object.entries(PLACES)) {
    const g = BUILD[role]();
    g.position.copy(role === 'guard' ? spot(0, -11.4) : spot(p.r, p.b));
    g.rotation.y = role === 'guard' ? Math.PI / 4 : p.r < 0 ? Math.PI / 2 - .2 : .2;
    if (role === 'owl') g.rotation.y = Math.PI / 4 + .3;
    if (role === 'banker') g.rotation.y = Math.PI / 4 - .3;
    g.userData.role = role; bake(g);
    scene.add(g);
    buildings[role] = g;
  }
  // Red pillar box: the heart of a post town
  const post = group(cyl(1, 1.1, .3, '#d9c8a2', [0, .15, 0]), cyl(.5, .5, 1.7, '#cf2f24', [0, 1.1, 0]), cyl(.6, .6, .16, '#cf2f24', [0, 2, 0]), dome(.52, '#cf2f24', [0, 2.06, 0]), box(.5, .09, .1, '#1b1922', [0, 1.6, .47]));
  post.position.copy(spot(0, 8.6)); post.rotation.y = Math.PI / 4; scene.add(bake(post));

  for (const [make, r, b] of [[() => palm(4.2), -16.2, 1.6], [() => palm(3.6, -.18), 16.6, 1], [() => tree('#5b9a48'), 0, 15.6], [() => palm(3.8, .1), -13, -8.6], [() => tree('#6ba550'), 13.6, -6.4], [() => tree('#4e8f45'), -11.8, 12.2]]) { const o = bake(make()); o.position.copy(spot(r, b)); scene.add(o); }

  const ornaments = ORNAMENTS.map(([, make, r, b]) => { const o = bake(make()); o.position.copy(spot(r, b)); o.scale.setScalar(.001); o.visible = false; scene.add(o); return o; });

  const litter = Array.from({ length: 40 }, (_, i) => {
    const a = i * 2.39996, d = 7.6 + (i * 7 % 13) * .5;
    const o = put(group(box(.5, .04, .34, '#fffaf0'), box(.12, .05, .1, '#d8452e')), { rot: [0, i * 1.7, (i % 3 - 1) * .08] });
    o.position.copy(spot(Math.cos(a) * d * 1.1, Math.sin(a) * d * .9 - .5, .08)); scene.add(o); return o;
  });
  for (const [x, y, z, s] of [[-16, 13, -14, 1.1], [8, 15, -24, .9]]) {
    const c = put(group(ball(1.1, '#ffffff'), ball(.8, '#ffffff', [1.1, -.2, 0]), ball(.75, '#ffffff', [-1.1, -.25, 0])), { at: [x, y, z], scale: s });
    c.children.forEach(m => { m.castShadow = m.receiveShadow = false; }); scene.add(c); clouds.push(c);
  }

  // The backlog, as a heap of envelopes round the pillar box
  const HEAP = 320, heap = new THREE.InstancedMesh(new THREE.BoxGeometry(.62, .07, .42), new THREE.MeshLambertMaterial(), HEAP), one = new THREE.Object3D(), middle = spot(0, 8.6);
  for (let i = 0; i < HEAP; i++) {
    const layer = Math.sqrt(1 - i / HEAP), a = i * 2.39996, d = .75 + 1.9 * layer * Math.sqrt((i * .618) % 1);
    one.position.set(middle.x + Math.cos(a) * d, .06 + (i / HEAP) * 1.5 * (1.25 - d / 2.7), middle.z + Math.sin(a) * d);
    one.rotation.set(Math.sin(i) * .25, i * 1.3, Math.cos(i * 1.7) * .25); one.updateMatrix(); heap.setMatrixAt(i, one.matrix);
    heap.setColorAt(i, new THREE.Color(['#fffaf0', '#f7ecd2', '#f3d9b5', '#fffaf0', '#dfe9ea'][i % 5]));
  }
  heap.castShadow = heap.receiveShadow = true; heap.count = 0; heap.frustumCulled = false; scene.add(heap);

  let grown = 0, most = 1;
  return {
    buildings, clouds,
    setHeap(n) { most = n ? Math.max(most, n) : 1; heap.count = n ? Math.max(3, Math.round(HEAP * n / most)) : 0; },
    setLitter(n) { litter.forEach((o, i) => { o.visible = i < n; }); },
    setGrowth(cleared, now = false) { grown = Math.min(ornaments.length, Math.floor(cleared / LETTERS_PER_ORNAMENT)); if (now) ornaments.forEach((o, i) => { o.scale.setScalar(i < grown ? 1 : .001); o.visible = i < grown; }); },
    tick(dt) {
      ornaments.forEach((o, i) => {
        const goal = i < grown ? 1 : .001, s = o.scale.x + (goal - o.scale.x) * Math.min(1, dt * 4);
        o.scale.setScalar(s); o.visible = s > .02;
      });
    },
  };
}
