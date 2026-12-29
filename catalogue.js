/* Catalogue de base et moteur de chiffrage. Prix d'achat HT INDICATIFS : à remplacer par les tarifs du distributeur. */
const LOTS = {
  VID: { nom: 'Vidéosurveillance', l: 'C', c: '#0a5cff' },
  INT: { nom: 'Intrusion', l: 'I', c: '#f0a400' },
  INC: { nom: 'Système incendie', l: 'F', c: '#e6261f' },
  CTL: { nom: "Contrôle d'accès", l: 'A', c: '#b5179e' },
  VDI: { nom: 'Réseau et baie', l: 'R', c: '#5d6675' },
  BT: { nom: 'Courant fort BT', l: 'E', c: '#00a05a' }
};
const LOT_IDS = Object.keys(LOTS);
/* ref, lot, désignation, unité, prix d'achat, heures de pose, forme 3D, montage, câble, options {ch: mode chaîne, fov, por: portée} */
const BASE = [
['CAM-DOM4','VID','Caméra dôme IP PoE 4 Mpx, 2,8 mm, IR 30 m','u',95,1,'dome','plafond','C-CAT6',{fov:100,por:12}],
['CAM-DOM8','VID','Caméra dôme IP PoE 8 Mpx, 2,8 mm, IR 30 m','u',150,1,'dome','plafond','C-CAT6',{fov:105,por:16}],
['CAM-TUB4','VID','Caméra tube extérieure IP67 4 Mpx, 4 mm, IR 50 m','u',110,1.25,'tube','mur','C-CAT6',{fov:80,por:18}],
['CAM-TUB8','VID','Caméra tube 8 Mpx varifocale motorisée 2,8-12 mm','u',210,1.25,'tube','mur','C-CAT6',{fov:100,por:25}],
['CAM-PANO','VID','Caméra panoramique 360° 12 Mpx, plafond','u',320,1.25,'dome','plafond','C-CAT6',{fov:360,por:9}],
['CAM-PTZ','VID','Caméra PTZ zoom 25x extérieure','u',480,2,'dome','mur','C-CAT6',{fov:60,por:40}],
['VID-SUP','VID','Boîte de raccordement étanche pour caméra','u',14,.15,'','','',{}],
['NVR-8','VID','Enregistreur NVR 8 voies, 8 ports PoE','u',190,1.5,'coffret','mur','',{}],
['NVR-16','VID','Enregistreur NVR 16 voies, 16 ports PoE','u',340,2,'coffret','mur','',{}],
['NVR-32','VID','Enregistreur NVR 32 voies, sans PoE','u',420,2.5,'coffret','mur','',{}],
['HDD-4','VID','Disque dur vidéosurveillance 4 To','u',110,.25,'','','',{}],
['HDD-8','VID','Disque dur vidéosurveillance 8 To','u',190,.25,'','','',{}],
['VID-ECR','VID','Moniteur 24 pouces avec support mural','u',130,.75,'ecran','mur','C-CAT6',{}],
['VID-PAN',"VID","Panneau d'information réglementaire vidéo",'u',12,.25,'panneau','mur','',{}],
['VID-MES','VID','Paramétrage, accès distant et formation vidéo','ens',0,3,'','','',{}],
['INT-CEN','INT','Centrale intrusion hybride 32 zones, transmetteur IP/4G','u',320,3,'coffret','mur','',{}],
['INT-CENR','INT','Centrale intrusion radio, transmetteur IP/4G','u',230,1.5,'coffret','mur','',{}],
['INT-EXT','INT','Module extension 8 zones filaires','u',55,.5,'coffret','mur','C-ALA',{}],
['INT-CLA','INT','Clavier de commande à écran','u',85,.5,'clavier','mur','C-ALA',{}],
['INT-IRP','INT','Détecteur infrarouge passif filaire, 12 m 90°','u',28,.5,'pir','mur','C-ALA',{fov:90,por:12}],
['INT-DT','INT','Détecteur double technologie filaire, 12 m 90°','u',48,.5,'pir','mur','C-ALA',{fov:90,por:12}],
['INT-IRPR','INT','Détecteur infrarouge radio, 12 m 90°','u',55,.3,'pir','mur','',{fov:90,por:12}],
['INT-IRPC','INT','Détecteur radio avec photo de levée de doute','u',105,.35,'pir','mur','',{fov:90,por:12}],
['INT-CO','INT',"Contact d'ouverture filaire",'u',8,.4,'contact','mur','C-ALA',{}],
['INT-COR','INT',"Contact d'ouverture radio",'u',38,.25,'contact','mur','',{}],
['INT-BRI','INT','Détecteur de bris de vitre filaire','u',35,.5,'boitier','mur','C-ALA',{}],
['INT-SII','INT','Sirène intérieure filaire','u',25,.4,'sirene','mur','C-ALA',{}],
['INT-SIE','INT','Sirène extérieure avec flash, autoalimentée','u',75,.9,'sirene','mur','C-ALA',{}],
['INT-SIR','INT','Sirène radio avec flash','u',110,.5,'sirene','mur','',{}],
['INT-BAD','INT','Badge utilisateur','u',6,.05,'','','',{}],
['INT-BAT','INT','Batterie de secours 12 V','u',22,.1,'','','',{}],
['INT-MES','INT','Programmation, essais et formation intrusion','ens',0,2.5,'','','',{}],
['INC-T4','INC','Alarme incendie type 4 filaire, 2 boucles','u',110,1.25,'coffret','mur','',{}],
['INC-T4R','INC','Alarme incendie type 4 radio, centrale','u',160,.75,'coffret','mur','',{}],
['INC-2B','INC',"Bloc autonome d'alarme sonore principal type 2b",'u',320,2.5,'coffret','mur','',{}],
['INC-ECS','INC','ECS/CMSI adressable 1 boucle, SSI catégorie A','u',1450,8,'coffret','mur','',{}],
['INC-DM','INC','Déclencheur manuel conventionnel','u',14,.4,'dm','mur','C-SYT',{ch:1}],
['INC-DMA','INC','Déclencheur manuel adressable','u',42,.5,'dm','mur','C-SYT',{ch:1}],
['INC-DF','INC','Détecteur optique de fumée conventionnel','u',32,.5,'fumee','plafond','C-SYT',{ch:1}],
['INC-DFA','INC','Détecteur optique de fumée adressable','u',55,.5,'fumee','plafond','C-SYT',{ch:1}],
['INC-DTV','INC','Détecteur thermovélocimétrique adressable','u',50,.5,'fumee','plafond','C-SYT',{ch:1}],
['INC-IA',"INC","Indicateur d'action",'u',9,.25,'contact','mur','C-SYT',{ch:1}],
['INC-DS','INC','Diffuseur sonore non autonome','u',22,.4,'sirene','mur','C-CR1',{ch:1}],
['INC-DSV','INC','Diffuseur sonore et lumineux','u',65,.5,'sirene','mur','C-CR1',{ch:1}],
['INC-VEN','INC','Ventouse de maintien porte coupe-feu (DAS)','u',45,.75,'boitier','mur','C-CR1',{}],
['INC-DAAF','INC','Détecteur autonome DAAF NF EN 14604','u',15,.2,'fumee','plafond','',{}],
['INC-EXT','INC','Extincteur avec support et signalétique','u',48,.25,'extincteur','mur','',{}],
['INC-PLN',"INC","Plan d'évacuation et consignes de sécurité",'u',45,.4,'panneau','mur','',{}],
['INC-MES','INC','Essais fonctionnels et dossier incendie','ens',0,4,'','','',{}],
['CTL-UTL','CTL','Contrôleur 2 portes IP avec coffret','u',340,3,'coffret','mur','C-CAT6',{}],
['CTL-LEC','CTL','Lecteur de badge 13,56 MHz','u',95,.75,'clavier','mur','C-ALA',{}],
['CTL-VEN','CTL','Ventouse électromagnétique 300 kg','u',75,1.5,'boitier','mur','C-ALA',{}],
['CTL-GAC','CTL','Gâche électrique à rupture','u',45,1.25,'contact','mur','C-ALA',{}],
['CTL-BP','CTL','Bouton poussoir de sortie','u',18,.4,'prise','mur','C-ALA',{}],
['CTL-BBG','CTL','Déclencheur manuel vert de sortie','u',28,.4,'dmv','mur','C-ALA',{}],
['CTL-VIS','CTL','Interphone vidéo IP avec moniteur','u',380,3,'clavier','mur','C-CAT6',{}],
['CTL-ALI','CTL','Alimentation secourue 12 V 5 A','u',65,.5,'coffret','mur','',{}],
['CTL-BAD','CTL','Badge de proximité','u',3,.03,'','','',{}],
['CTL-MES',"CTL","Paramétrage et formation contrôle d'accès",'ens',0,2.5,'','','',{}],
['VDI-BAI','VDI','Baie murale 19 pouces 9U équipée','u',140,2,'baie','mur','',{}],
['VDI-PP','VDI','Panneau de brassage 24 ports Cat 6','u',65,1,'','','',{}],
['VDI-SW8','VDI','Switch administrable 8 ports PoE+','u',95,.75,'','','',{}],
['VDI-SW16','VDI','Switch administrable 16 ports PoE+','u',190,.75,'','','',{}],
['VDI-SW24','VDI','Switch administrable 24 ports PoE+','u',290,1,'','','',{}],
['VDI-RJ','VDI','Prise RJ45 Cat 6 avec boîte','u',9,.4,'prise','mur','C-CAT6',{}],
['VDI-RJD','VDI','Prise double RJ45 Cat 6 avec boîte','u',16,.6,'prise','mur','C-CAT6',{}],
['VDI-WIF','VDI','Borne wifi 6 PoE, plafond','u',120,.75,'fumee','plafond','C-CAT6',{}],
['VDI-OND','VDI','Onduleur 900 VA','u',140,.5,'','','',{}],
['VDI-REC','VDI','Recette et repérage par lien cuivre','u',0,.1,'','','',{}],
['BT-TAB4','BT','Coffret 4 rangées équipé, peignes et borniers','u',120,3,'tableau','mur','',{}],
['BT-TAB2','BT','Tableau divisionnaire 2 rangées','u',45,1.5,'tableau','mur','',{}],
['BT-DEP','BT',"Dépose et mise en sécurité de l'existant",'ens',0,4,'','','',{}],
['BT-ID40','BT','Interrupteur différentiel 40 A 30 mA type A','u',38,.3,'','','',{}],
['BT-ID63','BT','Interrupteur différentiel 63 A 30 mA type A','u',52,.3,'','','',{}],
['BT-D10','BT','Disjoncteur 10 A courbe C','u',7,.15,'','','',{}],
['BT-D16','BT','Disjoncteur 16 A courbe C','u',7,.15,'','','',{}],
['BT-D20','BT','Disjoncteur 20 A courbe C','u',7.5,.15,'','','',{}],
['BT-D32','BT','Disjoncteur 32 A courbe C','u',11,.2,'','','',{}],
['BT-PAR','BT','Parafoudre type 2 avec protection','u',75,.5,'','','',{}],
['BT-PC','BT','Prise de courant 16 A 2P+T','u',6,.35,'prise','mur','C-3G25',{ch:1}],
['BT-PCD','BT','Prise double 16 A 2P+T','u',11,.45,'prise','mur','C-3G25',{ch:1}],
['BT-PCE','BT','Prise 16 A étanche IP55','u',9,.4,'prise','mur','C-3G25',{ch:1}],
['BT-INT','BT','Interrupteur ou va-et-vient','u',6,.35,'prise','mur','C-3G15',{ch:1}],
['BT-DET','BT','Détecteur de présence 360° plafond','u',48,.5,'fumee','plafond','C-3G15',{ch:1}],
['BT-DAL','BT','Dalle LED 600x600 4000 K','u',32,.5,'dalle','plafond','C-3G15',{ch:1}],
['BT-SPO','BT','Spot LED encastré','u',12,.35,'spot','plafond','C-3G15',{ch:1}],
['BT-REG','BT','Réglette LED étanche 1,20 m','u',28,.5,'reglette','plafond','C-3G15',{ch:1}],
['BT-BAES',"BT","Bloc autonome d'évacuation BAES 45 lm",'u',42,.5,'baes','mur','C-3G15',{ch:1}],
['BT-IRV','BT','Borne de recharge 7,4 kW','u',620,4,'coffret','mur','C-3G10',{}],
['BT-ESS','BT','Mesures, essais et mise en service BT','ens',0,3,'','','',{}],
['BT-CON','BT','Attestation de conformité et démarches','ens',130,.5,'','','',{}],
['C-CAT6','VDI','Câble Cat 6 F/UTP LSZH','m',.65,.035,'','','',{}],
['C-ALA','INT','Câble alarme 6x0,22 mm² blindé','m',.45,.035,'','','',{}],
['C-SYT','INC','Câble incendie SYT1 1 paire 8/10 rouge','m',.55,.035,'','','',{}],
['C-CR1','INC','Câble résistant au feu CR1-C1 2x1,5 mm²','m',1.3,.045,'','','',{}],
['C-3G15','BT','Câble U-1000 R2V 3G1,5 mm²','m',.75,.035,'','','',{}],
['C-3G25','BT','Câble U-1000 R2V 3G2,5 mm²','m',1.15,.04,'','','',{}],
['C-3G10','BT','Câble U-1000 R2V 3G10 mm²','m',4.8,.07,'','','',{}],
['P-GOU','VDI','Goulotte PVC 40x40 mm avec accessoires','m',4.5,.12,'','','',{}],
['P-IRL','VDI','Tube IRL 20 mm avec fixations','m',1.2,.1,'','','',{}],
['P-FXP','VDI','Fixations et cheminement en faux plafond','m',1.4,.05,'','','',{}],
['P-ENC','VDI','Saignée, gaine ICTA et rebouchage','m',.9,.3,'','','',{}],
['P-CLO','VDI','Gaine ICTA en cloison avant fermeture','m',.7,.05,'','','',{}]
].map(a => ({ ref:a[0], lot:a[1], nom:a[2], u:a[3], pa:a[4], h:a[5], forme:a[6], mont:a[7], cab:a[8], o:a[9] }));
/* Fournitures calculées par le logiciel : jamais demandées à l'IA */
const AUTO = r => /^(C-|P-)/.test(r);
const POSES = { fxp:['Faux plafond','P-FXP'], gou:['Goulotte apparente','P-GOU'], irl:['Tube IRL apparent','P-IRL'], enc:['Encastré, saignées','P-ENC'], clo:['Cloisons neuves','P-CLO'] };
const SITES = ['Logement','Commerce','Bureaux','Restaurant ou hôtel','Établissement scolaire','Établissement de santé','Atelier ou entrepôt','Parties communes','Autre'];
const REGL0 = { taux:52, revient:34, coefM:1.4, alea:3, depl:55, chute:12, surfDF:60, soc:'', adr:'', siret:'', tel:'', valid:30, acompte:30, prix:{}, plus:[], maj:0 };
const TERMINUS = { 'C-CAT6':/^(VDI-BAI|NVR)/, 'C-ALA':/^(INT-CEN|CTL-UTL)/, 'C-SYT':/^INC-(T4|2B|ECS)/, 'C-CR1':/^INC-(T4|2B|ECS)/, 'C-3G15':/^BT-TAB/, 'C-3G25':/^BT-TAB/, 'C-3G10':/^BT-TAB/ };

