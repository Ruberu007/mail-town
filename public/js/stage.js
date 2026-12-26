import { THREE, spot, hash } from './kit.js';
import { makeCharacter, animate } from './people.js';
import { buildTown } from './town.js';
import { PLACES } from './places.js';

// Queue spots on the plaza, front row first.
const SPOTS = [[4, -3.6], [5, -.6], [5, 2.4], [4, 5.4]].flatMap(([n, b]) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 2.75, b]));
const CROWD_SPOTS = [[4, -3.4], [4, 1], [3, 5]].flatMap(([n, b]) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 3.7, b]));
const ENTRY = [0, -17];

export class Stage {
  constructor({ canvas, labels, onPick, onPlace }) {
    Object.assign(this, { canvas, labels, onPick, onPlace });
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#9fd3cb');
    this.scene.add(new THREE.HemisphereLight('#fff6e0', '#8fae8a', 1.9));
    const sun = new THREE.DirectionalLight('#ffe7bd', 2.5);
    sun.position.set(6, 26, 20); sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 70 });
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .05;
    this.scene.add(sun);
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 140);
    this.pan = 0;
    this.town = buildTown(this.scene);
    this.people = new Map();
    this.placeTags = {};
    for (const [role, p] of Object.entries(PLACES)) {
      const tag = document.createElement('button');
      tag.className = 'place'; tag.textContent = p.place; tag.tabIndex = -1;
      tag.addEventListener('click', () => onPlace(role));
      labels.append(tag); this.placeTags[role] = tag;
    }
    this.listen();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.resize();
    let last = performance.now();
    this.renderer.setAnimationLoop(now => { const dt = Math.min(.05, (now - last) / 1000); last = now; this.frame(now / 1000, dt); });
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    // Phones see the plaza and drag for the rest; wide screens see everything.
    const across = w < 640 ? 19 : 39, height = Math.max(27.5, across * h / w), width = height * w / h;
    this.panLimit = Math.max(0, (38 - width) / 2);
    this.size = { w, h, width, height };
    this.aim();
  }
  aim() {
    this.pan = Math.max(-this.panLimit, Math.min(this.panLimit, this.pan));
    const target = spot(this.pan, this.size.w < 640 ? -3.5 : -2.6, 1.2);
    this.camera.position.copy(target).add(new THREE.Vector3(32, 34, 32));
    this.camera.lookAt(target);
    this.camera.updateMatrixWorld();
    this.frustum(0);
    // How far the letter card hides the front of the queue decides how far the town moves up.
    const front = spot(0, -4.6).project(this.camera), hidden = (1 - front.y) / 2 * this.size.h - (this.size.h - (this.cover ?? 0)) + 12;
    this.liftGoal = Math.max(0, hidden) * this.size.height / this.size.h;
    if (this.calm) this.lift = this.liftGoal;
    this.frustum(this.lift ?? 0);
  }
  frustum(lift) {
    const { width, height } = this.size;
    Object.assign(this.camera, { left: -width / 2, right: width / 2, top: height / 2 - lift, bottom: -height / 2 - lift });
    this.camera.updateProjectionMatrix();
  }
  /** px of the bottom hidden behind the letter card */
  setCover(px) { if (px !== this.cover) { this.cover = px; this.aim(); } }

  /** Make the plaza match the waiting list. */
  sync(visitors, { crowds = false } = {}) {
    this.version = (this.version ?? 0) + 1;
    const spots = crowds ? CROWD_SPOTS : SPOTS, shown = visitors.slice(0, spots.length), keys = new Set(shown.map(v => v.key));
    for (const [key, p] of this.people) if (!keys.has(key) && !p.leaving) this.leave(key);
    shown.forEach((v, i) => {
      let p = this.people.get(v.key);
      if (p?.leaving) { this.remove(p); p = null; }
      if (!p) {
        const root = makeCharacter(v), tag = document.createElement('div');
        root.position.copy(spot(...ENTRY)); if (crowds) root.scale.setScalar(1.35); root.traverse(o => { o.userData.key = v.key; });
        tag.className = 'tag'; tag.setAttribute('aria-hidden', 'true'); this.labels.append(tag);
        p = { key: v.key, root, tag, seed: hash(v.key) % 7, wait: this.calm ? 0 : i * .16, born: true };
        this.people.set(v.key, p); this.scene.add(root); root.visible = false;
      }
      p.visitor = v; p.goal = spot(...spots[i]);
      if (this.calm) p.root.position.copy(p.goal);
      p.tag.textContent = v.name; p.tag.dataset.count = v.urgent ? '!' : v.count ? v.count.toLocaleString() : v.mails.length > 1 ? v.mails.length : '';
      p.tag.classList.toggle('urgent', v.urgent);
    });
  }
  /** Say how the next departure of this visitor should look. */
  sendTo(key, role) { const p = this.people.get(key); if (p) p.exit = role; }
  leave(key) {
    const p = this.people.get(key);
    p.leaving = true;
    if (this.calm) return this.remove(p);
    const place = PLACES[p.exit];
    p.goal = place && p.exit !== 'guard' ? spot(place.r * .84, place.b * .84) : spot(...ENTRY);
  }
  remove(p) { this.scene.remove(p.root); p.root.traverse(o => { if (o.userData.baked) o.geometry.dispose(); }); p.tag.remove(); if (this.people.get(p.key) === p) this.people.delete(p.key); }
  select(key) { this.selected = key; }

  frame(t, dt) {
    if (this.calm) { // nothing moves on its own, so draw only after a change
      const now = `${this.version}|${this.selected}|${this.hovered}|${this.pan}|${this.size.w}x${this.size.h}|${this.cover}`;
      if (now === this.drawn) return;
      this.drawn = now;
    }
    if (!this.calm && Math.abs((this.lift ?? 0) - this.liftGoal) > .01) { this.lift = (this.lift ?? 0) + (this.liftGoal - (this.lift ?? 0)) * Math.min(1, dt * 6); this.frustum(this.lift); }
    for (const p of [...this.people.values()]) {
      if (p.wait > 0) { p.wait -= dt; p.tag.hidden = true; continue; }
      p.root.visible = true;
      const to = p.goal.clone().sub(p.root.position), far = to.length(), step = dt * (p.leaving ? 11 : 8.5), moving = far > .05;
      if (moving) p.root.position.add(to.multiplyScalar(Math.min(1, step / far)));
      else if (p.leaving) { this.remove(p); continue; }
      const face = moving && far > .3 ? Math.atan2(to.x, to.z) : Math.PI / 4;
      const turn = Math.atan2(Math.sin(face - p.root.rotation.y), Math.cos(face - p.root.rotation.y));
      p.root.rotation.y += turn * (this.calm ? 1 : Math.min(1, dt * 10));
      if (!this.calm) animate(p.root, t, moving ? 1 : 0, p.seed);
      const chosen = p.key === this.selected || p.key === this.hovered;
      p.root.scale.setScalar((p.visitor.count ? 1.35 : 1.55) * (chosen ? 1.14 : 1) * (p.leaving ? Math.min(1, .35 + far / 4) : 1));
      this.place(p.tag, p.root.position, p.visitor.role === 'driver' ? 4.1 : 3.7);
      p.tag.hidden = p.leaving; p.tag.classList.toggle('open', chosen);
    }
    for (const [role, b] of Object.entries(this.town.buildings)) this.place(this.placeTags[role], b.position, 0, 18);
    if (!this.calm) this.town.clouds.forEach((c, i) => { c.position.x += Math.sin(t * .1 + i) * .003; });
    this.town.tick(this.calm ? 1 : dt);
    this.renderer.render(this.scene, this.camera);
    this.canvas.dataset.draws = this.renderer.info.render.calls;
  }
  place(el, at, up, down = 0) {
    const v = at.clone(); v.y += up; v.project(this.camera);
    el.style.transform = `translate(-50%, -100%) translate(${((v.x + 1) / 2 * this.size.w).toFixed(1)}px, ${((1 - v.y) / 2 * this.size.h + down * (up ? 0 : 1.9)).toFixed(1)}px)`;
  }

  hit(e) {
    const r = this.canvas.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), this.camera);
    const people = ray.intersectObjects([...this.people.values()].filter(p => !p.leaving && p.root.visible).map(p => p.root), true)[0];
    if (people) return { key: people.object.userData.key };
    // Small targets on a phone: accept a near miss.
    let best = null, reach = 26;
    for (const p of this.people.values()) {
      if (p.leaving) continue;
      const v = p.root.position.clone(); v.y += 1.7; v.project(this.camera);
      const d = Math.hypot((v.x + 1) / 2 * r.width - (e.clientX - r.left), (1 - v.y) / 2 * r.height - (e.clientY - r.top));
      if (d < reach) { reach = d; best = p.key; }
    }
    if (best) return { key: best };
    let o = ray.intersectObjects(Object.values(this.town.buildings), true)[0]?.object;
    while (o && !o.userData.role) o = o.parent;
    return o ? { role: o.userData.role } : null;
  }
  listen() {
    let start = null;
    const c = this.canvas;
    c.addEventListener('pointerdown', e => { start = { x: e.clientX, pan: this.pan, moved: false }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => {
      if (start) {
        const dx = e.clientX - start.x;
        if (Math.abs(dx) > 6) start.moved = true;
        if (start.moved && this.panLimit) { this.pan = start.pan - dx * (this.camera.right - this.camera.left) / this.size.w; this.aim(); }
        return;
      }
      const h = this.hit(e); this.hovered = h?.key; c.style.cursor = h ? 'pointer' : '';
    });
    c.addEventListener('pointerleave', () => { this.hovered = null; });
    c.addEventListener('pointercancel', () => { start = null; });
    c.addEventListener('pointerup', e => {
      const tap = start && !start.moved; start = null;
      const h = tap && this.hit(e);
      if (h?.key) this.onPick(this.people.get(h.key).visitor); else if (h?.role) this.onPlace(h.role);
    });
  }
}
