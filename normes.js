/* Points réglementaires et normatifs cruciaux, calculés sur l'étude. n : err (à corriger), conf (à confirmer), ok.
   Aide à la conception : ne vaut ni étude réglementaire ni attestation de conformité. */
const PUBLIC = p => /Commerce|Restaurant|scolaire|santé|Hôtel/i.test(p.site);
function normes(p, regl) {
  const r = [], s = p.sol; if (!s) return r; const cat = catalogue(regl, p), eq = arr(s.eq), rep = reperes(p, cat), lignes = chiffrer(p, regl).lignes, Q = re => lignes.filter(x => re.test(x.ref)).reduce((a, x) => a + x.q, 0), a = re => eq.filter(e => re.test(e.ref)), pos = e => caler(e, p.pieces[e.piece], cat.get(e.ref)), li = l => l.slice(0, 6).map(e => rep[e.id]).join(', ') + (l.length > 6 ? '…' : '');
  const add = (lot, n, t, ref, l = []) => r.push({ lot, n, t, ref, ids: l.map(e => e.id) }), eff = num(p.effectif), opt = arr(p.precis), som = opt.includes('Locaux à sommeil'), erp = PUBLIC(p), ext = p.pieces.flatMap((pc, i) => ouvertures(pc).filter(o => o.type === 'porte' && o.ext).map(o => ({ o, pc, i })));
  /* incendie */
  const inc = a(/^INC-(?!DAAF|EXT|PLN)/), dm = a(/^INC-DMA?$/), ds = a(/^INC-DSV?$/), df = a(/^INC-(DF|DTV)/);
  if (eff > 50 && !a(/^INC-(T4|2B|ECS)/).length) add('INC', p.lots.includes('INC') ? 'err' : 'conf', `${eff} personnes : une alarme sonore est obligatoire au-delà de 50 personnes, aucune n'est prévue.`, 'Code du travail, R. 4227-34');
  if (inc.length) {
    if (!eff) add('INC', 'conf', "Effectif non renseigné : il commande le type d'alarme. Demandez-le au client et saisissez-le dans Besoin, Précisions.", erp ? 'Règlement de sécurité ERP, MS 62' : 'Code du travail, R. 4227-34');
    add('INC', 'conf', erp ? `Établissement recevant du public : type, catégorie et équipement d'alarme (1, 2a, 2b, 3 ou 4) à faire valider avant commande.` : "Type d'alarme à confirmer selon l'effectif et l'activité.", erp ? 'Règlement de sécurité ERP, MS 62' : 'Arrêté du 4 novembre 1993');
    if (som && !a(/^INC-ECS/).length) add('INC', 'err', "Locaux à sommeil : la détection automatique et un équipement d'alarme de type 1 sont en principe exigés, l'étude n'a pas d'ECS/CMSI.", 'Règlement de sécurité ERP, dispositions par type');
    for (const { o, pc, i } of ext) { const ok = dm.some(e => { const q = pos(e), z = surMur(pc, o.mur, o.a + o.l / 2, 1.3); return e.piece === i && Math.hypot(q.x - z.x, q.y - z.y) < o.l / 2 + 1.6; }); add('INC', ok ? 'ok' : 'err', ok ? `${pc.nom} : déclencheur manuel à côté de la sortie.` : `${pc.nom} : pas de déclencheur manuel à côté de la sortie vers l'extérieur (${MURS[o.mur].toLowerCase()}).`, 'MS 65 et NF S 61-970'); }
    if (!ext.length && dm.length) add('INC', 'conf', "Aucune sortie vers l'extérieur n'est identifiée : précisez les portes dans Photos pour contrôler les déclencheurs manuels.", 'MS 65');
    const bas = ds.filter(e => pos(e).z < 2.249); if (ds.length) add('INC', bas.length ? 'err' : 'ok', bas.length ? `Diffuseur sonore à moins de 2,25 m du sol : ${li(bas)}.` : 'Diffuseurs sonores à 2,25 m ou plus.', 'MS 65', bas);
    const hd = dm.filter(e => { const z = pos(e).z; return z > 1.305 || z < .895; }); if (dm.length) add('INC', hd.length ? 'err' : 'ok', hd.length ? `Déclencheur manuel hors de 0,90 à 1,30 m : ${li(hd)}.` : 'Déclencheurs manuels entre 0,90 et 1,30 m du sol.', 'NF S 61-970', hd);
    if (df.length) { const g = df.filter(e => { const q = pos(e), { L, P } = dims(p.pieces[e.piece]); return Math.min(q.x, L - q.x, q.y, P - q.y) < .499 && Math.min(L, P) > 1.2; }); add('INC', g.length ? 'err' : 'ok', g.length ? `Détecteur incendie à moins de 0,50 m d'un mur : ${li(g)}.` : 'Détecteurs incendie à 0,50 m au moins des murs.', 'NF S 61-970', g); }
    const sans = p.pieces.filter((pc, i) => !ds.some(e => e.piece === i)); if (ds.length) add('INC', 'conf', `Signal d'évacuation audible en tout point : à mesurer à la mise en service${sans.length ? `. Sans diffuseur : ${sans.map(x => x.nom).join(', ')}` : ''}.`, 'Règlement de sécurité ERP, MS 64');
    if (Q(/^C-CR1/)) add('INC', 'ok', 'Diffuseurs sonores raccordés en câble résistant au feu CR1-C1.', 'NF S 61-932');
    const mq = marqueDe(p, 'INC'), h = inc.filter(e => !fiche_(p, e.ref).mod), nc = inc.filter(e => fiche_(p, e.ref).sur === 0); if (h.length) add('INC', 'conf', `Pas de référence ${mq || 'choisie'} pour ${li(h)} : prenez un matériel certifié NF et compatible avec le tableau.`, 'NF-SSI', h);
    if (h.length !== inc.length) add('INC', 'conf', `Système ${mq} : demander au constructeur les certificats NF-SSI${nc.length ? ', les références exactes' : ''} et le document d'associativité de l'ensemble.`, 'NF S 61-931 et NF-SSI', nc);
  }
  /* vidéo */
  const cam = a(/^CAM-/);
  if (cam.length) {
    if (erp) add('VID', 'conf', "Autorisation préfectorale à obtenir avant la mise en service, valable 5 ans.", 'Code de la sécurité intérieure, L. 252-1 et L. 252-4');
    add('VID', num(p.jours, 15) > 30 ? 'err' : 'ok', num(p.jours, 15) > 30 ? `Conservation demandée de ${p.jours} jours : un mois maximum.` : `Conservation de ${num(p.jours, 15)} jours, dans la limite d'un mois.`, 'CSI et CNIL');
    const pan = a(/^VID-PAN/); add('VID', pan.length ? 'ok' : 'err', pan.length ? "Panneau d'information prévu. À compléter : responsable, durée, droits et contact." : "Aucun panneau d'information prévu.", 'RGPD et CNIL', pan);
    const cais = cam.filter(e => { const pc = p.pieces[e.piece], q = pos(e); return arr(pc.meub).some(f => /^(bureau|comptoir|caisse_enreg)$/.test(typeDe(f)) && dansChamp(e, cat.get(e.ref), q, pc, emprise(f, pc))); }); if (cais.length) add('VID', 'conf', `Poste de travail dans le champ de ${li(cais)} : cadrer la caisse et les accès, masquer le poste. Un salarié ne peut pas être filmé en permanence.`, 'CNIL', cais);
    const nvr = a(/^NVR/).filter(e => acces(p.pieces[e.piece]) === 0); if (nvr.length) add('VID', 'err', `Enregistreur accessible au public : ${li(nvr)}. Les images doivent rester sous contrôle des personnes habilitées.`, 'CNIL', nvr);
    add('VID', 'conf', "Informer les salariés et leurs représentants, tenir le registre des traitements, ne pas filmer la voie publique ni les voisins.", 'RGPD et Code du travail');
  }
  /* intrusion */
  const cen = a(/^INT-CEN/);
  if (a(/^INT-/).length) {
    const nu = ext.filter(({ o, pc, i }) => !eq.some(e => e.piece === i && ((/^INT-CO/.test(e.ref) && ouvContact(pc, pos(e))?.i === o.i) || (/^INT-(IRP|DT)/.test(e.ref) && dansChamp(e, cat.get(e.ref), pos(e), pc, o.c))))); if (ext.length) add('INT', nu.length ? 'err' : 'ok', nu.length ? `Accès extérieur non surveillé : ${nu.map(x => `${x.pc.nom}, ${MURS[x.o.mur].toLowerCase()}`).join(' ; ')}.` : 'Chaque accès extérieur est surveillé.', 'APSAD R81');
    const ass = opt.includes("Exigence de l'assureur") || arr(p.contraintes).includes('Exigences assurance'), np = a(/^INT-/).filter(e => fiche_(p, e.ref).sur === 0); add('INT', 'conf', ass ? "L'assureur impose un niveau : tout le matériel doit être NF&A2P du type demandé (type 2 ou 3), certificats à joindre." : "Demander à l'assureur s'il impose un matériel NF&A2P ou la règle APSAD R81.", 'NF&A2P et APSAD R81', ass ? np : []);
    if (cen.length) add('INT', Q(/^INT-BAT/) ? 'ok' : 'err', Q(/^INT-BAT/) ? 'Batterie de secours prévue. Autonomie à vérifier par calcul.' : 'Aucune batterie de secours prévue pour la centrale.', 'NF EN 50131');
    if (a(/^INT-SIE/).length) add('INT', 'conf', "Sirène extérieure : durée limitée à 3 minutes, arrêté municipal à vérifier.", 'Réglementation locale du bruit', a(/^INT-SIE/));
    add('INT', 'conf', "Boucle d'autoprotection à raccorder et à essayer sur la centrale, les détecteurs, les claviers et les sirènes.", 'NF EN 50131');
  }
  /* contrôle d'accès */
  const ver = a(/^CTL-(VEN|GAC)$/); for (const e of ver) { const l = eq.filter(x => x.piece === e.piece), v = l.some(x => x.ref === 'CTL-BBG'), b = l.some(x => x.ref === 'CTL-BP'); add('CTL', v ? 'ok' : 'err', v ? `${rep[e.id]} : déverrouillage par déclencheur vert${b ? ' et bouton de sortie' : ''}.` : `${rep[e.id]} : aucun déclencheur vert dans la pièce. La porte doit s'ouvrir de l'intérieur sans clé ni badge.`, 'Code du travail, R. 4227-6', [e]); }
  if (ver.length && erp) add('CTL', 'conf', "Verrouillage d'une issue de secours : avis de la commission de sécurité avant travaux.", 'Règlement de sécurité ERP, CO 46', ver);
  /* courant fort */
  if (Q(/^BT-(?!DEP|CON|ESS)/)) {
    const d = Q(/^BT-ID/), c = Q(/^BT-D(10|16|20|32)$/); add('BT', d || !c ? 'ok' : 'err', d || !c ? `Différentiels 30 mA : ${d} pour ${c} circuit${c > 1 ? 's' : ''}.` : `${c} circuits sans différentiel 30 mA prévu : à vérifier au tableau.`, 'NF C 15-100');
    if (d && c / d > 8) add('BT', 'conf', `${c} circuits pour ${d} différentiel${d > 1 ? 's' : ''} : limitez à 8 circuits par différentiel.`, 'NF C 15-100, logement');
    const pc = a(/^BT-PC/), eau = pc.filter(e => { const x = p.pieces[e.piece], q = pos(e); return arr(x.meub).some(f => { if (!/^(douche|baignoire)$/.test(typeDe(f))) return false; const m = emprise(f, x); return Math.max(Math.abs(q.x - m.x) - m.ex / 2, Math.abs(q.y - m.y) - m.ey / 2, 0) < .6; }); }); if (eau.length) add('BT', 'err', `Prise à moins de 0,60 m d'une baignoire ou d'une douche : ${li(eau)}.`, 'NF C 15-100, salles d’eau', eau);
    const bp = pc.filter(e => pos(e).z < .049); if (pc.length) add('BT', bp.length ? 'err' : 'ok', bp.length ? `Axe de prise à moins de 5 cm du sol : ${li(bp)}.` : 'Prises à 5 cm ou plus du sol fini.', 'NF C 15-100', bp);
    if (pc.length) add('BT', 'ok', 'Prises en 2,5 mm² protégées à 20 A, 12 au plus par circuit.', 'NF C 15-100');
    if (a(/^BT-IRV/).length) add('BT', 'conf', 'Borne de recharge : circuit dédié, différentiel adapté au courant continu selon la notice, installateur qualifié IRVE.', 'NF C 15-100 et décret 2017-26', a(/^BT-IRV/));
    add('BT', 'conf', 'Note de calcul à établir : sections, chutes de tension, pouvoir de coupure, sélectivité et prise de terre.', 'NF C 15-100, série 2024');
    if (p.travaux === 'neuf') add('BT', Q(/^BT-CON/) ? 'ok' : 'conf', Q(/^BT-CON/) ? 'Attestation de conformité prévue au devis.' : 'Installation neuve : attestation de conformité visée par Consuel à prévoir au devis.', 'Consuel');
  }
  const o = { err: 0, conf: 1, ok: 2 }; return r.sort((x, y) => o[x.n] - o[y.n] || LOT_IDS.indexOf(x.lot) - LOT_IDS.indexOf(y.lot));
}
const ETN = { err: 'À corriger', conf: 'À confirmer', ok: 'Respecté' };
function vNormes(p) {
  const l = normes(p, E.regl); if (!l.length) return ''; const n = k => l.filter(x => x.n === k).length, li = x => `<li class="${x.n === 'conf' ? 'warn' : x.n}"><span class="etq ${x.n === 'conf' ? 'warn' : x.n}">${ETN[x.n]}</span><div>${esc(x.t)}<br><small>${LOTS[x.lot].nom}. ${esc(x.ref)}</small>${x.ids.length ? `<button class="nu" data-a="voirEq" data-v="${x.ids[0]}">Voir sur le plan</button>` : ''}</div></li>`;
  return `<section class="band gris" id="normes"><h2>Normes : points cruciaux</h2><p>${n('err') ? `<b class="dang">${n('err')} à corriger avant d'envoyer l'offre.</b> ` : '<b>Aucun écart détecté par le calcul.</b> '}${n('conf')} à confirmer, ${n('ok')} respecté${n('ok') > 1 ? 's' : ''}.</p><ul class="norm">${l.filter(x => x.n !== 'ok').map(li).join('')}</ul>${n('ok') ? `<details id="d-nok"><summary>Points respectés (${n('ok')})</summary><div><ul class="norm">${l.filter(x => x.n === 'ok').map(li).join('')}</ul></div></details>` : ''}<p class="doux"><small>Contrôles calculés sur le relevé et l'implantation. Ils ne remplacent ni les textes en vigueur, ni l'avis de la commission de sécurité ou d'un bureau de contrôle.</small></p></section>`;
}
