import * as THREE from '/vendor/three.module.js';
export { THREE };

const mats = new Map(), geos = new Map();
export function mat(color) {
  if (!mats.has(color)) mats.set(color, new THREE.MeshLambertMaterial({ color }));
  return mats.get(color);
}
function geo(key, make) { if (!geos.has(key)) geos.set(key, make()); return geos.get(key); }
function mesh(g, color, [x = 0, y = 0, z = 0] = []) {
  const m = new THREE.Mesh(g, mat(color));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const box = (w, h, d, c, at) => mesh(geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), c, at);
export const cyl = (r1, r2, h, c, at, n = 20) => mesh(geo(`c${r1},${r2},${h},${n}`, () => new THREE.CylinderGeometry(r1, r2, h, n)), c, at);
export const ball = (r, c, at) => mesh(geo(`s${r}`, () => new THREE.SphereGeometry(r, 20, 14)), c, at);
export const cone = (r, h, c, at, n = 20) => mesh(geo(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n)), c, at);
export const pill = (r, h, c, at) => mesh(geo(`p${r},${h}`, () => new THREE.CapsuleGeometry(r, h, 6, 16)), c, at);
export const ring = (r, t, c, at) => mesh(geo(`t${r},${t}`, () => new THREE.TorusGeometry(r, t, 10, 24)), c, at);
export const dome = (r, c, at) => mesh(geo(`d${r}`, () => new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), c, at);
/** Triangular prism: a pitched roof running along x. */
export function roof(w, h, d, c, at) {
  return mesh(geo(`r${w},${h},${d}`, () => {
    const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
    return g;
  }), c, at);
}
export function group(...children) { const g = new THREE.Group(), real = children.filter(Boolean); if (real.length) g.add(...real); return g; }
export function put(o, { at, rot, scale } = {}) {
  if (at) o.position.set(...at);
  if (rot) o.rotation.set(...rot);
  if (scale) typeof scale === 'number' ? o.scale.setScalar(scale) : o.scale.set(...scale);
  return o;
}
export function hash(text) { let h = 2166136261; for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619); return h >>> 0; }

// The town is laid out as you see it: r = right on screen, b = back on screen.
const Q = Math.SQRT1_2;
export const spot = (r, b, y = 0) => new THREE.Vector3((r - b) * Q, y, (-r - b) * Q);

const PAINTED = new THREE.MeshLambertMaterial({ vertexColors: true });
/** Merges the shapes under root into one mesh, leaving `keep` parts free to move. */
export function bake(root, keep = []) {
  root.updateMatrixWorld(true);
  const home = root.matrixWorld.clone().invert(), found = [];
  const gather = o => { for (const c of o.children) { if (keep.includes(c)) continue; if (c.isMesh) found.push(c); gather(c); } };
  gather(root);
  if (found.length < 2) return root;
  const pos = [], nor = [], col = [], idx = [], v = new THREE.Vector3(), m = new THREE.Matrix4(), nm = new THREE.Matrix3();
  for (const mesh of found) {
    const { position, normal } = mesh.geometry.attributes, index = mesh.geometry.index, start = pos.length / 3, { r, g, b } = mesh.material.color;
    m.multiplyMatrices(home, mesh.matrixWorld); nm.getNormalMatrix(m);
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(normal, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
      col.push(r, g, b);
    }
    for (let i = 0; i < (index?.count ?? position.count); i++) idx.push(start + (index ? index.getX(i) : i));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  found.forEach(f => f.removeFromParent());
  const out = new THREE.Mesh(g, PAINTED);
  out.castShadow = out.receiveShadow = true; out.userData.baked = true;
  root.add(out);
  return root;
}

const flat = g => { const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; };
/** Four-sided roof, w by d at the base. */
export const hip = (w, h, d, c, at) => put(mesh(geo('hip', () => { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4); g.rotateY(Math.PI / 4); g.translate(0, .5, 0); return flat(g); }), c, at), { scale: [w, h, d] });
/** Eight-sided pointed dome with pale ribs and a lantern, after Brunelleschi. */
export function duomo(r, c, rib, at) {
  const shell = mesh(geo('octo', () => { const g = new THREE.SphereGeometry(1, 8, 9, 0, Math.PI * 2, 0, Math.PI / 2); return flat(g); }), c);
  shell.scale.set(r, r * 1.18, r);
  const g = new THREE.Group(); g.add(shell);
  for (let i = 0; i < 8; i++) {
    const m = mesh(geo('rib', () => new THREE.TorusGeometry(1.01, .035, 6, 12, Math.PI / 2)), rib);
    m.scale.set(r, r * 1.18, r * 1.4); m.rotation.y = i * Math.PI / 4; g.add(m);
  }
  g.add(cyl(r * .2, r * .24, r * .4, rib, [0, r * 1.34, 0], 8), cone(r * .24, r * .34, rib, [0, r * 1.7, 0], 8), ball(r * .09, '#e0b040', [0, r * 1.92, 0]));
  return put(g, { at });
}
/** A wall pierced by n round arches. */
export function arcade(w, h, n, depth, c, at, open = .7) {
  return mesh(geo(`a${w},${h},${n},${depth},${open}`, () => {
    const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(p => new THREE.Vector2(...p)));
    const pitch = w / n, r = pitch * open / 2, spring = h - r - .28;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + pitch * (i + .5), hole = new THREE.Path();
      hole.moveTo(x - r, .02); hole.lineTo(x - r, spring); hole.absarc(x, spring, r, Math.PI, 0, true); hole.lineTo(x + r, .02); hole.closePath();
      s.holes.push(hole);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -depth / 2); return g;
  }), c, at);
}
