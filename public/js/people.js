import { THREE, box, cyl, ball, cone, pill, ring, dome, group, put, hash, bake } from './kit.js';

const SKIN = ['#8d5638', '#a86b45', '#c68a5e', '#6e412b', '#dba679'];
const HAIR = ['#2a1d1a', '#3b2620', '#17151a', '#5b3423'];
const BRIGHT = ['#d8452e', '#1f7a78', '#e8a21c', '#3f5fa8', '#8a4b86', '#4e8a3a', '#d9688a'];
const pick = (list, n) => list[n % list.length];

/** A little person. Arms and legs hang from pivots so they can swing. */
function person({ skin, hair, top, legs = '#3a3f52', shoes = '#2b2523', girth = 1 }) {
  const limb = (r, h, color, end, at) => {
    const pivot = group(pill(r, h, color, [0, -h / 2 - r * .4, 0]), ball(r * 1.15, end, [0, -h - r, .03]));
    pivot.position.set(...at);
    return pivot;
  };
  const legL = limb(.13, .26, legs, shoes, [-.17, .56, 0]), legR = limb(.13, .26, legs, shoes, [.17, .56, 0]);
  const armL = limb(.1, .32, top, skin, [-.4 * girth, 1.12, 0]), armR = limb(.1, .32, top, skin, [.4 * girth, 1.12, 0]);
  armL.rotation.z = -.16; armR.rotation.z = .16;
  const torso = put(pill(.33, .34, top, [0, .88, 0]), { scale: [girth, 1, .85] });
  const head = group(ball(.4, skin), ball(.05, '#231a18', [-.14, .03, .37]), ball(.05, '#231a18', [.14, .03, .37]), ball(.055, skin, [0, -.05, .41]));
  if (hair) head.add(put(dome(.43, hair, [0, .06, -.04]), { rot: [-.25, 0, 0] }));
  head.position.y = 1.62;
  const body = group(torso, head, armL, armR);
  const root = group(body, legL, legR);
  root.userData = { body, head, armL, armR, legL, legR, torso };
  return root;
}
const hold = (arm, thing, lift = -1.2) => { arm.rotation.x = lift; arm.userData.fixed = true; arm.add(thing); };
const paper = color => group(box(.5, .06, .36, '#f7f0df'), box(.3, .065, .08, color, [0, .005, -.08]));

