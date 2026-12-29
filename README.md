# Relevé et chiffrage

Application web installable (iPhone, iPad, Android, ordinateur) de relevé, d'étude et de chiffrage de travaux électriques et courants faibles. Fichiers statiques, aucune compilation, aucun serveur.

## Mise en ligne

1. Dépôt, **Settings**, **Pages**.
2. **Source** : *Deploy from a branch*, branche `main`, dossier `/ (root)`, **Save**.
3. L'adresse s'affiche après une à deux minutes : `https://<compte>.github.io/<dépôt>/`.

Avec un compte GitHub gratuit, Pages demande un dépôt **public**. Ce dépôt ne contient que le code : ni chantier, ni photo, ni clé.

## Installation sur iPhone

1. Ouvrir l'adresse dans **Safari**.
2. **Partager**, puis **Sur l'écran d'accueil**.
3. Ouvrir l'application depuis son icône, **puis** saisir les accès dans **Réglages** : l'application installée n'a pas la même mémoire que Safari.

## Logiciel pour PC

L'installateur Windows se télécharge dans la rubrique « Releases » du dépôt. Il contient l'application et s'ouvre dans sa propre fenêtre. Pour retrouver les chantiers du téléphone : Réglages, puis le code de liaison.

Le dossier `bureau/` contient le logiciel. Pour sortir une nouvelle version, augmentez `version` dans `bureau/package.json` (et `package-lock.json`) : GitHub construit l'installateur, l'essaie sur Windows et le met en téléchargement. Sur place : `cd bureau`, `npm ci`, `npm run construire` (NSIS requis).

## Synchronisation

Les chantiers, photos et réglages vont dans un **second dépôt, privé**.

1. Créer un dépôt privé, par exemple `chantiers-donnees`.
2. Créer un jeton GitHub à accès restreint : *Only select repositories*, ce seul dépôt, *Contents : Read and write*.
3. Dans l'application, **Réglages**, **Synchronisation**, saisir les deux.
4. **Copier le code de liaison**, à coller sur chaque autre appareil. Ce code contient les accès.

GitHub conserve l'historique : une photo supprimée reste dans les anciennes versions du dépôt privé. Pour l'effacer totalement, supprimer ce dépôt.

## Analyse des photos

**Réglages**, **Analyse par Claude** : saisir une clé API créée sur platform.claude.com. Usage facturé séparément de l'abonnement Claude. La clé reste sur l'appareil.

## Modifier le code

Après toute modification : `node outils/version.mjs`, puis envoyer aussi `sw.js`. Sans cela, les appareils installés gardent l'ancienne version.
