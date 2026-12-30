import { THREE, spot, hash } from './kit.js';
import { makeCharacter, setFollowers, animate, dispose } from './people.js';
import { buildTown } from './town.js';
import { PLACES, queueSpot, arrange, town as plan } from './places.js';

const SIZE = 1.5, CROWD_SIZE = 1.3;

export class Stage {
  constructor({ canvas, labels, onPick, onPlace, onMinstrel }) {
    Object.assign(this, { canvas, labels, onPick, onPlace, onMinstrel, cover: 0, version: 0, waiting: {} });
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight('#fff3d9', '#9c9468', 1.75));
    const sun = new THREE.DirectionalLight('#ffdfae', 2.6);
    sun.position.set(-11.6, 64, 49.5); sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -53, right: 53, top: 53, bottom: -53, near: 1, far: 160 });
    sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = .06;
    this.scene.add(sun);
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300);
    this.town = buildTown(this.scene);
    this.people = new Map();
    this.placeTags = {};
    for (const [role, p] of Object.entries(PLACES)) {
      const tag = document.createElement('button');
      tag.className = 'place'; tag.textContent = p.place; tag.tabIndex = -1;
      tag.addEventListener('click', () => onPlace(role));
      labels.append(tag); this.placeTags[role] = tag;
    }
    this.view = { r: 0, b: 0, across: 66 }; this.goal = { ...this.view };
    this.build([]);
    this.listen();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.resize(); this.whole(); this.view = { ...this.goal };
    let last = performance.now();
    this.renderer.setAnimationLoop(now => { const dt = Math.min(.05, (now - last) / 1000); last = now; this.frame(now / 1000, dt); });
  }

  // ---- camera ----
  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.size = { w, h }; this.version++;
    if (this.isWhole) this.whole();
  }
  get wholeWidth() { const { w, h } = this.size; return Math.max(w < 640 ? 40 : 2.09 * plan.wall, 1.58 * plan.wall * w / h); }
  whole() { this.isWhole = true; this.go(0, 1.5, this.wholeWidth); }
  focus(role) { const p = PLACES[role]; if (!p) return this.go(0, -3, 24); this.go(p.front ? p.r : p.r - Math.sign(p.r) * 6.4, p.b - (p.front ? 2.6 : -1), 24); }
  go(r, b, across) {
    if (across !== this.wholeWidth) this.isWhole = false;
    const narrow = this.size.w < 640 && across < 30 ? .72 : 1;
    this.goal = { r, b, across: across * narrow };
    if (this.calm) this.view = { ...this.goal };
    this.version++;
  }
  zoom(by) {
    const across = Math.max(11, Math.min(this.wholeWidth, this.goal.across * by));
    if (across >= this.wholeWidth) return this.whole();
    this.isWhole = false; this.goal.across = across; if (this.calm) this.view = { ...this.goal }; this.version++;
  }
  drag(dx, dy) {
    const k = this.view.across / this.size.w, lim = v => Math.max(-plan.wall, Math.min(plan.wall, v));
    this.goal.r = lim(this.goal.r - dx * k); this.goal.b = lim(this.goal.b + dy * k / .6);
    this.view.r = this.goal.r; this.view.b = this.goal.b; this.isWhole = false; this.version++;
  }
  aim(dt) {
    const v = this.view, g = this.goal, e = this.calm ? 1 : 1 - Math.exp(-dt * 5.5);
    for (const k of ['r', 'b', 'across']) v[k] += (g[k] - v[k]) * e;
    const { w, h } = this.size, width = v.across, height = width * h / w;
    this.lift = this.calm || this.lift === undefined ? this.cover : this.lift + (this.cover - this.lift) * e;
    const up = this.lift / 2 * width / w, at = spot(v.r, v.b, 1.6);
    this.camera.position.copy(at).add(new THREE.Vector3(68, 72.25, 68)); this.camera.lookAt(at);
    Object.assign(this.camera, { left: -width / 2, right: width / 2, top: height / 2 - up, bottom: -height / 2 - up });
    this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld();
  }
  /** px of the bottom hidden behind the letter card */
  setCover(px) { if (px !== this.cover) { this.cover = px; this.version++; } }

  /** Only the buildings this person's mail needs. */
  build(roles) {
    const now = [...roles].sort().join();
    if (now === this.standing) return;
    this.standing = now; arrange(roles); this.town.arrange(); this.version++;
    if (this.size && this.isWhole) this.whole();
    // The detective keeps watch at the alley
    if (plan.built.includes('stranger')) {
      const p = PLACES.stranger; this.watch ??= makeCharacter({ key: null, role: 'detective', name: 'Detective', latest: 0 });
      this.watch.position.copy(spot(...(p.front ? [p.r + 4.4, p.b - 4.4] : [p.r - Math.sign(p.r) * 4.4, p.b - 5]))); this.watch.rotation.y = Math.PI / 4; this.watch.scale.setScalar(SIZE); this.scene.add(this.watch);
    } else if (this.watch) this.scene.remove(this.watch);
  }

  /** The minstrel stands in the middle of the piazza while music is on. */
  setMinstrel(here, playing) {
    if (here && !this.player) {
      const root = makeCharacter({ key: null, role: 'music', name: 'Minstrel', latest: 0 }), tag = document.createElement('button');
      root.position.copy(spot(0, .6)); root.rotation.y = Math.PI / 4; root.scale.setScalar(SIZE);
      tag.className = 'place minstrel'; tag.tabIndex = -1; tag.addEventListener('click', () => this.onMinstrel()); this.labels.append(tag);
      this.player = { root, tag }; this.scene.add(root);
    } else if (!here && this.player) { this.scene.remove(this.player.root); dispose(this.player.root); this.player.tag.remove(); this.player = null; }
    if (this.player) { this.player.playing = playing; this.player.tag.textContent = playing ? '♪ Greensleeves' : 'Minstrel'; }
    this.version++;
  }

  // ---- people ----
  /** Everyone waits outside their own building; urgent visitors stand on the piazza. */
  sync(visitors, { crowds = false } = {}) {
    this.version++;
    const cap = plan.wall > 45 || crowds ? 3 : 4, gap = crowds ? 3.7 : 2.9, lines = {};
    for (const v of visitors) (lines[v.urgent ? 'urgent' : v.role] ??= []).push(v);
    const shown = new Map();
    for (const [place, line] of Object.entries(lines)) {
      const front = line.slice(0, cap), chosen = line.find(v => v.key === this.selected);
      if (chosen && !front.includes(chosen)) front[cap - 1] = chosen;
      front.forEach((v, i) => shown.set(v.key, { v, at: queueSpot(place, i, front.length, gap) }));
    }
    for (const [key, p] of this.people) if (!shown.has(key) && !p.leaving) this.leave(key);
    let i = 0;
    for (const [key, { v, at }] of shown) {
      let p = this.people.get(key);
      if (p?.leaving) { this.remove(p); p = null; }
      if (!p) {
        const root = makeCharacter(v), tag = document.createElement('div');
        root.position.copy(spot(0, -plan.wall + 2)); root.scale.setScalar(SIZE); root.visible = false;
        root.traverse(o => { o.userData.key = key; });
        tag.className = 'tag'; tag.setAttribute('aria-hidden', 'true'); this.labels.append(tag);
        p = { key, root, tag, seed: hash(key) % 7, wait: this.calm ? 0 : i++ * .12, path: at[1] > 5 ? [[0, -9], [Math.sign(at[0]) * 6.5, 1]] : [[0, at[1] < -12 ? -20 : -9]] };
        this.people.set(key, p); this.scene.add(root);
      }
      p.visitor = v; p.home = at; p.gap = gap;
      if (v.count) setFollowers(p.root, v);
      if (this.calm) { p.path = []; p.root.position.copy(spot(...at)); }
      p.tag.textContent = v.name; p.tag.dataset.count = v.urgent ? '!' : v.count ? v.count.toLocaleString() : v.mails.length > 1 ? v.mails.length : '';
      p.tag.classList.toggle('urgent', v.urgent);
    }
  }
  setPlaces(facts) {
    this.version++; this.town.setPlaces(facts);
    for (const [role, tag] of Object.entries(this.placeTags)) { const n = facts[role]?.waiting; tag.dataset.waiting = n ? n.toLocaleString() : ''; tag.classList.toggle('urgent', facts[role]?.state === 'urgent'); }
  }
  /** Everyone is gone at once, with their names. Nobody walks out. */
  clear() { for (const p of [...this.people.values()]) this.remove(p); this.selected = this.hovered = null; this.version++; }
  /** Say how the next departure of this visitor should look. */
  sendTo(key, role) { const p = this.people.get(key); if (p) p.exit = role; }
  leave(key) {
    const p = this.people.get(key), [r, b] = p.home, door = plan.built.includes(p.exit) ? PLACES[p.exit] : null;
    p.leaving = true;
    if (this.calm) return this.remove(p);
    p.path = door ? [] : b > 5 ? [[Math.sign(r) * 6.5, 1], [0, -9]] : [[0, b < -12 ? -20 : -9]];
    p.home = door ? [door.front ? door.r : door.r * .93, door.b - 2] : [0, -plan.wall + 2];
  }
  remove(p) { this.scene.remove(p.root); dispose(p.root); p.tag.remove(); if (this.people.get(p.key) === p) this.people.delete(p.key); }
  select(key) { if (this.selected !== key) { this.selected = key; this.version++; } }

  frame(t, dt) {
    if (this.calm) { // nothing moves on its own, so draw only after a change
      const now = `${this.version}|${this.hovered}`;
      if (now === this.drawn) return;
      this.drawn = now;
    }
    this.aim(dt);
    const px = this.size.w / this.view.across, near = px > 27;
    for (const p of [...this.people.values()]) {
      if (p.wait > 0) { p.wait -= dt; p.tag.hidden = true; continue; }
      p.root.visible = true;
      const to = spot(...(p.path[0] ?? p.home)).sub(p.root.position), far = to.length(), step = dt * (p.leaving ? 15 : 12.5), moving = far > .05;
      if (moving) p.root.position.add(to.clone().multiplyScalar(Math.min(1, step / far)));
      if (p.path.length && far < 1.2) p.path.shift();
      else if (!moving && p.leaving) { this.remove(p); continue; }
      const face = moving && far > .3 ? Math.atan2(to.x, to.z) : Math.PI / 4;
      const turn = Math.atan2(Math.sin(face - p.root.rotation.y), Math.cos(face - p.root.rotation.y));
      p.root.rotation.y += turn * (this.calm ? 1 : Math.min(1, dt * 9));
      if (!this.calm) animate(p.root, t, moving ? 1 : 0, p.seed);
      const chosen = p.key === this.selected || p.key === this.hovered;
      p.root.scale.setScalar((p.visitor.count ? CROWD_SIZE : SIZE) * (chosen ? 1.12 : 1) * (p.leaving && !p.path.length ? Math.min(1, .35 + far / 4) : 1));
      this.place(p.tag, p.root.position, 4.1);
      p.tag.style.maxWidth = `${chosen ? 240 : Math.max(64, p.gap * px - 8)}px`;
      p.tag.hidden = p.leaving; p.tag.classList.toggle('open', chosen); p.tag.classList.toggle('named', near && !chosen);
    }
    for (const [role, p] of Object.entries(this.town.places)) { this.placeTags[role].hidden = !plan.built.includes(role); this.place(this.placeTags[role], p.group.position, p.top + .5); }
    if (!this.calm) this.town.clouds.forEach((c, i) => { c.position.x += Math.sin(t * .1 + i) * .004; });
    if (this.watch && !this.calm) animate(this.watch, t, 0, 2);
    if (this.player) {
      const { root, tag, playing } = this.player; this.place(tag, root.position, 4.1); tag.hidden = !playing && !near;
      if (!this.calm) { animate(root, t, 0, 4); const u = root.userData, on = playing ? 1 : 0; u.figure.rotation.z = Math.sin(t * 3.08) * .045 * on; u.figure.position.y = Math.abs(Math.sin(t * 3.08)) * .05 * on; }
    }
    this.town.tick(this.calm ? 1 : dt);
    this.renderer.render(this.scene, this.camera);
    this.canvas.dataset.draws = this.renderer.info.render.calls;
  }
  place(el, at, up) {
    const v = at.clone(); v.y += up; v.project(this.camera);
    el.style.transform = `translate(-50%, -100%) translate(${((v.x + 1) / 2 * this.size.w).toFixed(1)}px, ${((1 - v.y) / 2 * this.size.h ).toFixed(1)}px)`;
  }

  /** Paints this visitor's portrait into a small canvas. */
  portrait(visitor, canvas) {
    const S = 184, old = this.renderer.getSize(new THREE.Vector2()), ratio = this.renderer.getPixelRatio();
    this.studio ??= (() => {
      const s = new THREE.Scene(), key = new THREE.DirectionalLight('#ffe2b0', 3.4); key.position.set(-3, 4, 5);
      s.background = new THREE.Color('#3d3a2c'); s.add(new THREE.HemisphereLight('#d9d2b4', '#4a3a2c', 1.1), key);
      return { s, cam: new THREE.PerspectiveCamera(24, 1, .1, 30) };
    })();
    const who = makeCharacter({ ...visitor, count: 0 }), { s, cam } = this.studio;
    who.rotation.y = (visitor.guise ?? visitor.role) === 'driver' ? -.7 : -.35; s.add(who);
    if ((visitor.guise ?? visitor.role) === 'driver') { cam.position.set(0, 2.3, 9.4); cam.lookAt(0, 1.5, 0); } else { cam.position.set(0, 2, 4.7); cam.lookAt(0, 1.62, 0); }
    this.renderer.setPixelRatio(1); this.renderer.setSize(S, S, false); this.renderer.render(s, cam);
    canvas.width = canvas.height = S; canvas.getContext('2d').drawImage(this.canvas, 0, 0);
    this.renderer.setPixelRatio(ratio); this.renderer.setSize(old.x, old.y, false);
    s.remove(who); dispose(who);
    this.version++; // the next frame, before anything is shown, paints the town again
  }

  hit(e) {
    const r = this.canvas.getBoundingClientRect(), ray = new THREE.Raycaster(), x = e.clientX - r.left, y = e.clientY - r.top;
    ray.setFromCamera(new THREE.Vector2(x / r.width * 2 - 1, 1 - y / r.height * 2), this.camera);
    const people = ray.intersectObjects([...this.people.values()].filter(p => !p.leaving && p.root.visible).map(p => p.root), true)[0];
    if (people) return { key: people.object.userData.key };
    if (this.player && ray.intersectObject(this.player.root, true)[0]) return { minstrel: true };
    let o = ray.intersectObjects(plan.built.map(r => this.town.places[r].group), true)[0]?.object;
    while (o && !o.userData.role) o = o.parent;
    if (o) return { role: o.userData.role };
    // Small targets on a phone: accept a near miss.
    let best = null, reach = 24;
    for (const p of this.people.values()) {
      if (p.leaving) continue;
      const v = p.root.position.clone(); v.y += 1.7; v.project(this.camera);
      const d = Math.hypot((v.x + 1) / 2 * r.width - x, (1 - v.y) / 2 * r.height - y);
      if (d < reach) { reach = d; best = p.key; }
    }
    return best ? { key: best } : null;
  }
  listen() {
    const c = this.canvas, down = new Map(); let moved = false, spread = 0;
    const gap = () => { const [a, b] = [...down.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    c.addEventListener('pointerdown', e => { if (!down.size) moved = false; down.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }); c.setPointerCapture(e.pointerId); if (down.size === 2) { spread = gap(); moved = true; } });
    c.addEventListener('pointermove', e => {
      const p = down.get(e.pointerId);
      if (!p) { const h = this.hit(e); this.hovered = h?.key; c.style.cursor = h ? 'pointer' : 'grab'; return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 6) moved = true;
      if (!moved) return;
      p.x = e.clientX; p.y = e.clientY;
      if (down.size === 2) { const now = gap(); if (now > 0) this.zoom(spread / now); spread = now; } else this.drag(dx, dy);
    });
    const up = (e, tap) => {
      if (!down.delete(e.pointerId) || down.size || !tap || moved) return;
      const h = this.hit(e);
      if (h?.key) this.onPick(this.people.get(h.key).visitor); else if (h?.role) this.onPlace(h.role); else if (h?.minstrel) this.onMinstrel();
    };
    c.addEventListener('pointerup', e => up(e, true)); c.addEventListener('pointercancel', e => up(e, false));
    c.addEventListener('pointerleave', () => { this.hovered = null; });
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .004)); }, { passive: false });
  }
}
