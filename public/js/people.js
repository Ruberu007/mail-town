import { THREE, box, cyl, ball, cone, pill, ring, dome, group, put, hash, bake } from './kit.js';

const SKIN = ['#e2b48c', '#c68a5e', '#a86b45', '#8d5638', '#edc9a6'];
const HAIR = ['#3b2620', '#6b3f22', '#a8652c', '#2a1d1a', '#c79a4b'];
const CLOTH = ['#a8292b', '#2b4a8b', '#3f6b4a', '#c98a2b', '#6d3a63', '#1f6a70', '#b5583a'];
const GOLD = '#dcae3e', LINEN = '#fbf4e2', INK = '#231a18', PALEWOOD = '#c79a63';
const pick = (list, n) => list[(n >>> 0) % list.length];

/** A figure with arms and legs on pivots. */
function person({ skin, top, legs = '#4a3a34', shoes = '#33241d', girth = 1 }) {
  const limb = (r, h, color, end, at) => { const p = group(pill(r, h, color, [0, -h / 2 - r * .4, 0]), ball(r * 1.15, end, [0, -h - r, .03])); p.position.set(...at); return p; };
  const legL = limb(.12, .34, legs, shoes, [-.16, .62, 0]), legR = limb(.12, .34, legs, shoes, [.16, .62, 0]);
  const armL = limb(.1, .36, top, skin, [-.4 * girth, 1.3, 0]), armR = limb(.1, .36, top, skin, [.4 * girth, 1.3, 0]);
  armL.rotation.z = -.18; armR.rotation.z = .18;
  const torso = put(pill(.31, .42, top, [0, 1.02, 0]), { scale: [girth, 1, .85] });
  const face = group(ball(.36, skin), ball(.045, INK, [-.13, .04, .33]), ball(.045, INK, [.13, .04, .33]), put(ball(.05, skin, [0, -.03, .37]), { scale: [.8, 1.3, 1] }),
    put(box(.11, .025, .03, '#a4483f'), { at: [0, -.15, .33] }), put(ball(.06, '#d98a72', [-.21, -.07, .27]), { scale: [1, .7, .4] }), put(ball(.06, '#d98a72', [.21, -.07, .27]), { scale: [1, .7, .4] }));
  const head = group(face); head.position.y = 1.82;
  const body = group(torso, head, armL, armR), root = group(body, legL, legR);
  root.userData = { body, head, armL, armR, legL, legR };
  return root;
}
const hold = (arm, thing, lift = -1.2) => { arm.rotation.x = lift; arm.userData.fixed = true; arm.add(thing); };
/** Full-length robe with a trimmed hem and an open front panel. */
const robe = (c, trim, wide = .56, panel) => group(cyl(.3, wide, 1.15, c, [0, .62, 0]), cyl(wide + .01, wide + .015, .09, trim, [0, .1, 0]),
  ...(panel ? [put(box(.2, 1.08, .05, panel), { at: [0, .64, wide * .76], rot: [-.23, 0, 0] })] : []));
const puffs = (c, x = .42) => [ball(.19, c, [-x, 1.3, 0]), ball(.19, c, [x, 1.3, 0])];
const belt = c => put(cyl(.33, .33, .08, c, [0, .9, 0]), { scale: [1.02, 1, .9] });
const ruff = () => group(cyl(.33, .28, .1, LINEN, [0, 1.5, .01], 14), cyl(.29, .33, .06, '#ece0c4', [0, 1.44, .01], 14));
const feather = (c, at, lean = -.5) => group(put(ball(.11, c, [0, .2, 0]), { scale: [.55, 2.6, .4] }), put(ball(.09, c, [-.09, .45, 0]), { scale: [.9, 1.2, .4] })).translateX(at[0]).translateY(at[1]).translateZ(at[2]).rotateZ(lean);
const beret = (c, band) => group(put(ball(.44, c, [.05, .3, -.03]), { scale: [1.08, .4, 1.08], rot: [0, 0, -.12] }), cyl(.34, .36, .09, band, [0, .2, -.01]));
const bob = c => [put(dome(.4, c, [0, .05, -.03]), { rot: [-.22, 0, 0] }), put(ball(.2, c, [-.3, -.1, -.08]), { scale: [.7, 1.4, 1] }), put(ball(.2, c, [.3, -.1, -.08]), { scale: [.7, 1.4, 1] }), put(ball(.33, c, [0, -.08, -.17]), { scale: [1.05, 1.1, .7] })];
const longHair = c => [put(dome(.4, c, [0, .05, -.03]), { rot: [-.2, 0, 0] }), put(pill(.3, .5, c), { at: [0, -.34, -.18], scale: [1.15, 1, .55] })];
const beard = (c, l = .34) => put(cone(.21, l, c, [0, -.3, .16]), { rot: [Math.PI - .15, 0, 0], scale: [1, 1, .7] });
const letter = () => group(box(.5, .34, .04, LINEN), ball(.06, '#a8292b', [0, 0, .03]));

