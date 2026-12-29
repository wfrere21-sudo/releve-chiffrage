// Fabrique l'installateur Windows : npm ci, puis npm run construire (makensis doit être installé).
import { packager } from '@electron/packager'; import { cpSync, rmSync, mkdirSync, readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import path from 'node:path';
const ici = import.meta.dirname, appli = path.resolve(ici, '..'), T = path.join(ici, 'sortie'), P = JSON.parse(readFileSync(path.join(ici, 'package.json'), 'utf8')), src = path.join(T, 'source');
rmSync(T, { recursive: true, force: true }); mkdirSync(path.join(src, 'app'), { recursive: true });
for (const n of readdirSync(appli)) if (!/^(\.|bureau$|outils$|README|sw\.js$|manifest)/.test(n)) cpSync(path.join(appli, n), path.join(src, 'app', n), { recursive: true });
for (const f of ['principal.js', 'pont.js', 'icone.png']) cpSync(path.join(ici, f), path.join(src, f)); writeFileSync(path.join(src, 'package.json'), JSON.stringify({ name: P.name, productName: P.productName, version: P.version, main: P.main, author: 'Relevé et chiffrage', depot: process.env.GITHUB_REPOSITORY || P.depot }));
const cible = process.argv[2] || 'win32', [dos] = await packager({ dir: src, out: T, platform: cible, arch: 'x64', name: P.productName, executableName: 'ReleveChiffrage', electronVersion: P.devDependencies.electron, icon: path.join(ici, 'icone'), asar: true, appVersion: P.version, win32metadata: { FileDescription: 'Relevé et chiffrage', ProductName: 'Relevé et chiffrage', CompanyName: 'Relevé et chiffrage' } });
if (cible !== 'win32') { console.log(dos); process.exit(); }
for (const n of readdirSync(path.join(dos, 'locales'))) if (!/^(fr|en-US)\.pak$/.test(n)) rmSync(path.join(dos, 'locales', n));
const L = [], D = [];
const lireDos = (r = '') => { for (const n of readdirSync(path.join(dos, r))) { const p = path.join(r, n), w = p.split(path.sep).join('\\'); if (statSync(path.join(dos, p)).isDirectory()) { D.unshift(w); lireDos(p); } else L.push(w); } }; lireDos();
writeFileSync(path.join(T, 'liste.nsh'), '\ufeff' + [...L.map(f => `Delete "$INSTDIR\\${f}"`), ...D.map(d => `RMDir "$INSTDIR\\${d}"`)].join('\r\n'));
const exe = path.join(T, `ReleveChiffrage-Installation-${P.version}.exe`); execFileSync(process.env.MAKENSIS || 'makensis', ['-V2', '-INPUTCHARSET', 'UTF8', `-DVERSION=${P.version}`, `-DMOTIF=${path.join(dos, '*')}`, `-DSORTIE=${exe}`, `-DLISTE=${path.join(T, 'liste.nsh')}`, path.join(ici, 'installateur.nsi')], { stdio: 'inherit' });
console.log(exe, (statSync(exe).size / 1048576).toFixed(1) + ' Mo');
