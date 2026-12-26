import { box, cyl, ball, cone, roof, ring, dome, group, put, hip, duomo, arcade } from './kit.js';

const STONE = '#ead9b8', PALE = '#f8efdb', GREY = '#b8b0a0', TILE = '#b9542f', DARK = '#3a2c28', WOOD = '#6b4326', GOLD = '#dcae3e', RED = '#a8292b', BLUE = '#2b4a8b', GREEN = '#5f8f7c';

const pane = (x, y, z, s = 1, glass = '#4d5f66') => group(box(.78 * s, 1.0 * s, .1, PALE, [x, y, z]), put(cyl(.39 * s, .39 * s, .1, PALE), { at: [x, y + .5 * s, z], rot: [Math.PI / 2, 0, 0] }), box(.54 * s, .9 * s, .14, glass, [x, y, z]), put(cyl(.27 * s, .27 * s, .14, glass), { at: [x, y + .45 * s, z], rot: [Math.PI / 2, 0, 0] }), box(.05, 1.2 * s, .17, PALE, [x, y + .08, z]), box(.95 * s, .1, .2, PALE, [x, y - .54 * s, z]));
const row = (n, w, y, z, s, glass) => Array.from({ length: n }, (_, i) => pane((i - (n - 1) / 2) * w / n, y, z, s, glass));
const portal = (z, c = WOOD, s = 1, x = 0) => group(box(1.35 * s, 2 * s, .2, PALE, [x, 1 * s, z]), put(cyl(.675 * s, .675 * s, .2, PALE), { at: [x, 2 * s, z], rot: [Math.PI / 2, 0, 0] }), box(.95 * s, 1.95 * s, .26, c, [x, .97 * s, z]), put(cyl(.475 * s, .475 * s, .26, c), { at: [x, 1.95 * s, z], rot: [Math.PI / 2, 0, 0] }));
const cornice = (w, d, y, c = PALE) => group(box(w + .3, .14, d + .3, c, [0, y, 0]), box(w + .6, .14, d + .6, c, [0, y + .14, 0]));
const pediment = (w, h, d, c, at) => put(roof(d, h, w, c), { at, rot: [0, Math.PI / 2, 0] });
const battlements = (w, d, y, c) => { const g = group(); for (let x = -w / 2; x <= w / 2 + .01; x += w / Math.max(2, Math.round(w / .7))) g.add(box(.36, .42, .25, c, [x, y, d / 2]), box(.36, .42, .25, c, [x, y, -d / 2])); for (let z = -d / 2 + .7; z < d / 2 - .3; z += .7) g.add(box(.25, .42, .36, c, [w / 2, y, z]), box(.25, .42, .36, c, [-w / 2, y, z])); return g; };
const columns = (xs, y, h, z, c = PALE) => xs.map(x => group(cyl(.15, .18, h, c, [x, y + h / 2, z], 12), box(.44, .14, .44, c, [x, y + h, z]), box(.44, .12, .44, c, [x, y + .06, z])));
const shield = (at, c, mark = GOLD) => put(group(put(cyl(.42, .42, .1, c), { rot: [Math.PI / 2, 0, 0] }), put(cone(.36, .42, c, [0, -.45, 0], 3), { rot: [Math.PI, 0, 0], scale: [1, 1, .25] }), ...[[0, .18], [-.18, 0], [.18, 0], [0, -.2]].map(([x, y]) => ball(.09, mark, [x, y, .07]))), { at });
const pennant = (at, c, h = 1.3) => group(cyl(.03, .03, h, WOOD, [at[0], at[1] + h / 2, at[2]], 6), put(cone(.2, .8, c, undefined, 4), { at: [at[0] + .42, at[1] + h - .2, at[2]], rot: [0, 0, -Math.PI / 2], scale: [1, 1, .15] }));

/** Rusticated Florentine palazzo: heavy stone below, arched windows above, deep cornice. */
function palazzo(floors, w, d, wall, n, { top = TILE, base = GREY, door = WOOD } = {}) {
  const g = group(box(w + .15, 2.1, d + .15, base, [0, 1.05, 0]), ...[.42, .84, 1.26, 1.68].map(y => box(w + .19, .05, d + .19, '#978f80', [0, y, 0])), portal(d / 2 + .06, door));
  for (let i = 1; i < floors; i++) { const y = 2.1 + (i - 1) * 1.75; g.add(box(w, 1.75, d, wall, [0, y + .875, 0]), box(w + .22, .13, d + .22, PALE, [0, y + .05, 0]), ...row(n, w * .96, y + .82, d / 2 + .02, .86)); }
  const h = 2.1 + (floors - 1) * 1.75;
  g.add(cornice(w, d, h + .07), hip(w + .8, 1.05, d + .8, top, [0, h + .28, 0]));
  g.userData.height = h;
  return g;
}

