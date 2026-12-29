// À lancer après toute modification d'un fichier : node outils/version.mjs
// Recalcule l'empreinte de chaque fichier pour que les téléphones installés reçoivent la mise à jour.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const racine = new URL('../', import.meta.url).pathname, F = {}, exclus = /^(\.|outils\/|bureau(\/|$)|sw\.js$|README|LICENCES)/;
const lire = d => { for (const n of readdirSync(racine + d)) { const p = d + n; if (exclus.test(p)) continue; statSync(racine + p).isDirectory() ? lire(p + '/') : F[p] = createHash('sha256').update(readFileSync(racine + p)).digest('hex').slice(0, 10); } };
lire(''); const coeur = Object.keys(F).filter(p => !/^(mat|objets|gestes|vendor\/(npm|modules))\//.test(p));
writeFileSync(racine + 'sw.js', readFileSync(racine + 'outils/sw.modele.js', 'utf8').replace('__FICHIERS__', () => JSON.stringify(F)).replace('__COEUR__', () => JSON.stringify(coeur)));
console.log(Object.keys(F).length, 'fichiers,', coeur.length, 'chargés dès l’installation');
