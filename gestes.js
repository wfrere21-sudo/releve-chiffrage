/* Pilotage de la 3D à la main, devant la caméra avant. Détection : MediaPipe Hand Landmarker (Google, Apache 2.0), exécutée sur l'appareil : aucune image ne sort. */
const POSTURES = {
  ouverte: ['Main ouverte : pivoter', 'Bougez la main ouverte', 'Le visuel pivote avec elle'],
  pince: ['Pincé : zoom avant', 'Pincez pouce et index', 'Zoom avant tant que vous pincez'],
  ecart: ['Dépincé : zoom arrière', 'Écartez pouce et index, autres doigts repliés', 'Zoom arrière tant que l’écart est tenu'],
  poing: ['Poing fermé : glisser', 'Fermez le poing et déplacez-le', 'Le visuel glisse avec lui']
};
const MAIN = { ouverte: '<path d="M22 50V26m0-2V10a3 3 0 0 1 6 0v18m0-20V6a3 3 0 0 1 6 0v22m0-19a3 3 0 0 1 6 0v21m0-15a3 3 0 0 1 6 0v21c0 12-6 20-15 20-8 0-12-4-16-11L8 34a3.4 3.4 0 0 1 6-3l8 9"/>',
  pince: '<path d="M14 54V40c0-8 5-12 9-17l7-9a3.4 3.4 0 0 1 5 4l-5 9m-7 9 8-7a3.4 3.4 0 0 1 5 5l-6 6m2-3 8-1a4 4 0 0 1 1 8l-6 1m5-1h3a4 4 0 0 1 0 8h-6m4 0a4 4 0 0 1 0 7l-8 1"/><circle cx="37" cy="11" r="3" fill="currentColor"/>',
  ecart: '<path d="M16 54V40L9 30a3.4 3.4 0 0 1 6-3l8 9V8a3.4 3.4 0 0 1 7 0v20m0 0c4-3 8-1 8 3 4-2 7 0 7 4 4-1 6 1 6 5v4c0 6-4 10-10 10"/><path d="M6 20 18 8M7 13v7h7M18 15V8h-7" stroke-width="2"/>',
  poing: '<path d="M16 54V44l-4-8V26a4 4 0 0 1 8 0v-3a4 4 0 0 1 8 0v-1a4 4 0 0 1 8 0v2a4 4 0 0 1 8 0v14c0 5-2 8-4 10v6M20 26v8m8-11v11m8-10v10M12 36c6-2 14-2 20 0 3 1 3 6-1 6h-8"/>' };
const dessinMain = k => `<svg viewBox="0 0 56 60" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${MAIN[k]}</svg>`;