const CAST = {
  newspaper(n) {
    const color = pick(BRIGHT, n), p = person({ skin: pick(SKIN, n >> 3), hair: pick(HAIR, n >> 5), top: color, legs: '#6b5a45' }), u = p.userData;
    u.head.add(put(cyl(.42, .46, .17, '#4b4238', [0, .3, -.03]), { rot: [.05, 0, 0] }), put(cyl(.27, .27, .05, '#4b4238', [0, .23, .33]), { scale: [1, 1, .8] }));
    u.body.add(put(box(.5, .4, .22, '#c79a5b'), { at: [.36, .72, .12] }), put(box(.09, .95, .72, '#8a6335'), { at: [0, 1, 0], rot: [0, 0, .75], scale: [.6, 1, .95] }), put(paper(color), { at: [.36, .98, .12], rot: [1.3, 0, 0] }));
    hold(u.armL, put(paper(color), { at: [0, -.52, .08], rot: [-1.4, 0, 0], scale: 1.25 }), -2.6);
    return p;
  },
  courier(n) {
    const p = person({ skin: pick(SKIN, n), hair: pick(HAIR, n >> 3), top: '#e9eef0', legs: '#27425c' }), u = p.userData;
    u.body.add(put(box(.06, .42, .04, '#1f7a78'), { at: [-.07, 1.02, .29], rot: [-.1, 0, .22] }), put(box(.06, .42, .04, '#1f7a78'), { at: [.07, 1.02, .29], rot: [-.1, 0, -.22] }), box(.24, .28, .04, '#ffffff', [0, .74, .32]), box(.12, .11, .05, '#27425c', [0, .77, .33]));
    hold(u.armR, group(box(.62, .1, .44, '#d9b27c', [0, -.5, .12]), box(.5, .03, .06, '#c8452f', [0, -.44, .12])), -1.35);
    return p;
  },
  owl() {
    const wing = x => { const w = group(put(ball(.3, '#6b4a34', [0, -.3, 0]), { scale: [.45, 1.25, .8] })); w.position.set(x, 1.12, 0); return w; };
    const foot = x => { const f = group(box(.2, .1, .3, '#e8a21c', [0, -.3, .1])); f.position.set(x, .35, 0); return f; };
    const eye = x => group(cyl(.2, .2, .06, '#fbf3df'), cyl(.085, .085, .08, '#231a18'), put(ring(.2, .035, '#d8a531'), { rot: [Math.PI / 2, 0, 0] })).rotateX(Math.PI / 2).translateX(x);
    const armL = wing(-.5), armR = wing(.5), legL = foot(-.2), legR = foot(.2);
    const head = group(put(ball(.48, '#8a6245'), { scale: [1.1, .92, .95] }), put(eye(-.2), { at: [-.2, .02, .44] }), put(eye(.2), { at: [.2, .02, .44] }), put(cone(.09, .22, '#e8a21c', undefined, 8), { at: [0, -.14, .52], rot: [2, 0, 0] }),
      put(cone(.13, .3, '#6b4a34', undefined, 8), { at: [-.36, .38, 0], rot: [0, 0, .4] }), put(cone(.13, .3, '#6b4a34', undefined, 8), { at: [.36, .38, 0], rot: [0, 0, -.4] }),
      box(.85, .07, .85, '#22304a', [0, .5, 0]), cyl(.3, .34, .16, '#22304a', [0, .41, 0]), box(.04, .3, .04, '#e8a21c', [.4, .37, .4]));
    head.position.y = 1.58;
    const torso = put(ball(.52, '#8a6245', [0, .82, 0]), { scale: [1, 1.15, .9] });
    const body = group(torso, put(ball(.4, '#e6cfa4', [0, .78, .2]), { scale: [.85, 1.1, .8] }), head, armL, armR);
    const root = group(body, legL, legR);
    root.userData = { body, head, armL, armR, legL, legR, torso };
    return root;
  },
  banker(n, urgent) {
    const p = person({ skin: pick(SKIN, n), hair: '#4a4a50', top: '#2c3a52', legs: '#2c3a52', girth: 1.1 }), u = p.userData;
    u.body.add(put(cone(.17, .42, '#ffffff', undefined, 3), { at: [0, 1.02, .24], rot: [Math.PI, 0, 0], scale: [1, 1, .4] }), box(.09, .36, .05, '#c8452f', [0, .98, .32]));
    u.head.add(cyl(.33, .35, .34, '#1f2738', [0, .5, -.03]), cyl(.54, .54, .05, '#1f2738', [0, .33, -.03]), cyl(.355, .36, .08, '#c8452f', [0, .39, -.03]));
    u.armL.add(box(.16, .4, .55, '#7a4a2a', [0, -.72, 0]));
    if (urgent) {
      const umbrella = group(cyl(.035, .035, 1.9, '#5b3a22', [0, .55, 0], 8), put(cone(1.05, .5, '#d42f22', [0, 1.6, 0], 8)), ball(.06, '#f3d9a0', [0, 1.88, 0]));
      hold(u.armR, put(umbrella, { at: [0, -.45, 0], rot: [1.45, 0, -.1], scale: .85 }), -1.45);
    }
    return p;
  },
  driver(n) {
    const p = person({ skin: pick(SKIN, n), hair: pick(HAIR, n >> 2), top: '#e9dfc6', legs: '#5a5148' }), u = p.userData;
    u.armL.rotation.x = u.armR.rotation.x = -1.2; u.armL.userData.fixed = u.armR.userData.fixed = true;
    u.legL.rotation.x = u.legR.rotation.x = -1.35;
    p.position.set(0, .12, .05);
    const wheel = (x, z) => { const w = put(group(cyl(.26, .26, .15, '#26262a'), cyl(.12, .12, .17, '#d9d2c0')), { at: [x, .26, z], rot: [0, 0, Math.PI / 2] }); return w; };
    const wheels = [wheel(0, .98), wheel(-.6, -.62), wheel(.6, -.62)];
    const c = '#2e9b57', y = '#f1bd32';
    const tuk = group(box(1.25, .14, 2, c, [0, .36, 0]), box(1.3, .62, .8, c, [0, .7, -.72]), box(1.32, .12, .82, y, [0, .86, -.72]),
      put(box(.95, .72, .1, c), { at: [0, .72, .95], rot: [-.18, 0, 0] }), put(ball(.13, '#fff3c4'), { at: [0, .78, 1.04] }),
      box(1.36, .1, 2.05, '#28282c', [0, 2.3, -.1]), put(cyl(.68, .68, 2.05, '#28282c', [0, 2.3, -.1], 24), { rot: [Math.PI / 2, 0, 0], scale: [1, 1, .22] }), box(1.38, .1, .06, y, [0, 2.24, .92]),
      ...[[-.6, .84], [.6, .84], [-.6, -1.05], [.6, -1.05]].map(([x, z]) => box(.06, 1.5, .06, '#28282c', [x, 1.55, z])), ...wheels);
    const root = group(p, tuk);
    root.userData = { ...u, wheels, vehicle: true };
    return root;
  },
  shopkeeper(n) {
    const p = person({ skin: pick(SKIN, n), hair: pick(HAIR, n >> 2), top: '#e6cf9c', legs: '#4d5a49', girth: 1.18 }), u = p.userData;
    u.body.add(put(box(.5, .72, .06, '#3f7f5f'), { at: [0, .82, .31] }));
    const parcel = (w, h, y, c) => group(box(w, h, w * .8, c, [0, y, 0]), box(.08, h + .01, w * .81, '#f3e3bd', [0, y, 0]));
    u.body.add(put(group(parcel(.72, .36, 0, '#c08a4e'), parcel(.54, .3, .33, '#a9713a')), { at: [0, .86, .68] }));
    for (const a of [u.armL, u.armR]) { a.rotation.x = -1.15; a.userData.fixed = true; }
    return p;
  },
  guard(n, _urgent, melted) {
    const p = person({ skin: pick(SKIN, n), hair: null, top: '#b8322a', legs: '#23262f', girth: 1.08 }), u = p.userData;
    u.body.add(put(cyl(.37, .37, .1, '#f5f1e6', [0, .72, 0]), { scale: [1.08, 1, .9] }), ...[1.2, 1.04, .88].map(y => ball(.045, '#e8b93a', [0, y, .3])));
    u.head.add(cyl(.41, .39, .34, '#23262f', [0, .36, 0]), box(.5, .05, .24, '#111318', [0, .22, .38]), ball(.09, '#e8b93a', [0, .38, .41]));
    const k = melted ? '#c9a34a' : '#f2c230';
    const key = group(put(ring(.2, .065, k), { at: [0, .62, 0] }), box(.1, .62, .1, k, [0, .14, 0]), box(.24, .09, .1, k, [.13, -.06, 0]), box(.18, .09, .1, k, [.1, .1, 0]));
    if (melted) { key.scale.set(1.3, .6, 1); key.rotation.z = .35; }
    key.add(put(ball(.08, k), { at: [-.05, -.32, 0], scale: [1, 1.5, 1] }));
    hold(u.armR, put(key, { at: [0, -.5, .1], rot: [1.5, 0, 0] }), -1.5);
    u.drip = key.children.at(-1);
    return p;
  },
  gossip(n) {
    const c = pick(['#8a4b86', '#d9688a', '#e07a3a', '#3f5fa8'], n), p = person({ skin: pick(SKIN, n >> 2), hair: pick(HAIR, n >> 4), top: c, legs: c, girth: 1.06 }), u = p.userData;
    u.head.add(ball(.21, pick(HAIR, n >> 4), [0, .5, -.12]), ball(.07, '#f2c230', [.41, -.1, .05]), ball(.07, '#f2c230', [-.41, -.1, .05]));
    u.body.add(put(cone(.52, .75, c), { at: [0, .56, 0] }));
    hold(u.armL, put(group(cyl(.13, .09, .16, '#ffffff'), cyl(.11, .11, .02, '#7a4a2a', [0, .08, 0])), { at: [0, -.5, .05], rot: [1.5, 0, 0] }), -1.5);
    hold(u.armR, put(box(.2, .36, .04, '#23262f'), { at: [0, -.5, .04], rot: [1.9, 0, 0] }), -2.2);
    return p;
  },
  hawker(n) {
    const c = pick(BRIGHT, n >> 1), p = person({ skin: pick(SKIN, n), hair: pick(HAIR, n >> 3), top: c, legs: '#8a7354' }), u = p.userData;
    u.head.add(put(cone(.72, .36, '#e3bf72', [0, .42, 0])));
    u.body.add(box(1.02, .08, .56, '#a56c37', [0, .8, .56]), ...[[-.32, '#e8a21c'], [0, '#d8452e'], [.32, '#4e8a3a']].map(([x, col]) => ball(.14, col, [x, .95, .56])));
    hold(u.armL, put(group(put(cone(.25, .46, '#f5f1e6'), { rot: [-Math.PI / 2, 0, 0], at: [0, 0, .1] }), ball(.08, '#d8452e', [0, 0, -.12])), { at: [0, -.52, .12], rot: [1.9, 0, 0] }), -2);
    return p;
  },
  stranger() {
    const p = person({ skin: '#2b2a35', hair: null, top: '#35324a', legs: '#24222f' }), u = p.userData;
    u.body.add(put(cone(.62, 1.35, '#35324a'), { at: [0, .82, -.04] }));
    u.head.add(put(cone(.56, .85, '#35324a'), { at: [0, .22, -.12], rot: [-.25, 0, 0] }), put(cyl(.3, .3, .06, '#f1ece0'), { at: [0, -.02, .36], rot: [Math.PI / 2, 0, 0] }), put(box(.14, .05, .05, '#231a18'), { at: [-.11, .05, .4], rot: [0, 0, -.35] }), put(box(.14, .05, .05, '#231a18'), { at: [.11, .05, .4], rot: [0, 0, .35] }));
    return p;
  },
  friend(n) {
    const hair = pick(HAIR, n >> 2), p = person({ skin: pick(SKIN, n), hair, top: pick(BRIGHT, n >> 4), legs: pick(['#3f5fa8', '#6b5a45', '#3a3f52'], n >> 6) }), u = p.userData;
    const style = (n >> 7) % 4;
    if (style === 1) u.head.add(put(pill(.36, .3, hair), { at: [0, -.14, -.16], scale: [1.1, 1, .7] }));
    if (style === 2) u.head.add(...[-.28, 0, .28].map(x => ball(.24, hair, [x, .32, -.04])));
    if (style === 3) u.head.add(put(ring(.15, .025, '#23262f'), { at: [-.15, .03, .39] }), put(ring(.15, .025, '#23262f'), { at: [.15, .03, .39] }));
    hold(u.armR, put(group(box(.52, .34, .04, '#fffaf0'), ball(.06, '#d8452e', [0, 0, .03])), { at: [0, -.5, .08], rot: [1.3, 0, 0] }), -1.4);
    return p;
  },
};