const CAST = {
  // Town crier: doublet, hose, feathered beret, a raised broadsheet
  newspaper(n) {
    const c = pick(CLOTH, n), two = pick(CLOTH, n + 3), p = person({ skin: pick(SKIN, n >> 3), top: c, legs: LINEN }), u = p.userData;
    u.head.add(...bob(pick(HAIR, n >> 5)), beret(two, GOLD), feather(LINEN, [.3, .32, -.05]));
    u.body.add(...puffs(two), belt(GOLD), put(cyl(.33, .46, .3, c, [0, .74, 0]), { scale: [1, 1, .9] }), box(.06, .5, .05, GOLD, [0, 1.1, .27]), ruff());
    hold(u.armL, put(group(box(.62, .8, .03, LINEN), box(.46, .1, .04, INK, [0, .27, 0]), ...[.1, 0, -.1, -.2].map(y => box(.46, .035, .04, '#a79a83', [0, y, 0]))), { at: [0, -.66, .1], rot: [2.75, 0, 0] }), -2.75);
    return p;
  },
  // Page in a two-coloured tabard with a dispatch case
  courier(n) {
    const p = person({ skin: pick(SKIN, n), top: LINEN, legs: '#2b4a8b' }), u = p.userData;
    u.body.add(...[-1, 1].flatMap(s => [box(.32, .92, .06, s < 0 ? '#2b4a8b' : GOLD, [s * .16, .98, .28]), box(.32, .92, .06, s < 0 ? GOLD : '#2b4a8b', [s * .16, .98, -.28])]), ball(.1, '#a8292b', [0, 1.12, .3]), ...puffs('#2b4a8b'));
    u.head.add(...bob(pick(HAIR, n >> 3)), put(cyl(.3, .38, .2, '#2b4a8b', [0, .32, -.03])), feather('#a8292b', [-.26, .34, 0], .5));
    hold(u.armR, put(group(cyl(.12, .12, .72, '#8a5a34'), cyl(.13, .13, .08, GOLD, [0, .3, 0]), cyl(.13, .13, .08, GOLD, [0, -.3, 0])), { at: [0, -.54, .1], rot: [0, 0, 1.35] }), -1.35);
    return p;
  },
  // Scholar after Holbein's Erasmus: dark gown, fur collar, flat cap, great book
  owl(n) {
    const p = person({ skin: '#e2b48c', top: '#2d2a35' }), u = p.userData, hair = pick(['#d8d2c4', '#8f8a80', '#6b3f22'], n);
    u.body.add(robe('#2d2a35', '#7a5230', .6, '#6b2a2a'), ...puffs('#2d2a35'), put(ring(.27, .11, '#7a5230', [0, 1.42, .02]), { rot: [Math.PI / 2, 0, 0] }));
    u.head.add(put(ball(.32, hair, [0, -.04, -.14]), { scale: [1.12, 1.1, .8] }), beard(hair, .5), put(box(.86, .1, .74, '#1f1c26'), { at: [0, .34, -.04] }), cyl(.37, .38, .18, '#1f1c26', [0, .24, -.03]), put(ring(.1, .018, GOLD), { at: [-.13, .04, .37] }), put(ring(.1, .018, GOLD), { at: [.13, .04, .37] }));
    u.body.add(put(group(box(.68, .12, .46, '#7d2b22'), box(.62, .08, .42, LINEN, [0, .07, 0]), box(.05, .15, .47, GOLD, [0, .01, 0])), { at: [0, 1.0, .56], rot: [.5, 0, 0] }));
    for (const a of [u.armL, u.armR]) { a.rotation.x = -1; a.userData.fixed = true; }
    return p;
  },
  // Florentine banker after the Medici portraits: scarlet robe and draped hat
  banker(n, urgent) {
    const red = '#a8292b', p = person({ skin: pick(SKIN, n), top: red, girth: 1.08 }), u = p.userData;
    u.body.add(robe(red, '#5e1719', .62, '#7d1c20'), ...puffs(red, .44), put(ring(.27, .035, GOLD, [0, 1.38, .1]), { rot: [1.15, 0, 0] }), cyl(.09, .09, .04, GOLD, [0, 1.12, .33]).rotateX(Math.PI / 2));
    u.head.add(put(ring(.32, .13, red, [0, .24, -.02]), { rot: [Math.PI / 2, 0, 0] }), put(ball(.3, '#8d2023', [.06, .36, -.03]), { scale: [1.1, .7, 1.1] }), put(box(.22, .8, .1, red), { at: [.4, -.12, -.06], rot: [0, 0, .12] }));
    hold(u.armL, put(group(ball(.2, '#8a5a34'), cyl(.07, .13, .12, '#6b4326', [0, .2, 0]), cyl(.1, .1, .04, GOLD, [.12, .05, .17]).rotateX(1.4)), { at: [0, -.62, .04], rot: [1.2, 0, 0] }), -1.2);
    if (urgent) hold(u.armR, put(group(cyl(.035, .035, 2.5, '#6b4326', [0, .55, 0], 8), ball(.08, GOLD, [0, 1.84, 0]), put(box(.95, .62, .04, '#d42f22'), { at: [.5, 1.42, 0] }), put(cone(.31, .4, '#d42f22', undefined, 4), { at: [1.12, 1.42, 0], rot: [0, 0, -Math.PI / 2], scale: [1, 1, .08] }), box(.09, .32, .05, LINEN, [.45, 1.47, .01]), box(.09, .08, .05, LINEN, [.45, 1.22, .01])), { at: [0, -.5, 0], rot: [1.4, 0, 0] }), -1.4);
    return p;
  },
  // Coachman, horse and cart
  driver(n) {
    const p = person({ skin: pick(SKIN, n), top: '#3f6b4a', legs: '#7a5636' }), u = p.userData;
    u.head.add(...bob(pick(HAIR, n >> 2)), cyl(.62, .62, .05, '#6b4326', [0, .2, 0]), cyl(.28, .34, .26, '#6b4326', [0, .34, 0]), feather(GOLD, [.3, .3, 0]));
    u.body.add(ruff(), belt('#6b4326'));
    u.armL.rotation.x = u.armR.rotation.x = -1; u.armL.userData.fixed = u.armR.userData.fixed = true;
    u.legL.rotation.x = u.legR.rotation.x = -1.35;
    p.position.set(0, .5, -.75);
    const coat = pick(['#8a5a34', '#d9cbb0', '#5b3a28'], n >> 4), mane = pick(['#33241d', '#f3ead4', '#231a18'], n >> 4);
    const wheel = x => put(group(put(ring(.42, .06, '#5b3a22'), { rot: [Math.PI / 2, 0, 0] }), ...[0, 1, 2, 3].map(i => put(box(.05, .06, .8, '#7a5230'), { rot: [0, i * Math.PI / 4, 0] })), cyl(.09, .09, .14, GOLD)), { at: [x, .46, -1.05], rot: [0, 0, Math.PI / 2] });
    const wheels = [wheel(-.68), wheel(.68)];
    const horse = group(put(pill(.3, .75, coat), { at: [0, .98, 1], rot: [Math.PI / 2, 0, 0] }), put(pill(.17, .5, coat), { at: [0, 1.42, 1.62], rot: [.5, 0, 0] }), put(pill(.15, .3, coat), { at: [0, 1.72, 1.92], rot: [1.95, 0, 0] }), put(box(.08, .75, .2, mane), { at: [0, 1.55, 1.48], rot: [.5, 0, 0] }), cone(.06, .2, coat, [-.1, 1.98, 1.72]), cone(.06, .2, coat, [.1, 1.98, 1.72]),
      ball(.035, INK, [-.14, 1.76, 1.94]), ball(.035, INK, [.14, 1.76, 1.94]), ...[[-.17, .6], [.17, .6], [-.17, 1.42], [.17, 1.42]].map(([x, z]) => cyl(.075, .06, .75, coat, [x, .4, z], 8)), put(cone(.1, .7, mane), { at: [0, .85, .42], rot: [Math.PI + .3, 0, 0] }), box(.64, .1, .12, '#a8292b', [0, 1.2, 1.3]));
    const cart = group(box(1.15, .12, 1.5, '#7a5230', [0, .6, -1.05]), ...[-.56, .56].map(x => box(.07, .42, 1.5, '#a8292b', [x, .86, -1.05])), box(1.15, .5, .07, '#a8292b', [0, .9, -1.78]), ...[-.42, .42].map(x => box(.05, .06, 1.7, '#5b3a22', [x, .72, .45])), box(.5, .4, .5, '#c08a4e', [0, .86, -1.45]));
    const root = group(p, group(horse, cart, ...wheels));
    root.userData = { ...u, wheels, vehicle: true };
    return root;
  },
  // Merchant after van Eyck: great dark hat, fur-edged coat, parcels
  shopkeeper(n) {
    const c = pick(['#3f5a3a', '#6d3a63', '#7a4a24'], n), p = person({ skin: pick(SKIN, n >> 2), top: c, girth: 1.12 }), u = p.userData;
    u.body.add(robe(c, '#6b4a30', .58), ...puffs(c, .46), ...[-.13, .13].map(x => put(box(.12, 1.05, .06, '#6b4a30'), { at: [x, .72, .42], rot: [-.2, 0, 0] })), put(ring(.27, .08, '#6b4a30', [0, 1.42, .02]), { rot: [Math.PI / 2, 0, 0] }));
    u.head.add(...bob(pick(HAIR, n >> 4)), cyl(.6, .66, .09, '#2a2126', [0, .24, 0]), cyl(.44, .36, .42, '#2a2126', [0, .46, 0]));
    const parcel = (w, h, y, k) => group(box(w, h, w * .8, k, [0, y, 0]), box(.07, h + .01, w * .81, '#a8292b', [0, y, 0]), box(w + .01, h + .01, .07, '#a8292b', [0, y, 0]));
    u.body.add(put(group(parcel(.66, .34, 0, '#d2a765'), parcel(.46, .26, .3, '#b98848')), { at: [0, .98, .72] }));
    for (const a of [u.armL, u.armR]) { a.rotation.x = -1.15; a.userData.fixed = true; }
    return p;
  },
  // Swiss Guard: striped doublet, plumed morion, a key that melts
  guard(n, _u, melted) {
    const B = '#2b4a8b', Y = '#e0a92f', R = '#b8322a', p = person({ skin: pick(SKIN, n), top: B, legs: B, girth: 1.08 }), u = p.userData;
    u.body.add(...[-.24, -.08, .08, .24].flatMap((x, i) => [box(.09, .78, .08, i % 2 ? R : Y, [x, 1.02, .25 - Math.abs(x) * .3]), box(.09, .78, .08, i % 2 ? R : Y, [x, 1.02, -.25 + Math.abs(x) * .3])]), ...[-.46, .46].flatMap(x => [ball(.21, Y, [x, 1.3, 0]), box(.07, .4, .43, B, [x - .07, 1.3, 0]), box(.07, .4, .43, B, [x + .07, 1.3, 0])]), ...[-.18, .18].flatMap(x => [ball(.23, B, [x, .6, 0]), box(.07, .42, .46, Y, [x, .6, 0])]), belt('#33241d'), ruff());
    u.head.add(dome(.42, '#a9adb0', [0, .08, 0]), put(cyl(.56, .56, .05, '#a9adb0', [0, .12, 0]), { scale: [.85, 1, 1.15] }), put(box(.05, .3, .74, '#c3c7c9'), { at: [0, .5, 0] }), put(ball(.17, R, [0, .72, -.12]), { scale: [.6, 1, 1.9] }));
    const k = melted ? '#c9a34a' : '#f2c230', drip = put(ball(.08, k), { at: [-.05, -.32, 0], scale: [1, 1.5, 1] });
    const key = group(put(ring(.2, .065, k), { at: [0, .62, 0] }), box(.1, .62, .1, k, [0, .14, 0]), box(.24, .09, .1, k, [.13, -.06, 0]), box(.18, .09, .1, k, [.1, .1, 0]), drip);
    if (melted) { key.scale.set(1.3, .65, 1); key.rotation.z = .35; }
    hold(u.armR, put(key, { at: [0, -.5, .1], rot: [1.5, 0, 0] }), -1.5);
    u.drip = drip;
    return p;
  },
  // Venetian lady with a carnival mask and fan
  gossip(n) {
    const c = pick(['#1f6a70', '#8a2f4f', '#c98a2b', '#6d3a63', '#2b4a8b'], n >>> 9), hair = pick(['#a8652c', '#c79a4b', '#3b2620'], n >> 4), p = person({ skin: pick(SKIN, n >> 2), top: c }), u = p.userData;
    u.body.add(cyl(.27, .78, 1.05, c, [0, .57, 0]), cyl(.785, .79, .09, GOLD, [0, .1, 0]), put(cone(.4, 1.02, LINEN, [0, .56, .3]), { scale: [.75, 1, .75] }), ...puffs(LINEN, .42), ...puffs(c, .36), put(ring(.2, .025, LINEN, [0, 1.42, .1]), { rot: [1.1, 0, 0] }));
    u.head.add(...longHair(hair), ball(.17, hair, [-.2, .36, -.06]), ball(.17, hair, [.2, .36, -.06]), put(ring(.33, .035, GOLD, [0, .2, 0]), { rot: [Math.PI / 2, 0, 0] }), put(box(.56, .19, .06, GOLD), { at: [0, .05, .35] }), ball(.05, INK, [-.13, .05, .38]), ball(.05, INK, [.13, .05, .38]));
    hold(u.armL, put(group(...[-2, -1, 0, 1, 2].map(i => put(box(.15, .52, .025, i % 2 ? LINEN : '#a8292b'), { at: [Math.sin(i * .36) * .3, Math.cos(i * .36) * .3, i * .006], rot: [0, 0, -i * .36] }))), { at: [.08, -.52, .12], rot: [1.95, 0, 0] }), -1.95);
    return p;
  },
  // Court jester, juggling
  hawker(n) {
    const a = pick(['#a8292b', '#3f6b4a', '#6d3a63', '#2b4a8b'], n), b = GOLD, p = person({ skin: pick(SKIN, n >> 1), top: a, legs: b }), u = p.userData;
    u.body.add(box(.32, .8, .1, b, [.16, 1.02, .23]), box(.32, .8, .1, b, [-.16, 1.02, -.23]), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => put(cone(.17, .34, i % 2 ? a : b, [Math.sin(i * Math.PI / 4) * .32, 1.36, Math.cos(i * Math.PI / 4) * .28], 4), { rot: [Math.PI, i * Math.PI / 4, 0] })), ...[0, 1, 2, 3, 4, 5].map(i => put(cone(.17, .36, i % 2 ? a : b, [Math.sin(i * Math.PI / 3) * .3, .66, Math.cos(i * Math.PI / 3) * .27], 4), { rot: [Math.PI, 0, 0] })));
    const horn = (s, c) => group(put(cone(.24, .7, c), { at: [s * .33, .38, 0], rot: [0, 0, -s * 1.05] }), ball(.09, LINEN, [s * .66, .54, 0]));
    u.head.add(put(dome(.4, a, [0, .06, -.02]), { scale: [1, 1.05, 1] }), horn(-1, a), horn(1, b), put(cone(.24, .6, '#a8292b', [0, .58, -.12]), { rot: [-.3, 0, 0] }), ball(.09, LINEN, [0, .88, -.22]));
    hold(u.armL, ball(.13, '#e0702f', [0, -.62, 0]), -1.9); hold(u.armR, ball(.13, '#3f8a7a', [0, -.62, 0]), -1.9);
    u.body.add(ball(.13, '#a8292b', [-.2, 2.62, .5]), ball(.13, GOLD, [.22, 2.45, .5]));
    return p;
  },
  // Plague doctor
  stranger() {
    const k = '#2a2730', p = person({ skin: k, top: k }), u = p.userData;
    u.body.add(robe(k, '#17151b', .64), ...puffs(k), put(cone(.62, .55, '#35313d', [0, 1.35, 0])));
    u.head.add(ball(.38, '#3a3440'), put(cone(.17, .8, '#e6d7b4'), { at: [0, -.1, .66], rot: [1.75, 0, 0] }), put(ball(.24, '#e6d7b4', [0, .02, .2]), { scale: [1.2, 1.1, .9] }), ...[-.15, .15].map(x => put(group(cyl(.1, .1, .05, GOLD), cyl(.07, .07, .06, '#7d1c20')), { at: [x, .08, .4], rot: [Math.PI / 2, 0, 0] })), cyl(.66, .66, .05, '#17151b', [0, .3, 0]), cyl(.3, .36, .36, '#17151b', [0, .48, 0]));
    hold(u.armR, put(group(cyl(.035, .035, 1.7, '#6b4326', [0, 0, 0], 8), put(ball(.08, GOLD), { at: [0, .88, 0] })), { at: [0, -.45, .05], rot: [1.1, 0, 0] }), -1.1);
    return p;
  },
  // Philosopher after Raphael's School of Athens
  learning(n) {
    const c = pick(['#b5583a', '#2b4a8b', '#6d3a63', '#3f6b4a'], n), hair = pick(['#d8d2c4', '#6b3f22', '#8f8a80'], n >>> 5), p = person({ skin: pick(SKIN, n >>> 2), top: LINEN }), u = p.userData;
    u.body.add(robe(LINEN, c, .58), ...puffs(LINEN), put(cyl(.4, .5, .3, c, [0, 1.02, 0]), { rot: [0, 0, .5], scale: [1, 1, .82] }), put(ball(.24, c, [.36, 1.34, 0]), { scale: [1.1, .9, 1.2] }), put(box(.34, .9, .12, c), { at: [-.34, .6, .3], rot: [-.2, 0, .1] }));
    u.head.add(put(ball(.33, hair, [0, .02, -.12]), { scale: [1.15, 1.1, .9] }), beard(hair, .46), ...[-2, -1, 0, 1, 2].map(i => put(ball(.09, '#6f9a55', [Math.sin(i * .6) * .38, .2, Math.cos(i * .6) * .28]), { scale: [.7, 1.5, .6] })));
    hold(u.armR, put(group(cyl(.09, .09, .62, '#f3e2bd'), cyl(.12, .12, .06, c, [0, .32, 0]), cyl(.12, .12, .06, c, [0, -.32, 0])), { at: [0, -.52, .08], rot: [0, 0, .4] }), -1.5);
    hold(u.armL, group(), -2.7);
    return p;
  },
  // Inventor after Leonardo's self-portrait
  tech(n) {
    const c = pick(['#b06a72', '#7d3a3f', '#5d6f8f'], n), p = person({ skin: '#e2b48c', top: c }), u = p.userData, white = '#ece4d2';
    u.body.add(robe(c, '#5e3a2a', .58), ...puffs(c), belt('#5e3a2a'), box(.2, .26, .12, '#8a5a34', [.3, .76, .3]));
    u.head.add(put(pill(.3, .4, white), { at: [0, -.26, -.16], scale: [1.2, 1, .6] }), put(cone(.27, .95, white, [0, -.46, .3]), { rot: [Math.PI - .22, 0, 0], scale: [1, 1, .6] }), ...[-.31, .31].map(x => put(ball(.17, white, [x, -.16, .02]), { scale: [.75, 1.8, 1] })), put(ball(.09, white, [0, -.11, .35]), { scale: [2, .6, .6] }), put(ball(.42, '#5e3a2a', [0, .26, -.05]), { scale: [1.05, .5, 1.05] }), box(.12, .04, .05, white, [-.13, .14, .35]), box(.12, .04, .05, white, [.13, .14, .35]));
    const gear = group(cyl(.26, .26, .08, GOLD, [0, 0, 0], 16), cyl(.09, .09, .1, '#6b4326'), ...Array.from({ length: 8 }, (_, i) => put(box(.11, .08, .13, GOLD), { at: [Math.sin(i * Math.PI / 4) * .29, 0, Math.cos(i * Math.PI / 4) * .29], rot: [0, i * Math.PI / 4, 0] })));
    hold(u.armR, put(gear, { at: [0, -.6, .12], rot: [.1, 0, 0] }), -1.5);
    return p;
  },
  // Toll clerk with a ledger and quill
  bills(n) {
    const c = '#4a5d52', p = person({ skin: pick(SKIN, n), top: c }), u = p.userData;
    u.body.add(robe(c, GOLD, .57, '#2f3b35'), ...puffs(c), ruff());
    u.head.add(...bob(pick(HAIR, n >>> 3)), cyl(.36, .38, .16, '#2f3b35', [0, .26, -.02]), cyl(.46, .4, .12, '#2f3b35', [0, .39, -.02]));
    u.body.add(put(group(box(.6, .06, .8, LINEN), ...[.24, .12, 0, -.12].map(z => box(.42, .07, .03, '#8b7f69', [0, .004, z])), ball(.07, '#a8292b', [.15, .04, .3])), { at: [-.05, 1.05, .56], rot: [.75, 0, 0] }));
    hold(u.armL, group(), -1.1); hold(u.armR, put(group(put(ball(.09, LINEN, [0, .25, 0]), { scale: [.5, 3.2, .3] }), cyl(.02, .01, .3, INK, [0, -.12, 0], 5)), { at: [0, -.5, .1], rot: [1.2, 0, -.3] }), -1.3);
    return p;
  },
  // Navigator with a globe
  travel(n) {
    const c = '#1f4a6a', p = person({ skin: pick(SKIN, n), top: c, legs: '#7a5636' }), u = p.userData;
    u.body.add(put(cyl(.33, .52, .5, c, [0, .66, 0]), { scale: [1, 1, .9] }), ...puffs(GOLD), belt(GOLD), box(.12, .7, .05, LINEN, [0, 1.08, .27]), put(cyl(.42, .66, 1, '#8a2f2f', [0, .92, -.14]), { scale: [1, 1, .6] }));
    u.head.add(...bob(pick(HAIR, n >>> 3)), beard(pick(HAIR, n >>> 3), .24), put(ball(.46, '#8a2f2f', [0, .3, -.02]), { scale: [1.25, .42, .85] }), feather(LINEN, [.3, .28, 0]));
    u.body.add(put(group(ball(.28, '#5f9fb0'), put(ball(.2, '#9bb060', [.1, .08, .12]), { scale: [1, .8, .8] }), put(ball(.16, '#9bb060', [-.14, -.08, .12]), { scale: [1, 1.2, .8] }), put(ring(.33, .03, GOLD), { rot: [0, 0, .4] }), cyl(.05, .12, .16, '#6b4326', [0, -.34, 0])), { at: [0, 1.12, .58] }));
    hold(u.armL, group(), -1.1); hold(u.armR, group(), -1.1);
    return p;
  },
  // Apothecary with a potion
  health(n) {
    const c = '#5f8f6a', p = person({ skin: pick(SKIN, n), top: c }), u = p.userData;
    u.body.add(robe(c, LINEN, .57), ...puffs(c), put(box(.52, .95, .06, LINEN), { at: [0, .68, .42], rot: [-.2, 0, 0] }), belt('#6b4326'));
    u.head.add(...longHair(pick(HAIR, n >>> 3)), put(ball(.43, LINEN, [0, .2, -.06]), { scale: [1, .7, 1] }), cyl(.37, .39, .12, c, [0, .16, -.02]));
    hold(u.armR, put(group(ball(.2, '#c8436a'), cyl(.07, .07, .22, '#e8d9e0', [0, .24, 0]), cyl(.1, .1, .05, '#8a5a34', [0, .37, 0])), { at: [0, -.6, .1], rot: [1.4, 0, 0] }), -1.5);
    hold(u.armL, put(group(cyl(.2, .13, .26, PALEWOOD), cyl(.04, .05, .34, LINEN, [.05, .2, 0], 8)), { at: [0, -.56, .1], rot: [1.2, 0, 0] }), -1.2);
    return p;
  },
  // Magistrate after Bellini's Doge: gold brocade and horned cap
  chancery(n) {
    const c = '#d8a941', p = person({ skin: pick(SKIN, n), top: c, girth: 1.06 }), u = p.userData;
    u.body.add(robe(c, LINEN, .62, '#f3e2bd'), put(cone(.6, .7, '#c08d2c', [0, 1.28, 0]), { scale: [1, 1, .9] }), ...[0, 1, 2, 3].map(i => ball(.055, '#a8292b', [0, 1.3 - i * .17, .34 + i * .07])), ...puffs(c, .46));
    u.head.add(put(dome(.4, LINEN, [0, .06, -.02]), { scale: [1.02, .8, 1.05] }), cyl(.4, .41, .14, '#a8292b', [0, .2, -.02]), put(cone(.33, .62, c, [0, .5, -.12]), { rot: [-.35, 0, 0] }));
    hold(u.armL, put(group(cyl(.08, .08, .66, LINEN), ball(.11, '#a8292b', [0, -.14, .07])), { at: [0, -.52, .08], rot: [0, 0, 1.3] }), -1.35);
    hold(u.armR, put(group(cyl(.05, .05, .7, '#6b4326'), put(cyl(.13, .13, .32, '#6b4326', [0, .36, 0]), { rot: [0, 0, Math.PI / 2] })), { at: [0, -.5, .1], rot: [1.3, 0, 0] }), -1.4);
    return p;
  },
  // Trader with scales
  trade(n) {
    const c = pick(['#c9782f', '#8a4a2c', '#a05a3a'], n), p = person({ skin: pick(SKIN, n >>> 2), top: c, girth: 1.12 }), u = p.userData;
    u.body.add(robe(c, '#33241d', .58), ...puffs('#33241d', .46), belt('#33241d'), ball(.14, '#7a5230', [.3, .8, .3]), put(ring(.26, .06, '#33241d', [0, 1.42, .02]), { rot: [Math.PI / 2, 0, 0] }));
    u.head.add(...bob(pick(HAIR, n >>> 4)), beard(pick(HAIR, n >>> 4), .3), put(ball(.44, '#33241d', [0, .28, -.03]), { scale: [1.15, .5, 1.1] }), put(ball(.1, GOLD, [.26, .34, .28]), { scale: [1, 1, .5] }));
    const scales = group(cyl(.025, .025, .5, GOLD, [0, .05, 0], 6), box(.9, .04, .04, GOLD, [0, .3, 0]), ...[-.42, .42].flatMap(x => [cyl(.01, .01, .3, GOLD, [x, .14, 0], 4), cyl(.17, .1, .07, GOLD, [x, -.03, 0], 12)]), ball(.09, '#a8292b', [-.42, .06, 0]));
    hold(u.armR, put(scales, { at: [0, -.6, .1], rot: [1.75, 0, 0] }), -1.75); hold(u.armL, group(), -.9);
    return p;
  },
  // Herald with a long trumpet and banner
  jobs(n) {
    const c = pick(['#6d3a63', '#1f6a70', '#a8292b'], n), p = person({ skin: pick(SKIN, n >>> 2), top: LINEN, legs: c }), u = p.userData;
    u.body.add(...[-1, 1].map(z => box(.66, .95, .07, c, [0, .98, z * .28])), box(.12, .95, .08, GOLD, [0, .98, .29]), box(.66, .12, .08, GOLD, [0, 1.02, .29]), ...puffs(c));
    u.head.add(...bob(pick(HAIR, n >>> 3)), cyl(.38, .4, .14, c, [0, .24, -.02]), feather(LINEN, [0, .28, -.2], 0));
    hold(u.armR, put(group(cyl(.035, .05, 1.25, GOLD, [0, -.3, 0], 8), cone(.2, .3, GOLD, [0, -1, 0]), put(box(.5, .5, .03, c), { at: [.02, -.42, -.28], rot: [0, Math.PI / 2, 0] }), put(box(.52, .07, .035, GOLD), { at: [.02, -.66, -.28], rot: [0, Math.PI / 2, 0] })), { at: [-.26, -.5, .1], rot: [.35, 0, 0] }), -1.75);
    return p;
  },
  // Bell ringer
  bells(n) {
    const c = '#3f5f86', p = person({ skin: pick(SKIN, n), top: c, legs: '#6b5a45' }), u = p.userData;
    u.body.add(put(cyl(.33, .5, .42, c, [0, .7, 0]), { scale: [1, 1, .9] }), belt('#c79a63'), put(cone(.42, .34, '#2f4866', [0, 1.4, 0]), {}));
    u.head.add(...bob(pick(HAIR, n >>> 3)), put(dome(.42, '#2f4866', [0, .1, -.04]), { rot: [-.2, 0, 0] }), put(cone(.2, .5, '#2f4866', [0, .42, -.3]), { rot: [-1.1, 0, 0] }));
    hold(u.armR, put(group(cyl(.05, .05, .3, '#6b4326', [0, .3, 0], 8), cyl(.1, .27, .4, GOLD, [0, 0, 0], 16), cyl(.29, .29, .06, '#b98526', [0, -.2, 0], 16), ball(.08, '#6b4326', [0, -.27, 0])), { at: [0, -.62, .08], rot: [2.55, 0, 0] }), -2.55);
    return p;
  },
  // Lute player after Caravaggio
  music(n) {
    const c = pick(['#a8292b', '#c98a2b', '#3f6b4a'], n), p = person({ skin: pick(SKIN, n >>> 2), top: LINEN, legs: c }), u = p.userData;
    u.body.add(...puffs(LINEN, .44), ...puffs(c, .36), put(cyl(.33, .46, .32, c, [0, .74, 0]), { scale: [1, 1, .9] }), box(.36, .5, .06, c, [0, 1.12, .25]));
    u.head.add(...bob(pick(HAIR, n >>> 4)), ...[-1, 0, 1].map(i => ball(.17, pick(HAIR, n >>> 4), [i * .24, .32, .06])), beret(c, GOLD), feather(LINEN, [.32, .3, 0]));
    u.body.add(put(group(put(ball(.33, '#c98a4b'), { scale: [.95, 1.2, .5] }), cyl(.09, .09, .02, INK, [0, .06, .17]).rotateX(Math.PI / 2), box(.1, .75, .06, '#6b4326', [0, .68, .06]), put(box(.12, .26, .05, '#6b4326'), { at: [0, 1.06, -.04], rot: [-1, 0, 0] }), ...[-.03, .03].map(x => box(.012, 1, .01, LINEN, [x, .42, .17]))), { at: [.06, .98, .46], rot: [0, 0, -1.05] }));
    hold(u.armL, group(), -1.05); hold(u.armR, group(), -1.2);
    return p;
  },
  // Friar with bread to share
  community(n) {
    const c = '#7a5638', hair = pick(HAIR, n >>> 2), p = person({ skin: pick(SKIN, n), top: c, girth: 1.12 }), u = p.userData;
    u.body.add(robe(c, '#5f4129', .57), ...puffs(c, .44), put(cyl(.35, .35, .06, LINEN, [0, .92, 0]), { scale: [1.1, 1, .95] }), cyl(.03, .03, .6, LINEN, [.16, .62, .47], 6), put(ring(.3, .12, '#6a4a2f', [0, 1.4, -.02]), { rot: [Math.PI / 2, 0, 0] }));
    u.head.add(put(ring(.33, .1, hair, [0, .1, -.04]), { rot: [Math.PI / 2 + .15, 0, 0] }));
    u.body.add(put(group(cyl(.34, .25, .24, '#c79a63', [0, 0, 0], 16), ...[[-.14, 0], [.13, .06], [0, -.12]].map(([x, z]) => put(ball(.14, '#dba45c', [x, .16, z]), { scale: [1.2, .8, .9] }))), { at: [0, .98, .62] }));
    hold(u.armL, group(), -1.15); hold(u.armR, group(), -1.15);
    return p;
  },
  // Postmaster with a horn and satchel
  post(n) {
    const c = '#b8322a', p = person({ skin: pick(SKIN, n), top: c, legs: '#33404f' }), u = p.userData;
    u.body.add(put(cyl(.33, .5, .42, c, [0, .7, 0]), { scale: [1, 1, .9] }), belt('#33241d'), ...puffs('#33404f'), ruff(), put(box(.08, .95, .7, '#6b4326'), { at: [0, 1.04, 0], rot: [0, 0, .75], scale: [.6, 1, .95] }), box(.46, .4, .22, '#8a5a34', [.4, .7, .12]), box(.34, .22, .04, LINEN, [.4, .94, .12]));
    u.head.add(...bob(pick(HAIR, n >>> 3)), cyl(.52, .52, .05, '#33404f', [0, .2, 0]), cyl(.33, .37, .26, '#33404f', [0, .34, 0]), cyl(.375, .38, .06, GOLD, [0, .25, 0]));
    hold(u.armL, put(group(put(ring(.2, .045, GOLD), {}), put(cone(.14, .26, GOLD), { at: [.26, -.1, 0], rot: [0, 0, 1.9] })), { at: [0, -.6, .1], rot: [1.6, 0, 0] }), -1.6);
    return p;
  },
  // Night watchman after Rembrandt: lantern, lens and a wide hat
  detective() {
    const c = '#6b5334', p = person({ skin: '#dba679', top: c, legs: '#3a3f52', girth: 1.08 }), u = p.userData;
    u.body.add(put(cyl(.33, .56, .62, c, [0, .7, 0]), { scale: [1, 1, .9] }), ruff(), belt('#33241d'), put(box(.16, 1.1, .06, GOLD), { at: [0, 1.05, .3], rot: [0, 0, -.6] }), put(cone(.52, .42, '#4c3a24', [0, 1.36, 0]), {}));
    u.head.add(...bob('#8f5a2c'), beard('#8f5a2c', .3), cyl(.62, .62, .06, '#33241d', [0, .2, 0]), cyl(.3, .38, .3, '#33241d', [0, .36, 0]), cyl(.385, .39, .07, '#a8292b', [0, .26, 0]), feather(LINEN, [-.3, .32, 0], .6));
    hold(u.armL, put(group(ring(.13, .02, '#33241d', [0, .3, 0]), cyl(.17, .17, .05, '#33241d', [0, .16, 0], 8), cyl(.14, .14, .28, '#ffd76a', [0, 0, 0], 8), cyl(.18, .18, .05, '#33241d', [0, -.16, 0], 8)), { at: [0, -.76, .05], rot: [1.5, 0, 0] }), -1.5);
    hold(u.armR, put(group(put(ring(.2, .035, GOLD), {}), put(cyl(.18, .18, .02, '#bfe0e6'), { rot: [Math.PI / 2, 0, 0] }), cyl(.03, .035, .32, '#6b4326', [0, -.36, 0], 8)), { at: [0, -.5, .16], rot: [1.9, 0, 0] }), -1.9);
    return p;
  },
  // Portrait sitters: a different face, hair and dress for each friend
  friend(n) {
    const c = pick(CLOTH, n >> 4), hair = pick(HAIR, n >> 2), style = (n >>> 7) % 4, p = person({ skin: pick(SKIN, n), top: c, legs: pick(CLOTH, n >> 5) }), u = p.userData;
    if (style === 0) { u.head.add(...longHair(hair), put(ring(.34, .02, '#33241d', [0, .16, 0]), { rot: [Math.PI / 2 - .1, 0, 0] })); u.body.add(robe(c, GOLD, .6), put(box(.4, .1, .06, GOLD), { at: [0, 1.36, .24] }), ...puffs(GOLD, .4)); }
    if (style === 1) { u.head.add(...bob(hair), beret('#a8292b', '#7d1c20')); u.body.add(put(cyl(.33, .46, .32, c, [0, .74, 0]), { scale: [1, 1, .9] }), box(.22, .5, .05, LINEN, [0, 1.12, .26]), belt('#33241d'), ...puffs(LINEN)); }
    if (style === 2) { u.head.add(...longHair(hair), ...[0, 1, 2, 3, 4, 5, 6].map(i => ball(.075, ['#e84f6a', LINEN, GOLD][i % 3], [Math.sin((i - 3) * .5) * .4, .26, Math.cos((i - 3) * .5) * .3]))); u.body.add(robe(LINEN, '#d98a72', .6), ...puffs(c, .4), put(ring(.33, .05, '#6f9a55', [0, .98, 0]), { rot: [Math.PI / 2, 0, 0] })); }
    if (style === 3) { u.head.add(...bob(hair), beard(hair), cyl(.36, .38, .22, c, [0, .28, -.02])); u.body.add(robe(c, '#6b4a30', .58, LINEN), ...puffs(c)); }
    hold(u.armR, put(letter(), { at: [0, -.52, .08], rot: [1.3, 0, 0] }), -1.4);
    return p;
  },
};