/* Tête de raccordement d'un câble : propre au lot quand elle existe, sinon la tête générique */
const teteDe = (eq, cab, lot, ou = () => true) => { const T = { VID: /^NVR/, CTL: cab === 'C-ALA' ? /^CTL-UTL/ : /^VDI-BAI/, VDI: /^VDI-BAI/, INT: /^INT-CEN/ }[lot], l = eq.filter(ou); return (T && (l.find(e => T.test(e.ref)) || (eq.some(e => T.test(e.ref)) ? null : undefined))) ?? (T && eq.some(e => T.test(e.ref)) ? undefined : l.find(e => TERMINUS[cab]?.test(e.ref))); };
const num = (v, d = 0) => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : d; };
const borne = (v, a, b) => Math.min(b, Math.max(a, v));
const arr = v => Array.isArray(v) ? v : [];

function catalogue(regl, p) {
  const m = new Map();
  for (const c of [...BASE, ...arr(regl.plus)]) m.set(c.ref, { ...c, ...(regl.prix[c.ref] || {}) });
  for (const c of arr(p?.sol?.hc)) m.set(c.ref, c);
  return m;
}
const dims = pc => ({ L: borne(num(pc.L, 5), 1, 80), P: borne(num(pc.P, 4), 1, 80), H: borne(num(pc.H, 2.6), 1.8, 20) });

