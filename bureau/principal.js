/* Logiciel PC : ouvre l'application embarquée dans une fenêtre, sans navigateur ni serveur. Mêmes données que le téléphone, par la synchronisation. */
const { app, BrowserWindow, Menu, protocol, net, shell, session, ipcMain, dialog } = require('electron'), path = require('node:path'), { pathToFileURL } = require('node:url'), fs = require('node:fs');
const RACINE = path.join(__dirname, 'app'), ORIGINE = 'app://chiffrage', { depot } = require('./package.json'), VERSION = app.getVersion();
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
let fen = null;
const externe = u => { try { if (new URL(u).protocol === 'https:') shell.openExternal(u); } catch {} };
const etatF = () => path.join(app.getPath('userData'), 'fenetre.json');
function ouvrir() {
  let m = {}; try { m = JSON.parse(fs.readFileSync(etatF(), 'utf8')); } catch {}
  fen = new BrowserWindow({ width: m.width || 1440, height: m.height || 900, minWidth: 900, minHeight: 620, show: false, backgroundColor: '#ffffff', title: 'Relevé et chiffrage', icon: path.join(__dirname, 'icone.png'), webPreferences: { preload: path.join(__dirname, 'pont.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } });
  if (m.max !== false) fen.maximize(); fen.once('ready-to-show', () => fen.show()); fen.on('page-title-updated', e => e.preventDefault());
  fen.on('close', () => { try { fs.writeFileSync(etatF(), JSON.stringify({ ...fen.getNormalBounds(), max: fen.isMaximized() })); } catch {} });
  fen.webContents.setWindowOpenHandler(({ url }) => { externe(url); return { action: 'deny' }; });
  fen.webContents.on('will-navigate', (e, u) => { if (!u.startsWith(ORIGINE + '/')) { e.preventDefault(); externe(u); } });
  fen.loadURL(ORIGINE + '/index.html');
}
const dis = (m, d) => fen?.webContents.send('menu', m, d);
function menu() {
  const s = { type: 'separator' };
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Fichier', submenu: [{ label: 'Chantiers', accelerator: 'Ctrl+O', click: () => dis('accueil') }, { label: 'Nouveau chantier', accelerator: 'Ctrl+N', click: () => dis('nouveau') }, s, { label: 'Synchroniser', accelerator: 'F5', click: () => dis('syncMaintenant') }, { label: 'Enregistrer une copie de tous les chantiers', click: () => dis('sauvegarde') }, s, { label: 'Réglages', accelerator: 'Ctrl+,', click: () => dis('regl') }, s, { role: 'quit', label: 'Quitter' }] },
    { label: 'Édition', submenu: [{ role: 'cut', label: 'Couper' }, { role: 'copy', label: 'Copier' }, { role: 'paste', label: 'Coller' }, { role: 'selectAll', label: 'Tout sélectionner' }] },
    { label: 'Affichage', submenu: [{ label: 'Bâtiment 3D', accelerator: 'Ctrl+B', click: () => dis('bati') }, s, { role: 'zoomIn', label: 'Agrandir', accelerator: 'Ctrl+=' }, { role: 'zoomOut', label: 'Réduire' }, { role: 'resetZoom', label: 'Taille normale' }, { role: 'togglefullscreen', label: 'Plein écran' }] },
    { label: 'Aide', submenu: [{ label: 'Rechercher une mise à jour', click: () => maj(true) }, { label: 'Page du projet', click: () => externe(`https://github.com/${depot}`) }, s, { label: `Version ${VERSION}`, enabled: false }] }
  ]));
}
/* Signale une version plus récente ; le téléchargement reste un choix de l'utilisateur */
async function maj(dit) {
  const n = v => v.replace(/^\D*/, '').split('.').map(Number), neuf = (a, b) => { for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return false; };
  try {
    const r = await net.fetch(`https://api.github.com/repos/${depot}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } }); if (r.status === 404) { if (dit) dialog.showMessageBox(fen, { message: 'Aucune mise à jour disponible.' }); return; } if (!r.ok) throw Error(r.status); const j = await r.json();
    if (neuf(n(String(j.tag_name)), n(VERSION))) { const { response } = await dialog.showMessageBox(fen, { message: `La version ${String(j.tag_name).replace(/^v/, '')} est disponible.`, detail: 'Vos chantiers et vos accès sont conservés.', buttons: ['Télécharger', 'Plus tard'], cancelId: 1 }); if (response === 0) externe(`https://github.com/${depot}/releases/latest`); } else if (dit) dialog.showMessageBox(fen, { message: 'Vous avez la dernière version.' });
  } catch { if (dit) dialog.showMessageBox(fen, { message: 'Impossible de vérifier : pas de réponse du serveur.' }); }
}
app.on('second-instance', () => { if (fen) { if (fen.isMinimized()) fen.restore(); fen.focus(); } });
app.on('window-all-closed', () => app.quit());
app.whenReady().then(() => {
  protocol.handle('app', q => {
    const u = new URL(q.url), f = path.normalize(path.join(RACINE, decodeURIComponent(u.pathname))); if (u.host !== 'chiffrage' || (f !== RACINE && !f.startsWith(RACINE + path.sep))) return new Response(null, { status: 403 }); return net.fetch(pathToFileURL(f).href).catch(() => new Response(null, { status: 404 }));
  });
  /* caméra pour les gestes et micro pour la dictée, demandés par l'application seule */
  const ok = (w, p) => w?.getURL().startsWith(ORIGINE + '/') && ['media', 'clipboard-sanitized-write', 'fullscreen', 'persistent-storage'].includes(p); session.defaultSession.setPermissionRequestHandler((w, p, cb) => cb(ok(w, p))); session.defaultSession.setPermissionCheckHandler((w, p) => ok(w, p));
  ipcMain.handle('version', () => VERSION); menu(); ouvrir(); if (app.isPackaged) setTimeout(() => maj(false), 8000);
});
