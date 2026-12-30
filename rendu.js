/* Rendu réaliste progressif : chaque passe éclaire la scène depuis un point différent (luminaires, baies, rebonds sur les parois).
   La moyenne des passes donne ombres douces, lumière indirecte et anticrénelage. Mode « photo » : produits calculés dans la perspective réelle de la photo. */
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
class Rendu extends Maquette {
  constructor(el, cb) {
    super(el, cb); const r = this.r; this.opt = { reperes: false, meubles: true };
    for (const l of [...this.s.children]) this.s.remove(l);
    r.physicallyCorrectLights = true; r.outputEncoding = THREE.LinearEncoding; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setPixelRatio(1); r.autoClear = false;
    const gl = r.getContext(); gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('EXT_color_buffer_float');
    this.mobile = matchMedia('(pointer:coarse)').matches; this.N = Rendu.N || (this.mobile ? 72 : 128);
    this.L3 = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffffff, 1, 0, 2); l.castShadow = true; l.shadow.mapSize.set(this.mobile ? 256 : 512, this.mobile ? 256 : 512); l.shadow.camera.near = .03; l.shadow.camera.far = 60; l.shadow.bias = -.002; l.shadow.normalBias = .012; l.shadow.radius = 1.5; this.s.add(l); return l; });
    this.sur = new THREE.Scene(); this.fixe = new THREE.Group(); this.mob = new THREE.Group(); this.s.add(this.fixe, this.mob);
    const q = (u, f, o) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: f, depthTest: false, depthWrite: false, ...o }))); s.children[0].frustumCulled = false; return s; };
    this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.uA = { t: { value: null } }; this.uF = { t: { value: null }, n: { value: 1 }, e: { value: 1 }, m: { value: 0 } };
    this.add = q(this.uA, 'uniform sampler2D t;varying vec2 v;void main(){vec4 c=texture2D(t,v);gl_FragColor=min(c,vec4(24.,24.,24.,1.));}', { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, premultipliedAlpha: true });
    this.fin_ = q(this.uF, `uniform sampler2D t;uniform float n,e;uniform int m;varying vec2 v;
      vec3 f(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);} vec3 s(vec3 c){return mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));}
      void main(){vec4 c=texture2D(t,v)/n;if(m==2){float l=dot(c.rgb,vec3(.2126,.7152,.0722));gl_FragColor=vec4(vec3(l/(1.+l)),1.);return;}
      if(m==1){float a=clamp(c.a,0.,1.);vec3 k=a>.001?c.rgb/a:vec3(0.);gl_FragColor=vec4(s(clamp(k*e,0.,1.))*a,a);return;}
      vec3 k=f(c.rgb*e);k=mix(vec3(dot(k,vec3(.2126,.7152,.0722))),k,1.06);gl_FragColor=vec4(s(k)*(1.-.16*pow(length(v-.5)*1.3,3.)),1.);}`, { blending: THREE.NoBlending });
    this.ctl.enableZoom = false; this.ctl.enablePan = false; this.ctl.maxPolarAngle = Math.PI - .05; this.ctl.minPolarAngle = .05; this.ctl.rotateSpeed = -.32; this.uF.e.value = 1;
    r.domElement.addEventListener('wheel', e => { if (this.photo) return; e.preventDefault(); this.zoom(e.deltaY > 0 ? 1.06 : .94); }, { passive: false });
  }
  zoom(k) { if (this.photo) return; this.cam.fov = borne(this.cam.fov * k, 6, 82); this.cam.updateProjectionMatrix(); this.dess(); }
  taille(w, h) {
    w ||= this.el.clientWidth; h ||= this.el.clientHeight; if (!w || !h || !this.pc) return;
    if (this.photo && !this.fige) { const a = this.photo.img.width / this.photo.img.height; w / h > a ? w = h * a : h = w / a; } w = Math.round(w); h = Math.round(h);
    const k = this.fige ? 1 : Math.min(this.mobile ? 1.5 : 1.35, devicePixelRatio || 1), W = Math.round(w * k), H = Math.round(h * k); this.r.setSize(W, H, false); Object.assign(this.r.domElement.style, { width: w + 'px', height: h + 'px' });
    if (this.fond_) Object.assign(this.fond_.style, { width: w + 'px', height: h + 'px' }); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.W = W; this.HH = H;
    for (const t of [this.A, this.S]) t?.dispose(); const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.A = new THREE.WebGLRenderTarget(W, H, o); this.S = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: false }); this.PT ??= new THREE.WebGLRenderTarget(24, 16, { depthBuffer: false }); this.dess();
  }
  /* relance l'accumulation */
  dess() { if (!this.pc || !this.S || this.mort) return; this.i = 0; if (!this.f && !this.fige) this.f = requestAnimationFrame(() => this.boucle()); }
  boucle() { this.f = 0; if (this.mort || this.fige) return; const t = performance.now(); do this.passe(); while (this.i < this.N && this.i > 3 && performance.now() - t < 14); this.affiche(); this.cb.progres?.(this.i / this.N); if (this.i < this.N) this.f = requestAnimationFrame(() => this.boucle()); }
  passe() {
    const r = this.r, i = this.i, j = i + 1; if (!i) { r.setRenderTarget(this.S); r.setClearColor(0, 0); r.clear(); }
    this.L3.forEach((l, k) => { const s = this.source(k, j); l.position.copy(s.p); l.color.copy(s.c); l.intensity = s.i; });
    this.cam.setViewOffset(this.W, this.HH, i ? halton(j, 2) - .5 : 0, i ? halton(j, 3) - .5 : 0, this.W, this.HH);
    r.setRenderTarget(this.A); r.setClearColor(0, 0); r.clear(); r.render(this.s, this.cam); this.cam.clearViewOffset();
    this.uA.t.value = this.A.texture; r.setRenderTarget(this.S); r.render(this.add, this.qc); r.setRenderTarget(null); this.i++;
  }
  source(k, j) {
    const { L, P, H } = this, a = halton(j, [5, 7, 11][k]), b = halton(j, [13, 17, 19][k]), n = halton(j, [23, 29, 31][k]);
    if (k === 0 || (k === 1 && !this.baies.length)) { const l = this.lum[Math.floor(n * this.lum.length)]; return { p: this.V(borne(l[0] + (a - .5) * l[2], .06, L - .06), borne(l[1] + (b - .5) * l[3], .06, P - .06), H - (this.photo ? Math.min(.6, H * .2) : .07)), c: lin('#fff4e4'), i: (k ? .6 : 1) * L * P * .55 }; }
    if (k === 1) { const o = this.baies[Math.floor(n * this.baies.length)], u = o.pos + a * o.l, z = Math.min(H - .05, o.al + b * o.h), d = Math.min(.45, L * .15, P * .15), q = { A: [u, d], C: [u, P - d], B: [L - d, u], D: [d, u] }[o.mur]; return { p: this.V(q[0], q[1], z), c: lin('#dfebff'), i: L * P * .42 }; }
    /* rebond : point tiré sur une paroi, teinté par sa couleur */
    const S = [[L * P, 'sol'], [L * H, 'A'], [P * H, 'B'], [L * H, 'C'], [P * H, 'D'], [L * P * .5, 'pl']], T = S.reduce((x, y) => x + y[0], 0); let t = n * T, m = 'sol'; for (const [w, q] of S) { if (t < w) { m = q; break; } t -= w; }
    const e = Math.min(.65, L * .2, P * .2, H * .25), q = { sol: [a * L, b * P, e], pl: [a * L, b * P, H - e], A: [a * L, e, b * H], C: [a * L, P - e, b * H], B: [L - e, a * P, b * H], D: [e, a * P, b * H] }[m]; return { p: this.V(borne(q[0], e, L - e), borne(q[1], e, P - e), borne(q[2], .1, H - .1)), c: lin(m === 'sol' ? this.cs : m === 'pl' ? '#ffffff' : this.cm), i: L * P * .56 };
  }
  affiche() {
    const r = this.r; this.uF.t.value = this.S.texture; this.uF.n.value = this.i;
    if (!this.photo && (this.i === 1 && !this.expo || this.i === 12 || this.i === this.N)) { this.uF.m.value = 2; r.setRenderTarget(this.PT); r.render(this.fin_, this.qc); const b = new Uint8Array(24 * 16 * 4); r.readRenderTargetPixels(this.PT, 0, 0, 24, 16, b); r.setRenderTarget(null); let s = 0; for (let i = 0; i < b.length; i += 4) { const v = Math.min(.996, b[i] / 255); s += Math.log(Math.max(.002, v / (1 - v))); } this.expo = this.uF.e.value = borne(.3 / Math.exp(s / 384), .02, 50); }
    this.uF.m.value = this.photo ? 1 : 0; if (this.photo) this.uF.e.value = this.photo.e; r.setRenderTarget(null); r.setClearColor(0, 0); r.clear(); r.render(this.fin_, this.qc); if (this.sur.children.length) { r.clearDepth(); r.render(this.sur, this.cam); }
  }
  vue(v = 0) {
    if (this.photo) return; this.v = v; const { L, P, H } = this, q = [[.9, .9], [.1, .9], [.1, .1], [.9, .1]][v] || [.9, .9], p = this.V(borne(q[0] * L, .35, L - .35), borne(q[1] * P, .35, P - .35), Math.min(1.72, H * .7)), c = this.V((1 - q[0]) * L * .75 + L * .125, (1 - q[1]) * P * .75 + P * .125, H * .5), pris = () => arr(this.pc.meub).some(f => num(f.h) > p.y - .15 && Math.abs(p.x + L / 2 - num(f.x)) < num(f.l) / 2 + .35 && Math.abs(p.z + P / 2 - num(f.y)) < num(f.p) / 2 + .35); for (let i = 0; i < 14 && this.opt.meubles && pris(); i++) p.lerp(new THREE.Vector3(c.x, p.y, c.z), .07); this.cam.fov = this.cam.aspect < 1 ? 74 : 58; this.cam.updateProjectionMatrix(); this.regarde(p, c);
  }
  regarde(p, c) { const d = c.clone().sub(p).normalize(); this.cam.position.copy(p); this.ctl.target.copy(p).addScaledVector(d, .02); this.ctl.minDistance = this.ctl.maxDistance = .02; this.ctl.update(); this.expo = 0; this.dess(); }
  gros(id) { const x = this.d.eq.find(x => x.e.id === id); if (!x || this.photo) return; const q = caler(x.e, this.pc, x.c), { L, P, H } = this, c = this.V(q.x, q.y, q.z), n = { A: [0, 1, 0], B: [-1, 0, 0], C: [0, -1, 0], D: [1, 0, 0] }[q.mur] || [(L / 2 - q.x) / L || .4, (P / 2 - q.y) / P || .5, -.3], k = Math.hypot(...n), D = Math.min(1.5, L * .7, P * .7), p = this.V(borne(q.x + n[0] / k * D + (n[1] ? .45 : 0), .15, L - .15), borne(q.y + n[1] / k * D + (n[1] ? 0 : .45), .15, P - .15), borne(q.z + n[2] / k * D - (n[2] ? 0 : .12), .2, H - .2)); const bs = new THREE.Box3().setFromObject(this.pick.find(o => o.userData.id === id).userData.G).getSize(new THREE.Vector3()).length(); this.cam.fov = borne(2 * Math.atan(Math.max(.13, bs) * 1.05 / p.distanceTo(c)) * 180 / Math.PI, 5, 60); this.cam.updateProjectionMatrix(); this.regarde(p, c); }
  vide(g) { for (const c of [...g.children]) { g.remove(c); c.traverse(o => { o.geometry?.dispose(); if (o.material) for (const m of [].concat(o.material)) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'emissiveMap']) m[k]?.dispose(); m.dispose(); } }); } }
  /* d : {pc, eq, traces, textures, pose, photo:{img (canvas), q, mur}} */
  montre(d, garde) {
    const neuf = !garde || this.pc !== d.pc; this.pc = d.pc; this.d = d; Object.assign(this, dims(d.pc)); this.photo = d.photo || null; const co = d.pc.coul || {}, hex = (c, x) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : x; this.cm = hex(co.murs, '#efece6'); this.cs = hex(co.sol, '#b9a88f');
    if (neuf) { this.vide(this.fixe); this.sources(); this.photo ? this.decorPhoto() : this.decor(d); this.ambiance(); }
    this.vide(this.mob); this.vide(this.sur); this.pick = []; this.ver = (this.ver || 0) + 1; for (const x of d.eq) this.poser(x); this.conduits(d);
    if (neuf) { this.expo = 0; this.taille(); if (this.photo) this.viser(); else this.vue(0); } this.dess();
  }
  sources() {
    const { L, P } = this, e = this.d.eq.filter(x => /^(dalle|spot|reglette)$/.test(x.c.forme)).map(x => { const q = caler(x.e, this.pc, x.c); return x.c.forme === 'dalle' ? [q.x, q.y, .55, .55] : x.c.forme === 'spot' ? [q.x, q.y, .07, .07] : [q.x, q.y, 1.1, .07]; }); this.decoLum = !e.length;
    this.rond = !e.length && Matieres.plaf(this.pc) !== 'dalles60'; if (e.length) this.lum = e; else if (this.rond) { this.lum = []; const nx = Math.max(1, Math.round(L / 4)), ny = Math.max(1, Math.round(P / 4)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) this.lum.push([(i + .5) * L / nx, (j + .5) * P / ny, .42, .42]); } else { this.lum = []; const nx = Math.max(1, Math.round(L / 2.6)), ny = Math.max(1, Math.round(P / 2.6)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) this.lum.push([(Math.floor((i + .5) * L / nx / .6) + .5) * .6, (Math.floor((j + .5) * P / ny / .6) + .5) * .6, .55, .55].map((v, k) => k ? k === 1 ? Math.min(v, P - .35) : v : Math.min(v, L - .35))); }
    this.baies = arr(this.pc.ouv).filter(o => /fenetre|vitrine/.test(o.type)).map(o => { const l = 'AC'.includes(o.mur) ? L : P, w = borne(num(o.l, 1), .3, l); return { mur: o.mur, l: w, pos: borne(num(o.pos), 0, l - w), h: num(o.h, 1.2), al: o.type === 'fenetre' ? num(o.al, 1) : 0 }; });
  }
  ambiance() {
    const g = new THREE.PMREMGenerator(this.r); this.env?.dispose(); this.s.environment = null; let t;
    if (this.photo) { const x = document.createElement('canvas'); x.width = 512; x.height = 256; x.getContext('2d').drawImage(this.photo.img, 0, 0, 512, 256); const m = new THREE.CanvasTexture(x); m.encoding = THREE.sRGBEncoding; m.mapping = THREE.EquirectangularReflectionMapping; t = g.fromEquirectangular(m); m.dispose(); }
    else { const s = new THREE.Scene(), b = (l, h, p, c, x, y, z, e = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), new THREE.MeshBasicMaterial({ color: lin(c).multiplyScalar(e || 1), side: e ? THREE.FrontSide : THREE.BackSide })); o.position.set(x, y, z); s.add(o); }; const { L, P, H } = this; b(L, H, P, this.cm, 0, H / 2 - 1.4, 0, 0); b(L, .02, P, this.cs, 0, -1.39, 0, .7); for (const l of this.lum) b(.55, .02, .55, '#fff4e4', l[0] - L / 2, H - 1.42, l[1] - P / 2, 7); for (const o of this.baies) { const u = o.pos + o.l / 2, q = { A: [u, .02], C: [u, P - .02], B: [L - .02, u], D: [.02, u] }[o.mur]; b('AC'.includes(o.mur) ? o.l : .02, o.h, 'AC'.includes(o.mur) ? .02 : o.l, '#dcebff', q[0] - L / 2, o.al + o.h / 2 - 1.4, q[1] - P / 2, 4); } t = g.fromScene(s, .01); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
    this.env = t; this.s.environment = t.texture; g.dispose(); this.r.setRenderTarget(null);
  }
  mur(n) { const { L, P, H } = this, [l, x, z, r] = { A: [L, 0, -P / 2, 0], B: [P, L / 2, 0, -Math.PI / 2], C: [L, 0, P / 2, Math.PI], D: [P, -L / 2, 0, Math.PI / 2] }[n], w = new THREE.Group(); w.position.set(x, 0, z); w.rotation.y = r; this.fixe.add(w); return { l, w }; }
  decor(d) {
    const { L, P, H } = this, pc = d.pc, { M, rb } = Kit, rv = (pc.revet || '').toLowerCase(), pf = (pc.plaf || '').toLowerCase(), S = (m, o) => new THREE.MeshPhysicalMaterial({ map: m, envMapIntensity: .32, ...o }), bump = (t, k) => { const b = t.clone(); b.needsUpdate = true; b.encoding = THREE.LinearEncoding; return { bumpMap: b, bumpScale: k }; };
    const plan = (l, p, m, y, r) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(l, p), m); o.rotation.x = r; o.position.y = y; o.receiveShadow = true; this.fixe.add(o); };
    const uni = (k, c, l, h, o) => Matieres.faire(k, c, l, h, o) || S(texture({ chevron: 'parquet', tomette: 'carrelage', peint: 'enduit', brique: 'enduit' }[k] || k, c, [l / MAT[k].m, h / MAT[k].m]), { roughness: .7 });
    const ks = Matieres.sol(pc); plan(L, P, uni(ks, this.cs, L, P, /parquet|chevron|carrelage/.test(ks) ? { clearcoat: .12, clearcoatRoughness: .28, envMapIntensity: .55 } : {}), 0, -Math.PI / 2);
    const kp = Matieres.plaf(pc), mp = uni(kp, kp === 'beton' ? '#c9c9c5' : '#f3f3f0', L, P); if (kp === 'dalles60') for (const k of ['map', 'normalMap', 'roughnessMap']) if (mp[k]) { mp[k] = mp[k].clone(); mp[k].needsUpdate = true; mp[k].offset.set(0, 1 - (P / 3.6 % 1)); }; plan(L, P, mp, H, Math.PI / 2);
    this.murs = {};
    for (const n of 'ABCD') {
      const { l, w } = this.mur(n), t = d.textures?.[n]; let m; if (t) { const x = new THREE.CanvasTexture(t); x.encoding = THREE.sRGBEncoding; m = S(x, { roughness: .85 }); }
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(l, H), m || new THREE.MeshBasicMaterial()); pl.position.y = H / 2; pl.receiveShadow = true; pl.userData.mur = n; pl.visible = !!t; w.add(pl); this.murs[n] = pl; if (t) continue;
      const bl = M('#f4f3ef', .4), ouv = arr(pc.ouv).filter(o => o.mur === n).map(o => { const ol = borne(num(o.l, .9), .3, l), oh = borne(num(o.h, 2.04), .3, H - .02), c0 = borne(num(o.pos), 0, l - ol) + ol / 2; return { o, ol, oh, al: o.type === 'fenetre' ? borne(num(o.al, 1), 0, H - oh) : 0, cx: n === 'A' || n === 'B' ? c0 - l / 2 : l / 2 - c0 }; }).sort((a, b) => a.cx - b.cx);
      const EP = .16, mm = uni(Matieres.mur(pc), this.cm, 1, 1), tr = ouv.filter(q => /fenetre|vitrine/.test(q.o.type)), V = [], U = [], I = [], pave = (a, b, c, d) => { if (b - a < .002 || d - c < .002) return; const k = V.length / 3; V.push(a, c, 0, b, c, 0, b, d, 0, a, d, 0); U.push(a, c, b, c, b, d, a, d); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
      { let x = -l / 2; for (const q of tr) { const a = Math.max(x, q.cx - q.ol / 2), b = Math.max(a, q.cx + q.ol / 2); pave(x, a, 0, H); pave(a, b, 0, q.al); pave(a, b, q.al + q.oh, H); x = b; } pave(x, l / 2, 0, H); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, mm); o.receiveShadow = true; w.add(o); }
      let x0 = -l / 2; const pli = (a, b) => b - a > .05 && rb(w, b - a, .09, .013, bl, (a + b) / 2, .045, 0, .002, .003); for (const q of ouv.filter(q => !q.al)) { pli(x0, q.cx - q.ol / 2 - .07); x0 = q.cx + q.ol / 2 + .07; } pli(x0, l / 2);
      for (const { o, ol, oh, al, cx } of ouv) {
        const f = /porte/.test(o.type) ? M('#f1efe9', .4) : M('#e6e8ea', .35), e = .07; rb(w, e, oh + e, .022, f, cx - ol / 2 - e / 2, al + (oh + e) / 2, 0, .002, .004); rb(w, e, oh + e, .022, f, cx + ol / 2 + e / 2, al + (oh + e) / 2, 0, .002, .004); rb(w, ol + 2 * e, e, .022, f, cx, al + oh + e / 2, 0, .002, .004);
        if (o.type === 'porte') { const k = ol > 1.15 ? 2 : 1, a = ol / k; for (let i = 0; i < k; i++) { const x = cx - ol / 2 + a * (i + .5); rb(w, a - .006, oh - .008, .012, M('#e4dfd4', .42, 0, { clearcoat: .15 }), x, oh / 2, 0, .001, .002); const hx = x + (k > 1 && i ? -1 : 1) * (a / 2 - .07); rb(w, .035, .19, .006, M('#b4b8bc', .28, .9), hx, 1.03, .012, .006, .002); const c = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .12, 16), M('#b4b8bc', .25, .9)); c.rotation.z = Math.PI / 2; c.position.set(hx - (k > 1 && i ? -1 : 1) * .05, 1.06, .055); c.castShadow = true; w.add(c); } }
        else if (o.type === 'passage') { const q = new THREE.Mesh(new THREE.PlaneGeometry(ol, oh), M('#4c4a47', .9)); q.position.set(cx, al + oh / 2, .002); w.add(q); }
        else {
          const B = (a, b, c, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; w.add(o); return o; }, me = M(this.cm, .7); B(.02, oh, EP, cx - ol / 2 - .01, al + oh / 2, -EP / 2, me); B(.02, oh, EP, cx + ol / 2 + .01, al + oh / 2, -EP / 2, me); B(ol + .04, .02, EP, cx, al + oh + .01, -EP / 2, me); B(ol + .04, .02, EP, cx, al - .01, -EP / 2, al ? me : M('#8c8a86', .6)); if (al) rb(w, ol + .12, .025, .05, f, cx, al - .012, 0, .003, .004);
          const im = Matieres.img.get('mat/dehors.webp'), dehors = new THREE.Mesh(new THREE.PlaneGeometry(ol, oh), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, roughness: 1 })); if (im instanceof Image) { const x = new THREE.Texture(im), kx = Math.min(1, ol / 6.4), ky = Math.min(1, oh / 4); x.encoding = THREE.sRGBEncoding; x.repeat.set(kx, ky); x.offset.set((1 - kx) * borne((cx + l / 2) / l, 0, 1), borne((al - .2) / 4 + .12, 0, 1 - ky)); x.needsUpdate = true; dehors.material.emissiveMap = x; dehors.material.emissiveIntensity = 1.6; } dehors.position.set(cx, al + oh / 2, -EP - .005); dehors.userData.baie = { l: ol, h: oh }; w.add(dehors);
          const k = Math.max(1, Math.round(ol / 1.3)); for (let i = 0; i <= k; i++) rb(w, .05, oh, .05, f, cx - ol / 2 + .025 + i * (ol - .05) / k, al + oh / 2, -EP + .02, .002, .004); rb(w, ol, .055, .05, f, cx, al + .027, -EP + .02, .002, .004); rb(w, ol, .055, .05, f, cx, al + oh - .027, -EP + .02, .002, .004); const v = new THREE.Mesh(new THREE.PlaneGeometry(ol, oh), M('#ffffff', .03, 0, { transparent: true, opacity: .07, clearcoat: 1, envMapIntensity: 1.6 })); v.position.set(cx, al + oh / 2, -EP + .045); v.userData.vitre = 1; w.add(v); }
      }
    }
    if (this.decoLum) for (const l of this.lum) { if (this.rond) { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(.23, .23, .05, 64), M('#f3f3f0', .4)), b = new THREE.Mesh(new THREE.CircleGeometry(.21, 64), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: lin('#fff3df'), emissiveIntensity: 3 })); b.rotation.x = Math.PI / 2; b.position.y = -.0256; g.add(a, b); g.position.copy(this.V(l[0], l[1], H - .025)); this.fixe.add(g); continue; } const g = modele({ forme: 'dalle', ref: '' }); g.rotation.x = Math.PI / 2; g.position.copy(this.V(l[0], l[1], H)); g.traverse(o => { o.castShadow = false; }); this.fixe.add(g); }
    if (this.opt.meubles) for (const f of arr(pc.meub)) { const e = emprise(f, pc), g = meuble(f, e.l, e.p, e.h, d.faces?.[f.id]); g.position.copy(this.V(e.x, e.y, e.z)); g.rotation.y = e.rot * Math.PI / 180; this.fixe.add(g); }
  }
  decorPhoto() {
    const { L, P, H } = this, m = () => new THREE.ShadowMaterial({ opacity: .4, depthWrite: false }); this.murs = {};
    for (const n of 'ABCD') { const { l, w } = this.mur(n), pl = new THREE.Mesh(new THREE.PlaneGeometry(l, H), m()); pl.position.y = H / 2; pl.receiveShadow = true; pl.userData.mur = n; w.add(pl); this.murs[n] = pl; }
    const c = new THREE.Mesh(new THREE.PlaneGeometry(L, P), m()); c.rotation.x = Math.PI / 2; c.position.y = H; c.receiveShadow = true; this.fixe.add(c);
  }
  viser() {
    const { img, pose } = this.photo; if (!this.fond_) { this.fond_ = document.createElement('canvas'); this.fond_.className = 'fondph'; this.el.prepend(this.fond_); } this.fond_.width = img.width; this.fond_.height = img.height; this.fond_.getContext('2d').drawImage(img, 0, 0);
    this.ctl.enabled = false; this.cam.fov = pose.fov; this.cam.updateProjectionMatrix(); this.cam.position.set(...pose.p); this.cam.rotation.set(pose.r[0], pose.r[1], pose.r[2], 'YXZ'); this.cam.updateMatrixWorld(); this.photo.e = this.dose();
  }
  /* exposition telle qu'une surface blanche éclairée par la scène vaille 0,8 */
  dose() { const { L, P, H } = this, T = this.d.eq.map(x => { const q = caler(x.e, this.pc, x.c), n = { A: [0, 1, 0], B: [-1, 0, 0], C: [0, -1, 0], D: [1, 0, 0], sol: [0, 0, 1] }[q.mur] || [0, 0, -1]; return n[2] ? { p: this.V(L / 2, .02, H * .6), n: this.V(L / 2, P / 2 + 1, 0) } : { p: this.V(q.x, q.y, q.z), n: this.V(L / 2 + n[0], P / 2 + n[1], n[2]) }; }); if (!T.length) return 1; let s = 0; for (const { p, n } of T) for (let j = 1; j <= 32; j++) for (let k = 0; k < 3; k++) { const l = this.source(k, j), d = l.p.sub(p), r = d.length(); s += l.i * Math.min(1, Math.max(0, d.dot(n) / r)) / Math.max(.06, r * r) / Math.PI; } return borne(.8 / (s / T.length / 32), .001, 50); }
  /* luminosité et teinte de la photo autour d'un point 3D, pour fondre le produit dans l'image */
  teinte(v) { const { img } = this.photo; this.px ??= (() => { const c = document.createElement('canvas'); c.width = 96; c.height = 72; const q = c.getContext('2d'); q.drawImage(img, 0, 0, 96, 72); return q.getImageData(0, 0, 96, 72).data; })(); const q = v.clone().project(this.cam); if (q.z > 1) return null; const X = Math.round((q.x + 1) * 48), Y = Math.round((1 - q.y) * 36), s = [0, 0, 0]; let n = 0; for (let y = Y - 5; y <= Y + 5; y++) for (let x = X - 5; x <= X + 5; x++) if (x >= 0 && y >= 0 && x < 96 && y < 72) { const i = (y * 96 + x) * 4; for (let k = 0; k < 3; k++) s[k] += this.px[i + k] / 255; n++; } if (!n) return null; const c = new THREE.Color(...s.map(a => a / n)).convertSRGBToLinear(), l = c.r * .2126 + c.g * .7152 + c.b * .0722, k = borne(.42 + l * .95, .25, 1.15), m = Math.max(.02, l); return new THREE.Color(k * (.7 + .3 * c.r / m), k * (.7 + .3 * c.g / m), k * (.7 + .3 * c.b / m)); }
  poser(x) {
    const { e, c, rep, sel } = x, q = caler(e, this.pc, c), G = modele(c); G.position.copy(this.V(q.x, q.y, q.z)); const n = { A: [0, 1], B: [-1, 0], C: [0, -1], D: [1, 0] }[q.mur];
    if (q.mur === 'plafond') { G.rotation.x = Math.PI / 2; if (e.vers && G.userData.tete) G.rotation.set(Math.PI / 2, 0, -Math.atan2(e.vers.x - q.x, e.vers.y - q.y), 'XYZ'); } else if (q.mur === 'sol') G.rotation.x = -Math.PI / 2; else G.rotation.y = { A: 0, B: -Math.PI / 2, C: Math.PI, D: Math.PI / 2 }[q.mur];
    if (n && e.vers && c.forme === 'tube' && G.userData.tete) { const a = Math.atan2(e.vers.x - q.x, e.vers.y - q.y) - Math.atan2(n[0], n[1]); G.userData.tete.rotation.order = 'YXZ'; G.userData.tete.rotation.y = borne(Math.atan2(Math.sin(a), Math.cos(a)), -1.2, 1.2); }
    if (this.photo) { this.viserFait ??= (this.viser(), 1); const t = this.teinte(G.position); G.traverse(o => { if (o.material?.color) { o.material.envMapIntensity = Math.min(1, o.material.envMapIntensity); if (t) { o.material.color.multiply(t); o.material.emissiveIntensity *= .6; } } }); }
    this.mob.add(G); const s = new THREE.Mesh(new THREE.SphereGeometry(Math.max(.16, Math.min(this.L, this.P) * .035), 8, 6), new THREE.MeshBasicMaterial({ visible: false })); s.position.copy(G.position); s.userData.id = e.id; s.userData.G = G; this.mob.add(s); this.pick.push(s);
    if (this.opt.reperes || sel) { const sv = [this.g, this.pick, this.opt.zones]; this.sur.add(this.etiq(rep, c, sel, q, n || [0, 0])); void sv; }
  }
  etiq(rep, c, sel, q, n) {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 72; const x = cv.getContext('2d'), col = LOTS[c.lot].c; x.fillStyle = sel ? '#111318' : col; x.beginPath(); x.arc(94, 36, 32, -Math.PI / 2, Math.PI / 2); x.arc(34, 36, 32, Math.PI / 2, -Math.PI / 2); x.closePath(); x.fill(); x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = !sel && c.lot === 'INT' ? '#111318' : '#fff'; x.font = '800 36px Figtree, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(rep, 64, 38);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true, sizeAttenuation: false })); s.scale.set(.062, .035, 1); const d = q.mur === 'plafond' ? -.26 : q.z > this.H - .45 ? -.3 : .24; s.position.copy(this.V(q.x + n[0] * .06, q.y + n[1] * .06, q.z + d)); return s;
  }
  /* goulottes ou tubes apparents, uniquement si c'est le mode de pose retenu */
  conduits(d) {
    if (!/^(gou|irl)$/.test(d.pose || '')) return; const e = d.pose === 'gou' ? .04 : .02, { L, P, H } = this, m = d.pose === 'gou' ? Kit.M('#f1f1ee', .4) : Kit.M('#c9cdd1', .45), vu = new Set(); if (this.photo) { const t = this.teinte(this.V(L / 2, .01, H * .7)); if (t) m.color.multiply(t); }
    const T = (a, b) => { const k = [...a, ...b].map(v => v.toFixed(1)).join(); if (vu.has(k)) return; vu.add(k); const s = b.map((v, i) => Math.abs(v - a[i])); if (Math.max(...s) < .03) return; const o = new THREE.Mesh(new THREE.BoxGeometry(s[0] + e, s[2] + e, s[1] + e), m); o.position.copy(this.V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)); o.castShadow = o.receiveShadow = true; this.mob.add(o); };
    for (const t of arr(d.traces)) { const h = H - e / 2, X = v => borne(v, e / 2, L - e / 2), Y = v => borne(v, e / 2, P - e / 2), a = t.a, b = t.b; if (a.z < h - .1) { if (a.dev) T([X(a.x), Y(a.y), a.z], [X(a.px), Y(a.py), a.z]); T([X(a.px ?? a.x), Y(a.py ?? a.y), a.z + (a.dev ? 0 : .05)], [X(a.px ?? a.x), Y(a.py ?? a.y), h]); } for (let i = 1; i < t.ch.length; i++) T([X(t.ch[i - 1][0]), Y(t.ch[i - 1][1]), h], [X(t.ch[i][0]), Y(t.ch[i][1]), h]); if (b.z < h - .1) { if (b.dev) T([X(b.x), Y(b.y), b.z], [X(b.px), Y(b.py), b.z]); T([X(b.px ?? b.x), Y(b.py ?? b.y), b.z + (b.dev ? 0 : .05)], [X(b.px ?? b.x), Y(b.py ?? b.y), h]); } }
  }
  bas(e) { super.bas(e); }
  bouge(e) { if (!this.drag) return; const s = this.murs; super.bouge(e); this.murs = s; }
  haut() { super.haut(); if (this.photo) this.ctl.enabled = false; }
  /* image finale, calcul complet sans bloquer l'écran */
  async image(d, w = 1500, h = 950, n = this.N, prep) {
    this.fige = true; cancelAnimationFrame(this.f); this.f = 0; if (d) { if (d.photo) { w = Math.min(1500, d.photo.img.width); h = Math.round(w * d.photo.img.height / d.photo.img.width); this.viserFait = 0; this.px = null; } this.photo = d.photo || null; this.pc = d.pc; this.cam.aspect = w / h; this.montre(d); } this.taille(w, h); prep?.(this); if (this.photo) this.viser(); this.i = 0; this.expo = 0;
    while (this.i < n) { const t = performance.now(); do this.passe(); while (this.i < n && performance.now() - t < 40); await new Promise(k => setTimeout(k)); if (this.mort) throw { code: 'cancelled' }; } const N = this.N; this.N = n; this.affiche(); this.affiche(); this.N = N;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); if (this.photo) q.drawImage(this.photo.img, 0, 0, w, h); q.drawImage(this.r.domElement, 0, 0, w, h); this.fige = false; return c.toDataURL('image/jpeg', .92);
  }
  fin() { this.mort = true; cancelAnimationFrame(this.f); this.vide(this.fixe); this.vide(this.mob); for (const t of [this.A, this.S, this.PT, this.env]) t?.dispose(); this.fond_?.remove(); super.fin(); }
}

