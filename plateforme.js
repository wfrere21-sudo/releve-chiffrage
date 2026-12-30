/* Version installable : remplace les services fournis par Claude (analyse, fichiers, sauvegarde) par une clé API, le partage iOS et un dépôt GitHub privé.
   Les clés restent dans la mémoire locale de cet appareil. Elles ne sont jamais écrites dans le dépôt. */
const Plateforme = (() => {
  const lis = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, ecris = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { toast('Réglage non enregistré : mémoire de l’appareil pleine.'); } };
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, installe = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let ia = lis('rc-ia', {}), gh = lis('rc-gh', {}), modeles = [], etatIa = '', message = '', arbre = null, enCours = null, encore = false, rate = 0, dernier = lis('rc-der', 0), horsLigne = '';
  Object.assign(MSG, { cle: 'Ajoutez votre clé d’analyse dans Réglages pour lancer l’étude.', cle_ko: 'Clé d’analyse refusée. Vérifiez-la dans Réglages.', credit: 'Le crédit de votre compte d’analyse est épuisé. Rechargez-le sur platform.claude.com.', absent: 'L’analyse n’est pas disponible.', images_unavailable: 'Une photo n’a pas pu être envoyée.', session_expired: 'Clé d’analyse refusée. Vérifiez-la dans Réglages.' });

  /* --- Analyse par Claude, avec la clé de l'utilisateur --- */
  let sdk = null, client = null, cleC = '';
  async function api() { if (!ia.cle) throw { code: 'cle' }; sdk ??= (await import('./vendor/anthropic.js')).default; if (cleC !== ia.cle) { client = new sdk({ apiKey: ia.cle, dangerouslyAllowBrowser: true, maxRetries: 3 }); cleC = ia.cle; } return client; }
  function traduire(e) {
    if (e?.code && !e.status) return e; if (!sdk) return e; if (e instanceof sdk.APIUserAbortError) return { code: 'cancelled' }; if (e instanceof sdk.AuthenticationError || e instanceof sdk.PermissionDeniedError) return { code: 'cle_ko' };
    if (e instanceof sdk.RateLimitError || e?.status === 529) return { code: 'rate_limited' }; if (e instanceof sdk.BadRequestError) { console.warn(e); return { code: /credit|billing/i.test(e.message) ? 'credit' : /image/i.test(e.message) ? 'image_rejected' : 'refused' }; } return e;
  }
  /* Modèle : celui choisi, sinon le plus récent de la famille Opus proposé par le compte */
  async function lireModeles() { const c = await api(), l = []; for await (const m of c.models.list({ limit: 100 })) l.push({ id: m.id, nom: m.display_name }); modeles = l; if (!l.some(m => m.id === ia.modele)) { ia.modele = (l.find(m => /opus/.test(m.id)) || l[0])?.id || ''; ecris('rc-ia', ia); } if (!ia.modele) throw { code: 'cle_ko' }; return l; }
  const enB64 = b => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = ko; r.readAsDataURL(b); });
  function lireJson(t) { const f = t.match(/```(?:json)?\s*([\s\S]*?)```/); for (const s of [t, f?.[1]]) if (s) { try { return JSON.parse(s); } catch {} } for (const [a, b] of [['{', '}'], ['[', ']']].sort((x, y) => (t.indexOf(x[0]) + 1 || 1e9) - (t.indexOf(y[0]) + 1 || 1e9))) { const i = t.indexOf(a), j = t.lastIndexOf(b); if (i >= 0 && j > i) try { return JSON.parse(t.slice(i, j + 1)); } catch {} } throw { code: 'invalid_json' }; }
  let sansRelais = false;
  async function json(demande, { images = [], signal, modelTier, webSearch } = {}) {
    try {
      const c = await api(); if (!ia.modele) await lireModeles();
      const contenu = []; for (const b of images) contenu.push({ type: 'image', source: { type: 'base64', media_type: b.type || 'image/jpeg', data: await enB64(b) } }); contenu.push({ type: 'text', text: demande });
      const messages = [{ role: 'user', content: contenu }]; let texte = '';
      for (let tour = 0; tour < 6; tour++) {
        const corps = { model: ia.modele, max_tokens: 40000, system: 'Réponds uniquement avec le JSON demandé, valide et complet, sans texte autour.', thinking: { type: 'adaptive' }, output_config: { effort: modelTier === 'complex' ? 'high' : 'medium' }, messages, ...(webSearch ? { tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 12 }] } : {}) };
        let r; try { r = await (sansRelais ? c.messages.stream(corps, { signal }) : c.beta.messages.stream({ ...corps, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }, { signal })).finalMessage(); }
        catch (e) { if (!sansRelais && e instanceof sdk.BadRequestError && /fallback/i.test(e.message)) { sansRelais = true; tour--; continue; } throw e; }
        if (r.stop_reason === 'refusal') throw { code: 'refused' }; if (r.stop_reason === 'max_tokens') throw { code: 'invalid_json' };
        texte = r.content.filter(b => b.type === 'text').map(b => b.text).join(''); if (r.stop_reason !== 'pause_turn') break; messages.push({ role: 'assistant', content: r.content });
      }
      if (!texte.trim()) throw { code: 'empty_completion' }; return lireJson(texte);
    } catch (e) { throw traduire(e); }
  }
  const analyse = { json, limits: async () => ({ images: { maxCount: 12 }, webSearch: { maxSearches: 12 } }) };

  /* --- Fichiers : feuille de partage sur iPhone, téléchargement ailleurs --- */
  let aPartager = null;
  async function partage(f) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e?.name === 'AbortError') return true; if (e?.name === 'NotAllowedError') return false; throw e; } }
  const TYPE = { pdf: 'application/pdf', zip: 'application/zip', csv: 'text/csv', json: 'application/json', dxf: 'application/dxf', jpg: 'image/jpeg', png: 'image/png' };
  const telechargements = { async save({ filename, data }) {
    const type = data?.type || TYPE[filename.split('.').pop()] || 'application/octet-stream', f = new File([data], filename, { type });
    if (ios && navigator.canShare?.({ files: [f] })) { if (await partage(f)) return; aPartager = f; dlg(`<h2>Fichier prêt</h2><p>${esc(filename)}</p><div class="rang"><button class="fort" data-a="partager">Enregistrer ou envoyer</button><button data-a="ferme">Annuler</button></div>`); return; }
    const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  } };

  /* --- Synchronisation : un dépôt GitHub privé, un fichier par chantier et par photo --- */
  const vu = lis('rc-sync', {}), sonId = /^[\w-]{1,40}$/;
  async function g(chemin, o = {}) {
    const r = await fetch('https://api.github.com' + chemin, { method: o.m || 'GET', cache: 'no-store', headers: { Authorization: 'Bearer ' + gh.jeton, Accept: o.brut ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, body: o.c && JSON.stringify(o.c) });
    if (!r.ok) { const e = Error('GitHub ' + r.status); e.st = r.status; e.lim = r.headers.get('x-ratelimit-remaining') === '0' || r.headers.has('retry-after'); throw e; } return o.brut ? r : r.status === 204 ? null : r.json();
  }
  const R = () => '/repos/' + gh.depot, txt64 = s => en64(new Blob([s]));
  async function lireArbre() { try { const j = await g(`${R()}/git/trees/${encodeURIComponent(gh.branche)}?recursive=1`); if (j.truncated) throw Error('arbre'); arbre = new Map(j.tree.filter(x => x.type === 'blob').map(x => [x.path, x.sha])); } catch (e) { if (e.st !== 409) throw e; /* dépôt encore vide */ arbre = new Map(); } }
  async function pose(chemin, b64) { const sha = arbre.get(chemin), j = await g(`${R()}/contents/${chemin}`, { m: 'PUT', c: { message: 'Mise à jour', content: b64, ...(sha ? { sha } : {}) } }); arbre.set(chemin, j.content.sha); return j.content.sha; }
  const prends = sha => g(`${R()}/git/blobs/${sha}`, { brut: 1 });
  async function rangerPhoto(id) { const b = await (await prends(arbre.get('photos/' + id))).arrayBuffer(), pdf = String.fromCharCode(...new Uint8Array(b, 0, Math.min(4, b.byteLength))) === '%PDF', o = new Blob([b], { type: pdf ? 'application/pdf' : 'image/jpeg' }); await st('photos', 'put', id, o); return o; }
  const local = async id => { const d = await idb; return d ? new Promise((ok, ko) => { const r = d.transaction('photos').objectStore('photos').getKey(id); r.onsuccess = () => ok(r.result !== undefined); r.onerror = () => ko(r.error); }) : mem.photos.has(id); };
  function fusion(o) { const l = E.liste.find(y => y.id === o.id); if (l) { for (const k in l) delete l[k]; Object.assign(l, o); } else E.liste.push(o); return st('projets', 'put', o.id, o); }
  const occupe = p => E.run?.p === p || aEcrire.has(p) || E.p === p && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && document.activeElement.type !== 'search';
  async function cycle() {
    await ecrire(); clearTimeout(tSync); await lireArbre(); let change = false, attendre = false; const saute = new Set(); const note = () => ecris('rc-sync', vu);
    for (const [ch, sha] of [...arbre]) {
      const m = ch.match(/^chantiers\/([\w-]{1,40})\.json$/), id = ch === 'reglages.json' ? 'reglages' : m?.[1]; if (!id || vu[id]?.sha === sha) continue; const o = await (await prends(sha)).json();
      if (id === 'reglages') { if (num(o.maj) > num(E.regl.maj)) { E.regl = { ...REGL0, ...o }; habillage(); await st('regl', 'put', 'r', E.regl); change = true; } vu[id] = { sha, maj: num(o.maj) }; continue; }
      if (!Array.isArray(o.pieces) || o.id !== id) throw Error('fichier ' + id); const l = E.liste.find(y => y.id === id);
      if (l && occupe(l) && o.maj > l.maj) { attendre = true; saute.add(id); continue; } if (vu[id] && o.maj < vu[id].maj) continue;
      /* Modifié des deux côtés depuis le dernier échange : la version la plus ancienne est gardée à part, rien n'est perdu */
      if (l && vu[id] && l.maj > vu[id].maj && o.maj !== l.maj && !l.supprime && !o.supprime) { const vieux = plat(o.maj > l.maj ? l : o); vieux.id = uid(); vieux.client = `${vieux.client || 'Chantier'} (autre version)`; vieux.maj = Date.now(); E.liste.push(vieux); await st('projets', 'put', vieux.id, vieux); change = true; }
      if (!l || o.maj > l.maj) { await fusion(o); change = true; } vu[id] = { sha, maj: o.maj };
    }
    note();
    for (const p of [...E.liste]) { if (!sonId.test(p.id) || !(p.maj > (vu[p.id]?.maj || 0)) || saute.has(p.id)) continue; if (p.supprime && !vu[p.id]) continue; const o = plat(p), sha = await pose(`chantiers/${p.id}.json`, await txt64(JSON.stringify(o))); vu[p.id] = { sha, maj: o.maj }; aEnv.delete(p); note(); }
    if (num(E.regl.maj) > (vu.reglages?.maj || 0)) { const o = { ...plat(E.regl), id: 'reglages' }; vu.reglages = { sha: await pose('reglages.json', await txt64(JSON.stringify(o))), maj: num(o.maj) }; note(); }
    E.sync = 'ok'; if (change) { E.vue === 'visite' ? 0 : doux(); } else affiche();
    const utiles = new Set([...E.liste.filter(p => !p.supprime).flatMap(idsPhotos), ...pdfDe(E.regl.docs)].filter(x => sonId.test(x))); let recu = false, n = 0; const faire = []; for (const id of utiles) { const ici = await local(id), la = arbre.has('photos/' + id); if (ici !== la) faire.push([id, ici]); }
    for (const [id, ici] of faire) { message = `Photos : ${++n} sur ${faire.length}`; affiche(); if (ici) { const b = await st('photos', 'get', id); if (b) await pose('photos/' + id, await en64(b)); } else { await rangerPhoto(id); if (E.p && idsPhotos(E.p).includes(id)) recu = true; } }
    if (!attendre) for (const [ch, sha] of [...arbre]) if (ch.startsWith('photos/') && !utiles.has(ch.slice(7))) { await g(`${R()}/contents/${ch}`, { m: 'DELETE', c: { message: 'Retrait', sha } }); arbre.delete(ch); }
    message = ''; dernier = Date.now(); ecris('rc-der', dernier); if (recu && E.vue === 'projet') doux(); if (attendre) prochain(20000);
  }
  let tP; const prochain = t => { clearTimeout(tP); tP = setTimeout(synchro, t); };
  async function synchro() {
    if (!gh.jeton || !gh.depot) return; if (enCours) { encore = true; return enCours; } if (!navigator.onLine) { E.sync = 'hors'; return affiche(); }
    enCours = cycle().then(() => { rate = 0; }, e => { console.warn(e); message = ''; rate++; E.sync = e.st === 401 ? 'jeton' : e.st === 404 || e.st === 403 && !e.lim ? 'acces' : 'non'; if (!/jeton|acces/.test(E.sync)) prochain(Math.min(300000, 4000 * 2 ** rate)); }); try { await enCours; } finally { enCours = null; affiche(); if (encore) { encore = false; prochain(1500); } }
  }
  const affiche = () => { for (const e of document.querySelectorAll('#sync,#syncR')) e.textContent = etat(); };
  const etat = () => !gh.jeton ? 'Relevés et photos enregistrés sur cet appareil. Activez la synchronisation dans Réglages.' : message ? 'Synchronisation en cours. ' + message : E.sync === 'jeton' ? 'Synchronisation arrêtée : le jeton GitHub est refusé ou expiré. Renouvelez-le dans Réglages.' : E.sync === 'acces' ? 'Synchronisation arrêtée : ce jeton n’a pas accès au dépôt en écriture.' : E.sync === 'hors' || !navigator.onLine ? 'Hors connexion : tout est enregistré ici et partira au retour du réseau.' : E.sync === 'non' ? 'Synchronisation interrompue, nouvel essai automatique. Tout est enregistré ici.' : dernier ? `Synchronisé le ${new Date(dernier).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.` : 'Synchronisation en attente.';
  async function brancher(jeton, depot) {
    const av = gh; gh = { jeton, depot }; let r; try { r = await g(R()); } catch (e) { gh = av; throw { t: e.st === 401 ? 'Jeton refusé par GitHub.' : e.st === 404 ? 'Dépôt introuvable avec ce jeton. Vérifiez le nom et l’accès accordé.' : 'GitHub ne répond pas. Réessayez.' }; }
    if (!r.private) { gh = av; throw { t: 'Ce dépôt est public : vos chantiers seraient visibles de tous. Rendez-le privé, puis réessayez.' }; } if (r.permissions && !r.permissions.push) { gh = av; throw { t: 'Ce jeton ne permet pas d’écrire. Accordez « Contents : Read and write ».' }; }
    gh = { jeton, depot: r.full_name, branche: r.default_branch || 'main' }; if (av.depot !== gh.depot) for (const k in vu) delete vu[k]; ecris('rc-gh', gh); ecris('rc-sync', vu); E.sync = ''; synchro();
  }

  /* --- Écran Réglages --- */
  const lien = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  const vue = () => `<section class="band" id="r-sync"><h2>Synchronisation</h2><p>Vos chantiers, photos et réglages passent par un dépôt GitHub privé, à vous. Le téléphone et l'ordinateur retrouvent les mêmes données.</p><p id="syncR" role="status"><b>${esc(etat())}</b></p>
${gh.jeton ? `<p>Dépôt : ${esc(gh.depot)}</p><div class="rang"><button class="fort" data-a="syncMaintenant">Synchroniser maintenant</button><button data-a="lienCopier">Copier le code de liaison</button><button class="nu dang" data-a="syncCouper">Déconnecter cet appareil</button></div><p class="doux" style="margin-top:10px"><small>Le code de liaison relie un autre appareil en un collage. Il contient vos accès : ne l'envoyez qu'à vous-même.</small></p>` : `<label>Code de liaison d'un autre appareil<input id="p-lien" type="password" autocomplete="off" placeholder="Collez le code ici"></label><div class="rang" style="margin:10px 0 18px"><button class="fort" data-a="lienColler">Relier cet appareil</button></div>
<details id="d-gh"><summary>Premier appareil : créer l'accès</summary><div><ol><li>Créez un ${lien('https://github.com/new?name=chantiers-donnees&visibility=private', 'dépôt privé')}, par exemple « chantiers-donnees ».</li><li>Créez un ${lien('https://github.com/settings/personal-access-tokens/new', 'jeton d’accès')} : « Only select repositories », choisissez ce seul dépôt, puis « Contents : Read and write ».</li><li>Collez les deux ci-dessous.</li></ol><div class="grille"><label>Dépôt privé<input id="p-depot" placeholder="votre-compte/chantiers-donnees" autocapitalize="off" autocorrect="off" spellcheck="false"></label><label>Jeton d'accès<input id="p-jeton" type="password" autocomplete="off"></label></div><button class="fort" style="margin-top:12px" data-a="syncBrancher">Activer la synchronisation</button></div></details>`}</section>
<section class="band" id="r-ia"><h2>Analyse par Claude</h2><p>L'étude des photos utilise votre clé API Claude. Elle est facturée à l'usage par Anthropic, à part de l'abonnement Claude. ${lien('https://platform.claude.com/settings/keys', 'Créer une clé')} et fixez-lui une limite de dépense.</p><div class="grille"><label>Clé API<input id="p-cle" type="password" autocomplete="off" placeholder="${ia.cle ? 'Clé enregistrée sur cet appareil' : 'sk-ant-…'}"></label>${modeles.length ? `<label>Modèle<select id="p-mod">${modeles.map(m => `<option value="${esc(m.id)}" ${m.id === ia.modele ? 'selected' : ''}>${esc(m.nom)}</option>`).join('')}</select></label>` : ''}</div><div class="rang" style="margin-top:12px"><button class="fort" data-a="iaTester">${ia.cle ? 'Vérifier la clé' : 'Enregistrer et vérifier'}</button>${ia.cle ? '<button class="nu dang" data-a="iaOublier">Oublier la clé</button>' : ''}</div><p role="status" style="margin-top:10px">${esc(etatIa)}</p></section>
<section class="band"><h2>Application</h2><p>${window.Bureau ? `Logiciel PC${verB ? ', version ' + esc(verB) : ''}.` : installe ? 'Installée sur cet appareil.' : ios ? 'Dans Safari, touchez Partager, puis « Sur l’écran d’accueil ». Installez avant de saisir vos accès : l’application installée a sa propre mémoire.' : 'Ouverte dans le navigateur. Ajoutez-la à vos favoris.'}</p><p id="hors">${esc(horsLigne || window.Bureau && 'Fonctionne sans réseau. Seules l’analyse et la synchronisation demandent une connexion.' || 'Fonctionne sans réseau une fois les fichiers en mémoire. Seules l’analyse et la synchronisation demandent une connexion.')}</p>${!window.Bureau && !ios && depotCode() ? `<p>${lien(depotCode(), 'Télécharger le logiciel pour PC Windows')} : bâtiment complet en 3D et implantation du matériel.</p>` : ''}</section>`;
  let verB = ''; window.Bureau?.version().then(v => { verB = v; });
  const depotCode = () => { const m = location.hostname.match(/^([\w-]+)\.github\.io$/), d = location.pathname.split('/')[1]; return m && d ? `https://github.com/${m[1]}/${d}/releases/latest` : ''; };
  const code = () => 'RC1.' + btoa(JSON.stringify({ j: gh.jeton, d: gh.depot, ...(ia.cle ? { c: ia.cle } : {}) }));
  const redis = () => { if (E.vue === 'regl') rendre(true); };
  const actions = {
    configurer() { E.vue = 'regl'; rendre(); $(gh.jeton ? '#r-ia' : '#r-sync')?.scrollIntoView(); },
    async partager() { const f = aPartager; if (!f) return; try { if (await partage(f)) { aPartager = null; fermer(); } } catch (e) { console.warn(e); toast('Le partage n’a pas abouti.'); } },
    async syncBrancher(d, b) { const j = $('#p-jeton').value.trim(), p = $('#p-depot').value.trim().replace(/^https:\/\/github\.com\/|\.git$|\/$/g, ''); if (!j || !/^[\w.-]+\/[\w.-]+$/.test(p)) return toast('Indiquez le dépôt (compte/nom) et le jeton.'); b.disabled = true; try { await brancher(j, p); toast('Synchronisation activée.'); redis(); } catch (e) { toast(e.t || 'Connexion impossible.'); b.disabled = false; } },
    async lienColler(d, b) { let o; try { o = JSON.parse(atob($('#p-lien').value.trim().replace(/^RC1\./, ''))); if (!o.j || !/^[\w.-]+\/[\w.-]+$/.test(o.d)) throw 0; } catch { return toast('Ce code de liaison n’est pas valide.'); } b.disabled = true; try { await brancher(o.j, o.d); if (o.c) { ia = { cle: o.c }; ecris('rc-ia', ia); } toast('Appareil relié.'); redis(); } catch (e) { toast(e.t || 'Connexion impossible.'); b.disabled = false; } },
    async lienCopier() { try { await navigator.clipboard.writeText(code()); toast('Code copié. Collez-le dans Réglages sur l’autre appareil.'); } catch { dlg(`<h2>Code de liaison</h2><textarea readonly>${esc(code())}</textarea><div class="rang" style="margin-top:12px"><button data-a="ferme">Fermer</button></div>`); } },
    syncMaintenant() { E.sync = ''; dernier = 0; synchro(); affiche(); }, syncCouper() { gh = {}; for (const k in vu) delete vu[k]; localStorage.removeItem('rc-gh'); localStorage.removeItem('rc-sync'); E.sync = ''; redis(); toast('Appareil déconnecté. Les chantiers restent ici.'); },
    async iaTester(d, b) { const k = $('#p-cle').value.trim(); if (k) { ia = { cle: k }; } if (!ia.cle) return toast('Collez votre clé API.'); b.disabled = true; etatIa = 'Vérification'; try { await lireModeles(); ecris('rc-ia', ia); etatIa = 'Clé acceptée. L’étude est disponible.'; } catch (e) { const t = traduire(e); etatIa = t?.code ? messageErreur(t) : 'Pas de réponse. Vérifiez le réseau, puis réessayez.'; if (k && t?.code === 'cle_ko') { ia = lis('rc-ia', {}); } else if (k) ecris('rc-ia', ia); } redis(); },
    iaOublier() { ia = {}; modeles = []; etatIa = ''; client = null; cleC = ''; localStorage.removeItem('rc-ia'); redis(); },
    majApp() { attenteSw?.postMessage('maj'); }
  };
  document.addEventListener('change', e => { if (e.target.id === 'p-mod') { ia.modele = e.target.value; ecris('rc-ia', ia); } });

  /* --- Installation et fonctionnement sans réseau --- */
  let attenteSw = null;
  async function travailleur() {
    if (window.Bureau || !navigator.serviceWorker) return; const avait = !!navigator.serviceWorker.controller; let recharge = false;
    navigator.serviceWorker.addEventListener('controllerchange', async () => { if (!avait || recharge) return; recharge = true; await ecrire(); location.reload(); });
    navigator.serviceWorker.addEventListener('message', e => { if (e.data?.gros) { const { n, t } = e.data.gros; horsLigne = n >= t ? 'Prête sans réseau. Seules l’analyse et la synchronisation demandent une connexion.' : `Préparation pour le mode sans réseau : ${n} fichiers sur ${t}.`; const p = $('#hors'); if (p) p.textContent = horsLigne; } });
    const r = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }), propose = w => { attenteSw = w; toast('Une nouvelle version est prête.', ['majApp', 'Mettre à jour']); }; if (r.waiting && avait) propose(r.waiting);
    r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) propose(w); }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
    navigator.serviceWorker.ready.then(x => setTimeout(() => x.active?.postMessage('gros'), 6000));
  }
  travailleur().catch(e => console.warn(e)); navigator.storage?.persist?.().catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.hidden) synchro(); else prochain(400); }); setInterval(() => { if (!document.hidden) synchro(); }, 60000);
  /* Reprise après un incident : accueil d'abord, puis atelier en plan seul */
  if (window.Bureau && /[?&]reprise=/.test(location.search)) { try { localStorage.removeItem('rc-vue'); } catch {} Bati.vue = 'plan'; history.replaceState(null, '', 'index.html'); setTimeout(() => toast('Le logiciel s’était arrêté. Vos chantiers sont là ; l’atelier s’ouvre en plan, la 3D reste disponible.'), 1500); }
  /* Commandes du menu du logiciel PC */
  window.Bureau?.menu(m => { if ($('#dlg').open) fermer(); if (m === 'bati' && !E.p) return toast('Ouvrez d’abord un chantier.'); if (/^(accueil|nouveau|syncMaintenant|sauvegarde|regl|bati)$/.test(m)) ACT[m]({}); });
  window.claude = { use: async n => ({ sample: analyse, downloads: telechargements })[n] || null };
  const accueil = () => ios && !installe ? `<div class="info"><p><b>Installez l'application avant de commencer.</b> Dans Safari, touchez Partager, puis « Sur l'écran d'accueil ».</p></div>` : !gh.jeton || !ia.cle ? `<div class="info"><p>${!gh.jeton && !ia.cle ? 'Reliez cet appareil : synchronisation et analyse des photos.' : !ia.cle ? 'Ajoutez votre clé pour l’analyse des photos.' : 'Activez la synchronisation pour retrouver vos chantiers partout.'}</p><button data-a="configurer">Configurer</button></div>` : '';
  return { vue, actions, accueil, etat, synchro, demarrer: synchro, photo: async id => { if (!gh.jeton || !arbre?.has('photos/' + id)) return undefined; try { return await rangerPhoto(id); } catch { return undefined; } } };
})();
window.Plateforme = Plateforme;
