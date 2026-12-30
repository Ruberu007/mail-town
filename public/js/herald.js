import { THREE } from './kit.js';
import { makeCharacter, animate, dispose } from './people.js';
import { $, el } from './ui.js';

const W = 300, H = 230, STAND = -.35, OUT = 3.4, STAY = 12;
/** When the hands swing, in seconds after stopping. The bell sounds at each. */
export const RINGS = [.15, .6, 1.05, 3.1, 3.55];
const swing = t => { let a = 0; for (const r of RINGS) { const d = t - r; if (d > -.22 && d < .9) a += (d < 0 ? (d + .22) / .22 : Math.exp(-d * 4.2) * Math.cos(d * 13)) * (r > 2 ? .3 : .48); } return a; };

/** Someone walks in from the corner to say that a letter came. */
export class Herald {
  constructor({ ring, peal, read }) { Object.assign(this, { ring, peal, read, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }); }

  setUp() {
    this.box = el('div', { id: 'herald', hidden: true });
    this.text = el('p'); this.text.setAttribute('role', 'status');
    this.bubble = el('div', { className: 'bubble' }, this.text, el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Read it', onclick: () => { const v = this.visitor; this.leave(); this.read(v); } }), el('button', { textContent: 'Later', onclick: () => this.leave() })));
    this.canvas = el('canvas'); this.canvas.setAttribute('aria-hidden', 'true');
    for (const e of ['pointerenter', 'focusin']) this.bubble.addEventListener(e, () => { this.held = true; });
    for (const e of ['pointerleave', 'focusout']) this.bubble.addEventListener(e, () => { this.held = false; this.time = Math.min(this.time ?? 0, STAY - 4); });
    this.box.append(this.bubble, this.canvas); document.querySelector('main').append(this.box);
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
      this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.setSize(W, H, false);
      this.scene = new THREE.Scene(); const sun = new THREE.DirectionalLight('#ffe7bd', 2.7); sun.position.set(-3, 5, 5); this.scene.add(new THREE.HemisphereLight('#fff6e0', '#8f8a68', 1.8), sun);
      const h = 3.15, w = h * W / H; this.camera = new THREE.OrthographicCamera(-w / 2, w / 2, h - .12, -.12, .1, 30); this.camera.position.set(0, 1.4, 10); this.camera.lookAt(0, 0, 0);
      const shade = new THREE.Mesh(new THREE.CircleGeometry(.62, 28), new THREE.MeshBasicMaterial({ color: '#2b211c', transparent: true, opacity: .28 })); shade.rotation.x = -Math.PI / 2; shade.position.y = .01; this.shade = shade; this.scene.add(shade);
    } catch (e) { console.warn(e); this.renderer = null; } // the bubble alone still tells
  }

  /** visitor: who wrote. text: what to say. cover: px at the bottom taken by the letter card. */
  call(visitor, text, cover = 0) {
    if (!this.box) this.setUp();
    const again = this.state && this.state !== 'out' && this.visitor?.key === visitor.key;
    this.visitor = visitor; this.text.textContent = text; this.held = false;
    const main = this.box.parentElement, narrow = main.clientWidth < 1100;
    this.box.style.bottom = `${narrow ? (cover || (main.clientWidth < 640 ? 64 : 8)) : 8}px`;
    this.box.hidden = false; this.time = 0; this.rung = 0;
    // Behind another window nothing is drawn, so ring now and walk in silently later.
    if (document.hidden) { this.peal(RINGS); this.rung = RINGS.length; }
    if (!again) {
      if (this.figure) { this.scene.remove(this.figure); dispose(this.figure); }
      if (this.renderer) { this.figure = makeCharacter({ ...visitor, count: 0, urgent: false }, { bell: true }); this.figure.position.x = this.calm ? STAND : OUT; this.scene.add(this.figure); }
      this.state = this.calm || !this.renderer ? 'here' : 'in';
    } else this.state = 'here';
    this.bubble.classList.toggle('show', this.state === 'here');
    if (this.calm || !this.renderer) { // still picture, one soft ring, gone after a while
      this.pose(0, 0, 0); this.renderer?.render(this.scene, this.camera); if (!this.rung) this.ring(0); clearTimeout(this.timer);
      const end = () => { if (this.held) this.timer = setTimeout(end, 2000); else this.gone(); }; this.timer = setTimeout(end, STAY * 1000); return;
    }
    if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(n => this.frame(n)); }
  }
  leave() { if (!this.state) return; this.bubble.classList.remove('show'); if (this.calm || !this.renderer) return this.gone(); this.state = 'out'; }
  /** At once, and without a trace of who wrote. */
  forget() { if (!this.box) return; this.gone(); this.bubble.classList.remove('show'); this.text.textContent = ''; this.visitor = null; }
  gone() { this.state = null; this.running = false; clearTimeout(this.timer); this.box.hidden = true; if (this.figure) { this.scene.remove(this.figure); dispose(this.figure); this.figure = null; } }

  pose(t, walking, angle) {
    const f = this.figure; if (!f) return;
    if (!this.calm) animate(f, t, walking, 0);
    f.userData.shake?.(angle); this.shade.position.x = f.position.x;
  }
  frame(now) {
    if (!this.running) return;
    const dt = Math.min(.05, (now - this.last) / 1000), f = this.figure, t = now / 1000; this.last = now;
    let walking = 0, face = 0;
    if (this.state === 'in') { walking = 1; face = -Math.PI / 2.3; f.position.x -= dt * 1.9; if (f.position.x <= STAND) { f.position.x = STAND; this.state = 'here'; this.time = 0; this.bubble.classList.add('show'); } }
    else if (this.state === 'here') {
      this.time += dt; face = -.18;
      while (this.rung < RINGS.length && this.time >= RINGS[this.rung]) this.ring(this.rung++);
      if (this.time > STAY && !this.held) this.leave();
    } else { walking = 1; face = Math.PI / 2.3; f.position.x += dt * 2.1; if (f.position.x >= OUT) return this.gone(); }
    f.rotation.y += (face - f.rotation.y) * Math.min(1, dt * 8);
    this.pose(t, walking, this.state === 'here' ? swing(this.time) : 0);
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(n => this.frame(n));
  }
}