/* Ramène un équipement sur sa surface réelle : mur A (fond), B (droite), C (face au fond), D (gauche), plafond, sol */
function caler(e, pc, c) {
  const { L, P, H } = dims(pc);
  let x = borne(num(e.x, L / 2), 0, L), y = borne(num(e.y, P / 2), 0, P), z = borne(num(e.z, 2), 0, H), mur = String(e.mur || '');
  if (!'ABCD'.includes(mur) || mur.length !== 1) mur = c?.mont === 'mur' ? '' : (mur === 'sol' ? 'sol' : 'plafond');
  if (!mur) { const d = [[y,'A'],[L - x,'B'],[P - y,'C'],[x,'D']].sort((a, b) => a[0] - b[0]); mur = d[0][1]; }
  if (mur === 'A') y = 0; if (mur === 'C') y = P; if (mur === 'B') x = L; if (mur === 'D') x = 0;
  if (mur === 'plafond') z = H; if (mur === 'sol') z = 0;
  return { x, y, z, mur };
}
const sortie = pc => {
  const { L, P } = dims(pc), o = arr(pc.ouv).find(o => o.type === 'porte');
  if (!o) return { x: 0, y: P };
  const m = num(o.pos) + num(o.l, .9) / 2;
  return o.mur === 'A' ? { x: m, y: 0 } : o.mur === 'C' ? { x: m, y: P } : o.mur === 'B' ? { x: L, y: m } : { x: 0, y: m };
};
/* Chemin horizontal d'un câble : droit en faux plafond ou encastré, le long des murs en pose apparente */
function chemin(pc, a, b, pose) {
  const { L, P } = dims(pc); if (!/^(gou|irl)$/.test(pose || '')) return [[a.x, a.y], [b.x, a.y], [b.x, b.y]];
  const T = 2 * (L + P), pt = s => { s = (s % T + T) % T; return s <= L ? [s, 0] : s <= L + P ? [L, s - L] : s <= 2 * L + P ? [2 * L + P - s, P] : [0, T - s]; };
  const S = p => [[p.y, p.x], [L - p.x, L + p.y], [P - p.y, 2 * L + P - p.x], [p.x, T - p.y]].sort((u, v) => u[0] - v[0])[0][1];
  const sa = S(a), sb = S(b), av = ((sb - sa) % T + T) % T, sens = av <= T / 2 ? 1 : -1, lg = sens > 0 ? av : T - av, r = [[a.x, a.y], pt(sa)];
  for (const c of [0, L, L + P, 2 * L + P].map(c => (((c - sa) * sens) % T + T) % T).filter(d => d > .001 && d < lg - .001).sort((x, y) => x - y)) r.push(pt(sa + sens * c));
  r.push(pt(sb), [b.x, b.y]); return r;
}
/* Descente murale : contourne une porte ou une fenêtre située au-dessus de l'appareil */
function descente(pc, q) {
  if (!'ABCD'.includes(q.mur)) return { px: q.x, py: q.y, dev: 0 }; const { L, P } = dims(pc), l = 'AC'.includes(q.mur) ? L : P, u = 'AC'.includes(q.mur) ? q.x : q.y;
  const o = arr(pc.ouv).filter(o => o.mur === q.mur).map(o => { const w = borne(num(o.l, .9), .3, l), a = borne(num(o.pos), 0, l - w), al = o.type === 'fenetre' ? num(o.al, 1) : 0; return [a, a + w, al + num(o.h, 2.04)]; }).find(([a, b, h]) => u > a - .02 && u < b + .02 && q.z < h - .05); if (!o) return { px: q.x, py: q.y, dev: 0 };
  const c = [o[0] - .1, o[1] + .1].filter(v => v > .02 && v < l - .02).sort((a, b) => Math.abs(a - u) - Math.abs(b - u))[0]; if (c == null) return { px: q.x, py: q.y, dev: 0 }; return { px: 'AC'.includes(q.mur) ? c : q.x, py: 'AC'.includes(q.mur) ? q.y : c, dev: Math.abs(c - u) };
}
/* Longueur d'un trajet qui réutilise un cheminement déjà tracé */
const commun = (a, b, S) => { const v = Math.abs(a[0] - b[0]) < .01, i = v ? 1 : 0, j = v ? 0 : 1, lo = Math.min(a[i], b[i]), hi = Math.max(a[i], b[i]), R = []; for (const [c, d] of S) { if ((Math.abs(c[0] - d[0]) < .01) !== v || Math.abs(c[j] - a[j]) > .16) continue; const x = Math.max(lo, Math.min(c[i], d[i])), y = Math.min(hi, Math.max(c[i], d[i])); if (y > x) R.push([x, y]); } R.sort((x, y) => x[0] - y[0]); let s = 0, e = lo; for (const [x, y] of R) if (y > e) { s += y - Math.max(x, e); e = y; } return s; };
/* Tracés par pièce : les courants faibles partagent un cheminement, les courants forts le leur. descente depuis le plafond + cheminement à angle droit */
function traces(p, cat, pi) {
  const pc = p.pieces[pi], { H } = dims(pc), out = [], eq = arr(p.sol?.eq);
  const ici = eq.filter(e => e.piece === pi).map(e => ({ e, c: cat.get(e.ref) })).filter(x => x.c?.cab).map(x => ({ ...x, pt: caler(x.e, pc, x.c) }));
  const groupes = {}, voies = [[], []];
  for (const x of ici) (groupes[x.c.cab + '|' + x.c.lot] ??= []).push(x);
  for (const [cle, g] of Object.entries(groupes)) { const [cab, lot] = cle.split('|');
    const t = teteDe(eq, cab, lot, e => e.piece === pi), dehors = !t && num(pc.dist, 10);
    const tp = t ? caler(t, pc, cat.get(t.ref)) : { ...sortie(pc), z: H };
    const fam = lot === 'BT' ? 1 : 0, seg = (a, b) => {
      const da = descente(pc, a), db = descente(pc, b), A = { x: da.px, y: da.py }, B = { x: db.px, y: db.py }, long = c => c.slice(1).reduce((s, q, i) => s + Math.abs(q[0] - c[i][0]) + Math.abs(q[1] - c[i][1]), 0), part = (c, S) => c.slice(1).reduce((s, q, i) => s + commun(c[i], q, S), 0), ch0 = chemin(pc, A, B, p.pose), T = /^(gou|irl)$/.test(p.pose || '') ? [ch0] : [ch0, [[A.x, A.y], [A.x, B.y], [B.x, B.y]]];
      const ch = T.map(c => ({ c, k: long(c) - part(c, voies[fam]) + part(c, voies[1 - fam]) * 1.5 })).sort((x, y) => x.k - y.k)[0].c, m = long(ch), neuf = m - part(ch, voies[fam]); for (let i = 1; i < ch.length; i++) if (Math.abs(ch[i][0] - ch[i - 1][0]) + Math.abs(ch[i][1] - ch[i - 1][1]) > .02) voies[fam].push([ch[i - 1], ch[i]]);
      return { cab, lot: a.lot, a: { ...a, ...da }, b: { ...b, ...db }, ch, neuf, m: m + da.dev + db.dev + (H - a.z) + (H - b.z) }; };
    const etoile = g.filter(x => !x.c.o?.ch), chaine = g.filter(x => x.c.o?.ch);
    for (const x of etoile) out.push({ ...seg({ ...x.pt, lot: x.c.lot }, tp), ext: dehors || 0, e: x.e.id, t: t?.id || null });
    let prec = t?.id || null, cur = tp, reste = [...chaine], premier = true;
    while (reste.length) {
      reste.sort((a, b) => Math.abs(a.pt.x - cur.x) + Math.abs(a.pt.y - cur.y) - Math.abs(b.pt.x - cur.x) - Math.abs(b.pt.y - cur.y));
      const x = reste.shift(); out.push({ ...seg({ ...x.pt, lot: x.c.lot }, cur), ext: premier ? dehors || 0 : 0, e: x.e.id, t: prec, suite: !premier }); prec = x.e.id; cur = x.pt; premier = false;
    }
  }
  return out;
}
function chiffrer(p, regl) {
  const cat = catalogue(regl, p), q = new Map(), add = (r, n) => { if (n > 0 && cat.has(r)) q.set(r, (q.get(r) || 0) + n); };
  if (p.sol) {
    const eq = arr(p.sol.eq);
    for (const e of eq) add(e.ref, 1);
    for (const x of arr(p.sol.compl)) if (!AUTO(x.ref)) add(x.ref, num(x.q));
    const chute = 1 + num(regl.chute) / 100, cab = {}; let chem = 0;
    p.pieces.forEach((pc, i) => {
      const t = traces(p, cat, i); if (!t.length) return;
      for (const s of t) cab[s.cab] = (cab[s.cab] || 0) + s.m + s.ext;
      /* cheminement mutualisé : ossature de la pièce + descentes, sans dépasser la longueur de câble */
      const { H } = dims(pc), tot = t.reduce((a, s) => a + s.m, 0);
      chem += Math.min(tot, t.reduce((a, s) => a + s.neuf + (H - s.a.z) + s.a.dev, 0)) + Math.max(...t.map(s => s.ext));
    });
    for (const r in cab) add(r, Math.ceil(cab[r] * chute));
    add((POSES[p.pose] || POSES.fxp)[1], Math.ceil(chem));
    const n = re => eq.filter(e => re.test(e.ref)).length;
    const d10 = Math.ceil(n(/^BT-(DAL|SPO|REG|BAES)/) / 8), d20 = Math.ceil(n(/^BT-PC/) / 8), irv = n(/^BT-IRV/);
    add('BT-D32', irv); add('BT-ID40', irv);
    add('BT-D10', d10); add('BT-D20', d20); add('BT-ID40', Math.ceil((d10 + d20) / 8));
    add('VDI-REC', eq.reduce((a, e) => a + (cat.get(e.ref)?.cab === 'C-CAT6' ? 1 : 0), 0));
  }
  const over = p.over || {};
  for (const r in over) if (!q.has(r) && over[r].q != null && cat.has(r)) q.set(r, 0);
  const k = p.occupe ? 1.15 : 1, kr = p.travaux === 'reno' ? 1.2 : 1, al = 1 + num(regl.alea) / 100, lignes = [];
  for (const [ref, auto] of q) {
    const c = cat.get(ref), o = over[ref] || {}, n = o.q != null ? num(o.q) : auto, pa = o.pa != null ? num(o.pa) : num(c.pa), h = (o.h != null ? num(o.h) : num(c.h)) * k * kr;
    const pu = Math.round((pa * num(regl.coefM, 1) + h * num(regl.taux)) * al * 100) / 100;
    lignes.push({ ref, lot: c.lot, nom: c.nom, u: c.u, q: n, auto, pa, h, hb: o.h != null ? num(o.h) : num(c.h), pu, tot: Math.round(pu * n * 100) / 100, modif: Object.keys(o).length > 0 });
  }
  lignes.sort((a, b) => LOT_IDS.indexOf(a.lot) - LOT_IDS.indexOf(b.lot) || AUTO(a.ref) - AUTO(b.ref));
  const heures = lignes.reduce((a, l) => a + l.h * l.q, 0), jours = Math.ceil(heures / 7 - .01), dep0 = jours * num(regl.depl); let depl = dep0;
  const cout = lignes.reduce((a, l) => a + l.pa * l.q, 0) + heures * num(regl.revient) + dep0;
  /* Marge propre à ce client : tous les prix de vente sont mis à l'échelle, remise comprise. Les réglages ne changent pas. */
  if (typeof p.marge === 'number') {
    const b0 = lignes.reduce((a, l) => a + l.tot, 0) + depl, k = b0 ? cout / (1 - borne(p.marge, 0, 80) / 100) / (1 - borne(num(p.remise), 0, 95) / 100) / b0 : 1;
    for (const l of lignes) { l.pu = Math.round(l.pu * k * 100) / 100; l.tot = Math.round(l.pu * l.q * 100) / 100; } depl = Math.round(depl * k * 100) / 100;
  }
  const brut = lignes.reduce((a, l) => a + l.tot, 0) + depl, remise = brut * num(p.remise) / 100, ht = brut - remise;
  const tva = ht * num(p.tva, 20) / 100;
  return { lignes, heures, jours, depl, remise, ht, tva, ttc: ht + tva, cout, marge: ht - cout, tauxMarge: ht ? (ht - cout) / ht * 100 : 0 };
}
/* Contrôles calculés, indépendants de l'IA */
function controles(p, regl) {
  const r = [], s = p.sol; if (!s) return r;
  const cat = catalogue(regl, p), dev = chiffrer(p, regl), eq = arr(s.eq), Q = re => dev.lignes.filter(l => re.test(l.ref)).reduce((a, l) => a + l.q, 0);
  const add = (n, t) => r.push({ n, t }), public_ = /Commerce|Restaurant|scolaire|santé/.test(p.site);
  const cams = Q(/^CAM-/), voies = Q(/^NVR-8$/) * 8 + Q(/^NVR-16$/) * 16 + Q(/^NVR-32$/) * 32;
  if (cams) {
    if (voies < cams) add('err', `${cams} caméras pour ${voies} voies d'enregistrement : ajoutez un enregistreur ou passez au modèle supérieur.`);
    else add('ok', `${voies} voies d'enregistrement pour ${cams} caméras.`);
    const to = Math.round(dev.lignes.filter(l => /^CAM-/.test(l.ref)).reduce((a, l) => a + l.q * (/8|PANO/.test(l.ref) ? 6 : 4), 0) * 86400 * num(p.jours, 15) / 8 / 1e6 * 10) / 10, dd = Q(/^HDD-4$/) * 4 + Q(/^HDD-8$/) * 8;
    add(dd < to ? 'err' : 'ok', `Stockage : environ ${String(to).replace('.', ',')} To pour ${num(p.jours, 15)} jours en continu (4 à 6 Mbit/s par caméra), ${dd} To prévus.`);
  }
  const poe = eq.filter(e => cat.get(e.ref)?.cab === 'C-CAT6' && /^(CAM|VDI-WIF)/.test(e.ref)).length, ports = Q(/^NVR-8$/) * 8 + Q(/^NVR-16$/) * 16 + Q(/^VDI-SW8/) * 8 + Q(/^VDI-SW16/) * 16 + Q(/^VDI-SW24/) * 24;
  if (poe && ports < poe) add('err', `${poe} équipements PoE pour ${ports} ports disponibles.`);
  const df = /^INC-(DF|DTV)/;
  p.pieces.forEach((pc, i) => {
    const { L, P, H } = dims(pc), n = eq.filter(e => e.piece === i && df.test(e.ref)).length, max = num(regl.surfDF, 60);
    if (n && L * P / n > max) add('err', `${pc.nom} : ${Math.round(L * P / n)} m² par détecteur incendie, au-delà de l'hypothèse de ${max} m².`);
    if (eq.some(e => e.piece === i) && H > 3.5) add('warn', `${pc.nom} : ${String(H).replace('.', ',')} m sous plafond, prévoir nacelle ou échafaudage (non chiffré).`);
    if (pc.est?.L || pc.est?.P || pc.est?.H) add('warn', `${pc.nom} : dimensions estimées sur photo, à mesurer avant envoi du devis.`);
  });
  if (eq.some(e => /^INC-(DF|DM|DS)/.test(e.ref)) && !Q(/^INC-(T4|2B|ECS)/)) add('err', "Équipements incendie sans centrale ni tableau d'alarme.");
  if (eq.some(e => /^INT-(IRP$|DT|CO$|BRI|SI|IRPR|COR)/.test(e.ref)) && !Q(/^INT-CEN/)) add('err', "Détecteurs intrusion sans centrale.");
  if (Q(/^BT-/) && !Q(/^BT-TAB/)) add('warn', "Circuits BT repris sur le tableau existant : vérifier les emplacements libres, le différentiel et la terre.");
  if (p.site === 'Logement' && num(p.tva) === 10) add('warn', "TVA à 10 % : réservée au logement achevé depuis plus de deux ans.");
  { const rep = reperes(p, cat); let nw = 0; for (const e of eq) for (const a of avis(p, cat, e, rep)) if (a.n === 'err') add('err', `${rep[e.id]}, ${p.pieces[e.piece]?.nom} : ${a.t.replace(/^[A-ZÀÉ](?=[a-zà-ÿ ])/, c => c.toLowerCase())}`); else nw++; if (nw) add('warn', `Implantation : ${nw} point${nw > 1 ? 's' : ''} de pose à regarder, détaillé${nw > 1 ? 's' : ''} dans la vue Plan.`); for (const pi in p.pieces) for (const t of traces(p, cat, +pi)) if (t.cab === 'C-CAT6' && t.m + t.ext > 90) add('err', `${rep[t.e]} : liaison Cat 6 de ${Math.round(t.m + t.ext)} m, au-delà de 90 m.`); }
  const o = { err: 0, warn: 1, ok: 2 };
  return r.sort((a, b) => o[a.n] - o[b.n]);
}
/* Nettoie la réponse de l'IA : références connues, surfaces valides, limites raisonnables */
function normaliser(j, p, regl) {
  if (!j || typeof j !== 'object') throw { code: 'invalid_json' };
  const S = (v, n = 400) => typeof v === 'string' ? v.slice(0, n) : '', L = (v, n = 8) => arr(v).map(x => S(x)).filter(Boolean).slice(0, n);
  const hc = arr(j.hors_catalogue).slice(0, 15).map((c, i) => ({ ref: 'HC-' + (i + 1), lot: LOTS[c.lot] ? c.lot : 'BT', nom: S(c.designation, 120) || 'Fourniture spécifique', u: S(c.unite, 6) || 'u', pa: Math.max(0, num(c.pa)), h: Math.max(0, num(c.h)), forme: 'boitier', mont: 'mur', cab: '', o: {}, q: num(c.qte, 1) }));
  const cat = catalogue(regl, null), eq = [], inconnus = new Set(), compl = hc.map(c => ({ ref: c.ref, q: c.q, r: '' }));
  for (const e of arr(j.equipements).slice(0, 250)) {
    const c = cat.get(e?.ref), pi = Math.round(num(e?.piece, 0));
    if (!c || AUTO(e.ref)) { inconnus.add(S(e?.ref, 30)); continue; }
    if (!p.pieces[pi] || !c.forme) { compl.push({ ref: e.ref, q: 1, r: S(e.role, 160) }); continue; }
    const v = e.vers && typeof e.vers === 'object' ? { x: num(e.vers.x), y: num(e.vers.y) } : null;
    eq.push({ id: 'e' + eq.length + Math.random().toString(36).slice(2, 6), ref: e.ref, piece: pi, ...caler(e, p.pieces[pi], c), vers: v, role: S(e.role, 200) });
  }
  for (const x of arr(j.complements).slice(0, 60)) if (cat.has(x?.ref)) { if (!AUTO(x.ref)) compl.push({ ref: x.ref, q: Math.max(0, num(x.qte, 1)), r: S(x.raison, 160) }); } else inconnus.add(S(x?.ref, 30));
  if (!eq.length && !compl.length) throw { code: 'invalid_json' };
  return { titre: S(j.titre, 90) || 'Solution proposée', synthese: S(j.synthese, 900), pourquoi: L(j.pourquoi, 6), ecartees: arr(j.ecartees).slice(0, 4).map(x => ({ s: S(x?.solution, 120), r: S(x?.raison) })), etapes: L(j.etapes, 10), verifier: [...L(j.verifier), ...[...inconnus].filter(Boolean).map(x => `Référence absente du catalogue, non chiffrée : ${x}`)], eq, compl, hc };
}
function reperes(p, cat) {
  const n = {}, m = {};
  for (const e of arr(p.sol?.eq)) { const l = cat.get(e.ref)?.lot || 'BT'; n[l] = (n[l] || 0) + 1; m[e.id] = LOTS[l].l + n[l]; }
  return m;
}