const dress = (v, urgent = v.urgent) => (CAST[v.guise ?? v.role] ?? CAST.friend)(hash(v.name), urgent, (v.guise ?? v.role) === 'guard' && Date.now() - v.latest > 15 * 60_000);
export const followersFor = v => (!v.count || v.count < 5 ? 0 : v.role === 'driver' ? 1 : v.count < 30 ? 1 : v.count < 120 ? 2 : v.count < 350 ? 3 : 4);

/** Look-alikes behind the leader of a crowd. More letters, bigger crowd. */
export function setFollowers(root, visitor) {
  const n = followersFor(visitor), u = root.userData;
  if (u.followerCount === n) return;
  u.followerCount = n;
  if (u.followers) { root.remove(u.followers); u.followers.children[0]?.geometry.dispose(); }
  u.followers = null;
  if (!n) return;
  const shape = bake(dress(visitor, false)).children.find(c => c.isMesh), g = new THREE.Group(), cart = visitor.role === 'driver';
  [[-.8, -.8], [.8, -.8], [0, -1.5], [-1.25, -1.9]].slice(0, n).forEach(([x, z]) => {
    const m = shape.clone(); m.userData = { baked: true, key: root.userData.key };
    m.position.set(cart ? .4 : x, 0, cart ? -3.4 : z); m.scale.setScalar(.74); g.add(m);
  });
  u.followers = g; root.add(g);
}