/** Each building in three sizes. More of that mail, grander building. */
export const BUILD = {
  // Palladio's Villa Rotonda
  friend(l) {
    const w = 3.4 + l * .6, g = group(box(w + 1, .5, 3.8, STONE, [0, .25, -.1]), box(w, 2.4, 3, '#f3dfae', [0, 1.7, -.3]), ...[0, 1, 2].map(i => box(2.6, .17, .35, PALE, [0, .42 - i * .15, 1.95 + i * .3])), ...columns([-1.1, -.38, .38, 1.1], .5, 2.1, 1.65), box(2.9, .22, 1, PALE, [0, 2.8, 1.45]), pediment(2.95, .85, 1.1, PALE, [0, 2.9, 1.45]), portal(1.24, '#1f6a70', .85).translateY(.5), ...[-1, 1].map(s => pane(s * (w / 2 - .5), 1.75, 1.22, .75)), cornice(w, 3, 2.95));
    if (l === 1) g.add(hip(w + .6, 1.3, 3.6, TILE, [0, 3.2, -.3]));
    else g.add(hip(w + .6, .7, 3.6, TILE, [0, 3.2, -.3]), cyl(1.15, 1.15, .7, '#f3dfae', [0, 3.75, -.3], 24), cyl(1.25, 1.25, .12, PALE, [0, 4.1, -.3], 24), put(dome(1.15, TILE, [0, 4.14, -.3]), { scale: [1, .75, 1] }), cyl(.18, .22, .36, PALE, [0, 5.1, -.3], 10), ball(.13, GOLD, [0, 5.36, -.3]));
    if (l === 3) for (const s of [-1, 1]) g.add(box(1.7, 1.7, 2.1, '#f3dfae', [s * 3.4, .85, -.6]), hip(2.1, .8, 2.5, TILE, [s * 3.4, 1.7, -.6]), pane(s * 3.4, .95, .47, .7), group(cyl(.1, .14, .3, PALE, [s * 1.3, 3.05, 2], 8), ball(.14, PALE, [s * 1.3, 3.35, 2])));
    return g;
  },
  // Palazzo Vecchio: crenellated block and tall tower
  courier(l) {
    const w = 4 + l * .4, f = l + 1, h = 2.1 + (f - 1) * 1.6, c = '#d8ad6e', tall = h + 1.2 + l * 1.1;
    const g = group(box(w, h, 3.2, c, [0, h / 2, 0]), portal(1.62, BLUE), box(w + .5, .8, 3.7, c, [0, h + .4, 0]), ...Array.from({ length: 7 }, (_, i) => put(cyl(.2, .2, .3, '#7d5c37'), { at: [(i - 3) * w / 7.2, h + .05, 1.76], rot: [Math.PI / 2, 0, 0] })), battlements(w + .3, 3.5, h + 1, c), box(1.1, tall, 1.1, '#cfa160', [.7, tall / 2 + .3, .5]), box(1.5, .7, 1.5, '#cfa160', [.7, tall + .6, .5]), put(battlements(1.35, 1.35, tall + 1.1, '#cfa160'), { at: [.7, 0, .5] }), put(cyl(.42, .42, .08, PALE), { at: [.7, h + 1.35, 1.09], rot: [Math.PI / 2, 0, 0] }), box(.05, .28, .04, DARK, [.7, h + 1.45, 1.15]), box(.2, .05, .04, DARK, [.78, h + 1.35, 1.15]), hip(1, .9, 1, TILE, [.7, tall + .95, .5]), pennant([.7, tall + 1.75, .5], BLUE));
    for (let i = 1; i < f; i++) g.add(...row(3 + (l > 2), w * .94, 1.65 + i * 1.6, 1.62, .82), box(w + .12, .1, 3.3, PALE, [0, 2 + (i - 1) * 1.6, 0]));
    return g.add(...[-1, 1].map(s => shield([s * 1.45, 1.35, 1.66], s < 0 ? BLUE : RED)));
  },
  // Florence cathedral and Brunelleschi's dome
  owl(l) {
    const r = 1.55 + l * .32, y = 3.1 + l * .3, W = '#f6ecd9';
    const g = group(box(4.6, y, 3.6, W, [0, y / 2, 0]), ...[.7, 1.5, 2.3].map(h => box(4.66, .09, 3.66, GREEN, [0, h, 0])), ...[-2.2, -1.05, 1.05, 2.2].map(x => box(.17, y, .14, GREEN, [x, y / 2, 1.82])), portal(1.84, RED, 1.05), put(cyl(.52, .52, .12, PALE), { at: [0, y - .1, 1.84], rot: [Math.PI / 2, 0, 0] }), put(cyl(.38, .38, .16, BLUE), { at: [0, y - .1, 1.84], rot: [Math.PI / 2, 0, 0] }), ...[-1.6, 1.6].map(x => pane(x, 1.75, 1.84, .7, BLUE)), cornice(4.6, 3.6, y), pediment(2.3, .95, .7, W, [0, y + .2, 1.5]), cyl(r + .06, r + .06, 1.15, W, [0, y + .8, -.3], 8), ...Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4 + Math.PI / 8; return put(cyl(.24, .24, .12, GREEN), { at: [Math.sin(a) * r * .95, y + .8, Math.cos(a) * r * .95 - .3], rot: [Math.PI / 2, 0, -a] }); }), cyl(r + .18, r + .18, .16, W, [0, y + 1.42, -.3], 8), duomo(r, '#bf5630', PALE, [0, y + 1.48, -.3]));
    if (l > 1) g.add(...[-1, 1].slice(0, l - 1).map(s => group(box(1.15, 5.6 + l * .5, 1.15, W, [s * 3.2, 2.8 + l * .25, .5]), ...[1.4, 2.8, 4.2].map(h => box(1.2, .1, 1.2, GREEN, [s * 3.2, h, .5])), pane(s * 3.2, 5, 1.08, .6), pane(s * 3.2, 3.5, 1.08, .55), hip(1.5, 1, 1.5, TILE, [s * 3.2, 5.6 + l * .5, .5]))));
    return g;
  },
  // Medici bank
  banker(l) {
    const w = 4.2 + l * .5, g = palazzo(l + 1, w, 3.3, '#dcb98a', 3 + (l > 1), { door: '#2f3b45' }), h = g.userData.height;
    return g.add(...[-1.55, 1.55].map(x => group(box(.75, .85, .1, DARK, [x, 1.15, 1.74]), ...[-.2, 0, .2].map(d => box(.05, .85, .16, GREY, [x + d, 1.15, 1.76])))), shield([0, h + .02, 1.95], GOLD, RED), ...(l > 1 ? [-1, 1].map(s => ball(.2, GOLD, [s * (w / 2 + .1), h + .5, 1.75])) : []));
  },
  // Printing house: open arcade with sheets drying on lines
  newspaper(l) {
    const w = 4.4 + l * .5, n = 2 + l, g = group(box(w, 2.4, 2.2, '#8c5b48', [0, 1.2, -.7]), arcade(w, 2.45, n, .45, '#e6c79c', [0, 0, 1.1]), box(w, .15, 2.1, '#e6c79c', [0, 2.45, .3]), ...Array.from({ length: n * 2 }, (_, i) => put(box(.34, .46, .03, PALE), { at: [(i - n + .5) * w / (n * 2), 1.6, .72], rot: [0, 0, (i % 3 - 1) * .07] })), box(w * .95, .03, .03, DARK, [0, 1.85, .72]));
    for (let i = 1; i < l; i++) g.add(box(w, 1.7, 3.2, i % 2 ? '#d98f6b' : '#e3b176', [0, 2.52 + (i - .5) * 1.7, -.15]), ...row(n, w * .94, 2.52 + (i - .5) * 1.7 - .08, 1.46, .8), box(w + .2, .12, 3.4, PALE, [0, 2.55 + i * 1.7 - .05, -.15]));
    const h = 2.52 + (l - 1) * 1.7;
    return g.add(cornice(w, 3.2, h).translateZ(-.15), hip(w + .8, 1.15, 4, TILE, [0, h + .2, -.15]), box(.5, 1.3, .5, '#8c5b48', [w / 2 - .9, h + .9, -.6]), group(box(1.5, .95, .1, PALE, [0, h + .1, 1.75]), box(.9, .12, .12, DARK, [0, h + .32, 1.77]), ...[.1, -.05, -.2].map(y => box(1.1, .05, .12, '#a79a83', [0, h + y, 1.77]))));
  },
  // Market loggia
  shopkeeper(l) {
    const w = 4.2 + l * .7, n = 2 + l, g = group(box(w, .2, 3.4, STONE, [0, .1, 0]), box(w, 2.6, .4, '#c98c4e', [0, 1.4, -1.4]), arcade(w, 2.7, n, .4, '#f0dcb4', [0, .15, 1.4], .76), put(arcade(3, 2.7, 2, .4, '#f0dcb4', undefined, .74), { at: [-w / 2 + .2, .15, 0], rot: [0, Math.PI / 2, 0] }), put(arcade(3, 2.7, 2, .4, '#f0dcb4', undefined, .74), { at: [w / 2 - .2, .15, 0], rot: [0, Math.PI / 2, 0] }), box(w, .2, 3.4, PALE, [0, 2.9, 0]),
      ...Array.from({ length: n }, (_, i) => { const x = (i - (n - 1) / 2) * w / n; return group(box(.85, .55, .6, WOOD, [x, .45, .75]), ...[[-.22, 0], [.06, .1], [.26, -.04], [-.06, -.14]].map(([a, b], j) => ball(.17, [['#d8452e', '#e8b93a', '#7f9a3e'][i % 3], '#e0702f'][j % 2], [x + a, .82, .75 + b]))); }));
    let y = 3;
    for (let i = 1; i < l; i++, y += 1.7) g.add(box(w, 1.7, 3.2, '#e3b176', [0, y + .85, 0]), ...row(n, w * .94, y + .78, 1.62, .8), box(w + .2, .12, 3.4, PALE, [0, y + 1.68, 0]));
    return g.add(hip(w + .8, 1.2, 4, TILE, [0, y + .05, 0]), put(ring(.2, .05, GOLD), { at: [0, y + 1.4, 0] }));
  },
  // Coach house with stable arches
  driver(l) {
    const n = l + 1, w = 1.9 * n, g = group(box(w, 2.5, 2.6, '#c9764f', [0, 1.25, -.4]), box(w - .2, 2.1, .1, DARK, [0, 1.05, .93]), arcade(w, 2.6, n, .35, '#ddb07c', [0, 0, 1.1], .72), roof(w + .7, 1.35, 3.9, TILE, [0, 2.6, -.1]), ...Array.from({ length: n - 1 || 1 }, (_, i) => put(ring(.4, .07, WOOD), { at: [(i - (n - 2) / 2) * 1.9, 2.32, 1.34] })), put(cyl(.42, .42, .8, '#dcb54e'), { at: [w / 2 + .7, .42, .9], rot: [0, 0, Math.PI / 2] }), put(cyl(.42, .42, .8, '#cfa445'), { at: [w / 2 + .75, .42, 0], rot: [0, 0, Math.PI / 2] }));
    if (l > 1) g.add(box(1.3, 2, 1.3, '#ddb07c', [-w / 2 + .5, 4, -.4]), pane(-w / 2 + .5, 4.1, .26, .7), hip(1.7, 1, 1.7, TILE, [-w / 2 + .5, 5, -.4]), pennant([-w / 2 + .5, 5.8, -.4], '#3f6b4a', 1));
    return g;
  },
  // Theatre as a Venetian palace: pointed gallery and balcony
  gossip(l) {
    const w = 3.8 + l * .6, R = '#d98c84', g = group(box(w, 2.2, 3, R, [0, 1.1, 0]), portal(1.52, '#1f6a70', .95), ...[-1, 1].map(s => pane(s * (w / 2 - .65), 1.2, 1.52, .75, '#e8c46a')));
    let y = 2.2;
    for (let i = 0; i < l; i++, y += 1.95) g.add(box(w, 1.95, 3, i % 2 ? '#e6a98f' : R, [0, y + .97, 0]), box(w - .5, 1.5, .08, '#e8c46a', [0, y + .95, 1.5]), arcade(w - .3, 1.75, 4 + (l > 2), .16, PALE, [0, y + .12, 1.6], .72), box(w - .1, .14, .8, PALE, [0, y + .08, 1.85]), ...Array.from({ length: 9 }, (_, j) => cyl(.05, .07, .42, PALE, [(j - 4) * (w - .5) / 8, y + .35, 2.16], 6)), box(w - .2, .09, .16, PALE, [0, y + .6, 2.16]));
    g.add(cornice(w, 3, y), ...Array.from({ length: 6 }, (_, i) => cone(.2, .6, PALE, [(i - 2.5) * w / 5.6, y + .55, 1.5], 4)), hip(w + .3, .8, 3.2, TILE, [0, y + .25, -.1]));
    const face = (x, c, s) => put(group(put(ball(.38, c), { scale: [1, 1.15, .4] }), ...[-.14, .14].map(d => put(box(.14, .07, .1, DARK), { at: [d, .08, .14], rot: [0, 0, s * d * 3] })), put(box(.26, .07, .1, DARK), { at: [0, -.18, .14] })), { at: [x, y - .1, 1.85] });
    return g.add(face(-.42, PALE, 1), face(.42, GOLD, -1));
  },
  // City gate
  guard(l) {
    const c = '#dcc39a', h = 3.4 + l * .5;
    return group(...[-2.5, 2.5].map(x => group(cyl(1.05, 1.2, h, c, [x, h / 2, 0], 20), cyl(1.25, 1.1, .45, PALE, [x, h + .2, 0], 20), ...Array.from({ length: 8 }, (_, i) => box(.34, .4, .34, c, [x + Math.sin(i * Math.PI / 4) * 1.05, h + .6, Math.cos(i * Math.PI / 4) * 1.05])), cone(.95, 1.3, TILE, [x, h + 1.1, 0], 20), pane(x, h - 1, 1.05, .55), pennant([x, h + 1.7, 0], x < 0 ? '#b8322a' : BLUE, .9))), arcade(3.2, 3.1, 1, .9, c, undefined, .82), cornice(3.2, .9, 3.1), shield([0, 2.95, .55], '#e0a92f', '#b8322a'));
  },
  // Fairground pavilions
  hawker(l) {
    const tent = (x, z, r, a, b, h) => group(...Array.from({ length: 10 }, (_, i) => { const t = i * Math.PI / 5; return put(box(r * .64, h, .06, i % 2 ? a : b), { at: [x + Math.sin(t) * r * .96, h / 2, z + Math.cos(t) * r * .96], rot: [0, t, 0] }); }), box(.75, h * .82, .12, DARK, [x, h * .41, z + r * .98]), cone(r * 1.22, h * .85, a, [x, h * 1.4, z], 10), cyl(r * 1.23, r * 1.23, .14, GOLD, [x, h, z], 10), pennant([x, h * 1.78, z], b === PALE ? RED : b, 1));
    return group(tent(0, 0, 1.35 + l * .15, RED, PALE, 1.8), l > 1 && tent(-3.1, -.3, 1.15, BLUE, GOLD, 1.5), l > 2 && tent(3.1, -.3, 1.15, '#3f6b4a', PALE, 1.5), group(box(1.3, .6, .6, WOOD, [2.0, .3, 1.5]), ...[-.4, 0, .4].map((d, i) => ball(.17, ['#e8b93a', '#d8452e', '#3f8a7a'][i], [2.0 + d, .74, 1.5]))));
  },
  // Academy after Raphael's School of Athens: steps, a great vault, statues
  learning(l) {
    const w = 4.2 + l * .5, h = 3 + l * .5, W = '#eedfc0';
    const g = group(...[0, 1, 2].map(i => box(w + 1.4 - i * .4, .2, 4.6 - i * .4, i % 2 ? PALE : STONE, [0, .1 + i * .2, .1])), box(w, h, 2.6, W, [0, .6 + h / 2, -.5]), put(cyl(1.25, 1.25, .3, PALE), { at: [0, .6 + h * .55, .85], rot: [Math.PI / 2, 0, 0] }), box(2.5, h * .55, .3, PALE, [0, .6 + h * .275, .85]), put(cyl(1, 1, .4, BLUE), { at: [0, .6 + h * .55, .86], rot: [Math.PI / 2, 0, 0] }), box(2, h * .55, .4, BLUE, [0, .6 + h * .275, .86]), ...[[0, .55], [-.5, .3], [.5, .3], [.2, -.1], [-.3, -.2]].map(([x, y]) => ball(.06, GOLD, [x, .6 + h * .55 + y, 1.08])), ...columns([-w / 2 + .3, -1.45, 1.45, w / 2 - .3], .6, h - .2, 1.05), cornice(w, 2.9, h + .55), pediment(w + .2, 1, 3.1, W, [0, h + .8, -.35]));
    if (l > 1) g.add(...[-1, 1].map(s => group(cyl(.22, .28, .5, PALE, [s * (w / 2), h + .95, 1], 8), ball(.2, PALE, [s * (w / 2), h + 1.35, 1]), cyl(.13, .2, .5, PALE, [s * (w / 2), h + 1.05, 1], 8))));
    if (l > 2) g.add(cyl(1, 1, .7, W, [0, h + 1.6, -.9], 16), dome(1.05, TILE, [0, h + 1.95, -.9]), ball(.13, GOLD, [0, h + 3.05, -.9]));
    return g;
  },
  // Leonardo's workshop: great gears and a flying machine on the roof
  tech(l) {
    const w = 3.8 + l * .5, h = 2.4 + (l - 1) * 1.1, T = '#cf9a62';
    const gear = (x, y, r, c) => put(group(cyl(r, r, .14, c), cyl(r * .35, r * .35, .2, DARK), ...Array.from({ length: 12 }, (_, i) => put(box(r * .24, .14, r * .26, c), { at: [Math.sin(i * Math.PI / 6) * r * 1.08, 0, Math.cos(i * Math.PI / 6) * r * 1.08], rot: [0, i * Math.PI / 6, 0] }))), { at: [x, y, 1.62], rot: [Math.PI / 2, 0, 0] });
    const wing = s => put(group(...[0, 1, 2, 3].map(i => put(box(.05, .05, 1.5 - i * .2, WOOD), { at: [s * (.6 + i * .55), 0, .4 - i * .1] })), box(2.3, .05, .06, WOOD, [s * 1.2, .02, -.3]), put(box(2.2, .025, 1.15, '#f3e6c8'), { at: [s * 1.25, -.02, .25] })), { rot: [0, 0, s * .28] });
    return group(box(w, h, 3, T, [0, h / 2, 0]), ...[-w / 2 + .1, 0, w / 2 - .1].map(x => box(.16, h, .1, WOOD, [x, h / 2, 1.53])), box(w, .16, .1, WOOD, [0, h - .1, 1.53]), portal(1.52, WOOD, .95, -w / 4), gear(w / 4, 1.35, .62, GOLD), gear(w / 4 - .85, 2.15, .36, '#b9794c'), ...(l > 1 ? [pane(w / 4, h - .85, 1.52, .7), pane(-w / 4, h - .85, 1.52, .7)] : []), roof(w + .6, 1.2, 3.7, TILE, [0, h, 0]), put(group(wing(-1), wing(1), put(cyl(.16, .1, 1.7, WOOD), { rot: [Math.PI / 2, 0, 0] })), { at: [0, h + 1.75, .2], scale: .8 + l * .12, rot: [.15, 0, 0] }), cyl(.06, .06, .9, WOOD, [0, h + 1.3, .2], 6), group(box(1, .5, .6, WOOD, [w / 2 + .5, .25, 1.2]), put(cyl(.1, .1, .9, PALE), { at: [w / 2 + .5, .6, 1.2], rot: [0, 0, 1.3] })));
  },
  // Toll house with a barrier and strongbox
  bills(l) {
    const w = 3.4 + l * .5, g = palazzo(l + 1, w, 2.8, '#b9bd98', 2 + (l > 1), { door: '#4a5d52' }), h = g.userData.height;
    return g.add(put(group(box(.9, 1.15, .06, PALE), ...[.3, .12, -.06, -.24].map(y => box(.62, .06, .08, '#8b7f69', [0, y, 0])), ball(.13, RED, [.22, -.44, .05])), { at: [0, h - .55, 1.52] }), ...Array.from({ length: 6 }, (_, i) => box(.55, .2, .2, i % 2 ? PALE : RED, [w / 2 + .5 + i * .5 - .8, 1.05, 2])), box(.3, 1.2, .3, STONE, [w / 2 - .35, .6, 2]), group(box(1, .55, .65, WOOD, [-w / 2 + .2, .28, 2]), put(cyl(.33, .33, 1, '#7d5434'), { at: [-w / 2 + .2, .55, 2], rot: [0, 0, Math.PI / 2] }), box(.14, .3, .7, GOLD, [-w / 2 + .2, .6, 2])));
  },
  // Harbour inn with a caravel in dry dock
  travel(l) {
    const w = 2.8 + l * .3, hull = '#8a5a34', sail = (x, y, a, c) => group(put(cyl(a, a * .92, a * 1.35, PALE, undefined, 14), { at: [x, y, .1], scale: [1, 1, .3] }), box(a * .3, a * 1.1, .05, c, [x, y, a * .3 + .1]), box(a * 1.2, a * .28, .05, c, [x, y + .05, a * .3 + .1]));
    const g = group(box(w, 2.4, 2.6, '#e3b98a', [-1.9, 1.2, -.3]), portal(1.02, BLUE, .85, -1.9), ...[-1, 1].map(s => pane(-1.9 + s * (w / 2 - .5), 1.35, 1.02, .62)));
    let y = 2.4;
    for (let i = 1; i < l; i++, y += 1.6) g.add(box(w, 1.6, 2.6, i % 2 ? '#d98f6b' : '#e3b98a', [-1.9, y + .8, -.3]), ...[-.7, .7].map(x => pane(-1.9 + x, y + .75, 1.02, .68)), box(w + .15, .1, 2.8, PALE, [-1.9, y, -.3]));
    g.add(hip(w + .7, 1, 3.2, TILE, [-1.9, y, -.3]));
    const boat = group(put(cyl(.75, .4, 1, hull, [0, .95, 0], 16), { scale: [1.9, 1, 1] }), box(.9, .75, 1.1, '#a56c37', [1.1, 1.6, 0]), box(.7, .45, .9, '#a56c37', [-1.25, 1.5, 0]), box(2.9, .1, 1.35, GOLD, [0, 1.32, 0]), cyl(.06, .07, 3.6, WOOD, [0, 2.9, 0], 8), sail(0, 2.75, .95, RED), l > 1 && group(cyl(.05, .06, 2.7, WOOD, [-1.15, 2.6, 0], 8), sail(-1.15, 2.6, .6, BLUE)), pennant([0, 4.5, 0], RED, .8), ...[-.7, .7].map(x => box(.2, .55, 1.5, WOOD, [x, .27, 0])));
    return g.add(put(boat, { at: [1.75, 0, .7], rot: [0, -.35, 0], scale: .85 + l * .08 }));
  },
  // Apothecary: jars in the window, a mortar on the roof
  health(l) {
    const w = 3.4 + l * .5, h = 2.5 + (l - 1) * 1.6, g = group(box(w, h, 2.8, '#dfe0c2', [0, h / 2, 0]), box(w * .52, 1.2, .12, DARK, [w * .2, 1.35, 1.4]), ...[.95, 1.45].flatMap(y => [box(w * .52, .07, .3, WOOD, [w * .2, y - .17, 1.5]), ...[-.6, -.2, .2, .6].map((x, i) => group(cyl(.13, .13, .24, ['#c8436a', '#3f8a7a', GOLD, BLUE][(i + (y > 1)) % 4], [w * .2 + x, y, 1.52], 10), cyl(.09, .09, .07, PALE, [w * .2 + x, y + .15, 1.52], 8)))]), portal(1.42, '#3f6b4a', .85, -w * .3), box(w * .6, .1, .8, '#5f8f6a', [w * .2, 2.12, 1.7]), cornice(w, 2.8, h), hip(w + .8, 1, 3.5, '#6f9472', [0, h + .2, 0]));
    for (let i = 1; i < l; i++) g.add(...row(3, w * .94, 1.7 + i * 1.6, 1.42, .78));
    return g.add(put(group(cyl(.55, .34, .75, PALE, [0, .4, 0], 16), cyl(.6, .6, .1, GOLD, [0, .75, 0], 16), put(cyl(.09, .14, 1.1, GOLD, [.25, 1.05, 0], 10), { rot: [0, 0, -.5] })), { at: [0, h + 1, .1] }));
  },
  // Chancery: a stair, a deep loggia and the scales of justice
  chancery(l) {
    const w = 4.4 + l * .5, W = '#ece2cf', h = 2.9 + (l - 1) * 1.6, g = group(...[0, 1, 2, 3].map(i => box(w + 1 - i * .25, .16, 4.8 - i * .4, i % 2 ? PALE : '#cfc6b6', [0, .08 + i * .16, .3])), box(w, h, 2.4, W, [0, .64 + h / 2, -.6]), box(w - .4, 2.1, .1, DARK, [0, 1.7, .62]), ...columns(Array.from({ length: 6 }, (_, i) => (i - 2.5) * (w - .4) / 5), .64, 2.2, 1.35), box(w + .1, .35, 1.4, PALE, [0, 3.1, .95]));
    for (let i = 1; i < l; i++) g.add(...row(4, w * .94, 2.75 + i * 1.6, .62, .78));
    const top = .64 + h;
    return g.add(cornice(w, 2.5, top).translateZ(-.6), l === 1 ? pediment(w + .3, 1, 3.4, W, [0, 3.45, -.1]) : hip(w + .7, .9, 3.2, TILE, [0, top + .2, -.6]), put(group(cyl(.06, .08, 1.1, GOLD, [0, .55, 0], 8), box(1.3, .07, .07, GOLD, [0, 1, 0]), ...[-.6, .6].map(x => group(cyl(.015, .015, .4, GOLD, [x, .8, 0], 4), cyl(.24, .12, .1, GOLD, [x, .58, 0], 14))), ball(.12, GOLD, [0, 1.14, 0])), { at: [0, l === 1 ? 4.35 : top + 1, l === 1 ? .9 : -.6] }));
  },
  // Trading post: warehouse with a hoist, crates and barrels
  trade(l) {
    const w = 3.8 + l * .5, h = 2.6 + (l - 1) * 1.6, g = group(box(w, h, 3, '#c98a55', [0, h / 2, 0]), portal(1.52, WOOD, 1.1, -w / 4), portal(1.52, WOOD, 1.1, w / 4), box(w + .15, .12, 3.15, PALE, [0, 2.55, 0]), roof(w + .6, 1.4, 3.7, TILE, [0, h, 0]), put(box(.16, .16, 1.8, WOOD), { at: [w / 2 - .7, h + .35, 2.1] }), cyl(.02, .02, 1.5, DARK, [w / 2 - .7, h - .4, 2.9], 4), box(.6, .5, .6, '#dcb06a', [w / 2 - .7, h - 1.35, 2.9]), ...[[-w / 2 - .5, .45, 1.2], [-w / 2 - .5, .45, .3]].map(([x, y, z]) => group(cyl(.42, .42, .9, '#8a5a34', [x, y, z], 14), cyl(.44, .44, .08, DARK, [x, y + .25, z], 14), cyl(.44, .44, .08, DARK, [x, y - .25, z], 14))), box(.8, .7, .7, '#dcb06a', [w / 2 + .5, .35, .8]), box(.6, .5, .55, '#c79a4f', [w / 2 + .5, .95, .8]));
    for (let i = 1; i < l; i++) g.add(...row(3, w * .94, 1.75 + i * 1.6, 1.52, .78));
    return g;
  },
  // Hiring hall: a great notice board
  jobs(l) {
    const w = 3.8 + l * .5, h = 2.8 + (l - 1) * 1.6, g = group(box(w, h, 2.8, '#c9b2c4', [0, h / 2, 0]), portal(1.42, '#6d3a63', 1, -w * .26), box(w * .46, 1.6, .12, WOOD, [w * .2, 1.4, 1.46]), ...Array.from({ length: 6 }, (_, i) => put(box(.4, .5, .04, i % 3 === 1 ? '#f0d9a0' : PALE), { at: [w * .2 + (i % 3 - 1) * .55, 1.75 - Math.floor(i / 3) * .68, 1.55], rot: [0, 0, (i % 3 - 1) * .08] })), cornice(w, 2.8, h), ...(l > 1 ? row(3, w * .94, h - .9, 1.42, .78) : []));
    return g.add(pediment(w + .3, 1.15, 3.2, '#d8c4d3', [0, h + .22, 0]), shield([0, h + .75, 1.68], '#6d3a63'), pennant([-w / 2 + .2, h + .3, 1.3], '#6d3a63', 1.5), pennant([w / 2 - .6, h + .3, 1.3], GOLD, 1.5));
  },
  // Giotto's campanile
  bells(l) {
    const W = '#f6ecd9', n = l + 2, g = group(box(3.2, .4, 3.2, STONE, [0, .2, 0]));
    for (let i = 0; i < n; i++) { const y = .4 + i * 1.95; g.add(box(2.4, 1.95, 2.4, W, [0, y + .97, 0]), box(2.56, .13, 2.56, GREEN, [0, y + 1.9, 0]), box(2.46, .1, 2.46, '#d98c84', [0, y + .3, 0]), ...[-1.12, 1.12].map(x => box(.24, 1.95, .1, GREEN, [x, y + .97, 1.2])), i ? pane(0, y + 1.05, 1.21, .85, i === n - 1 ? DARK : undefined) : portal(1.22, RED, .75).translateY(.4)); }
    const top = .4 + n * 1.95;
    return g.add(cyl(.2, .42, .55, GOLD, [0, top - .95, 1.35], 14), box(2.9, .22, 2.9, PALE, [0, top + .1, 0]), hip(2.7, 1.2, 2.7, TILE, [0, top + .2, 0]), ball(.14, GOLD, [0, top + 1.45, 0]), group(cyl(.9, .9, .06, PALE, [2.7, 1.5, .6], 24).rotateX(Math.PI / 2), cyl(.1, .14, 1.4, STONE, [2.7, .7, .55], 8), box(.05, .55, .05, DARK, [2.7, 1.72, .66]), box(.35, .05, .05, DARK, [2.86, 1.5, .66])));
  },
  // Music hall: a curved front with red curtains
  music(l) {
    const r = 2 + l * .22, W = '#efd9b5', g = group(cyl(r + .3, r + .4, .3, STONE, [0, .15, 0], 32));
    for (let i = 0; i < l + 1; i++) { const y = .3 + i * 2; g.add(cyl(r, r, 2, W, [0, y + 1, 0], 32), cyl(r + .16, r + .16, .16, PALE, [0, y + 1.98, 0], 32), ...Array.from({ length: 9 }, (_, j) => { const a = (j - 4) * .36, open = i === 0 && j === 4; return put(group(box(.52, 1.25, .12, open ? DARK : RED, [0, .7, 0]), put(cyl(.26, .26, .12, open ? DARK : RED), { at: [0, 1.32, 0], rot: [Math.PI / 2, 0, 0] }), ...[-.36, .36].map(x => cyl(.07, .08, 1.75, PALE, [x, .9, .06], 8)), !open && box(.05, 1.4, .14, '#7d1c20', [0, .75, 0])), { at: [Math.sin(a) * r, y, Math.cos(a) * r], rot: [0, a, 0] }); })); }
    const top = .3 + (l + 1) * 2;
    return g.add(cone(r + .35, 1.3, TILE, [0, top + .7, 0], 32), put(group(put(ring(.32, .06, GOLD, [0, .3, 0]), { scale: [1, 1.2, 1] }), box(.8, .08, .08, GOLD, [0, .72, 0]), ...[-.12, 0, .12].map(x => box(.02, .7, .02, GOLD, [x, .4, 0]))), { at: [0, top + 1.3, 0] }));
  },
  // Community hall after Brunelleschi's Ospedale degli Innocenti
  community(l) {
    const n = l + 3, w = n * 1.25, W = '#f3e6c8', g = group(...[0, 1, 2].map(i => box(w + .8 - i * .3, .15, 4.1 - i * .3, STONE, [0, .07 + i * .15, .2])), box(w, 2.5, 2, W, [0, 1.7, -.8]), arcade(w, 2.55, n, .28, '#e3d3b0', [0, .45, 1.35], .84), ...Array.from({ length: n + 1 }, (_, i) => cyl(.09, .11, 1.7, PALE, [(i - n / 2) * 1.25, 1.3, 1.52], 10)), box(w, .16, 2.6, W, [0, 3, .2]), ...Array.from({ length: n - 1 }, (_, i) => put(group(cyl(.25, .25, .06, BLUE), cyl(.29, .29, .04, PALE), ball(.1, PALE, [0, .05, 0])), { at: [(i - (n - 2) / 2) * 1.25, 2.68, 1.53], rot: [Math.PI / 2, 0, 0] })), box(w, 1.25, 3.2, W, [0, 3.65, -.1]), ...Array.from({ length: n }, (_, i) => box(.42, .62, .08, '#4d5f66', [(i - (n - 1) / 2) * 1.25, 3.7, 1.52])), cornice(w, 3.2, 4.3), hip(w + .7, .95, 3.9, TILE, [0, 4.5, -.1]));
    return g;
  },
  // Post office: pigeonholes, a pillar box and a sealed letter over the door
  post(l) {
    const w = 3.8 + l * .5, g = palazzo(l + 1, w, 3, '#e3a77e', 2 + l, { door: RED }), h = g.userData.height, holes = (x, y) => box(.3, .24, .08, DARK, [x, y, 1.62]);
    return g.add(...[-1, 1].flatMap(s => [box(.85, 1, .12, WOOD, [s * (w / 2 - .7), 1.1, 1.56]), ...[0, 1, 2].flatMap(j => [holes(s * (w / 2 - .7) - .2, .8 + j * .3), holes(s * (w / 2 - .7) + .2, .8 + j * .3)])]), put(group(box(1.5, .95, .12, PALE), put(box(.95, .05, .14, '#b9a88a'), { at: [-.36, .18, 0], rot: [0, 0, -.5] }), put(box(.95, .05, .14, '#b9a88a'), { at: [.36, .18, 0], rot: [0, 0, .5] }), ball(.16, RED, [0, -.05, .06])), { at: [0, h + .55, 1.85] }), group(cyl(.35, .38, 1.15, RED, [w / 2 + .75, .58, 1.4], 16), cyl(.42, .42, .1, RED, [w / 2 + .75, 1.2, 1.4], 16), dome(.36, RED, [w / 2 + .75, 1.24, 1.4]), box(.36, .07, .08, DARK, [w / 2 + .75, .95, 1.76])));
  },
  // Dark alley: crooked medieval towers
  stranger(l) {
    const T = '#5a5060', U = '#473f4e';
    return group(...[[-1.25, 3.6 + l * .6, 1.7, .03, T], [1.2, 2.7 + l * .5, 1.7, -.04, U]].map(([x, h, w, t, c]) => put(group(box(w, h, 2.5, c, [0, h / 2, 0]), box(w + .35, .9, 2.8, c === T ? U : T, [0, h + .3, .05]), hip(w + .8, 1.8, 3.2, '#2e2933', [0, h + .75, .05]), pane(0, h + .3, 1.46, .5, '#d6b84a'), pane(0, h * .45, 1.26, .55, '#2a2530')), { at: [x, 0, 0], rot: [0, 0, t] })), box(.75, 2.1, .2, '#17141b', [0, 1.05, -.7]), l > 1 && group(box(1.3, 2.4, 2, U, [-3, 1.2, -.4]), hip(1.8, 1.3, 2.5, '#2e2933', [-3, 2.4, -.4])), put(cyl(.32, .28, .7, WOOD), { at: [.3, .35, 1.6] }));
  },
};

/** What a building wears: red banners when urgent, a garland when all is cleared. */
export function dressing(role, state) {
  if (state === 'urgent') return group(...[-1, 1].map(s => group(cyl(.05, .05, 3.6, WOOD, [s * 3.1, 1.8, 2], 8), ball(.12, GOLD, [s * 3.1, 3.7, 2]), box(.85, 1.7, .05, '#d42f22', [s * 3.1 - s * .5, 2.7, 2]), box(.14, .6, .07, PALE, [s * 3.1 - s * .5, 2.95, 2.01]), box(.14, .14, .07, PALE, [s * 3.1 - s * .5, 2.42, 2.01]))));
  if (state === 'clear') return group(...Array.from({ length: 13 }, (_, i) => { const x = (i - 6) * .42; return ball(i % 3 ? .17 : .2, ['#e84f6a', '#5f8f4a', '#5f8f4a'][i % 3], [x, 2.75 + (x * x) * .06, 2.35]); }), ...[-1, 1].map(s => cyl(.05, .05, 3, WOOD, [s * 2.55, 1.5, 2.35], 8)));
  return null;
}
