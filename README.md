# Départ aux feux

Jeu de réflexes : cinq feux rouges s'allument un par un, puis s'éteignent. Il faut réagir au plus vite, sans faux départ.

L'application est sans dépendance ni étape de construction. Pour l'essayer : `npx http-server .`, puis ouvrir l'adresse affichée.

- `index.html` : le jeu (page, style et code)
- `sw.js` : fonctionnement hors ligne. Augmenter `VERSION` à chaque mise à jour.
- `manifest.webmanifest`, `icons/` : installation sur l'écran d'accueil
- `fonts/` : police Saira Semi Condensed, licence SIL OFL (voir `fonts/LICENSE.txt`)

## Classement commun

`server/worker.js` et `wrangler.jsonc` : le service qui garde le meilleur temps de chaque nom, chez Cloudflare (offre gratuite, sans clé). Il se déploie à chaque mise à jour du dépôt. Sans lui, le jeu garde les temps sur l'appareil et les envoie plus tard.

- Un nom n'est pas protégé : deux personnes qui utilisent le même nom partagent la même ligne.
- Pour masquer un nom, l'ajouter à `HIDDEN` dans `server/worker.js`.