/** Empties the hands and gives them a tiny bell to hold together. */
function takeBell(figure) {
  const u = figure.userData;
  for (const arm of [u.armL, u.armR]) { arm.children.slice(2).forEach(c => arm.remove(c)); arm.userData.fixed = true; }
  // Books, globes and baskets held in front stay at home.
  for (const thing of [...u.body.children]) if (thing.position.z > .45) u.body.remove(thing);
  for (const leg of [u.legL, u.legR]) leg.rotation.x = 0;
  u.drip = null;
  const bell = group(cyl(.035, .035, .2, '#6b4326', [0, 0, 0], 8), cyl(.06, .13, .1, GOLD, [0, -.15, 0], 18), cyl(.13, .2, .17, GOLD, [0, -.28, 0], 18), cyl(.225, .225, .035, '#f3d27a', [0, -.37, 0], 18), ball(.05, '#6b4326', [0, -.41, 0]));
  bell.position.set(0, 1.5, .5); u.body.add(bell); u.bell = bell;
  const down = new THREE.Vector3(0, -1, 0), to = new THREE.Vector3();
  // Both hands stay on the handle while it swings.
  u.shake = a => {
    bell.rotation.z = a; bell.position.x = a * .1;
    for (const [arm, side] of [[u.armL, -1], [u.armR, 1]]) arm.quaternion.setFromUnitVectors(down, to.set(bell.position.x + side * .07, 1.5, .5).sub(arm.position).normalize());
  };
  return figure;
}