/* Lit la posture d'une main. w : 21 points 3D en mètres ; avant : posture précédente, pour éviter le papillotement aux limites */
function posture(w, avant) {
  const d = (a, b) => Math.hypot(w[a].x - w[b].x, w[a].y - w[b].y, w[a].z - w[b].z), t = d(0, 9) || 1e-3;
  const plie = (bout, art, base) => d(bout, 0) < d(art, 0) * 1.04 || d(bout, base) < t * .5, n = [[12, 10, 9], [16, 14, 13], [20, 18, 17]].filter(x => plie(...x)).length, index = plie(8, 6, 5), e = d(4, 8) / t;
  if (index && n === 3) return 'poing';
  if (e < (avant === 'pince' ? .42 : .3) && !(index && n >= 2)) return 'pince';
  if (n >= 2 && !index) return e > (avant === 'ecart' ? .6 : .75) ? 'ecart' : null;
  return n <= 1 && !index ? 'ouverte' : null;
}
const Gestes = {
  actif: false, mots: { NotAllowedError: 'L’accès à la caméra est refusé. Autorisez-la dans les réglages du navigateur.', NotFoundError: 'Aucune caméra avant trouvée.', NotReadableError: 'La caméra est déjà utilisée par une autre application.' },
  possible: () => !!(navigator.mediaDevices?.getUserMedia && window.WebAssembly && window.DecompressionStream),
  async binaire(u) { const r = await fetch(u); if (!r.ok) throw Error(u); const b = Uint8Array.from(atob((await r.json()).gz), c => c.charCodeAt(0)); return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); },
  moteur() {
    return this.pret ??= (async () => {
      const [V, wasm, modele] = await Promise.all([import('./gestes/vision.js'), this.binaire('gestes/moteur.json'), this.binaire('gestes/main.json')]), nom = 'gestes/moteur.wasm', f0 = window.fetch;
      window.fetch = (u, o) => String(u?.url || u).endsWith(nom) ? Promise.resolve(new Response(wasm, { headers: { 'Content-Type': 'application/wasm' } })) : f0.call(window, u, o);
      try { return await V.HandLandmarker.createFromOptions({ wasmLoaderPath: new URL('gestes/moteur.js', document.baseURI).href, wasmBinaryPath: new URL(nom, document.baseURI).href }, { baseOptions: { modelAssetBuffer: modele, delegate: 'CPU' }, runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: .6, minTrackingConfidence: .6 }); } finally { window.fetch = f0; }
    })().catch(e => { this.pret = null; throw e; });
  },
  dit(t) { const e = $('#gestes p'); if (e && e.textContent !== t) e.textContent = t; },
  async demarrer() {
    if (this.actif) return; this.actif = true; const tour = this.tour = {}; this.k = null; this.n = 0; this.c = null; this.perdu = 0;
    document.body.insertAdjacentHTML('beforeend', '<div id="gestes" role="region" aria-label="Contrôle par gestes"><video playsinline muted autoplay></video><p role="status">Préparation de la caméra</p><button data-a="aideGestes" aria-label="Voir les gestes">?</button><button data-a="gestes" aria-label="Arrêter les gestes">&times;</button></div>'); this.bouton();
    try {
      const v = $('#gestes video'), f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 30 } }, audio: false }); if (this.tour !== tour) return f.getTracks().forEach(t => t.stop());
      this.flux = f; v.srcObject = f; await v.play().catch(() => {}); this.dit('Chargement de la détection'); const m = await this.moteur(); if (this.tour !== tour) return; this.dit('Montrez une main à la caméra');
      let vu = -1, av = performance.now(); const pas = () => { if (this.tour !== tour) return; requestAnimationFrame(pas); if (v.currentTime === vu || v.readyState < 2 || document.hidden) return; vu = v.currentTime; const t = performance.now(), r = m.detectForVideo(v, t); this.image(r.landmarks[0], r.worldLandmarks[0], v.videoWidth / v.videoHeight || 1, Math.min(.12, (t - av) / 1000)); av = t; }; pas();
    } catch (e) { console.warn(e); if (this.tour !== tour) return; this.arreter(); toast(this.mots[e?.name] || 'Le contrôle par gestes n’a pas pu démarrer sur cet appareil.'); }
  },
  arreter() { this.tour = null; this.actif = false; this.flux?.getTracks().forEach(t => t.stop()); this.flux = null; $('#gestes')?.remove(); this.bouton(); this.finGeste(); },
  bouton() { document.querySelectorAll('.barre [data-a=gestes]').forEach(b => b.setAttribute('aria-pressed', this.actif)); },
  finGeste() { if (this.bouge) { this.bouge = false; if (typeof maq !== 'undefined' && maq?.ctl) maq.ctl.dispatchEvent({ type: 'end' }); } },
  /* Une image de la caméra : posture confirmée sur trois images, puis mouvement lissé du centre de la paume */
  image(l, w, ar, dt) {
    if (!l) { if (++this.perdu > 6) { this.k = null; this.c = null; this.finGeste(); this.dit('Montrez une main à la caméra'); } return; } this.perdu = 0;
    const k = posture(w, this.k); if (k === this.k) this.n = 0; else { this.q === k ? this.n++ : (this.q = k, this.n = 1); if (this.n < 3) { this.c = null; return; } this.k = k; this.n = 0; this.c = null; this.finGeste(); }
    this.dit(k ? POSTURES[k][0] : 'Geste non reconnu'); let x = 0, y = 0; for (const i of [0, 5, 9, 13, 17]) { x += (1 - l[i].x) / 5; y += l[i].y / ar / 5; }
    if (!this.c) { this.c = [x, y]; return; } const f = .45, nx = this.c[0] + (x - this.c[0]) * f, ny = this.c[1] + (y - this.c[1]) * f, dx = nx - this.c[0], dy = ny - this.c[1]; this.c = [nx, ny]; const net = Math.hypot(dx, dy) > .0012;
    if (!k || typeof maq === 'undefined' || !maq?.geste || k !== 'pince' && k !== 'ecart' && !net) return; this.bouge = true; maq.geste(k, dx, dy, dt);
  }
};
/* Action sur les vues 3D : dx et dy en fraction de la largeur de l'image de la caméra */
Maquette.prototype.geste = function (k, dx, dy, dt) {
  const c = this.cam, t = this.ctl.target, o = c.position.clone().sub(t); this.touche = true;
  if (k === 'ouverte') { const s = new THREE.Spherical().setFromVector3(o); s.theta -= dx * 6; s.phi = borne(s.phi - dy * 4.5, .05, 1.54); c.position.copy(t).add(o.setFromSpherical(s)); }
  else if (k === 'poing') { const e = o.length() * 1.7, v = new THREE.Vector3().setFromMatrixColumn(c.matrix, 0).multiplyScalar(-dx * e).addScaledVector(new THREE.Vector3().setFromMatrixColumn(c.matrix, 1), dy * e), r = Math.max(this.L, this.P, 3); v.add(t); v.set(borne(v.x, -r, r), borne(v.y, -r, r), borne(v.z, -r, r)); c.position.add(v.clone().sub(t)); t.copy(v); }
  else { const r = Math.max(this.L, this.P, this.H); o.setLength(borne(o.length() * Math.exp((k === 'pince' ? -1 : 1) * dt * 1.1), .8, r * 5)); c.position.copy(t).add(o); }
  this.ctl.update(); this.dess();
};
Rendu.prototype.geste = function (k, dx, dy, dt) {
  if (this.photo) return; const c = this.cam, t = this.ctl.target, z = c.fov / 60;
  if (k === 'pince' || k === 'ecart') { masquerCliche(); return this.zoom(Math.exp((k === 'pince' ? -1 : 1) * dt * .9)); }
  const d = t.clone().sub(c.position).normalize();
  if (k === 'ouverte') { const s = new THREE.Spherical().setFromVector3(d); s.theta += dx * 3.4 * z; s.phi = borne(s.phi - dy * 2.6 * z, .06, Math.PI - .06); d.setFromSpherical(s); }
  else { const p = c.position, e = 5 * z; p.addScaledVector(new THREE.Vector3().setFromMatrixColumn(c.matrix, 0), -dx * e).addScaledVector(new THREE.Vector3().setFromMatrixColumn(c.matrix, 1), dy * e); p.set(borne(p.x, -this.L / 2 + .3, this.L / 2 - .3), borne(p.y, .4, this.H - .25), borne(p.z, -this.P / 2 + .3, this.P / 2 - .3)); }
  t.copy(c.position).addScaledVector(d, .02); this.ctl.update(); masquerCliche(); this.dess();
};
const aideGestes = () => dlg(`<h2>Piloter le visuel à la main</h2><p>Placez une main devant la caméra avant, à 30 ou 60 cm, bien éclairée.</p><ul class="gst">${Object.keys(POSTURES).map(k => `<li>${dessinMain(k)}<span><b>${POSTURES[k][1]}</b><br>${POSTURES[k][2]}</span></li>`).join('')}</ul><p><small>L'image est analysée sur votre appareil. Rien n'est enregistré ni envoyé.</small></p><button class="fort" data-a="okGestes">${Gestes.actif ? 'Continuer' : 'Activer la caméra'}</button> <button data-a="ferme">Fermer</button>`);
document.addEventListener('visibilitychange', () => { if (document.hidden && Gestes.actif) Gestes.arreter(); });
