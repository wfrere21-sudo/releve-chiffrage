/* Dossier de plans : folios A3 (420 x 297 mm), mêmes primitives pour l'écran (SVG), le PDF et le DXF. Trait noir, cartouche, cadre repéré. */
const TR = { d: [2, 1.2], m: [6, 1.2, .8, 1.2] }, NOIR = '#000000';
const larg = (s, z) => { let w = 0; for (const c of String(s)) w += /[A-ZÀ-ÝMW@%]/.test(c) ? .69 : /[iljt.,:;'| ()\-/]/.test(c) ? .31 : .54; return w * z; };
const coupe = (s, z, w) => { s = String(s ?? ''); if (larg(s, z) <= w) return s; while (s.length > 1 && larg(s + '...', z) > w) s = s.slice(0, -1); return s.trimEnd() + '...'; };
const lignesT = (s, z, w, n = 9) => { const o = []; let l = ''; for (const m of String(s ?? '').split(/\s+/)) { if (l && larg(l + ' ' + m, z) > w) { o.push(l); l = m; } else l = l ? l + ' ' + m : m; } if (l) o.push(l); if (o.length > n) { o.length = n; o[n - 1] = coupe(o[n - 1] + '....', z, w - z); } return o.map(x => coupe(x, z, w)); };
class Planche {
  constructor(titre, sous = '', ech = 'Sans') { this.titre = titre; this.sous = sous; this.ech = ech; this.o = []; this.W = 420; this.H = 297; }
  l(a, b, c, d, e = .25, t, k = NOIR) { this.o.push(['l', a, b, c, d, e, t, k]); }
  p(pts, e, t, k) { for (let i = 1; i < pts.length; i++) this.l(...pts[i - 1], ...pts[i], e, t, k); }
  r(x, y, w, h, e = .25, t, f) { if (f) this.f([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], f); if (e) this.p([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], e, t); }
  c(x, y, r, e = .25, f) { this.o.push(['c', x, y, r, e, f]); }
  a(x, y, r, d, g, e = .25, t) { const n = Math.max(6, Math.ceil(Math.abs(g - d) / 12)), P = []; for (let i = 0; i <= n; i++) { const q = (d + (g - d) * i / n) * Math.PI / 180; P.push([x + r * Math.cos(q), y + r * Math.sin(q)]); } this.p(P, e, t); }
  f(pts, k = NOIR) { this.o.push(['f', pts, k]); }
  t(s, x, y, o = {}) { s = String(s ?? ''); const z = o.s || 2.5; if (o.w) s = coupe(s, z, o.w); if (s) this.o.push(['t', s, x, y, { ...o, s: z }]); }
  tt(s, x, y, w, o = {}) { const z = o.s || 2.5, L = lignesT(s, z, w, o.n); L.forEach((q, i) => this.t(q, x, y + i * z * 1.35, o)); return y + L.length * z * 1.35; }
  borne(x, y, s, o = {}) { this.c(x, y, .9, .25, '#ffffff'); if (s) this.t(s, x + (o.dx ?? 1.6), y + (o.dy ?? .8), { s: 2, ...o }); }
  svg() {
    const n = v => +v.toFixed(2), g = new Map(); let h = ''; const vide = () => { for (const [k, d] of g) { const [e, t, c] = k.split('|'); h += `<path d="${d}" stroke="${c}" stroke-width="${e}"${TR[t] ? ` stroke-dasharray="${TR[t].join(' ')}"` : ''}/>`; } g.clear(); };
    for (const q of this.o) { if (q[0] === 'l') { const k = `${q[5]}|${q[6] || ''}|${q[7]}`; g.set(k, (g.get(k) || '') + `M${n(q[1])} ${n(q[2])}L${n(q[3])} ${n(q[4])}`); continue; } vide(); if (q[0] === 'c') h += `<circle cx="${n(q[1])}" cy="${n(q[2])}" r="${q[3]}" stroke="#000" stroke-width="${q[4]}" fill="${q[5] || 'none'}"/>`; else if (q[0] === 'f') h += `<path d="M${q[1].map(p => p.map(n).join(' ')).join('L')}Z" fill="${q[2]}"/>`; else { const o = q[4]; h += `<text x="${n(q[2])}" y="${n(q[3])}" font-size="${o.s}"${o.b ? ' font-weight="700"' : ''}${o.a ? ` text-anchor="${o.a === 'm' ? 'middle' : 'end'}"` : ''}${o.r ? ` transform="rotate(${o.r} ${n(q[2])} ${n(q[3])})"` : ''}>${esc(q[1])}</text>`; } }
    vide(); return `<svg viewBox="0 0 420 297" role="img" aria-label="${esc(this.titre)}" font-family="Arial,Helvetica,sans-serif" fill="none" stroke-linecap="round"><rect width="420" height="297" fill="#fff"/><g>${h.replace(/<text/g, '<text fill="#000"')}</g></svg>`;
  }
  pdf(D) {
    for (const q of this.o) {
      if (q[0] === 'l') { D.setDrawColor(q[7]); D.setLineWidth(q[5]); D.setLineDashPattern(TR[q[6]] || [], 0); D.line(q[1], q[2], q[3], q[4]); }
      else if (q[0] === 'c') { D.setLineDashPattern([], 0); D.setDrawColor(NOIR); D.setLineWidth(q[4]); if (q[5]) D.setFillColor(q[5]); D.circle(q[1], q[2], q[3], q[5] ? 'FD' : 'S'); }
      else if (q[0] === 'f') { D.setFillColor(q[2]); const P = q[1]; D.lines(P.slice(1).map((p, i) => [p[0] - P[i][0], p[1] - P[i][1]]), P[0][0], P[0][1], [1, 1], 'F', true); }
      else { const o = q[4]; D.setFont('helvetica', o.b ? 'bold' : 'normal'); D.setFontSize(o.s / .3528); D.setTextColor(NOIR); const s = propre(q[1]); let x = q[2], y = q[3]; if (o.a) { const w = D.getTextWidth(s) * (o.a === 'm' ? .5 : 1), r = (o.r || 0) * Math.PI / 180; x -= w * Math.cos(r); y -= w * Math.sin(r); } D.text(s, x, y, o.r ? { angle: -o.r } : {}); }
    } D.setLineDashPattern([], 0);
  }
  /* DXF R12 en millimètres, un calque par nature de trait */
  dxf() {
    const H = this.H, o = [], g = (...a) => { for (let i = 0; i < a.length; i += 2) o.push(a[i], typeof a[i + 1] === 'number' && a[i] >= 10 && a[i] < 60 ? a[i + 1].toFixed(4) : a[i + 1]); }, cal = e => e >= .5 ? 'TRAIT_FORT' : e >= .35 ? 'TRAIT_MOYEN' : 'TRAIT_FIN', RVB = { '#c00000': 1, '#0050c8': 5, '#008a3c': 3, '#c9a000': 2, '#d86a00': 30, '#7a4a22': 34, '#808080': 8, '#ffffff': 7 };
    g(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$DWGCODEPAGE', 3, 'ANSI_1252', 9, '$EXTMIN', 10, 0, 20, 0, 9, '$EXTMAX', 10, 420, 20, 297, 9, '$LIMMIN', 10, 0, 20, 0, 9, '$LIMMAX', 10, 420, 20, 297, 0, 'ENDSEC', 0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LTYPE', 70, 3);
    g(0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Continu', 72, 65, 73, 0, 40, 0); for (const [k, n, d] of [['d', 'INTERROMPU', 'Interrompu'], ['m', 'MIXTE', 'Mixte']]) { const t = TR[k]; g(0, 'LTYPE', 2, n, 70, 0, 3, d, 72, 65, 73, t.length, 40, t.reduce((a, b) => a + b)); t.forEach((v, i) => g(49, i % 2 ? -v : v)); }
    g(0, 'ENDTAB', 0, 'TABLE', 2, 'LAYER', 70, 5); for (const [n, c] of [['0', 7], ['TRAIT_FORT', 7], ['TRAIT_MOYEN', 7], ['TRAIT_FIN', 7], ['TEXTE', 7], ['REMPLISSAGE', 8]]) g(0, 'LAYER', 2, n, 70, 0, 62, c, 6, 'CONTINUOUS'); g(0, 'ENDTAB', 0, 'TABLE', 2, 'STYLE', 70, 1, 0, 'STYLE', 2, 'STANDARD', 70, 0, 40, 0, 41, .9, 50, 0, 71, 0, 42, 2.5, 3, 'txt', 4, '', 0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
    for (const q of this.o) {
      if (q[0] === 'l') { g(0, 'LINE', 8, cal(q[5])); if (q[6]) g(6, q[6] === 'd' ? 'INTERROMPU' : 'MIXTE'); if (RVB[q[7]]) g(62, RVB[q[7]]); g(10, q[1], 20, H - q[2], 11, q[3], 21, H - q[4]); }
      else if (q[0] === 'c') g(0, 'CIRCLE', 8, cal(q[4]), 10, q[1], 20, H - q[2], 40, q[3]);
      else if (q[0] === 'f') { if (q[2] === '#ffffff') continue; const P = q[1]; for (let i = 1; i < P.length - 1; i++) { const a = P[0], b = P[i], c = P[i + 1]; g(0, 'SOLID', 8, q[2] === NOIR ? 'TRAIT_FORT' : 'REMPLISSAGE', 10, a[0], 20, H - a[1], 11, b[0], 21, H - b[1], 12, c[0], 22, H - c[1], 13, c[0], 23, H - c[1]); } }
      else { const t = q[4]; g(0, 'TEXT', 8, 'TEXTE', 10, q[2], 20, H - q[3], 40, t.s * .72, 1, propre(q[1]), 50, -(t.r || 0), 7, 'STANDARD'); if (t.a) g(72, t.a === 'm' ? 1 : 2, 11, q[2], 21, H - q[3]); }
    }
    g(0, 'ENDSEC', 0, 'EOF'); const s = o.join('\r\n') + '\r\n', u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s[i] === '€' ? 128 : s.charCodeAt(i); return u;
  }
}
const propre = s => String(s ?? '').replace(/[\u202f\u00a0]/g, ' ').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/œ/g, 'oe').replace(/…/g, '...').replace(/Ω/g, 'ohms').replace(/[^\x20-\xff€\n]/g, '-');
const TETES = { VID: /^NVR/, INT: /^INT-CEN/, INC: /^INC-(T4|2B|ECS)/, CTL: /^CTL-UTL/, VDI: /^VDI-BAI/, BT: /^BT-TAB/ };

/* Relevé des liaisons : un repère de câble par tenant / aboutissant */
function liaisons(p, cat) {
  const rep = reperes(p, cat), eq = arr(p.sol?.eq), n = {}, out = [];
  p.pieces.forEach((pc, i) => { for (const s of traces(p, cat, i)) { const e = eq.find(x => x.id === s.e), c = cat.get(e.ref), k = c.lot, t = s.t ? eq.find(x => x.id === s.t) : teteDe(eq, s.cab, k); n[k] = (n[k] || 0) + 1; out.push({ rc: `W-${LOTS[k].l}${String(n[k]).padStart(2, '0')}`, lot: k, de: t ? rep[t.id] : 'Existant', deNom: t ? cat.get(t.ref).nom : k === 'BT' ? 'Tableau existant' : 'Répartiteur existant', a: rep[e.id], aNom: c.nom, piece: pc.nom, cab: s.cab, cabNom: cat.get(s.cab)?.nom || s.cab, m: Math.ceil(s.m + s.ext), id: e.id, tete: t?.id, suite: !!s.suite, ref: e.ref }); } });
  return out;
}
const lotsPresents = (p, cat) => LOT_IDS.filter(l => arr(p.sol?.eq).some(e => cat.get(e.ref)?.lot === l));
const enLignes = L => { const o = []; for (const x of L) x.suite && o.length ? o[o.length - 1].push(x) : o.push([x]); return o; };
const paquets = (l, n) => { const o = []; for (let i = 0; i < l.length; i += n) o.push(l.slice(i, i + n)); return o; };
const CABC = { 'C-CAT6': ['Cat 6 F/UTP 4P', 8], 'C-ALA': ['Alarme 6x0,22', 6], 'C-SYT': ['SYT1 1P 8/10', 2], 'C-CR1': ['CR1-C1 2x1,5', 2], 'C-3G15': ['R2V 3G1,5', 3], 'C-3G25': ['R2V 3G2,5', 3], 'C-3G10': ['R2V 3G10', 3] };
const cabC = c => CABC[c] || [c, 0], zonesInt = p => new Map(p.sol.eq.filter(e => /^INT-(?!CEN|CLA|EXT|SI)/.test(e.ref)).map((e, i) => [e.id, i + 1]));

/* --- Symboles, centrés sur (x, y), encombrement 9 x 9 mm --- */
const SYMB = [
  [/^CAM-(DOM|PANO)/, 'Caméra dôme', (s, u) => { s.l(...u(-4.5, -1.5), ...u(4.5, -1.5), .35); s.a(...u(0, -1.5), u.k * 3.6, 0, 180, .35); s.c(...u(0, .1), u.k * 1, .25); }],
  [/^CAM/, 'Caméra tube ou PTZ', (s, u) => { s.r(...u(-4.5, -2.2), u.k * 6, u.k * 4.4, .35); s.p([u(1.5, -1), u(4.5, -2.6), u(4.5, 2.6), u(1.5, 1)], .35); }],
  [/^NVR/, 'Enregistreur réseau', 'NVR'], [/^VID-ECR/, 'Moniteur', (s, u) => { s.r(...u(-4.5, -3.5), u.k * 9, u.k * 6, .35); s.l(...u(-2, 4), ...u(2, 4), .35); s.l(...u(0, 2.5), ...u(0, 4), .25); }],
  [/^(VID-PAN|INC-PLN)/, 'Panneau ou affichage', 'i'], [/^INT-CEN/, 'Centrale intrusion', 'CI'], [/^INT-EXT/, 'Module extension', 'EXT'],
  [/^INT-CLA/, 'Clavier', (s, u) => { s.r(...u(-3.5, -4.5), u.k * 7, u.k * 9, .35); s.r(...u(-2.5, -3.6), u.k * 5, u.k * 2, .25); for (let i = 0; i < 9; i++) s.c(...u(-1.8 + (i % 3) * 1.8, .2 + Math.floor(i / 3) * 1.5), u.k * .4, .2); }],
  [/^INT-IRP/, 'Détecteur infrarouge', (s, u) => { boiteS(s, u, 'IR'); s.p([u(-4.5, -4.5), u(0, -1.6), u(4.5, -4.5)], .25); }, 1], [/^INT-DT/, 'Détecteur double technologie', (s, u) => { boiteS(s, u, 'DT'); s.p([u(-4.5, -4.5), u(0, -1.6), u(4.5, -4.5)], .25); }, 1],
  [/^INT-CO/, "Contact d'ouverture", (s, u) => { s.r(...u(-4.5, -2), u.k * 4, u.k * 4, .35); s.r(...u(.5, -2), u.k * 4, u.k * 4, .35, '', NOIR); }], [/^INT-BRI/, 'Détecteur bris de vitre', 'BV'],
  [/^(INT-SI|INC-DS)/, 'Sirène ou diffuseur sonore', (s, u) => { s.r(...u(-4.5, -4.5), u.k * 9, u.k * 9, .35); s.r(...u(-3, -1.2), u.k * 2, u.k * 2.4, .25); s.p([u(-1, -1.2), u(2.8, -3.2), u(2.8, 3.2), u(-1, 1.2)], .25); }],
  [/^INC-(T4|2B)/, "Tableau d'alarme incendie", 'TAI'], [/^INC-ECS/, 'Équipement de contrôle et signalisation', 'ECS'],
  [/^INC-DM/, 'Déclencheur manuel', (s, u) => { s.r(...u(-4.5, -4.5), u.k * 9, u.k * 9, .35); s.c(...u(0, 0), u.k * 2.6, .35); s.c(...u(0, 0), u.k * 1, .2, NOIR); }],
  [/^INC-(DF|DAAF)/, 'Détecteur de fumée', (s, u) => { s.r(...u(-4.5, -4.5), u.k * 9, u.k * 9, .35); s.p([u(.6, -3), u(-1.6, -.8), u(1.6, .8), u(-.6, 3)], .35); }], [/^INC-DTV/, 'Détecteur de chaleur', (s, u) => { s.r(...u(-4.5, -4.5), u.k * 9, u.k * 9, .35); s.l(...u(0, -3), ...u(0, 1), .35); s.c(...u(0, 2), u.k * 1, .25, NOIR); }],
  [/^INC-IA/, "Indicateur d'action", (s, u) => { s.c(...u(0, 0), u.k * 3.6, .35); s.l(...u(-2.5, -2.5), ...u(2.5, 2.5)); s.l(...u(-2.5, 2.5), ...u(2.5, -2.5)); }], [/^INC-VEN/, 'Ventouse DAS', 'DAS'], [/^INC-EXT/, 'Extincteur', (s, u) => { s.f([u(-3.5, 4), u(3.5, 4), u(0, -4)]); }],
  [/^CTL-UTL/, 'Contrôleur de portes', 'UTL'], [/^CTL-LEC/, 'Lecteur de badge', (s, u) => { s.r(...u(-3, -4.5), u.k * 6, u.k * 9, .35); for (const r of [1.2, 2.2, 3.2]) s.a(...u(-1.5, 0), u.k * r, -45, 45, .25); }], [/^CTL-VEN/, 'Ventouse', 'VT'], [/^CTL-GAC/, 'Gâche électrique', 'GE'],
  [/^CTL-BP/, 'Bouton de sortie', (s, u) => { s.c(...u(0, 0), u.k * 4, .35); s.c(...u(0, 0), u.k * 1.8, .25); }], [/^CTL-BBG/, 'Déclencheur vert', (s, u) => { s.r(...u(-4.5, -4.5), u.k * 9, u.k * 9, .35); s.c(...u(0, 0), u.k * 2.6, .35); s.t('S', ...u(0, 1), { s: 2.8 * u.k, a: 'm' }); }], [/^CTL-VIS/, 'Interphone vidéo', 'VIP'], [/^CTL-ALI/, 'Alimentation secourue', 'AES'],
  [/^VDI-BAI/, 'Baie de brassage', (s, u) => { s.r(...u(-4, -4.5), u.k * 8, u.k * 9, .5); for (const y of [-2.5, -.5, 1.5]) s.r(...u(-3, y), u.k * 6, u.k * 1.3, .2); }], [/^VDI-RJ/, 'Prise RJ45', (s, u) => { s.f([u(-4, 3), u(4, 3), u(0, -3.6)]); }], [/^VDI-WIF/, 'Borne wifi', (s, u) => { s.c(...u(0, 2.8), u.k * .7, .2, NOIR); for (const r of [2.4, 4.2, 6]) s.a(...u(0, 2.8), u.k * r, 225, 315, .35); }],
  [/^BT-TAB/, 'Tableau électrique', (s, u) => { s.r(...u(-4.5, -3), u.k * 9, u.k * 6, .5); s.f([u(-4.5, 3), u(4.5, 3), u(4.5, -3)]); }], [/^BT-PC/, 'Prise de courant 2P+T', (s, u) => { s.a(...u(0, -1), u.k * 3.4, 0, 180, .35); s.l(...u(-3.4, -1), ...u(3.4, -1), .35); s.l(...u(0, 2.4), ...u(0, 4.5), .35); s.l(...u(-3.4, -2.4), ...u(3.4, -2.4), .35); s.l(...u(0, -2.4), ...u(0, -1), .35); }],
  [/^BT-INT/, 'Interrupteur', (s, u) => { s.c(...u(0, 1.5), u.k * 1.5, .35); s.p([u(1, .5), u(4, -3.5), u(5, -2.6)], .35); }], [/^BT-DET/, 'Détecteur de présence', 'PR'], [/^BT-(DAL|REG)/, 'Luminaire LED', (s, u) => { s.r(...u(-4.5, -2.6), u.k * 9, u.k * 5.2, .35); s.l(...u(-4.5, -2.6), ...u(4.5, 2.6)); s.l(...u(-4.5, 2.6), ...u(4.5, -2.6)); }],
  [/^BT-SPO/, 'Spot', (s, u) => { s.c(...u(0, 0), u.k * 3.2, .35); s.l(...u(-2.26, -2.26), ...u(2.26, 2.26)); s.l(...u(-2.26, 2.26), ...u(2.26, -2.26)); }], [/^BT-BAES/, "Bloc autonome d'éclairage de sécurité", (s, u) => { s.r(...u(-4.5, -2.6), u.k * 9, u.k * 5.2, .35); s.c(...u(0, 0), u.k * 1.6, .25, NOIR); s.l(...u(-4.5, -2.6), ...u(4.5, 2.6)); s.l(...u(-4.5, 2.6), ...u(4.5, -2.6)); }], [/^BT-IRV/, 'Borne de recharge', 'IRVE']
];
function boiteS(s, u, t) { s.r(...u(-4.5, -4.5), u.k * 9, u.k * 9, .35); s.t(t, ...u(0, t === 'IR' || t === 'DT' ? 2.8 : 1.2), { s: (t.length > 3 ? 2.5 : 3.2) * u.k, b: 1, a: 'm' }); }
const symDe = ref => SYMB.find(q => q[0].test(ref));
function symb(s, ref, x, y, k = 1) { const u = (a, b) => [x + a * k, y + b * k], q = symDe(ref); u.k = k; s.f([u(-4.6, -4.6), u(4.6, -4.6), u(4.6, 4.6), u(-4.6, 4.6)], '#ffffff'); if (typeof q?.[2] === 'function') q[2](s, u); else boiteS(s, u, q?.[2] || 'EQ'); }
const disj = (s, x, y, diff) => { s.l(x, y, x, y + 4, .35); s.l(x - 1.3, y + 2.7, x + 1.3, y + 5.3, .35); s.l(x + 1.3, y + 2.7, x - 1.3, y + 5.3, .35); s.l(x, y + 13, x - 4, y + 4.8, .35); s.l(x, y + 13, x, y + 17, .35); if (diff) { s.c(x, y + 15, 2, .25); s.l(x - 2, y + 15, x - 7, y + 15, .2, 'd'); s.l(x - 7, y + 15, x - 7, y + 9, .2, 'd'); s.l(x - 7, y + 9, x - 2.4, y + 9, .2, 'd'); } else { s.r(x - 5.6, y + 7, 2.6, 2.6, .2); s.a(x - 4.3, y + 8.6, .8, 180, 360, .2); } };
const batt = (s, x, y) => { s.l(x - 3, y, x + 3, y, .35); s.l(x - 1.5, y + 1.4, x + 1.5, y + 1.4, .7); s.l(x, y - 4, x, y, .25); s.l(x, y + 1.4, x, y + 5, .25); };
const resist = (s, x, y, v) => { v ? s.r(x - 1.3, y - 3.5, 2.6, 7, .35, '', '#ffffff') : s.r(x - 3.5, y - 1.3, 7, 2.6, .35, '', '#ffffff'); };
const nbC = (s, x, y, n) => { if (!n) return; s.l(x - 1.8, y + 1.8, x + 1.8, y - 1.8, .25); s.t(n, x + 2.2, y - 1, { s: 2 }); };

/* Tableau technique : colonnes [titre, largeur, alignement] */
function tableau(titre, sous, cols, rows, regl) {
  const out = [], W = cols.reduce((a, c) => a + c[1], 0), k = 384 / W, h = 5.6; for (const g of paquets(rows.length ? rows : [[]], 38)) { const s = new Planche(titre, sous); out.push(s); let x = 18; s.r(18, 20, 384, 7, .5, '', '#e6e6e6'); for (const [t, w] of cols) { s.t(t, x + 1.5, 24.7, { s: 2.5, b: 1, w: w * k - 3 }); x += w * k; } g.forEach((r, i) => { let x = 18; const y = 27 + i * h; r.forEach((c, j) => { const w = cols[j][1] * k; s.t(c, cols[j][2] ? x + w - 1.5 : x + 1.5, y + 3.8, { s: 2.4, w: w - 3, a: cols[j][2] ? 'r' : '' }); x += w; }); s.l(18, y + h, 402, y + h, .18); }); x = 18; for (const [, w] of [...cols, ['', 0]]) { s.l(x, 20, x, 27 + g.length * h, .25); x += w * k; } s.l(402, 20, 402, 27 + g.length * h, .25); }
  return out;
}

function synoptique(p, cat) {
  const rep = reperes(p, cat), eq = arr(p.sol.eq), pl = [], N = 9, bl = [];
  for (const l of lotsPresents(p, cat)) { const te = eq.filter(e => TETES[l].test(e.ref)), g = new Map(); for (const e of eq) if (cat.get(e.ref)?.lot === l && !te.includes(e)) { const k = e.ref + '|' + e.piece; g.set(k, [...(g.get(k) || []), e]); } const P = paquets([...g.values()], N); (P.length ? P : [[]]).forEach((r, i) => bl.push({ l, te, r, i, n: P.length })); }
  for (const g of paquets(bl, 4)) {
    const s = new Planche("Synoptique général de l'installation", 'Architecture des systèmes, équipements et locaux'); pl.push(s);
    g.forEach((b, j) => {
      const y = 20 + j * 57.5, yb = y + 14, t = b.te[0]; if (j) s.l(18, y - 1.5, 402, y - 1.5, .18, 'm'); s.t(LOTS[b.l].nom.toUpperCase() + (b.i ? ' (suite)' : ''), 18, y + 3.5, { s: 3, b: 1 });
      s.r(18, y + 7, 52, 34, .5); s.t(b.te.length ? b.te.map(e => '-' + rep[e.id]).join('  ') : 'EXISTANT', 20.5, y + 12, { s: 3, b: 1, w: 34 }); s.tt(t ? cat.get(t.ref).nom : 'Raccordement sur équipement existant à identifier', 20.5, y + 17, 33, { s: 2.3, n: 4 }); s.t(t ? 'Local : ' + p.pieces[t.piece]?.nom : '', 20.5, y + 38.5, { s: 2.2, w: 47 }); if (t) symb(s, t.ref, 62, y + 17);
      const ex = { VID: 'Réseau local, poste et mobile', INT: 'Transmission IP / 4G', INC: "Report d'alarme si exigé", CTL: 'Réseau local, poste de gestion', VDI: 'Accès opérateur', BT: 'Alimentation 230 V~' }[b.l]; if (!b.i) { s.l(44, y + 41, 44, y + 47, .25, 'd'); s.f([[43.2, y + 45], [44.8, y + 45], [44, y + 47.5]]); s.t(ex, 44, y + 50.5, { s: 2.2, a: 'm', w: 52 }); }
      if (!b.r.length) return; const X = i => 92 + i * 35.5, fil = b.r.map(q => !!cat.get(q[0].ref).cab), der = fil.lastIndexOf(true); if (der >= 0) { s.l(70, yb, X(der), yb, .7); s.t({ INC: 'Lignes en série', BT: 'Circuits' }[b.l] || 'Liaisons en étoile', 72, yb - 1.5, { s: 2 }); }
      b.r.forEach((q, i) => { const c = cat.get(q[0].ref), x = X(i), radio = /R$|IRPC/.test(q[0].ref); if (c.cab) { s.c(x, yb, .7, .2, NOIR); s.l(x, yb, x, y + 24, .35); s.t((q.length > 1 ? q.length + ' x ' : '') + cabC(c.cab)[0], x + 1.4, y + 20, { s: 2, w: 32 }); } else if (radio) { s.l(x, yb, x, y + 24, .25, 'd'); for (const r of [1.5, 2.8]) s.a(x, yb + 2, r, 200, 340, .25); s.t('radio', x + 1.5, y + 21, { s: 1.9 }); }
        symb(s, q[0].ref, x, y + 28.6); s.t(q.length > 3 ? `-${rep[q[0].id]} à -${rep[q[q.length - 1].id]}` : q.map(e => '-' + rep[e.id]).join(' '), x, y + 37.5, { s: 2.6, b: 1, a: 'm', w: 34 }); const L = lignesT(c.nom, 2, 32, 3); L.forEach((t, k) => s.t(t, x, y + 41 + k * 2.8, { s: 2, a: 'm' })); s.t(p.pieces[q[0].piece]?.nom, x, y + 41.6 + L.length * 2.8, { s: 2, a: 'm', w: 33, b: 1 }); });
    });
  }
  return pl;
}

/* Plan d'implantation coté, à une échelle normalisée */
function plans(p, cat) {
  const rep = reperes(p, cat), out = [];
  p.pieces.forEach((pc, i) => {
    const eq = p.sol.eq.filter(e => e.piece === i && cat.has(e.ref)); if (!eq.length) return; const { L, P, H } = dims(pc), ech = [20, 25, 50, 75, 100, 150, 200, 250, 500].find(e => L * 1000 / e <= 226 && P * 1000 / e <= 180) || 1000, k = 1000 / ech, X0 = 26 + (252 - L * k) / 2, Y0 = 36 + (196 - P * k) / 2, m = (x, y) => [X0 + x * k, Y0 + y * k], ep = Math.max(1.6, .15 * k);
    const s = new Planche(`Plan d'implantation : ${pc.nom}`, 'Vue de dessus, cotes en mètres' + (['L', 'P', 'H'].some(q => pc.est?.[q]) ? ' estimées sur photo, à vérifier sur site' : ''), '1:' + ech); out.push(s);
    s.r(X0 - ep, Y0 - ep, L * k + 2 * ep, P * k + 2 * ep, 0, '', '#c8c8c8'); s.r(X0, Y0, L * k, P * k, .5, '', '#ffffff'); s.r(X0 - ep, Y0 - ep, L * k + 2 * ep, P * k + 2 * ep, .5);
    for (const f of arr(pc.meub)) { const b = emprise(f, pc), a = b.rot * Math.PI / 180, c = Math.cos(a), z = Math.sin(a), T = TYPES[b.t]; if (T.s) continue; const q = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([u, v]) => { const x = u * b.l / 2, y = v * b.p / 2; return m(b.x + x * c + y * z, b.y - x * z + y * c); }); s.p(q, .18); if (b.ex * k > 14 && b.ey * k > 4) { const [x, y] = m(b.x, b.y); s.t(f.nom || T.n, x, y + .7, { s: 1.9, a: 'm', w: b.ex * k - 2 }); } }
    for (const o of arr(pc.ouv)) {
      const lg = 'AC'.includes(o.mur) ? L : P, a = borne(num(o.pos), 0, lg), l = Math.min(num(o.l, .9), lg - a), q = (u, v) => ({ A: [X0 + u * k, Y0 - v], C: [X0 + u * k, Y0 + P * k + v], B: [X0 + L * k + v, Y0 + u * k], D: [X0 - v, Y0 + u * k] })[o.mur]; if (!q(0, 0) || l <= 0) continue; const R = [q(a, 0), q(a + l, 0), q(a + l, ep), q(a, ep)]; s.f(R, '#ffffff'); s.l(...R[0], ...R[3], .35); s.l(...R[1], ...R[2], .35);
      if (o.type === 'porte') { const c = q(a, 0), fin = q(a, -l * k), z = q(a + l, 0), ang = v => Math.atan2(v[1] - c[1], v[0] - c[0]) * 180 / Math.PI; let g = ang(z), h = ang(fin); if (h - g > 180) h -= 360; if (g - h > 180) h += 360; s.l(...c, ...fin, .35); s.a(...c, l * k, g, h, .18); } else if (o.type !== 'passage') { for (const v of [0, ep / 2, ep]) s.l(...q(a, v), ...q(a + l, v), .18); }
    }
    for (const t of traces(p, cat, i)) s.p([[t.a.x, t.a.y], ...t.ch, [t.b.x, t.b.y]].map(q => m(q[0], q[1])), .25, 'd');
    const cote = (a, b, v, t) => { const d = v ? [-1, 0] : [0, -1], o = ep + 9, A = [a[0] + d[0] * o, a[1] + d[1] * o], B = [b[0] + d[0] * o, b[1] + d[1] * o]; s.l(...A, ...B, .18); for (const [q, w] of [[A, a], [B, b]]) { s.l(q[0] + d[0] * 2, q[1] + d[1] * 2, w[0] + d[0] * (ep + 1.5), w[1] + d[1] * (ep + 1.5), .18); s.l(q[0] - 1.2, q[1] + 1.2, q[0] + 1.2, q[1] - 1.2, .5); } s.t(t, (A[0] + B[0]) / 2 + (v ? -1.2 : 0), (A[1] + B[1]) / 2 - (v ? 0 : 1.2), { s: 2.8, a: 'm', r: v ? -90 : 0 }); }, f2 = v => v.toFixed(2).replace('.', ',');
    cote(m(0, 0), m(L, 0), 0, f2(L)); cote(m(0, 0), m(0, P), 1, f2(P));
    const pris = [], K = .62, pos = eq.map(e => { const c = cat.get(e.ref), q = caler(e, pc, c), n = { A: [0, 1], B: [-1, 0], C: [0, -1], D: [1, 0] }[q.mur] || [0, 0]; let [x, y] = m(q.x, q.y); x += n[0] * 3.4; y += n[1] * 3.4; const t0 = [x, y]; for (let g = 0; g < 24 && pris.some(o => Math.abs(o[0] - x) < 6.4 && Math.abs(o[1] - y) < 6.4); g++) { x = t0[0] + (n[0] ? 0 : (g % 2 ? -1 : 1) * Math.ceil((g + 1) / 2) * 3.3); y = t0[1] + (n[0] ? (g % 2 ? -1 : 1) * Math.ceil((g + 1) / 2) * 3.3 : 0); } pris.push([x, y, 3]); return { e, c, q, n, x, y }; });
    for (const { e, c, q, n, x, y } of pos) if (c.o?.fov && c.o.fov < 360) { const v = e.vers && Number.isFinite(num(e.vers.x, NaN)) ? [num(e.vers.x) - q.x, num(e.vers.y) - q.y] : n[0] || n[1] ? n : null; if (!v) continue; const a = Math.atan2(v[1], v[0]) * 180 / Math.PI, r = Math.min(num(c.o.por, 8) * k, 26); for (const d of [-1, 1]) { const z = (a + d * c.o.fov / 2) * Math.PI / 180; s.l(x, y, x + r * Math.cos(z), y + r * Math.sin(z), .18, 'm'); } s.a(x, y, r, a - c.o.fov / 2, a + c.o.fov / 2, .18, 'm'); }
    for (const o of pos) symb(s, o.e.ref, o.x, o.y, K);
    for (const { e, n, x, y } of pos) { const w = larg(rep[e.id], 2.4) + 1.6, can = [[n[0] * 7 || 6, n[1] * 6 || -4.6], [6.5, 4.8], [-6.5, 4.8], [-6.5, -4.8], [6.5, -4.8], [0, 7], [0, -7], [11, 0], [-11, 0], [11, 7], [-11, 7], [11, -7], [-11, -7], [0, 11], [0, -11], [17, 5], [-17, 5]], lib = ([a, b]) => { const X = x + a, Y = y + b; return X - w / 2 > X0 && X + w / 2 < X0 + L * k && Y - 1.8 > Y0 && Y + 1.8 < Y0 + P * k && !pris.some(o => Math.abs(o[0] - X) < o[2] + w / 2 && Math.abs(o[1] - Y) < (o[3] || o[2]) + 1.8); }, [a, b] = can.find(lib) || can[0]; if (Math.hypot(a, b) > 8.5) s.l(x, y, x + a, y + b, .15); s.r(x + a - w / 2, y + b - 1.7, w, 3.4, .18, '', '#ffffff'); s.t(rep[e.id], x + a, y + b + .9, { s: 2.4, b: 1, a: 'm' }); pris.push([x + a, y + b, w / 2, 1.8]); }
    s.t('Mur du fond', X0 + L * k / 2, Y0 - ep - 15, { s: 2.2, a: 'm' }); s.t('Entrée', X0 + L * k / 2, Y0 + P * k + ep + 4, { s: 2.2, a: 'm' });
    let y = 20; s.r(296, y, 106, 6.5, .5, '', '#e6e6e6'); s.t('Repère', 298, y + 4.4, { s: 2.4, b: 1 }); s.t('Désignation', 314, y + 4.4, { s: 2.4, b: 1 }); s.t('Haut. (m)', 400, y + 4.4, { s: 2.4, b: 1, a: 'r' }); y += 6.5; const y1 = y, pas = Math.min(7.4, 190 / eq.length); for (const { e, c, q } of pos) { s.t(rep[e.id], 298, y + pas * .68, { s: 2.4, b: 1 }); s.t(c.nom, 314, y + pas * .68, { s: 2.2, w: 70 }); s.t(f2(q.z), 400, y + pas * .68, { s: 2.3, a: 'r' }); y += pas; s.l(296, y, 402, y, .15); } for (const x of [296, 312, 386, 402]) s.l(x, y1 - 6.5, x, y, .25);
    s.t(`Hauteur sous plafond : ${f2(H)} m`, 296, y + 6, { s: 2.4 }); s.l(296, y + 11, 308, y + 11, .25, 'd'); s.t(`Cheminement : ${(POSES[p.pose] || POSES.fxp)[0].toLowerCase()}`, 311, y + 11.8, { s: 2.3 }); s.l(296, y + 16, 308, y + 16, .18, 'm'); s.t('Champ couvert par le détecteur ou la caméra', 311, y + 16.8, { s: 2.3 });
    const g = [1, 2, 5, 10].find(v => v * k >= 18) || 20; s.r(28, 244, g * k / 2, 1.4, .2, '', NOIR); s.r(28 + g * k / 2, 244, g * k / 2, 1.4, .2); s.t('0', 28, 242.8, { s: 2, a: 'm' }); s.t(g + ' m', 28 + g * k, 242.8, { s: 2, a: 'm' });
  });
  return out;
}

/* Schémas de principe unifilaires : tête, lignes, organes et tableau de repérage sous chaque colonne */
function principes(p, cat) {
  const li = liaisons(p, cat), rep = reperes(p, cat), pl = [], zn = zonesInt(p);
  for (const lot of LOT_IDS.filter(l => l !== 'BT')) {
    const L = li.filter(x => x.lot === lot), radio = p.sol.eq.filter(e => cat.get(e.ref)?.lot === lot && !cat.get(e.ref).cab && /R$|IRPC/.test(e.ref) && !TETES[lot].test(e.ref)).map(e => [{ radio: 1, id: e.id, ref: e.ref, a: rep[e.id], aNom: cat.get(e.ref).nom, piece: p.pieces[e.piece]?.nom, rc: 'Radio', cab: '', m: '' , tete: p.sol.eq.find(x => TETES[lot].test(x.ref))?.id }]); const parT = new Map(); for (const g of [...enLignes(L), ...radio]) { const k = g[0].tete || ''; parT.set(k, [...(parT.get(k) || []), g]); }
    for (const [tid, lgs] of parT) {
      /* une ligne longue occupe plusieurs colonnes de trois organes */
      const ch = lgs.some(g => g.length > 1) || lot === 'INC', col = ch ? lgs.flatMap(g => paquets(g, 3).map((q, i, A) => ({ g, q, i, fin: i === A.length - 1 }))) : lgs.map(g => ({ g, q: g, i: 0, fin: true })), t = eq0(p, tid), c = t && cat.get(t.ref);
      for (const pg of paquets(col, 10)) {
        const s = new Planche(`Schéma de principe : ${LOTS[lot].nom}`, 'Représentation unifilaire, repères identiques au carnet de câbles'); pl.push(s); const X = i => 62 + i * 35.6, W = 356;
        s.r(28, 36, W + 18, 26, .5); s.t(t ? '-' + rep[t.id] : 'EXISTANT', 31, 42, { s: 3.6, b: 1 }); s.t(c ? c.nom : 'Répartiteur existant', 31, 47, { s: 2.6, w: 150 }); s.t(t ? 'Local : ' + p.pieces[t.piece]?.nom : 'À identifier sur site', 31, 51.4, { s: 2.3, w: 150 }); if (t) symb(s, t.ref, 208, 46);
        s.l(240, 21, 240, 36, .35); s.l(236, 21, 244, 21, .5); nbC(s, 240, 29, 3); s.t('230 V~ secouru par disjoncteur dédié', 246, 23, { s: 2.2 }); s.t('R2V 3G2,5', 246, 30.4, { s: 2.2 }); if (/INT|INC|CTL/.test(lot)) { batt(s, 300, 47); s.t('Batterie de secours', 305, 48, { s: 2.2 }); } const res = { VID: 'Réseau local Ethernet', INT: 'Transmetteur IP / 4G', CTL: 'Réseau local Ethernet', VDI: 'Box ou routeur opérateur' }[lot]; if (res) { s.l(360, 36, 360, 26, .35); s.r(338, 19, 44, 7, .35); s.t(res, 360, 23.5, { s: 2.3, a: 'm', w: 42 }); }
        pg.forEach(({ g, q, i: rang, fin }, i) => {
          const x = X(i), z = q[0], n = lgs.indexOf(g) + 1, lib = /CAT6/.test(z.cab) ? 'Port ' + n : lot === 'INC' ? 'Ligne ' + n : zn.has(z.id) ? 'Z' + String(zn.get(z.id)).padStart(2, '0') : /^INT-(CLA|EXT)/.test(z.ref) ? 'Bus' : 'S' + n, [cn, nb] = cabC(z.cab), R = (y0, y1, v) => { s.l(x, y0, x, y1, .35, v.radio ? 'd' : ''); if (v.radio) return; nbC(s, x, y0 + 6, nb); s.t(`${v.rc}`, x - 1.4, y1 - 2, { s: 2.3, b: 1, r: -90 }); s.t(`${cn}, ${v.m} m`, x + 3.4, y1 - 2, { s: 2, r: -90 }); };
          if (!rang) { s.borne(x, 62, '', {}); s.t(lib, x, 59.4, { s: 2.6, b: 1, a: 'm' }); }
          if (!ch) { R(62.9, 128, z); symb(s, z.ref, x, 132.6); } else { let y = 62.9; if (rang) { s.p([[x - 13.6, 233], [x - 13.6, 72], [x, 72]], .35); y = 72; } q.forEach((v, j) => { const Y = 106 + j * 52; R(y, Y - 4.6, v); symb(s, v.ref, x, Y); s.t('-' + v.a, x + 6.2, Y - 1, { s: 2.8, b: 1 }); const T = lignesT(v.aNom, 1.8, 14.6, 4), Z = lignesT(v.piece, 1.8, 14.6, 2); T.forEach((q, k) => s.t(q, x + 6.2, Y + 2 + k * 2.5, { s: 1.8 })); Z.forEach((q, k) => s.t(q, x + 6.2, Y + 2.6 + (T.length + k) * 2.5, { s: 1.8, b: 1 })); y = Y + 4.6; }); if (!fin) s.p([[x, y], [x, 233], [x + 22, 233]], .35); else if (/^INC-(DM|DF|DTV|DS)/.test(z.ref)) { s.l(x, y, x, y + 7, .35); resist(s, x, y + 10.5, 1); s.t('RFL', x + 2.6, y + 11.5, { s: 2.2 }); } }
        });
        if (!ch) { const T = [['Repère', v => '-' + v.a, 6], ['Désignation', v => v.aNom, 17], ['Local', v => v.piece, 9], ['Câble', v => v.rc, 6], ['Type', v => cabC(v.cab)[0], 6], ['Long. (m)', v => v.m, 6]]; let y = 156; const nx = pg.length; for (const [n, f, h] of T) { s.t(n, 29, y + 4, { s: 2.1 }); s.l(28, y, X(nx - 1) + 17.8, y, .2); pg.forEach(({ q }, i) => lignesT(f(q[0]), 2.2, 33, n === 'Désignation' ? 4 : 2).forEach((t, k) => s.t(t, X(i), y + 4 + k * 3.2, { s: 2.2, b: n === 'Repère', a: 'm' }))); y += h; } s.r(28, 156, X(nx - 1) - 10.2, y - 156, .5); for (let i = 0; i < nx; i++) s.l(X(i) - 17.8, 156, X(i) - 17.8, y, .2); }
      }
    }
  }
  return pl;
}
const eq0 = (p, id) => p.sol.eq.find(e => e.id === id);

/* Schémas de câblage multifilaires. Fils : [borne tête, borne organe, code couleur] ; contacts internes : [type, i, j] */
const FIL = { BK: ['#000000', 'noir'], RD: ['#c00000', 'rouge'], BU: ['#0050c8', 'bleu'], GN: ['#008a3c', 'vert'], YE: ['#c9a000', 'jaune'], WH: ['#808080', 'blanc'], BN: ['#7a4a22', 'brun'], OG: ['#d86a00', 'orange'], GNYE: ['#008a3c', 'vert-jaune'], '+': ['#c00000', 'pôle +'], '-': ['#000000', 'pôle -'] };
const RACC = [
  [/^INT-(IRP|DT|BRI)$/, z => [['+12V', '+', 'RD'], ['0V', '-', 'BK'], [z, 'NF', 'YE'], ['COM', 'C', 'GN'], ['AP', 'AP', 'BU'], ['COM', 'AP', 'WH']], [['nf', 2, 3], ['nf', 4, 5]]],
  [/^INT-CO$/, z => [[z, 'NF', 'YE'], ['COM', 'C', 'GN'], ['AP', 'AP', 'BU'], ['COM', 'AP', 'WH']], [['nf', 0, 1], ['b', 2, 3]]],
  [/^INT-(CLA|EXT)/, () => [['+12V', '+', 'RD'], ['0V', '-', 'BK'], ['A', 'A', 'YE'], ['B', 'B', 'GN']], []],
  [/^INT-SI[IE]$/, () => [['+12V', '+', 'RD'], ['0V', '-', 'BK'], ['SIR', 'CDE', 'YE'], ['AP', 'AP', 'BU'], ['COM', 'AP', 'WH']], [['nf', 3, 4]]],
  [/^CTL-LEC/, () => [['+12V', '+', 'RD'], ['0V', '-', 'BK'], ['D0', 'D0/A', 'GN'], ['D1', 'D1/B', 'WH'], ['LED', 'LED', 'YE']], []],
  [/^CTL-(VEN|GAC)/, () => [['+12C', '+', 'RD'], ['0V', '-', 'BK'], ['CP', 'NF', 'YE'], ['COM', 'C', 'GN']], [['bob', 0, 1], ['nf', 2, 3]]],
  [/^CTL-BBG/, () => [['+12V', 'C1', 'RD'], ['+12C', 'NF1', 'YE'], ['SIG', 'C2', 'BU'], ['COM', 'NF2', 'WH']], [['nf', 0, 1], ['nf', 2, 3]]],
  [/^CTL-BP/, () => [['REX', 'NO', 'YE'], ['COM', 'C', 'GN']], [['no', 0, 1]]],
  [/^INC-VEN/, () => [['DAS+', '+', 'BN'], ['DAS-', '-', 'BU']], [['bob', 0, 1]]]
];
function cablages(p, cat) {
  const li = liaisons(p, cat), rep = reperes(p, cat), zn = zonesInt(p), pl = [];
  /* 1. Liaisons Cat 6 : brochage et affectation des ports */
  const rj = li.filter(x => x.cab === 'C-CAT6'), parR = new Map(); for (const x of rj) { const k = x.tete || ''; parR.set(k, [...(parR.get(k) || []), x]); }
  for (const [tid, L] of parR) paquets(L, 34).forEach((g, pg) => {
    const s = new Planche('Schéma de câblage : liaisons Cat 6', 'Brochage T568B aux deux extrémités, lien permanent 90 m maximum'); pl.push(s); const t = eq0(p, tid);
    s.r(24, 30, 40, 112, .5); s.r(140, 30, 40, 112, .5); s.t(t ? '-' + rep[t.id] : 'EXISTANT', 44, 36, { s: 3, b: 1, a: 'm' }); s.t('Embase RJ45', 44, 40.5, { s: 2.2, a: 'm' }); s.t('Organe', 160, 36, { s: 3, b: 1, a: 'm' }); s.t('Connecteur RJ45', 160, 40.5, { s: 2.2, a: 'm' });
    [['WH/OG', 'OG', 'd'], ['OG', 'OG'], ['WH/GN', 'GN', 'd'], ['BU', 'BU'], ['WH/BU', 'BU', 'd'], ['GN', 'GN'], ['WH/BN', 'BN', 'd'], ['BN', 'BN']].forEach(([n, c, d], i) => { const y = 52 + i * 9; s.l(64, y, 140, y, .45, d, FIL[c][0]); for (const [x, dx, a] of [[64, -2.4, 'r'], [140, 2.4, '']]) { s.borne(x, y); s.t(i + 1, x + dx, y + .9, { s: 2.6, a }); } s.t(n, 102, y - 1.1, { s: 2.2, a: 'm' }); }); s.l(64, 128, 140, 128, .35, 'm'); for (const x of [64, 140]) s.borne(x, 128); s.t('Écran', 61.6, 128.9, { s: 2.3, a: 'r' }); s.t('Écran', 142.4, 128.9, { s: 2.3 }); s.t('drain', 102, 126.9, { s: 2.2, a: 'm' });
    s.l(46, 142, 46, 150, .25); s.p([[42, 150], [50, 150]], .35); s.p([[43.4, 151.4], [48.6, 151.4]], .35); s.p([[44.8, 152.8], [47.2, 152.8]], .35); s.t('Écran relié à la terre côté baie ou enregistreur', 53, 152, { s: 2.2 });
    s.tt("Paires 1-2 et 3-6, puis 4-5 et 7-8. Détorsadage 13 mm au plus. Recette de chaque lien à joindre au dossier. L'alimentation des caméras et bornes PoE passe par le même câble.", 24, 164, 156, { s: 2.6 });
    s.r(200, 30, 202, 6.5, .5, '', '#e6e6e6'); const C = [['Port', 200], ['Câble', 214], ['Organe', 234], ['Désignation', 252], ['Local', 342], ['Long.', 402]]; for (const [n, x] of C) s.t(n, n === 'Long.' ? x - 1.5 : x + 1.5, 34.4, { s: 2.4, b: 1, a: n === 'Long.' ? 'r' : '' }); g.forEach((x, i) => { const y = 36.5 + i * 6, v = [pg * 34 + i + 1, x.rc, '-' + x.a, x.aNom, x.piece]; v.forEach((q, j) => s.t(q, C[j][1] + 1.5, y + 4.1, { s: 2.3, w: C[j + 1][1] - C[j][1] - (j === 4 ? 16 : 3), b: j === 2 })); s.t(x.m + ' m', 400.5, y + 4.1, { s: 2.3, a: 'r' }); s.l(200, y + 6, 402, y + 6, .15); }); for (const [, x] of C) s.l(x, 30, x, 36.5 + g.length * 6, .25);
  });
  /* 2. Organes raccordés en étoile : bornier de tête, conducteurs repérés, organe et contacts internes */
  const org = li.filter(x => x.cab !== 'C-CAT6').map(x => ({ x, r: RACC.find(r => r[0].test(x.ref)) })).filter(o => o.r), parT = new Map(); for (const o of org) { const k = o.x.lot + '|' + (o.x.tete || ''); parT.set(k, [...(parT.get(k) || []), o]); }
  for (const [k, L] of parT) {
    const [lot, tid] = k.split('|'), t = eq0(p, tid); let s, X = 999, bn = 0, x0; const ferme = () => { if (s) s.r(24, 34, X - 28, 30, .5); };
    for (const { x, r } of L) {
      const F = r[1]('Z' + String(zn.get(x.id) || '').padStart(2, '0')), w = Math.max(40, F.length * 7.4 + 9); if (X + w > 402) { ferme(); s = new Planche(`Schéma de câblage : ${LOTS[lot].nom}`, 'Représentation multifilaire. Repères de bornes à faire correspondre avec la notice du matériel posé'); pl.push(s); X = 30; s.t(t ? `-${rep[t.id]}  ${cat.get(t.ref).nom}` : 'EXISTANT', 27, 40, { s: 3, b: 1, w: 200 }); s.t('Bornier -X1', 27, 44.6, { s: 2.3 }); s.t(lot === 'INT' ? "Résistances d'équilibrage (RFL) dans l'organe, valeurs selon la notice de la centrale. Contacts représentés au repos, zone fermée." : lot === 'CTL' ? '+12C : alimentation coupée par le déclencheur vert avant la ventouse ou la gâche (sécurité positive).' : 'Contacts représentés au repos.', 24, 246, { s: 2.4 }); }
      const px = i => X + 4 + (w - 9 - (F.length - 1) * 7.4) / 2 + i * 7.4, by = 178; s.r(px(0) - 5, by, px(F.length - 1) - px(0) + 10, 27, .35);
      F.forEach(([a, b, c], i) => { const q = px(i), f = FIL[c]; s.r(q - 3.2, 54, 6.4, 10, .2); s.borne(q, 61.4); s.t(++bn, q, 57.6, { s: 2.2, a: 'm' }); s.t(a, q + .8, 53, { s: 2.2, r: -90, b: 1 }); s.l(q, 62.3, q, by + 2.1, .4, '', f[0]); s.t(c, q - 1, 82, { s: 2, r: -90 }); s.t(c, q - 1, 172, { s: 2, r: -90 }); s.borne(q, by + 3); s.t(b, q, by + 8, { s: 2, a: 'm', w: 7.2 }); });
      s.p([[px(0) - 2.4, 116], [px(F.length - 1) + 2.4, 116]], .25); s.a(px(0), 116, 2.4, 90, 270, .25); s.a(px(F.length - 1), 116, 2.4, -90, 90, .25); s.l(px(0), 113.6, px(F.length - 1), 113.6, .25); s.l(px(0), 118.4, px(F.length - 1), 118.4, .25); s.o.splice(s.o.findLastIndex(q => q[0] === 'l' && q[2] === 116 && q[4] === 116), 1); s.f([[px(0) + .6, 121], [px(F.length - 1) - .6, 121], [px(F.length - 1) - .6, 130], [px(0) + .6, 130]], '#ffffff'); s.t(x.rc, (px(0) + px(F.length - 1)) / 2, 124.4, { s: 2.6, b: 1, a: 'm' }); s.t(`${F.length} cond., ${x.m} m`, (px(0) + px(F.length - 1)) / 2, 128.2, { s: 2, a: 'm' });
      for (const [ty, a, b] of r[2]) { const A = px(a), B = px(b), y = by + 17, m = (A + B) / 2; s.l(A, by + 9.4, A, y, .25); s.l(B, by + 9.4, B, y, .25); if (ty === 'b') s.l(A, y, B, y, .25); else if (ty === 'bob') { s.l(A, y, m - 2.2, y, .25); s.l(m + 2.2, y, B, y, .25); s.r(m - 2.2, y - 1.6, 4.4, 3.2, .35); } else { s.l(A, y, m - 1.8, y, .25); s.l(m + 1.8, y, B, y, .25); if (ty === 'nf') { s.l(m + 1.8, y, m + 1.8, y - 2, .25); s.l(m - 1.8, y, m + 2.4, y - 1.6, .35); } else s.l(m - 1.8, y, m + 1.6, y - 2.4, .35); } }
      const cx = (px(0) + px(F.length - 1)) / 2; s.t('-' + x.a, cx, by + 32, { s: 3, b: 1, a: 'm' }); const T = lignesT(x.aNom, 2.2, w - 3, 3); T.forEach((q, i) => s.t(q, cx, by + 36 + i * 3, { s: 2.2, a: 'm' })); s.t(x.piece, cx, by + 37 + T.length * 3, { s: 2.2, a: 'm', w: w - 3, b: 1 }); X += w;
    } ferme();
  }
  /* 3. Lignes en série : incendie et circuits terminaux */
  for (const lot of ['INC', 'BT']) {
    const lg = enLignes(li.filter(x => x.lot === lot && !RACC.some(r => r[0].test(x.ref)))).flatMap((g, n) => paquets(g, 6).map((q, i, A) => ({ g, q, i, fin: i === A.length - 1, n: n + 1 }))); let h = lot === 'BT' ? 56 : 52;
    for (const pg of paquets(lg, 4)) {
      const s = new Planche(`Schéma de câblage : ${lot === 'BT' ? 'circuits terminaux' : LOTS.INC.nom}`, lot === 'BT' ? 'Répartition par circuit de protection : voir schéma unifilaire' : 'Raccordement en série, sans dérivation. Polarité à respecter'); pl.push(s);
      pg.forEach(({ g, q, i: rang, fin, n }, r) => {
        const y = 28 + r * h, F = lot === 'BT' ? [['L', 'BN'], ['N', 'BU'], ['PE', 'GNYE']] : [['+', q[0].cab === 'C-CR1' ? 'BN' : '+'], ['-', q[0].cab === 'C-CR1' ? 'BU' : '-']], Y = i => y + 12 + i * 7, hb = F.length * 7 + 6, t = eq0(p, g[0].tete), X = i => 92 + i * 52;
        s.r(24, y + 4, 34, hb + 8, .5); s.t(rang ? 'Suite ligne ' + n : t ? '-' + rep[t.id] : 'EXISTANT', 26, y + 1.8, { s: 2.8, b: 1 }); s.t(lot === 'BT' ? 'Circuit ' + n : 'Ligne ' + n, 27, y + 8.6, { s: 2.4 });
        F.forEach(([a], i) => { s.borne(58, Y(i)); s.t(a, 55.4, Y(i) + .9, { s: 2.5, a: 'r', b: 1 }); });
        q.forEach((v, j) => { const x = X(j), pr = j ? X(j - 1) + 28 : 58; F.forEach(([a, c], i) => { s.l(pr + .9, Y(i), x - .9, Y(i), .4, c === 'GNYE' ? 'd' : '', FIL[c][0]); if (!j || i === 0) s.t(c, pr + 3, Y(i) - 1, { s: 1.9 }); }); s.r(x, y + 4, 28, hb + 4, .35); const m = (pr + x) / 2; s.t(v.rc, m, y + 6, { s: 2.3, b: 1, a: 'm' }); s.t(v.m + ' m', m, Y(F.length - 1) + 4.4, { s: 2, a: 'm' }); s.l(m - 1, Y(0) - 2, m - 1, Y(F.length - 1) + 1.6, .18);
          const com = /^BT-(INT|DET)/.test(v.ref); F.forEach(([a], i) => { const der = fin && j === q.length - 1; s.borne(x, Y(i)); if (!der || lot === 'INC') s.borne(x + 28, Y(i)); if (com && !i) { s.l(x + .9, Y(0), x + 11, Y(0), .25); s.l(x + 11, Y(0), x + 16.5, Y(0) - 3, .35); s.l(x + 17, Y(0), der ? x + 20 : x + 27.1, Y(0), .25); } else s.l(x + .9, Y(i), der && lot === 'BT' ? x + 14 : x + 27.1, Y(i), .25); if (!com || i) s.t(a, x + 2, Y(i) - 1, { s: 2 }); });
          if (!com) symb(s, v.ref, x + 14, (Y(0) + Y(F.length - 1)) / 2, .8); s.t('-' + v.a, x + 14, y + hb + 12, { s: 2.8, b: 1, a: 'm' }); const T = lignesT(v.aNom, 2, 46, 2); T.forEach((u, k) => s.t(u, x + 14, y + hb + 15.4 + k * 2.7, { s: 2, a: 'm' })); s.t(v.piece, x + 14, y + hb + 15.8 + T.length * 2.7, { s: 2, a: 'm', w: 46, b: 1 }); });
        const xe = X(q.length - 1) + 28; if (!fin) { F.forEach((_, i) => s.l(xe + .9, Y(i), xe + 8, Y(i), .4)); s.t('suite', xe + 9, Y(0) + 1, { s: 2.2 }); } else if (lot === 'INC') { s.p([[xe + .9, Y(0)], [xe + 7, Y(0)], [xe + 7, Y(1)], [xe + .9, Y(1)]], .35); resist(s, xe + 7, (Y(0) + Y(1)) / 2, 1); s.t('RFL', xe + 9.4, (Y(0) + Y(1)) / 2 + .8, { s: 2.2 }); }
      });
      s.t(lot === 'BT' ? "Phase coupée par l'organe de commande. BAES raccordés en amont de la commande et en aval de la protection du local." : 'RFL : résistance de fin de ligne, valeur selon la notice du tableau. Diffuseurs sonores en câble CR1-C1 avec fixations adaptées.', 24, 249, { s: 2.4 });
    }
  }
  return pl;
}

/* Schéma unifilaire de distribution, tableau de repérage aligné sous chaque départ */
function unifilaire(p, cat) {
  const rep = reperes(p, cat), li = liaisons(p, cat), eq = p.sol.eq, f = re => eq.filter(e => re.test(e.ref)), gr = [], lg = l => { const n = l.reduce((a, e) => a + (li.find(x => x.id === e.id)?.m || 0), 0); return n ? String(n) : '-'; }, loc = l => [...new Set(l.map(e => p.pieces[e.piece]?.nom))].join(', '), un = [];
  const k = (l, a, s, n) => paquets(l, 8).forEach((g, i, A) => un.push({ a, s, n: n + (A.length > 1 ? ' ' + (i + 1) : ''), e: g.length > 3 ? `${rep[g[0].id]} à ${rep[g[g.length - 1].id]}` : g.map(e => rep[e.id]).join(', '), m: lg(g), p: loc(g) }));
  k(f(/^BT-(DAL|SPO|REG|BAES)/), '10', '3G1,5', 'Éclairage'); k(f(/^BT-PC/), '20', '3G2,5', 'Prises de courant'); for (const g of paquets(un, 8)) gr.push({ t: '40 A', g }); for (const e of f(/^BT-IRV/)) gr.push({ t: '40 A', g: [{ a: '32', s: '3G10', n: 'Borne de recharge', e: rep[e.id], m: lg([e]), p: loc([e]) }] });
  for (const g of paquets(f(/^(NVR|INT-CEN|INC-(T4|2B|ECS)|VDI-BAI|CTL-(ALI|UTL))/), 8)) gr.push({ t: '40 A', v: 1, g: g.map(e => ({ a: '16', s: '3G2,5', n: 'Alimentation ' + cat.get(e.ref).nom, e: rep[e.id], m: '-', p: loc([e]) })) });
  if (!gr.length) return []; const pl = [], tab = eq.find(e => TETES.BT.test(e.ref)), pages = []; for (const g of gr) { const d = pages[pages.length - 1]; d && d.reduce((a, x) => a + x.g.length, 0) + g.g.length <= 9 ? d.push(g) : pages.push([g]); } let q = 0, id = 0;
  pages.forEach((G, pg) => {
    const s = new Planche('Schéma unifilaire basse tension', 'Calibres et sections à valider par note de calcul et selon le pouvoir de coupure requis'); pl.push(s); const n = G.reduce((a, g) => a + g.g.length, 0), w = 39, X = i => 66 + i * w; s.t(tab ? `-${rep[tab.id]}  ${cat.get(tab.ref).nom}, ${p.pieces[tab.piece]?.nom}` : 'TABLEAU EXISTANT', 60, 24, { s: 3, b: 1 });
    s.r(36, 27, n * w + 12, 104, .25, 'm'); if (!pg) { s.l(48, 19, 48, 32, .5); nbC(s, 48, 24, ''); s.t('Arrivée 230 V~, 50 Hz', 46, 21, { s: 2.2, a: 'r' }); disj(s, 48, 31); s.l(48, 48, 48, 54, .5); s.t('-Q0', 41, 34, { s: 2.6, b: 1, a: 'r' }); } else s.t('Suite du jeu de barres', 40, 51, { s: 2.2 }); s.l(42, 54, X(n - 1) + 12, 54, .8); s.t('L / N / PE', X(n - 1) + 11, 52.4, { s: 2.2, a: 'r' });
    let i = 0; const R = [];
    for (const g of G) { const x = X(i), fin = X(i + g.g.length - 1); s.c(x, 54, .8, .2, NOIR); s.l(x, 54, x, 60, .5); disj(s, x, 60, 1); s.l(x, 77, x, 88, .5); s.t('-ID' + ++id, x + 3.4, 65, { s: 2.6, b: 1 }); s.t(g.t + ' / 30 mA', x + 3.4, 69, { s: 2.3 }); s.t('type A', x + 3.4, 72.6, { s: 2.3 }); if (g.v) s.t('existant ou à prévoir', x + 3.4, 76.2, { s: 2 }); s.l(x - 4, 88, fin + 4, 88, .7); for (const c of g.g) { const x = X(i++); q++; R.push({ ...c, q }); s.c(x, 88, .7, .2, NOIR); s.l(x, 88, x, 92, .35); disj(s, x, 92); s.t('-Q' + q, x + 3.4, 98, { s: 2.8, b: 1 }); s.t(c.a + ' A', x + 3.4, 102, { s: 2.3 }); s.t('courbe C', x + 3.4, 105.4, { s: 2.3 }); s.l(x, 109, x, 157, .35, g.v ? 'd' : ''); nbC(s, x, 122, 3); s.borne(x, 128); s.t('R2V ' + c.s, x - 1.4, 152, { s: 2.2, r: -90 }); s.f([[x - 1.5, 156], [x + 1.5, 156], [x, 160]]); } }
    const T = [['Départ', v => '-Q' + v.q, 6.5, 1], ['Désignation', v => v.n, 15], ['Organes', v => v.e, 9.5, 1], ['Local', v => v.p, 12.5], ['Calibre', v => v.a + ' A, courbe C', 6.5], ['Câble', v => 'R2V ' + v.s, 6.5], ['Longueur', v => v.m === '-' ? '-' : v.m + ' m', 6.5]]; let y = 163; const xf = X(n - 1) + w / 2; for (const [t, fn, h, b] of T) { s.t(t, 20, y + 4.4, { s: 2.3 }); s.l(18, y, xf, y, .2); R.forEach((v, i) => lignesT(fn(v), 2.3, w - 3, 3).forEach((l, j) => s.t(l, X(i), y + 4.4 + j * 3.3, { s: 2.3, a: 'm', b }))); y += h; } s.r(18, 163, xf - 18, y - 163, .5); for (let i = 0; i < n; i++) s.l(X(i) - w / 2, 163, X(i) - w / 2, y, .2);
    s.t("Q0, ID et départs « existant ou à prévoir » : à relever sur le tableau en place avant exécution.", 18, 249, { s: 2.4 });
  });
  return pl;
}

function garde(p, cat, F) {
  const s = new Planche('Liste des folios et légende', 'Symboles, abréviations et code des couleurs'); let y = 20; s.r(18, y, 190, 6.5, .5, '', '#e6e6e6'); s.t('Folio', 20, y + 4.4, { s: 2.4, b: 1 }); s.t('Désignation', 36, y + 4.4, { s: 2.4, b: 1 }); s.t('Échelle', 206, y + 4.4, { s: 2.4, b: 1, a: 'r' }); y += 6.5; const pas = Math.min(6, 215 / (F.length + 1)); [s, ...F].forEach((f, i) => { s.t(String(i + 1).padStart(2, '0'), 20, y + pas * .7, { s: Math.min(2.5, pas * .6), b: 1 }); s.t(f.titre, 36, y + pas * .7, { s: Math.min(2.5, pas * .6), w: 150 }); s.t(f.ech, 206, y + pas * .7, { s: Math.min(2.5, pas * .6), a: 'r' }); y += pas; s.l(18, y, 208, y, .15); }); for (const x of [18, 34, 190, 208]) s.l(x, 20, x, y, .25);
  const sy = [...new Map(p.sol.eq.map(e => [symDe(e.ref)?.[1] || 'Équipement spécifique', e.ref])).entries()]; s.t('Symboles', 218, 24, { s: 3, b: 1 }); sy.forEach(([n, r], i) => { const x = 224 + Math.floor(i / 13) * 92, Y = 34 + (i % 13) * 11; symb(s, r, x, Y, .8); s.t(n, x + 8, Y + 1, { s: 2.5, w: 78 }); });
  s.l(218, 178, 402, 178, .2); s.t('Conducteurs (IEC 60757)', 218, 185, { s: 3, b: 1 }); ['BK', 'BN', 'RD', 'OG', 'YE', 'GN', 'BU', 'WH', 'GNYE'].forEach((c, i) => { const x = 218 + Math.floor(i / 5) * 42, Y = 191 + (i % 5) * 5; s.l(x, Y - .8, x + 9, Y - .8, .5, c === 'GNYE' ? 'd' : '', FIL[c][0]); s.t(`${c}  ${FIL[c][1]}`, x + 11, Y, { s: 2.4 }); });
  s.t('Abréviations', 308, 185, { s: 3, b: 1 }); ['Z  zone de détection', 'AP  autoprotection', 'COM  commun', 'RFL  résistance de fin de ligne', 'ID  interrupteur différentiel', 'Q  disjoncteur', 'W  câble', 'REX  demande de sortie', 'CP  contact de porte'].forEach((t, i) => s.t(t, 308, 191 + i * 4.6, { s: 2.4 }));
  s.tt('Schémas établis avec des repères de bornes génériques. Ils se complètent avec la notice du matériel réellement posé. Conception à vérifier par une personne habilitée avant exécution.', 218, 238, 182, { s: 2.5 }); return s;
}
/* Cadre repéré et cartouche */
function cartouche(s, n, N, p, regl) {
  const c = new Planche(''), d = p.doe || {}, pose = d.statut === 'pose', D = (pose && d.date ? new Date(d.date + 'T12:00') : new Date(p.maj || Date.now())).toLocaleDateString('fr-FR'); c.r(10, 10, 400, 277, .25); c.r(15, 15, 390, 267, .7);
  for (let i = 0; i < 10; i++) { const x = 15 + i * 39; if (i) { c.l(x, 10, x, 15, .2); c.l(x, 282, x, 287, .2); } for (const y of [13.6, 285.6]) c.t(i + 1, x + 19.5, y, { s: 2.8, a: 'm' }); } 'ABCDEF'.split('').forEach((l, i) => { const y = 15 + i * 44.5; if (i) { c.l(10, y, 15, y, .2); c.l(405, y, 410, y, .2); } for (const x of [12.5, 407.5]) c.t(l, x, y + 23, { s: 2.8, a: 'm' }); });
  const Y = 254; c.r(15, Y, 390, 28, .7, '', '#ffffff'); for (const x of [105, 180, 262, 340, 372]) c.l(x, Y, x, 282, .35); for (let i = 1; i < 5; i++) c.l(15, Y + i * 5.6, 105, Y + i * 5.6, .18); for (const x of [23, 43, 88]) c.l(x, Y, x, 282, .18); [['Ind.', 19, 'm'], ['Date', 25], ['Modification', 45], ['Dessiné', 90]].forEach(([t, x, a]) => c.t(t, x, Y + 26.2, { s: 2.1, a })); c.t('A', 19, Y + 20.6, { s: 2.4, b: 1, a: 'm' }); c.t(D, 25, Y + 20.6, { s: 2.2 }); c.t(pose ? 'Tel que posé' : 'Première diffusion, étude', 45, Y + 20.6, { s: 2.2, w: 42 }); c.t(d.tech, 90, Y + 20.6, { s: 2.2, w: 14 });
  c.t(regl.soc || 'Entreprise à renseigner', 108, Y + 6.5, { s: 3.4, b: 1, w: 69 }); c.tt(regl.adr, 108, Y + 11.5, 69, { s: 2.2, n: 2 }); c.t([regl.tel, regl.siret && 'SIRET ' + regl.siret].filter(Boolean).join('  '), 108, Y + 25, { s: 2.1, w: 69 });
  c.t('Client et chantier', 183, Y + 4, { s: 2 }); c.t(p.client || 'À renseigner', 183, Y + 9.5, { s: 3.2, b: 1, w: 76 }); c.tt(p.adresse, 183, Y + 14.5, 76, { s: 2.4, n: 2 }); c.tt(p.sol.titre, 183, Y + 21.8, 76, { s: 2.2, n: 2 });
  c.t('Désignation du folio', 265, Y + 4, { s: 2 }); c.tt(s.titre, 265, Y + 10, 72, { s: 3.3, b: 1, n: 2 }); c.tt(s.sous, 265, Y + 19.6, 72, { s: 2.1, n: 3 });
  c.l(340, Y + 9.3, 405, Y + 9.3, .18); c.l(340, Y + 18.6, 405, Y + 18.6, .18); for (const [t, v, x, y] of [['Affaire', String(p.id || '').slice(-6).toUpperCase(), 342, 0], ['Date', D, 374, 0], ['Échelle', s.ech, 342, 9.3], ['Format', 'A3', 374, 9.3], ['État', pose ? 'POSÉ' : 'ÉTUDE', 342, 18.6], ['Folio', `${String(n).padStart(2, '0')} / ${String(N).padStart(2, '0')}`, 374, 18.6]]) { c.t(t, x, Y + y + 3, { s: 1.9 }); c.t(v, x, Y + y + 7.6, { s: 3.1, b: 1, w: 30 }); }
  s.o.push(...c.o); s.n = n;
}
function planches(p, regl) {
  if (!p.sol) return []; const cat = catalogue(regl, p), rep = reperes(p, cat), g = new Map(); for (const e of p.sol.eq) if (cat.has(e.ref)) g.set(e.ref, [...(g.get(e.ref) || []), e]);
  const F = [...synoptique(p, cat), ...plans(p, cat), ...principes(p, cat), ...cablages(p, cat), ...unifilaire(p, cat), ...tableau('Carnet de câbles', p.doe?.statut === 'pose' ? 'Tenants et aboutissants' : 'Longueurs calculées, à remplacer par les longueurs posées', [['Câble', 16], ['Tenant', 16], ['Désignation du tenant', 62], ['Aboutissant', 18], ["Désignation de l'aboutissant", 62], ['Local', 36], ['Type de câble', 58], ['Long. (m)', 16, 1]], liaisons(p, cat).map(l => [l.rc, l.de, l.deNom, l.a, l.aNom, l.piece, l.cabNom, l.m])), ...tableau('Nomenclature du matériel', 'Matériel implanté, hors câbles et consommables', [['Repères', 60], ['Désignation', 100], ['Marque et référence', 60], ['Local', 60], ['Qté', 12, 1]], [...g.values()].map(l => { const c = cat.get(l[0].ref), d = p.docs?.[c.ref] || regl.docs?.[c.ref] || {}; return [l.map(e => rep[e.id]).join(', '), c.nom, [d.mq, d.mod].filter(Boolean).join(' ') || 'À définir', [...new Set(l.map(e => p.pieces[e.piece]?.nom))].join(', '), l.length]; }))];
  F.unshift(garde(p, cat, F)); F.forEach((s, i) => cartouche(s, i + 1, F.length, p, regl)); return F;
}