/** Look-alikes who stand behind the leader of a crowd. More letters, bigger crowd. */
export function makeFollowers(visitor) {
  const n = visitor.count < 5 ? 0 : visitor.count < 30 ? 1 : visitor.count < 120 ? 2 : visitor.count < 350 ? 3 : 4;
  if (!n) return null;
  const figure = bake((CAST[visitor.role] ?? CAST.friend)(hash(visitor.name), false, visitor.role === 'guard'));
  const shape = figure.children.find(c => c.isMesh), g = new THREE.Group(), car = visitor.role === 'driver';
  [[-.85, -.75], [.85, -.75], [0, -1.35], [-1.35, -1.6]].slice(0, car ? 1 : n).forEach(([x, z]) => {
    const m = shape.clone(); m.userData = { baked: true };
    m.position.set(car ? 0 : x, 0, car ? -2.6 : z); m.scale.setScalar(.72); g.add(m);
  });
  return g;
}

export function makeCharacter(visitor) {
  const melted = visitor.role === 'guard' && Date.now() - visitor.latest > 15 * 60_000;
  const figure = (CAST[visitor.role] ?? CAST.friend)(hash(visitor.name), visitor.urgent, melted);
  const u = figure.userData;
  for (const part of [u.armL, u.armR, u.legL, u.legR, u.head, ...(u.wheels ?? [])]) bake(part, u.drip ? [u.drip, u.drip.parent] : []);
  if (u.drip) bake(u.drip.parent, [u.drip]);
  bake(u.body, [u.armL, u.armR, u.head]);
  if (u.vehicle) bake(u.wheels[0].parent, u.wheels);
  const root = new THREE.Group();
  root.add(figure);
  root.scale.setScalar(1.55);
  const followers = visitor.count ? makeFollowers(visitor) : null;
  if (followers) root.add(followers);
  root.userData = { ...figure.userData, figure, followers };
  return root;
}

