/* Matières scannées et mobilier modélisé (crédits et licences : écran Réglages).
   MAT : m = côté réel de la texture en mètres, moy = couleur moyenne linéaire, t = part de teinte reprise du relevé. */
const MAT = {
  peint: { m: 2.4, moy: [.8, .8, .8], t: 1 }, moquette: { m: 1.2, moy: [.38, .38, .38], t: 1 }, beton: { m: 2.6, moy: [.45, .45, .45], t: 1 }, dalles60: { m: 3.6, moy: [.74, .74, .74], t: 0 },
  brique: { m: 2, moy: [.725, .684, .657], t: 1 }, tissu: { m: .35, moy: [.6, .6, .6], t: 1 }, metal: { m: .6, moy: [.55, .55, .55], t: 1 }, parquet: { m: 1.44, moy: [.367, .184, .089], t: .8 }, chevron: { m: 1.5, moy: [.294, .164, .075], t: .8 },
  carrelage: { m: 1.2, moy: [.48, .48, .48], t: 1 }, tomette: { m: 1.5, moy: [.249, .183, .13], t: .6 }, bois: { m: 1.2, moy: [.279, .193, .124], t: .85 }, noyer: { m: 1.2, moy: [.255, .143, .082], t: .85 }
};
const Matieres = {
  img: new Map(), obj: new Map(), communs: new Map(),
  /* Texture ou forme partagée : chargée une seule fois en mémoire graphique, quel que soit le nombre d'objets qui l'emploient. Les reconstructions n'y touchent pas, liberer() la rend quand une vue se ferme. */
  commun(k, f) { let o = this.communs.get(k); if (!o) { o = f(); if (!o) return null; const d = o.dispose; o.libere = () => d.call(o); o.dispose = () => {}; this.communs.set(k, o); } return o; },
  liberer() { for (const o of this.communs.values()) o.libere(); this.communs.clear(); },
  image(u) { if (!this.img.has(u)) this.img.set(u, new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; }).then(i => { this.img.set(u, i); return i; })); return this.img.get(u); },
  pret(k) { const i = this.img.get(`mat/${k}_c.webp`); return i instanceof Image; },
  async charger(pc) {
    const k = new Set(['peint', 'tissu', 'bois', 'metal', this.sol(pc), this.plaf(pc), this.mur(pc)]), o = new Set(); k.add('noyer');
    for (const f of arr(pc.meub)) { for (const n of modelesDe(f)) o.add(n); if (typeDe(f) === 'cadre') o.add('cadre'); }
    await Promise.all([...[...k].flatMap(m => ['c', 'n', 'r'].map(s => this.image(`mat/${m}_${s}.webp`))), this.image('mat/dehors.webp'), ...[...o].map(n => this.objet(n))]);
  },
  sol(pc) { const v = (pc.revet || '').toLowerCase(); return /chevron|point de hongrie|b[âa]ton/.test(v) ? 'chevron' : /parquet|bois|strat|vinyl|pvc|lame/.test(v) ? 'parquet' : /moquette|tapis/.test(v) ? 'moquette' : /tomette|terre cuite/.test(v) ? 'tomette' : /b[ée]ton|chape|r[ée]sine|ciment|lino/.test(v) ? 'beton' : 'carrelage'; },
  plaf(pc) { const v = (pc.plaf || '').toLowerCase(); return /dalle|60|faux/.test(v) || !v ? 'dalles60' : /b[ée]ton|brut/.test(v) ? 'beton' : 'peint'; },
  mur(pc) { return /brique/.test((arr(pc.obs).join(' ') + ' ' + (pc.note || '')).toLowerCase()) ? 'brique' : 'peint'; },
  tex(u, l, h, m, srgb) { const i = this.img.get(u); if (!(i instanceof Image)) return null; return this.commun(`${u}|${(l / m).toFixed(3)}|${(h / m).toFixed(3)}|${srgb ? 1 : 0}`, () => { const t = new THREE.Texture(i); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(l / m, h / m); t.anisotropy = 8; if (srgb) t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t; }); },
  /* l, h : dimensions couvertes par les UV 0..1 ; laisser 1, 1 quand les UV sont déjà en mètres */
  faire(k, coul, l = 1, h = 1, o = {}) {
    const d = MAT[k], b = `mat/${k}_`, map = this.tex(b + 'c.webp', l, h, d.m, 1); if (!map) return null; const c = lin(coul), f = ['r', 'g', 'b'].map((q, i) => borne((d.moy[i] * (1 - d.t) + c[q] * d.t) / d.moy[i], .02, 2.4)), { relief = 1, ...r } = o;
    const m = new THREE.MeshPhysicalMaterial({ map, normalMap: this.tex(b + 'n.webp', l, h, d.m), roughnessMap: this.tex(b + 'r.webp', l, h, d.m), roughness: 1, metalness: k === 'metal' ? .9 : 0, envMapIntensity: .6, ...r }); m.color.setRGB(...f); m.normalScale.set(relief, relief); return m;
  },
  async objet(n) {
    if (!this.obj.has(n)) this.obj.set(n, (async () => { try {
      const j = await (await fetch(`objets/${n}.json`)).json(), oc = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, [a, b] = j.b;
      for (const m of j.ms) { const p = new Uint16Array(oc(m.p)), q = new Float32Array(p.length), N = new Int8Array(oc(m.n)); for (let i = 0; i < p.length; i++) q[i] = a[i % 3] + p[i] / 65535 * (b[i % 3] - a[i % 3]); m.q = q; m.no = Float32Array.from(N, v => v / 127); m.uv = new Float32Array(oc(m.u)); m.ix = new Uint16Array(oc(m.i)); }
      await Promise.all(j.ms.flatMap(m => ['ct', 'nt', 'rt'].filter(k => m.mt[k]).map(k => this.image(`objets/${m.mt[k]}.webp`)))); this.obj.set(n, j); return j; } catch (e) { console.warn(e); this.obj.set(n, null); return null; } })());
    return this.obj.get(n);
  },
  /* Reconstruit un meuble modélisé dans la boîte l x p x h relevée ; mult : teinte éventuelle */
  poser(n, l, p, h, droit, ry = 0) {
    const j = this.obj.get(n); if (!j?.ms) return null; const g = new THREE.Group(), [a, b] = j.b, D = b.map((v, i) => v - a[i]), tourne = !droit && (p > l * 1.15) !== (D[2] > D[0] * 1.15), quart = droit && Math.abs(Math.sin(ry)) > .7, [X, Z] = tourne || quart ? [p, l] : [l, p], q = new THREE.Group();
    for (const [mi, m] of j.ms.entries()) { const G = this.commun(`forme|${n}|${mi}`, () => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(m.q, 3)); G.setAttribute('normal', new THREE.BufferAttribute(m.no, 3)); G.setAttribute('uv', new THREE.BufferAttribute(m.uv, 2)); G.setIndex(new THREE.BufferAttribute(m.ix, 1)); return G; }); const T = (k, s) => { const i = m.mt[k] && this.img.get(`objets/${m.mt[k]}.webp`); if (!(i instanceof Image)) return null; return this.commun(`objet|${m.mt[k]}|${s ? 1 : 0}`, () => { const t = new THREE.Texture(i); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; t.anisotropy = 4; if (s) t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t; }); }, r = T('rt');
      const M = new THREE.MeshPhysicalMaterial({ map: T('ct', 1), normalMap: T('nt'), roughnessMap: r, metalnessMap: r, roughness: m.mt.r, metalness: r ? m.mt.m : 0, envMapIntensity: .7, ...(m.mt.a === 1 ? { alphaTest: .5, side: THREE.DoubleSide } : m.mt.a === 2 ? { transparent: true, opacity: .25 } : {}) }); M.color.setRGB(...m.mt.c.slice(0, 3)); const o = new THREE.Mesh(G, M); o.castShadow = o.receiveShadow = true; q.add(o); }
    q.scale.set(borne(X / D[0], .3, 3), borne(h / D[1], .3, 3), borne(Z / D[2], .3, 3)); q.position.set(-(a[0] + b[0]) / 2 * q.scale.x, -a[1] * q.scale.y, -(a[2] + b[2]) / 2 * q.scale.z); g.add(q); const w = new THREE.Group(); if (tourne) g.rotation.y = Math.PI / 2; if (ry) g.rotation.y = ry; w.add(g); return w;
  }
};
