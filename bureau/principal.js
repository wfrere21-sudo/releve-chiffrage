/* Logiciel PC : ouvre l'application embarquée dans une fenêtre, sans navigateur ni serveur. Mêmes données que le téléphone, par la synchronisation. */
const { app, BrowserWindow, Menu, protocol, net, shell, session, ipcMain, dialog } = require('electron'), path = require('node:path'), { pathToFileURL } = require('node:url'), fs = require('node:fs');
const RACINE = path.join(__dirname, 'app'), ORIGINE = 'app://chiffrage', { depot } = require('./package.json'), VERSION = app.getVersion();
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
const seul = app.requestSingleInstanceLock(); if (!seul) app.exit(0);
let fen = null, sortie = false;
/* Incidents : notés dans un journal local, jamais envoyés. Le logiciel se relève seul, sur le plan, sans la 3D qui a pu le faire tomber. */
const dans = n => path.join(app.getPath('userData'), n), lire = n => { try { return fs.readFileSync(dans(n), 'utf8'); } catch { return null; } }, poser = (n, t) => { try { fs.mkdirSync(app.getPath('userData'), { recursive: true }); t === null ? fs.rmSync(dans(n), { force: true }) : fs.writeFileSync(dans(n), t); } catch {} };
const noter = t => { const v = (lire('journal.txt') || '').slice(-60000); poser('journal.txt', `${v}${new Date().toISOString()} ${VERSION} ${String(t).slice(0, 1500)}\n`); };
process.on('uncaughtException', e => noter('principal ' + (e?.stack || e))); process.on('unhandledRejection', e => noter('promesse ' + (e?.stack || e)));
const compatible = lire('compatible') !== null; if (compatible) { app.disableHardwareAcceleration(); app.commandLine.appendSwitch('enable-unsafe-swiftshader'); }
const brutal = seul && lire('en-cours') !== null; if (seul) poser('en-cours', '1');
const basculer = o => { poser('compatible', o ? '1' : null); sortie = true; poser('en-cours', null); app.relaunch(); app.quit(); };
const chutes = []; let gpu = 0, demande = false;
async function proposer() { if (demande || compatible || !fen) return; demande = true; const { response } = await dialog.showMessageBox(fen, { message: 'La carte graphique a cessé de répondre plusieurs fois.', detail: 'Le mode compatible n’utilise plus la carte graphique. La 3D y est plus lente. Vos chantiers sont enregistrés.', buttons: ['Redémarrer en mode compatible', 'Continuer'], cancelId: 1 }); if (response === 0) basculer(true); }
app.on('child-process-gone', (e, d) => { if (d.reason === 'clean-exit') return; noter(`${d.type} ${d.reason} ${d.exitCode}`); if (d.type === 'GPU' && !sortie && ++gpu >= 2) proposer(); });
app.on('before-quit', () => { sortie = true; }); app.on('quit', () => { if (seul) poser('en-cours', null); });
const externe = u => { try { if (new URL(u).protocol === 'https:') shell.openExternal(u); } catch {} };
const etatF = () => path.join(app.getPath('userData'), 'fenetre.json');
function ouvrir() {
  let m = {}; try { m = JSON.parse(fs.readFileSync(etatF(), 'utf8')); } catch {}
  fen = new BrowserWindow({ width: m.width || 1440, height: m.height || 900, minWidth: 900, minHeight: 620, show: false, backgroundColor: '#ffffff', title: 'Relevé et chiffrage', icon: path.join(__dirname, 'icone.png'), webPreferences: { preload: path.join(__dirname, 'pont.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } });
  if (m.max !== false) fen.maximize(); fen.once('ready-to-show', () => fen.show()); fen.on('page-title-updated', e => e.preventDefault());
  fen.on('close', () => { try { fs.writeFileSync(etatF(), JSON.stringify({ ...fen.getNormalBounds(), max: fen.isMaximized() })); } catch {} });
  fen.webContents.setWindowOpenHandler(({ url }) => { externe(url); return { action: 'deny' }; });
  fen.webContents.on('will-navigate', (e, u) => { if (!u.startsWith(ORIGINE + '/')) { e.preventDefault(); externe(u); } });
  fen.on('closed', () => { fen = null; }); fen.on('unresponsive', () => noter('fenêtre figée')); fen.on('responsive', () => noter('fenêtre de nouveau active'));
  fen.webContents.on('render-process-gone', (e, d) => { if (sortie || d.reason === 'clean-exit') return; noter(`affichage ${d.reason} ${d.exitCode}`); const t = Date.now(); chutes.push(t); if (chutes.filter(x => t - x < 60000).length > 4) return void proposer(); setTimeout(() => fen?.loadURL(`${ORIGINE}/index.html?reprise=${t}`), 400); });
  if (brutal) noter('arrêt précédent anormal'); fen.loadURL(ORIGINE + '/index.html' + (brutal ? '?reprise=1' : ''));
}
const dis = (m, d) => fen?.webContents.send('menu', m, d);
function menu() {
  const s = { type: 'separator' };
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Fichier', submenu: [{ label: 'Chantiers', accelerator: 'Ctrl+O', click: () => dis('accueil') }, { label: 'Nouveau chantier', accelerator: 'Ctrl+N', click: () => dis('nouveau') }, s, { label: 'Synchroniser', accelerator: 'F5', click: () => dis('syncMaintenant') }, { label: 'Enregistrer une copie de tous les chantiers', click: () => dis('sauvegarde') }, s, { label: 'Réglages', accelerator: 'Ctrl+,', click: () => dis('regl') }, s, { role: 'quit', label: 'Quitter' }] },
    { label: 'Édition', submenu: [{ role: 'cut', label: 'Couper' }, { role: 'copy', label: 'Copier' }, { role: 'paste', label: 'Coller' }, { role: 'selectAll', label: 'Tout sélectionner' }] },
    { label: 'Affichage', submenu: [{ label: 'Bâtiment 3D', accelerator: 'Ctrl+B', click: () => dis('bati') }, s, { role: 'zoomIn', label: 'Agrandir', accelerator: 'Ctrl+=' }, { role: 'zoomOut', label: 'Réduire' }, { role: 'resetZoom', label: 'Taille normale' }, { role: 'togglefullscreen', label: 'Plein écran' }] },
    { label: 'Aide', submenu: [{ label: 'Rechercher une mise à jour', click: () => maj(true) }, { label: 'Page du projet', click: () => externe(`https://github.com/${depot}`) }, { label: 'Mode compatible (sans carte graphique)', type: 'checkbox', checked: compatible, click: () => basculer(!compatible) }, { label: 'Enregistrer le rapport d’incident', click: rapport }, s, { label: `Version ${VERSION}`, enabled: false }] }
  ]));
}
async function rapport() { const { filePath } = await dialog.showSaveDialog(fen, { defaultPath: path.join(app.getPath('desktop'), 'rapport-incident.txt') }); if (!filePath) return; let g = ''; try { g = JSON.stringify((await app.getGPUInfo('basic')).gpuDevice); } catch {} fs.writeFileSync(filePath, `Version ${VERSION}, ${process.getSystemVersion()}, ${Math.round(process.getSystemMemoryInfo().total / 1048576)} Go, compatible ${compatible}\n${g}\n${JSON.stringify(app.getGPUFeatureStatus())}\n\n${lire('journal.txt') || 'Aucun incident noté.'}`); }
/* Signale une version plus récente ; le téléchargement reste un choix de l'utilisateur */
async function maj(dit) {
  if (!fen) return;
  const n = v => v.replace(/^\D*/, '').split('.').map(Number), neuf = (a, b) => { for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return false; };
  try {
    const r = await net.fetch(`https://api.github.com/repos/${depot}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } }); if (r.status === 404) { if (dit) dialog.showMessageBox(fen, { message: 'Aucune mise à jour disponible.' }); return; } if (!r.ok) throw Error(r.status); const j = await r.json(); if (!fen) return;
    if (neuf(n(String(j.tag_name)), n(VERSION))) { const { response } = await dialog.showMessageBox(fen, { message: `La version ${String(j.tag_name).replace(/^v/, '')} est disponible.`, detail: 'Vos chantiers et vos accès sont conservés.', buttons: ['Télécharger', 'Plus tard'], cancelId: 1 }); if (response === 0) externe(`https://github.com/${depot}/releases/latest`); } else if (dit) dialog.showMessageBox(fen, { message: 'Vous avez la dernière version.' });
  } catch { if (dit) dialog.showMessageBox(fen, { message: 'Impossible de vérifier : pas de réponse du serveur.' }); }
}
app.on('second-instance', () => { if (fen) { if (fen.isMinimized()) fen.restore(); fen.focus(); } });
app.on('window-all-closed', () => app.quit());
app.whenReady().then(() => { if (!seul) return;
  protocol.handle('app', q => {
    const u = new URL(q.url), f = path.normalize(path.join(RACINE, decodeURIComponent(u.pathname))); if (u.host !== 'chiffrage' || (f !== RACINE && !f.startsWith(RACINE + path.sep))) return new Response(null, { status: 403 }); return net.fetch(pathToFileURL(f).href).catch(() => new Response(null, { status: 404 }));
  });
  /* caméra pour les gestes et micro pour la dictée, demandés par l'application seule */
  const ok = (w, p) => w?.getURL().startsWith(ORIGINE + '/') && ['media', 'clipboard-sanitized-write', 'fullscreen', 'persistent-storage'].includes(p); session.defaultSession.setPermissionRequestHandler((w, p, cb) => cb(ok(w, p))); session.defaultSession.setPermissionCheckHandler((w, p) => ok(w, p));
  ipcMain.handle('version', () => VERSION); ipcMain.on('noter', (e, t) => noter('page ' + t)); menu(); ouvrir(); if (app.isPackaged) setTimeout(() => maj(false), 8000);
});