/* Retrouve la position et la focale de l'appareil photo à partir des 4 angles d'un mur (hg, hd, bd, bg) */
function poseCamera(pc, mur, q, w, h) {
  const { L, P, H } = dims(pc), V = (x, y, z) => [x - L / 2, z, y - P / 2], [a, b] = { A: [[0, 0], [L, 0]], B: [[L, 0], [L, P]], C: [[L, P], [0, P]], D: [[0, P], [0, 0]] }[mur], X = [V(...a, H), V(...b, H), V(...b, 0), V(...a, 0)], asp = w / h, mx = Math.max(w, h), f0 = .75 * mx;
  const cam = new THREE.PerspectiveCamera(50, asp, .05, 100), v = new THREE.Vector3(), lum = p => { cam.fov = 2 * Math.atan(h / 2 / Math.exp(p[6])) * 180 / Math.PI; cam.position.set(p[0], p[1], p[2]); cam.rotation.set(p[4], p[3], p[5], 'YXZ'); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  const n = { A: [0, 1], B: [-1, 0], C: [0, -1], D: [1, 0] }[mur], cx = (a[0] + b[0]) / 2 - L / 2, cz = (a[1] + b[1]) / 2 - P / 2, yaw = { A: 0, B: -Math.PI / 2, C: Math.PI, D: Math.PI / 2 }[mur], tx = [n[1], -n[0]];
  const res = p => { lum(p); const r = []; for (let i = 0; i < 4; i++) { v.set(...X[i]).applyMatrix4(cam.matrixWorldInverse); if (v.z > -.05) { r.push(3, 3); continue; } v.applyMatrix4(cam.projectionMatrix); r.push(((v.x + 1) / 2 - q[i][0]) * w / mx, ((1 - v.y) / 2 - q[i][1]) * h / mx); } r.push((p[6] - Math.log(f0)) * .03, p[5] * .02, (p[1] - 1.5) * .004); return r; }, som = r => r.reduce((s, x) => s + x * x, 0);
  let top = null; const larg = 'AC'.includes(mur) ? L : P, ec = Math.max(.05, Math.hypot(q[1][0] - q[0][0], (q[1][1] - q[0][1]) * h / w)), D = f0 * larg / (ec * w);
  for (const s of [-.8, 0, .8]) for (const m of [1, .7]) {
    const px = cx + n[0] * D * m + tx[0] * s * D * .7, pz = cz + n[1] * D * m + tx[1] * s * D * .7; let p = [px, 1.5, pz, Math.atan2(px - cx, pz - cz), 0, 0, Math.log(f0)], r = res(p), e = som(r), l = 1e-3; if (s === 0) p[3] = yaw, r = res(p), e = som(r);
    for (let it = 0; it < 60; it++) { const J = p.map((x, k) => { const d = 1e-4, z = [...p]; z[k] += d; const u = res(z); return u.map((y, i) => (y - r[i]) / d); }), A = J.map((c, i) => J.map((g, j) => c.reduce((t, x, k) => t + x * g[k], 0))), B = J.map(c => -c.reduce((t, x, k) => t + x * r[k], 0)); for (let i = 0; i < 7; i++) A[i][i] *= 1 + l, A[i][i] += 1e-10; for (let i = 0; i < 7; i++) { let m = i; for (let k = i + 1; k < 7; k++) if (Math.abs(A[k][i]) > Math.abs(A[m][i])) m = k; [A[i], A[m]] = [A[m], A[i]]; [B[i], B[m]] = [B[m], B[i]]; for (let k = i + 1; k < 7; k++) { const g = A[k][i] / A[i][i]; for (let j = i; j < 7; j++) A[k][j] -= g * A[i][j]; B[k] -= g * B[i]; } } const dx = Array(7).fill(0); for (let i = 6; i >= 0; i--) { let t = B[i]; for (let j = i + 1; j < 7; j++) t -= A[i][j] * dx[j]; dx[i] = t / A[i][i]; } const z = p.map((x, i) => x + dx[i]), u = res(z), g = som(u); if (g < e) { const fini = e - g < 1e-12; p = z; r = u; e = g; l = Math.max(1e-7, l / 4); if (fini) break; } else { l *= 5; if (l > 1e6 || !Number.isFinite(g)) break; } }
    const err = Math.sqrt(som(r.slice(0, 8)) / 4), dev = (p[0] - cx) * n[0] + (p[2] - cz) * n[1] > .2; if (dev && (!top || e < top.e)) top = { p, e, err };
  }
  if (!top) return null; lum(top.p); return { p: top.p.slice(0, 3), r: [top.p[4], top.p[3], top.p[5]], fov: cam.fov, err: top.err, cam };
}