export function makeCharacter(visitor, { bell = false } = {}) {
  let figure = dress(visitor);
  if (bell && figure.userData.vehicle) { figure = figure.children[0]; figure.position.set(0, 0, 0); figure.removeFromParent(); } // the coachman comes on foot
  if (bell) takeBell(figure);
  const u = figure.userData;
  for (const part of [u.armL, u.armR, u.legL, u.legR, u.head, ...(u.wheels ?? [])]) bake(part, u.drip ? [u.drip, u.drip.parent] : []);
  if (u.drip) bake(u.drip.parent, [u.drip]);
  bake(u.body, [u.armL, u.armR, u.head, ...(u.bell ? [u.bell] : [])]);
  if (u.bell) { bake(u.bell); u.shake(0); }
  if (u.vehicle) bake(u.wheels[0].parent, u.wheels);
  const root = new THREE.Group();
  root.add(figure);
  root.userData = { ...u, figure, key: visitor.key };
  setFollowers(root, visitor);
  return root;
}
export const dispose = root => root.traverse(o => { if (o.userData.baked) o.geometry.dispose(); });

/** walking: 0..1. t in seconds. Everyone breathes; walkers swing. */
export function animate(root, t, walking, seed) {
  const u = root.userData, s = Math.sin(t * 9 + seed);
  u.followers?.children.forEach((f, i) => { f.position.y = Math.abs(Math.sin(t * (walking ? 9 : 1.6) + i * 1.9 + seed)) * (walking ? .12 : .025); });
  if (u.vehicle) {
    if (walking) u.wheels.forEach(w => { w.rotation.x += .12; });
    u.figure.position.y = Math.abs(Math.sin(t * (walking ? 11 : 1.5))) * (walking ? .07 : .015);
    return;
  }
  u.legL.rotation.x = s * .7 * walking; u.legR.rotation.x = -s * .7 * walking;
  if (!u.armL.userData.fixed) u.armL.rotation.x = -s * .6 * walking;
  if (!u.armR.userData.fixed) u.armR.rotation.x = s * .6 * walking;
  u.figure.position.y = Math.abs(s) * .07 * walking;
  u.body.scale.y = 1 + Math.sin(t * 2.2 + seed) * .01;
  u.head.rotation.y = walking ? 0 : Math.sin(t * .6 + seed) * .22;
  if (u.drip) u.drip.position.y = -.3 - ((t * .5 + seed) % 1) * .35;
}