/** walking: 0..1. t in seconds. Everyone breathes; walkers swing. */
export function animate(root, t, walking, seed) {
  const u = root.userData, s = Math.sin(t * 10 + seed);
  u.followers?.children.forEach((f, i) => { f.position.y = Math.abs(Math.sin(t * (walking ? 10 : 1.6) + i * 1.9 + seed)) * (walking ? .12 : .025); });
  if (u.vehicle) {
    u.wheels.forEach(w => { if (walking) w.rotation.x += .2; });
    u.figure.position.y = Math.abs(Math.sin(t * (walking ? 18 : 9))) * .025;
    return;
  }
  u.legL.rotation.x = s * .8 * walking; u.legR.rotation.x = -s * .8 * walking;
  if (!u.armL.userData.fixed) u.armL.rotation.x = -s * .6 * walking;
  if (!u.armR.userData.fixed) u.armR.rotation.x = s * .6 * walking;
  u.figure.position.y = Math.abs(s) * .08 * walking;
  u.body.scale.y = 1 + Math.sin(t * 2.2 + seed) * .012;
  u.head.rotation.y = walking ? 0 : Math.sin(t * .6 + seed) * .22;
  if (u.drip) u.drip.position.y = -.3 - ((t * .5 + seed) % 1) * .35;
}
