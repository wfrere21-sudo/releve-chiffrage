/* Maquette 3D d'une pièce. Repère : x de gauche (D) à droite (B), y du fond (A) vers l'entrée (C), z hauteur. */
const lin = c => new THREE.Color(c).convertSRGBToLinear();
/* Rend toute la mémoire graphique d'un groupe retiré de la scène */
function jeter(g) { g?.traverse(o => { o.geometry?.dispose(); if (o.material) for (const m of [].concat(o.material)) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'emissiveMap', 'alphaMap']) m[k]?.dispose(); m.dispose(); } }); }
class Maquette {
  constructor(el, cb = {}) {
    this.el = el; this.cb = cb; this.opt = { zones: true, cables: true, meubles: true };
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
    r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.outputEncoding = THREE.sRGBEncoding;
    el.append(r.domElement); r.domElement.style.touchAction = 'none';
    this.cam = new THREE.PerspectiveCamera(42, 1, .05, 400); this.s = new THREE.Scene();
    this.s.add(new THREE.HemisphereLight(0xffffff, 0xcfcac2, .86));
    this.sol = new THREE.DirectionalLight(0xffffff, .42); this.sol.castShadow = true; this.sol.shadow.mapSize.set(1024, 1024); this.s.add(this.sol, this.sol.target);
    { const e = new THREE.Scene(), pm = new THREE.PMREMGenerator(r), b = (c, y, h) => { const m = new THREE.Mesh(new THREE.BoxGeometry(8, h, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c, c, c), side: THREE.DoubleSide })); m.position.y = y; e.add(m); }; e.background = new THREE.Color(.42, .42, .43); b(1.6, 5, .1); b(.28, -3, .1); this.envM = pm.fromScene(e, .04); this.s.environment = this.envM.texture; pm.dispose(); }
    this.ctl = new THREE.OrbitControls(this.cam, r.domElement); this.ctl.maxPolarAngle = 1.54; this.ctl.addEventListener('change', () => this.dess());
    /* carte graphique réinitialisée par le système : la vue se redessine au lieu de rester noire */
    r.domElement.addEventListener('webglcontextlost', e => e.preventDefault()); r.domElement.addEventListener('webglcontextrestored', () => { if (!this.finie) this.cb.perdu?.(); });
    this.ray = new THREE.Raycaster(); this.tex = new Map();
    this.ro = new ResizeObserver(() => this.taille()); this.ro.observe(el);
    const c = r.domElement;
    c.addEventListener('pointerdown', e => this.bas(e), true);
    c.addEventListener('pointermove', e => this.bouge(e));
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => this.haut());
  }
  taille() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.r.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (this.pc && !this.touche) this.vue(this.v || 'iso'); this.dess(true); }
  dess(net) { if (net) { cancelAnimationFrame(this.f); this.f = 0; this.r.render(this.s, this.cam); return; } if (!this.f) this.f = requestAnimationFrame(() => { this.f = 0; this.r.render(this.s, this.cam); }); }
  V(x, y, z) { return new THREE.Vector3(x - this.L / 2, z, y - this.P / 2); }
  mat(c, o = {}) { return new THREE.MeshLambertMaterial({ color: lin(c), ...o }); }
  boite(l, h, p, c, o) { const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), this.mat(c, o)); return m; }
  /* Recule la caméra juste assez pour que toute la pièce tienne à l'écran */
  vue(v) {
    this.v = v; const { L, P, H } = this, haut = v === 'haut', dir = haut ? new THREE.Vector3(0, 1, .001) : new THREE.Vector3(.42, .72, .72).normalize(), c = new THREE.Vector3(0, haut ? 0 : H * .4, 0), q = new THREE.Vector3();
    let a = .5, b = 300;
    for (let i = 0; i < 26; i++) {
      const d = (a + b) / 2; this.cam.position.copy(c).addScaledVector(dir, d); this.cam.lookAt(c); this.cam.updateMatrixWorld(); let ok = d > H * 1.3;
      for (const x of [0, L]) for (const y of [0, P]) for (const z of [0, H]) { q.copy(this.V(x, y, z)); const av = q.clone().applyMatrix4(this.cam.matrixWorldInverse).z < -.1; q.project(this.cam); if (!av || Math.abs(q.x) > .9 || Math.abs(q.y) > .86) ok = false; }
      if (ok) b = d; else a = d;
    }
    this.cam.position.copy(c).addScaledVector(dir, b); this.ctl.target.copy(c); this.ctl.update(); this.dess();
  }
  /* d : {pc, eq:[{e,c,rep}], traces, textures:{A:canvas}} */
  montre(d, garde) {
    if (this.g) { this.s.remove(this.g); jeter(this.g); }
    this.pc = d.pc; Object.assign(this, dims(d.pc)); const { L, P, H } = this, g = this.g = new THREE.Group(); this.d = d; this.pick = []; this.s.add(g);
    this.sol.position.set(-L * .4, H * 3 + 3, P * .5); const sc = this.sol.shadow.camera, R = Math.max(L, P); sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.far = H * 3 + R * 3 + 10; sc.updateProjectionMatrix(); this.sol.shadow.bias = -.002;
    const hex = (c, x) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : x, co = d.pc.coul || {}, cm = hex(co.murs, '#f1eee8'), cs = hex(co.sol, '#cfc6b8');
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(L, P), this.mat(cs)); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; g.add(sol);
    const grille = [], pas = /carrel|dalle/i.test(d.pc.revet || '') ? .6 : /parquet|bois/i.test(d.pc.revet || '') ? .18 : 1;
    for (let x = pas; x < L; x += pas) grille.push(this.V(x, 0, .004), this.V(x, P, .004));
    if (pas !== .18) for (let y = pas; y < P; y += pas) grille.push(this.V(0, y, .004), this.V(L, y, .004));
    if (grille.length < 1600) g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(grille), new THREE.LineBasicMaterial({ color: 0, transparent: true, opacity: .09 })));
    this.murs = {};
    for (const [n, l, x, z, r] of [['A', L, 0, -P / 2, 0], ['B', P, L / 2, 0, -Math.PI / 2], ['C', L, 0, P / 2, Math.PI], ['D', P, -L / 2, 0, Math.PI / 2]]) {
      const w = new THREE.Group(); w.position.set(x, 0, z); w.rotation.y = r; g.add(w);
      const t = d.textures?.[n], m = this.mat(t ? 0xffffff : cm); if (t) { m.map = new THREE.CanvasTexture(t); m.map.encoding = THREE.sRGBEncoding; m.emissive = new THREE.Color(0x333333); }
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(l, H), m); pl.position.y = H / 2; pl.receiveShadow = true; w.add(pl); this.murs[n] = pl; pl.userData.mur = n;
      const pan = (cx, cy, pw, ph, c, dz, o) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), this.mat(c, o)); q.position.set(cx, cy, dz); w.add(q); };
      if (!t) { pan(0, .05, l, .1, '#ffffff', .006);
        for (const o of arr(d.pc.ouv).filter(o => o.mur === n)) {
          const ol = borne(num(o.l, .9), .3, l), oh = borne(num(o.h, 2.04), .3, H), al = o.type === 'fenetre' ? borne(num(o.al, 1), 0, H - oh) : 0;
          /* pos est mesurée depuis x=0 (murs A, C) ou y=0 (murs B, D) ; le sens local dépend du mur */
          const c0 = borne(num(o.pos), 0, l - ol) + ol / 2, cx = n === 'A' || n === 'B' ? c0 - l / 2 : l / 2 - c0;
          pan(cx, al + oh / 2, ol + .12, oh + .1, '#ffffff', .01);
          const verre = o.type !== 'porte' && o.type !== 'passage'; pan(cx, al + oh / 2, ol, oh, verre ? '#a9d3ec' : o.type === 'passage' ? '#55585f' : '#a98a68', .015, verre ? { emissive: 0x24333c } : {});
          if (verre) for (let i = 1; i < Math.round(ol / 1.2); i++) pan(cx - ol / 2 + i * ol / Math.round(ol / 1.2), al + oh / 2, .05, oh, '#ffffff', .02);
          if (o.type === 'porte') { const k = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), this.mat('#d8dade')); k.position.set(cx + ol * .38, 1.03, .05); w.add(k); }
        } }
    }
    const ar = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(L, H, P)), new THREE.LineBasicMaterial({ color: lin(0x8b9099) })); ar.position.y = H / 2; g.add(ar);
    if (this.opt.meubles) for (const f of arr(d.pc.meub)) { const e = emprise(f, d.pc), m = meuble(f, e.l, e.p, e.h, d.faces?.[f.id]); if (e.t === 'autre' && !m.children.length) { const b = this.boite(e.l, e.h, e.p, '#b9b2a6', { transparent: true, opacity: .35 }); b.position.y = e.h / 2; m.add(b); } m.position.copy(this.V(e.x, e.y, e.z)); m.rotation.y = e.rot * Math.PI / 180; g.add(m); }
    if (this.opt.cables) for (const t of arr(d.traces)) this.cable(t);
    for (const x of d.eq) this.equip(x);
    if (!garde) { this.touche = false; this.taille(); this.vue('iso'); } this.dess();
  }
  cable(t) {
    const h = this.H - .04, pts = [[t.a.x, t.a.y, Math.min(t.a.z, h)], [t.a.px ?? t.a.x, t.a.py ?? t.a.y, Math.min(t.a.z, h)], ...t.ch.map(q => [...q, h]), [t.b.px ?? t.b.x, t.b.py ?? t.b.y, Math.min(t.b.z, h)], [t.b.x, t.b.y, Math.min(t.b.z, h)]], c = LOTS[t.lot]?.c || '#333';
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], q = a.map((v, k) => borne(v, k < 2 ? .02 : 0, [this.L - .02, this.P - .02, h][k])), w = b.map((v, k) => borne(v, k < 2 ? .02 : 0, [this.L - .02, this.P - .02, h][k])), d = w.map((v, k) => Math.abs(v - q[k]));
      if (Math.max(...d) < .01) continue; const m = new THREE.Mesh(new THREE.BoxGeometry(d[0] + .025, d[2] + .025, d[1] + .025), new THREE.MeshBasicMaterial({ color: lin(c) }));
      m.position.copy(this.V((q[0] + w[0]) / 2, (q[1] + w[1]) / 2, (q[2] + w[2]) / 2)); this.g.add(m);
    }
  }
  equip({ e, c, rep, sel }) {
    const q = caler(e, this.pc, c), G = new THREE.Group(), col = LOTS[c.lot].c, B = (l, h, p, k, x = 0, y = 0, z = p / 2) => { const m = this.boite(l, h, p, k); m.position.set(x, y, z); G.add(m); return m; };
    const Cy = (r1, r2, h, k, z = h / 2, seg = 24) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), this.mat(k)); m.rotation.x = Math.PI / 2; m.position.z = z; G.add(m); return m; };
    const Sp = (r, k, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 12), this.mat(k)); m.position.z = z; G.add(m); return m; };
    /* formes construites à plat, face vers +z local */
    ({
      dome() { Cy(.07, .07, .04, '#ffffff'); Sp(.055, '#20242c', .045); }, tube() { Cy(.05, .05, .03, '#fff'); const m = B(.07, .07, .22, '#fff', 0, -.02, .14); m.rotation.x = .25; const k = B(.06, .06, .02, '#20242c', 0, -.05, .25); k.rotation.x = .25; },
      pir() { B(.065, .12, .05, '#fff'); B(.045, .05, .01, '#cfd6dd', 0, .015, .053); }, contact() { B(.03, .09, .02, '#fff'); },
      sirene() { B(.16, .16, .06, c.lot === 'INC' ? '#e6261f' : '#fff'); const s = Sp(.045, c.lot === 'INC' ? '#fff' : '#ff7a1a', .06); s.scale.z = .6; },
      clavier() { B(.12, .16, .025, '#fff'); B(.09, .045, .006, '#2a3a55', 0, .04, .028); }, coffret() { B(.34, .28, .1, c.lot === 'INC' ? '#f4f2ee' : '#e9ebee'); B(.2, .07, .01, c.lot === 'INC' ? '#e6261f' : '#2a3a55', 0, .05, .104); },
      ecran() { B(.55, .33, .04, '#16181d'); B(.52, .3, .004, '#3a6ea8', 0, 0, .043); }, panneau() { B(.21, .3, .008, '#fff'); B(.17, .1, .004, col, 0, .07, .011); },
      dm() { B(.09, .09, .05, '#e6261f'); B(.05, .05, .006, '#fff', 0, 0, .053); }, dmv() { B(.09, .09, .05, '#00a05a'); B(.05, .05, .006, '#fff', 0, 0, .053); },
      fumee() { Cy(.055, .05, .025, '#fff'); Cy(.04, .035, .03, '#fff', .04); }, extincteur() { const m = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .45, 20), this.mat('#d81f19')); m.position.set(0, 0, .1); G.add(m); B(.05, .1, .05, '#1b1b1b', 0, .27, .1); },
      prise() { B(.085, .085, .012, '#fff'); const m = Cy(.024, .024, .004, '#c9ced5', .014); }, baie() { B(.6, .5, .45, '#2b2f37'); B(.5, .4, .01, '#4d5665', 0, 0, .456); }, tableau() { B(.32, .62, .12, '#f3f4f6'); for (let i = 0; i < 4; i++) B(.24, .06, .01, '#3a4250', 0, .21 - i * .14, .124); },
      dalle() { B(.6, .6, .012, '#fffbe8').material.emissive.set(0x777060); }, spot() { Cy(.05, .05, .008, '#fffbe8').material.emissive.set(0x777060); }, reglette() { B(1.2, .09, .07, '#fffbe8').material.emissive.set(0x777060); }, baes() { B(.3, .15, .05, '#fff'); B(.27, .12, .006, '#00a05a', 0, 0, .053); }
    }[c.forme] || (() => B(.12, .12, .06, '#e9ebee'))).call(this);
    const gros = /^(dalle|reglette|baie|tableau|coffret|ecran|extincteur|panneau)$/.test(c.forme) ? 1 : 1.7; G.scale.setScalar(gros);
    G.position.copy(this.V(q.x, q.y, q.z));
    if (q.mur === 'plafond') { G.rotation.x = Math.PI / 2; } else if (q.mur === 'sol') G.rotation.x = -Math.PI / 2; else G.rotation.y = { A: 0, B: -Math.PI / 2, C: Math.PI, D: Math.PI / 2 }[q.mur];
    this.g.add(G); G.traverse(o => { o.userData.id = e.id; }); this.pick.push(G);
    const n = { A: [0, 1], B: [-1, 0], C: [0, -1], D: [1, 0] }[q.mur] || [0, 0];
    /* étiquette repérée */
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 72; const x = cv.getContext('2d');
    x.fillStyle = sel ? '#111318' : col; x.beginPath(); x.moveTo(34, 4); x.arc(94, 36, 32, -Math.PI / 2, Math.PI / 2); x.arc(34, 36, 32, Math.PI / 2, -Math.PI / 2); x.fill(); x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke();
    x.fillStyle = !sel && c.lot === 'INT' ? '#111318' : '#fff'; x.font = '800 36px Figtree, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(rep, 64, 38);
    const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true })), k = borne(Math.max(this.L, this.P) * .045, .2, .8);
    sp.scale.set(k * 1.78, k, 1); sp.position.copy(this.V(q.x + n[0] * .15, q.y + n[1] * .15, q.z + (q.mur === 'plafond' ? .1 + k * .6 : q.z + k + .2 > this.H ? -.18 - k * .5 : .2 + k * .5))); sp.renderOrder = 9; sp.userData.id = e.id; this.g.add(sp); this.pick.push(sp);
    if (this.opt.zones) this.zone(e, c, q, col, n);
  }
  zone(e, c, q, col, n) {
    const { L, P } = this, pts = []; let cx = q.x, cy = q.y;
    const jusque = (a, r) => { const dx = Math.cos(a), dy = Math.sin(a); let t = r; if (dx > 1e-6) t = Math.min(t, (L - cx) / dx); if (dx < -1e-6) t = Math.min(t, -cx / dx); if (dy > 1e-6) t = Math.min(t, (P - cy) / dy); if (dy < -1e-6) t = Math.min(t, -cy / dy); t = Math.max(0, t); return [cx + dx * t, cy + dy * t]; };
    if (c.o?.fov) { const v = e.vers || { x: n[0] ? cx + n[0] * 5 : L / 2, y: n[1] ? cy + n[1] * 5 : P / 2 }, a0 = Math.atan2(v.y - cy, v.x - cx), f = c.o.fov * Math.PI / 180; for (let i = 0; i <= 40; i++) pts.push(jusque(a0 - f / 2 + f * i / 40, c.o.por)); }
    else if (/^INC-(DF|DTV)/.test(c.ref)) for (let i = 0; i <= 40; i++) pts.push(jusque(i * Math.PI / 20, 5.8)); else return;
    const v = []; for (let i = 1; i < pts.length; i++) for (const a of [[cx, cy], pts[i - 1], pts[i]]) { const w = this.V(a[0], a[1], .012 + LOT_IDS.indexOf(c.lot) * .004); v.push(w.x, w.y, w.z); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    this.g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: lin(col), transparent: true, opacity: .15, side: THREE.DoubleSide, depthWrite: false })));
    if (c.o?.fov) { const w = [cx, cy, q.z], li = [this.V(...w), this.V(...pts[0], .02), this.V(...w), this.V(...pts[40], .02)]; if (c.o.fov < 360) this.g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(li), new THREE.LineBasicMaterial({ color: lin(col), transparent: true, opacity: .55 }))); }
  }
  vise(e) { const b = this.r.domElement.getBoundingClientRect(); this.ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, this.cam); }
  bas(e) {
    this.touche = true; if (!this.pick) return; this.vise(e); const h = this.ray.intersectObjects(this.pick, true).sort((a, b) => (b.object.isSprite || 0) - (a.object.isSprite || 0) || a.distance - b.distance)[0], id = h?.object.userData.id;
    if (!id) return; const x = this.d.eq.find(x => x.e.id === id);
    if (x.sel) { this.drag = x; this.ctl.enabled = false; this.r.domElement.setPointerCapture?.(e.pointerId); } else this.cb.choisir?.(id);
  }
  bouge(e) {
    if (!this.drag) return; this.vise(e); const { e: q, c } = this.drag, pt = new THREE.Vector3(); let ok;
    if (c.mont === 'mur' || 'ABCD'.includes(q.mur)) { const h = this.ray.intersectObjects(Object.values(this.murs))[0]; if (h) { q.mur = h.object.userData.mur; pt.copy(h.point); ok = 1; q.z = pt.y; } }
    else { const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), q.mur === 'sol' ? 0 : -this.H); ok = this.ray.ray.intersectPlane(pl, pt); }
    if (!ok) return; q.x = pt.x + this.L / 2; q.y = pt.z + this.P / 2; Object.assign(q, caler(q, this.pc, c)); this.bouge_ = true; this.cb.vivant?.(q); this.montre(this.d, true);
  }
  haut() { if (!this.drag) return; const id = this.drag.e.id; this.drag = null; this.ctl.enabled = true; if (this.bouge_) { this.bouge_ = false; this.cb.vivant?.(null); this.cb.deplacer?.(id); } }
  image(d, w = 1400, h = 860) {
    const k = this.r.getPixelRatio(); this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.r.setClearColor(0xffffff, 1);
    this.montre0 = true; const t = this.taille; this.taille = () => {}; this.montre(d); this.dess(true); this.taille = t; const u = this.r.domElement.toDataURL('image/jpeg', .88); this.r.setClearColor(0, 0); this.r.setPixelRatio(k); return u;
  }
  fin() { cancelAnimationFrame(this.f); this.finie = true; this.ro.disconnect(); this.ctl.dispose(); jeter(this.s); this.envM?.dispose(); Matieres.liberer(); this.r.dispose(); this.r.forceContextLoss(); this.r.domElement.remove(); }
}
/* Redresse le mur cadré par 4 points (hg, hd, bd, bg en 0..1) vers une texture à plat */
function redresser(img, q, rapport) {
  const W = 1024, H = Math.max(64, Math.min(1024, Math.round(W * rapport))), s = document.createElement('canvas'); s.width = img.naturalWidth || img.width; s.height = img.naturalHeight || img.height;
  const sx = s.getContext('2d'); sx.drawImage(img, 0, 0); const src = sx.getImageData(0, 0, s.width, s.height), out = document.createElement('canvas'); out.width = W; out.height = H; const ox = out.getContext('2d'), dst = ox.createImageData(W, H);
  const [p0, p1, p2, p3] = q.map(p => [p[0] * (s.width - 1), p[1] * (s.height - 1)]), dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], ex = p0[0] - p1[0] + p2[0] - p3[0], ey = p0[1] - p1[1] + p2[1] - p3[1], D = dx1 * dy2 - dx2 * dy1 || 1e-9, g = (ex * dy2 - dx2 * ey) / D, h = (dx1 * ey - ex * dy1) / D;
  const a = p1[0] - p0[0] + g * p1[0], b = p3[0] - p0[0] + h * p3[0], d = p1[1] - p0[1] + g * p1[1], e = p3[1] - p0[1] + h * p3[1];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, w = g * u + h * v + 1, X = Math.round((a * u + b * v + p0[0]) / w), Y = Math.round((d * u + e * v + p0[1]) / w), o = (y * W + x) * 4;
    if (X >= 0 && Y >= 0 && X < s.width && Y < s.height) { const i = (Y * s.width + X) * 4; dst.data[o] = src.data[i]; dst.data[o + 1] = src.data[i + 1]; dst.data[o + 2] = src.data[i + 2]; dst.data[o + 3] = 255; }
  }
  ox.putImageData(dst, 0, 0); return out;
}
