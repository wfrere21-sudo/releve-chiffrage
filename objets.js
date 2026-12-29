/* Relevé fidèle des objets d'une pièce : second passage dédié, types fermés, orientation, matière et façade photographiée */
async function analyserObjets(sample, p, i, images, signal, ids) {
  const pc = p.pieces[i], { L, P, H } = dims(pc), G = {}; for (const [k, t] of Object.entries(TYPES)) if (k !== 'autre') (G[t.g] ??= []).push(`${k} (${t.n}, ${t.d.map(v => +v.toFixed(2)).join('x')})`);
  const prompt = `Tu relèves le mobilier et les objets d'une pièce à partir de ${images.length} photo(s), pour la reconstruire en 3D à l'identique. Le client doit reconnaître SA pièce : chaque objet visible au bon endroit, à la bonne taille, dans le bon sens, avec la bonne couleur.
${NATURE}
${REPERE}
Pièce « ${pc.nom} » : L = ${L} m, P = ${P} m, H = ${H} m. Ouvertures : ${JSON.stringify(pc.ouv)}.
Repérage déjà fait (mur visible et position de ses 4 angles dans chaque photo, en fraction) : ${JSON.stringify(arr(ids).map((id, k) => ({ photo: k + 1, ...(pc.cal?.[id] ? { mur: pc.cal[id].mur, coins: pc.cal[id].q } : {}) })))}

TYPES AUTORISÉS (nom, largeur x profondeur x hauteur usuelles en m) :
${Object.entries(G).map(([g, l]) => `${g} : ${l.join(', ')}`).join('\n')}
autre : seulement pour un objet volumineux qui ne correspond à AUCUN type.

Méthode : parcours chaque photo de gauche à droite, liste d'abord les gros meubles, puis ce qui est posé dessus, au sol et accroché aux murs. Un même objet vu sur deux photos ne compte qu'une fois. Compte réellement : quatre chaises = quatre entrées. Regroupe seulement les petites séries (paires de chaussures alignées, vêtements pliés, cartons empilés) en une entrée à la bonne largeur. Situe chaque objet par rapport aux angles des murs et aux portes, puis vérifie : rien ne traverse un mur, une porte ou un autre meuble ; un meuble adossé touche son mur ; un objet posé est sur son support (z = hauteur du dessus). N'invente rien : pas d'objet supposé hors champ, pas de décoration ajoutée.

Réponds uniquement par un objet JSON :
{"objets":[{"t":"type","nom":"nom précis en français","x":num,"y":num,"z":num,"l":num,"p":num,"h":num,"rot":0,"c":"#rrggbb","mat":"bois|noyer|laque|metal|tissu|cuir|plastique","n":num,"photo":1,"facade":[[x,y],[x,y],[x,y],[x,y]],"nette":true}]}
40 objets au plus, du plus gros au plus petit. x,y = centre au sol. l = largeur vue de face, p = profondeur, h = hauteur, mesurées dans le repère de l'OBJET, pas de la pièce. rot = direction vers laquelle regarde la face avant : 0 = vers le mur C, 90 = vers le mur B, 180 = vers le mur A, 270 = vers le mur D, valeurs intermédiaires permises. Un meuble adossé au mur A a donc rot 0, au mur B rot 270, au mur C rot 180, au mur D rot 90. c = couleur dominante réelle, corrigée de l'éclairage. mat = matière dominante. n = nombre de portes ou de tiroirs s'il est visible, sinon omets-le.
facade : pour les meubles garnis (bibliothèque, étagères, cases, rayonnages, murs de chaussures), les cadres et affiches, et les objets "autre", les 4 angles de la face avant dans la photo (haut gauche, haut droit, bas droit, bas gauche), en fraction de l'image. nette = true seulement si cette face est entièrement visible, nette, sans personne ni objet devant. Sinon omets facade. Aucune personne ne doit être décrite.`;
  const j = await sample.json(prompt, { images, signal, modelTier: 'complex' }), l = arr(j?.objets); if (!l.length) return 0;
  const T = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', neuf = l.slice(0, 40).filter(o => o && Number.isFinite(num(o.x, NaN)) && Number.isFinite(num(o.y, NaN))).map(o => {
    const t = TYPES[o.t] ? o.t : typeDe({ nom: T(o.nom, 50) }), d = TYPES[t].d, C = (v, k) => borne(num(v, d[k]), d[k] * .35, d[k] * (/^(chaise|tabouret|fauteuil|wc|souris|clavier)/.test(t) ? 1.5 : 5)), r = Math.round(num(o.rot) / 5) * 5, q = arr(o.facade), id = arr(ids)[num(o.photo) - 1];
    const f = { id: uid(), t, nom: T(o.nom, 50) || TYPES[t].n, x: num(o.x), y: num(o.y), z: num(o.z), l: C(o.l, 0), p: C(o.p, 1), h: C(o.h, 2), rot: ((r % 360) + 360) % 360, c: /^#[0-9a-f]{6}$/i.test(o.c || '') ? o.c : '', mat: MATM[o.mat] ? o.mat : undefined };
    if (num(o.n) > 0) f.n = Math.min(12, Math.round(num(o.n))); if (id && o.nette === true && TYPES[t].fa === 2 && q.length === 4 && q.every(x => arr(x).length === 2 && x.every(v => Number.isFinite(v) && v > -.05 && v < 1.05))) f.ph = { id, q: q.map(x => x.map(v => borne(v, 0, 1))), on: 1 }; return f; });
  const mains = arr(pc.meub).filter(f => f.man); pc.meub = [...mains, ...neuf.filter(f => !mains.some(m => m.t === f.t && Math.hypot(m.x - f.x, m.y - f.y) < .8))]; ranger(pc); pc.sigO = pc.photos.join(); return pc.meub.length;
}
/* Remet d'équerre et recolle au mur ce qui doit l'être, pose les petits objets sur leur support */
function ranger(pc) {
  fixerMeubles(pc); const { L, P } = dims(pc);
  for (const f of pc.meub) { if (f.man) continue; const T = TYPES[f.t], q = Math.round(f.rot / 90) * 90 % 360; if (Math.abs(f.rot - Math.round(f.rot / 90) * 90) <= 10) f.rot = q; const e = emprise(f, pc), dos = { 0: e.y - e.ey / 2, 180: P - e.y - e.ey / 2, 90: e.x - e.ex / 2, 270: L - e.x - e.ex / 2 }[f.rot]; if (dos != null && (T.mur ? dos < 1.2 : (T.fa || /^(tele|frigo|lave|four|lit|canape|cuisine|evier|lavabo|wc)/.test(f.t)) && dos < .3)) { if (f.rot === 0) f.y = e.ey / 2; if (f.rot === 180) f.y = P - e.ey / 2; if (f.rot === 90) f.x = e.ex / 2; if (f.rot === 270) f.x = L - e.ex / 2; } if (T.s) poserSur(f, pc); }
}
function support(f, pc) { let z = 0; const e = emprise(f, pc); for (const g of arr(pc.meub)) { if (g === f) continue; const T = TYPES[typeDe(g)]; if (T.s || T.pl || (T.mur && g.t !== 'etagere_murale') || g.t === 'tapis') continue; const b = emprise(g, pc); if (b.h + b.z < 1.6 && Math.abs(e.x - b.x) < b.ex / 2 && Math.abs(e.y - b.y) < b.ey / 2) z = Math.max(z, b.z + (/^(canape|fauteuil|chaise|lit|pouf|banc)/.test(g.t) ? Math.min(b.h, .47) : b.h)); } return z; }
function poserSur(f, pc) { const z = support(f, pc); if (Math.abs(f.z - z) < .35 || f.z < .02 || !z) f.z = z; }
/* Façades redressées depuis les photos, gardées en mémoire */
const facesCache = new Map();
async function faces(pc) { const r = {}; for (const f of arr(pc.meub)) { if (!f.ph?.on || !f.ph.id) continue; const e = emprise(f, pc), k = f.ph.id + f.ph.q.join() + (e.h / e.l).toFixed(2); if (!facesCache.has(k)) { const u = await urlPhoto(f.ph.id).catch(() => null); if (!u) continue; facesCache.set(k, redresser(await chargerImg(u), f.ph.q, e.h / e.l)); } r[f.id] = facesCache.get(k); } return r; }
/* Gêne créée par un meuble : porte bloquée, équipement masqué */
function avisMeuble(p, cat, f, rep) {
  const pc = p.pieces[E.pi], e = emprise(f, pc), r = [], T = TYPES[f.t]; if (f.t === 'autre' && !(f.ph?.on)) r.push({ n: 'warn', t: "Objet non identifié : choisissez son type pour l'afficher dans le rendu." });
  if (!T.s && !T.pl && f.t !== 'tapis' && e.z < 1.9) for (const o of ouvertures(pc)) { if (o.type !== 'porte' && o.type !== 'passage') continue; const n = NORM[o.mur], a = surMur(pc, o.mur, o.a + .05, 0), b = surMur(pc, o.mur, o.b - .05, 0), X = [Math.min(a.x, b.x, a.x + n[0] * .7), Math.max(a.x, b.x, a.x + n[0] * .7)], Y = [Math.min(a.y, b.y, a.y + n[1] * .7), Math.max(a.y, b.y, a.y + n[1] * .7)]; if (e.x - e.ex / 2 < X[1] && e.x + e.ex / 2 > X[0] && e.y - e.ey / 2 < Y[1] && e.y + e.ey / 2 > Y[0]) r.push({ n: 'err', t: `Bloque ${NOMO[o.type]}.` }); }
  const nom = (f.nom || T.n).toLowerCase(); for (const q of arr(p.sol?.eq)) if (q.piece === E.pi) for (const a of avis(p, cat, q, rep)) if (a.t.includes(` : ${nom}.`)) r.push({ n: a.n, t: `${rep[q.id]} : ${a.t.charAt(0).toLowerCase() + a.t.slice(1)}` });
  return r.slice(0, 6);
}
